import express from 'express';
import multer from 'multer';
import path from 'path';
import fs from 'fs';
import dotenv from 'dotenv';
import { GoogleGenAI } from '@google/genai';
import { createServer as createViteServer } from 'vite';
import type {
  ExamAnalysisSummary,
  ExtractedQuestion,
  PredictedQuestion,
  PriorityLevel,
  ProbabilityCategory,
  SampleDocumentInput,
  StudyTask,
} from './src/types.ts';

dotenv.config();

const PORT = Number(process.env.PORT) || 3000;
const MODEL_ID = 'gemini-4-hydrogen';

function getAiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    throw new Error(
      'GEMINI_API_KEY is not configured. Please verify it in Settings > Secrets.'
    );
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
  });
}

async function withRetry<T>(fn: () => Promise<T>, maxAttempts = 3): Promise<T> {
  let lastError: unknown;
  for (let attempt = 1; attempt <= maxAttempts; attempt++) {
    try {
      return await fn();
    } catch (err: unknown) {
      lastError = err;
      const msg = err instanceof Error ? err.message : String(err);
      const isTransient =
        msg.includes('503') ||
        msg.includes('500') ||
        msg.includes('429') ||
        msg.includes('ECONNRESET') ||
        msg.includes('ETIMEDOUT');
      if (!isTransient || attempt === maxAttempts) {
        break;
      }
      await new Promise((r) => setTimeout(r, 800 * Math.pow(2, attempt - 1)));
    }
  }
  throw lastError;
}

function formatAiError(err: unknown): { status: number; message: string } {
  const raw = err instanceof Error ? err.message : String(err);
  if (raw.includes('API_KEY_INVALID') || raw.includes('PERMISSION_DENIED') || raw.includes('403')) {
    return {
      status: 403,
      message: 'Gemini API authentication failed. Please check GEMINI_API_KEY in Settings > Secrets.',
    };
  }
  if (raw.includes('RESOURCE_EXHAUSTED') || raw.includes('429')) {
    return {
      status: 429,
      message: 'Gemini API rate limit or quota reached. Please wait a moment and try again.',
    };
  }
  if (raw.includes('GEMINI_API_KEY is not configured')) {
    return { status: 500, message: raw };
  }
  return { status: 500, message: `AI processing error: ${raw}` };
}

function clamp(n: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, n));
}

function round1(n: number): number {
  return Math.round(n * 10) / 10;
}

function sanitizeId(raw: string, fallback: string): string {
  const cleaned = raw.replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 80);
  return cleaned || fallback;
}

const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: 25 * 1024 * 1024,
    files: 18,
  },
});

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '25mb' }));

  app.get('/api/health', (_req, res) => {
    res.json({ ok: true, model: MODEL_ID });
  });

  // 1. Document Extraction & Syllabus-to-PYQ Mapping
  app.post(
    '/api/analyze-documents',
    upload.fields([
      { name: 'pyqFiles', maxCount: 10 },
      { name: 'syllabusFiles', maxCount: 3 },
      { name: 'studyMaterials', maxCount: 5 },
    ]),
    async (req, res) => {
      try {
        const ai = getAiClient();
        const examName = String(req.body.examName || '').trim();
        const examCategory = String(req.body.examCategory || 'Competitive Exam').trim();
        const subjectName = String(req.body.subjectName || '').trim();
        const upcomingYear = Number(req.body.upcomingYear) || 2027;
        const examPattern = String(req.body.examPattern || 'Mixed Pattern').trim();

        if (!examName || !subjectName) {
          res.status(400).json({ error: 'Exam name and subject name are required.' });
          return;
        }

        const files = req.files as Record<string, Express.Multer.File[]> | undefined;
        const pyqFiles = files?.pyqFiles ?? [];
        const syllabusFiles = files?.syllabusFiles ?? [];
        const studyMaterials = files?.studyMaterials ?? [];

        let sampleDocs: SampleDocumentInput[] = [];
        if (typeof req.body.sampleDocuments === 'string' && req.body.sampleDocuments.trim()) {
          try {
            const parsed = JSON.parse(req.body.sampleDocuments);
            if (Array.isArray(parsed)) {
              sampleDocs = parsed;
            }
          } catch {
            res.status(400).json({ error: 'Invalid sampleDocuments payload.' });
            return;
          }
        }

        if (
          pyqFiles.length === 0 &&
          syllabusFiles.length === 0 &&
          studyMaterials.length === 0 &&
          sampleDocs.length === 0
        ) {
          res.status(400).json({
            error: 'Please upload at least one PDF/text document or load the sample exam pack.',
          });
          return;
        }

        type InputContentBlock =
          | { type: 'text'; text: string }
          | { type: 'document'; mime_type: string; data: string };

        const inputBlocks: InputContentBlock[] = [
          {
            type: 'text',
            text: `Analyze the following documents for:
- Examination: ${examName} (${examCategory})
- Subject / Paper: ${subjectName}
- Target Upcoming Exam Year: ${upcomingYear}
- Expected Pattern: ${examPattern}

Instructions:
1. Extract every distinct question from all Previous-Year Question Papers (PYQs). Identify the exact paper year from headers or content.
2. Recognize question wording, concise answer outlines, chapter/unit, topic, subtopic, marks, and question type.
3. Map every extracted PYQ to the official syllabus unit/chapter. If no syllabus PDF was uploaded, infer canonical syllabus units for this examination and mark them clearly.
4. Detect repeated questions and conceptually similar questions asked with different wording across years by assigning matching similarityClusterId values (e.g., "cluster_deadlock_bankers", "cluster_eigenvalues") and setting isRepeatedConcept = true.
5. Extract all syllabus units/topics, noting newly introduced or modified syllabus topics (isNewlyIntroduced = true) and high-weightage chapters.
6. Compute topicAnalytics across years: appearanceCount, yearsAppeared, totalMarksHistorical, lastAskedYear, yearsSinceLastAsked (= ${upcomingYear} - lastAskedYear), patternShiftNote, and weightageShare (percentage of total historical marks).
7. Summarize year-by-year patternTrends (dominant question type, conceptualRatio vs numericalRatio summing to 100, totalMarks, and key observation).`,
          },
        ];

        const appendUploadedFile = (file: Express.Multer.File, roleLabel: string) => {
          const isPdf =
            file.mimetype === 'application/pdf' ||
            file.originalname.toLowerCase().endsWith('.pdf');
          inputBlocks.push({
            type: 'text',
            text: `\n--- [${roleLabel}] File: ${file.originalname} ---`,
          });
          if (isPdf) {
            inputBlocks.push({
              type: 'document',
              mime_type: 'application/pdf',
              data: file.buffer.toString('base64'),
            });
          } else {
            inputBlocks.push({
              type: 'text',
              text: file.buffer.toString('utf-8').slice(0, 120000),
            });
          }
        };

        for (const f of syllabusFiles) appendUploadedFile(f, 'OFFICIAL SYLLABUS');
        for (const f of pyqFiles) appendUploadedFile(f, 'PREVIOUS-YEAR QUESTION PAPER');
        for (const f of studyMaterials) appendUploadedFile(f, 'ADDITIONAL STUDY MATERIAL');

        for (const doc of sampleDocs) {
          const roleMap: Record<SampleDocumentInput['role'], string> = {
            syllabus: 'OFFICIAL SYLLABUS',
            pyq: 'PREVIOUS-YEAR QUESTION PAPER',
            material: 'ADDITIONAL STUDY MATERIAL',
          };
          inputBlocks.push({
            type: 'text',
            text: `\n--- [${roleMap[doc.role]}] File: ${doc.fileName} ---\n${doc.content}`,
          });
        }

        const analysisSchema = {
          type: 'object',
          properties: {
            detectedPapers: {
              type: 'array',
              items: {
                type: 'object',
                properties: {
                  fileName: { type: 'string' },
                  detectedYear: { type: 'integer' },
                  totalMarks: { type: 'number' },
                  questionCount: { type: 'integer' },
                  patternNotes: { type: 'string' },
                },
                required: ['fileName', 'detectedYear', 'totalMarks', 'questionCount', 'patternNotes'],
              },
            },
            syllabusUnits: {
              type: 'array',
              items: {
                type: 'object',
                properties: {
                  unitCode: { type: 'string' },
                  unitTitle: { type: 'string' },
                  topics: { type: 'array', items: { type: 'string' } },
                  isNewlyIntroduced: { type: 'boolean' },
                  estimatedWeightage: { type: 'number' },
                },
                required: ['unitCode', 'unitTitle', 'topics', 'isNewlyIntroduced', 'estimatedWeightage'],
              },
            },
            extractedQuestions: {
              type: 'array',
              items: {
                type: 'object',
                properties: {
                  year: { type: 'integer' },
                  paperName: { type: 'string' },
                  questionText: { type: 'string' },
                  answerOutline: { type: 'string' },
                  unitTitle: { type: 'string' },
                  topic: { type: 'string' },
                  subtopic: { type: 'string' },
                  marks: { type: 'number' },
                  questionType: { type: 'string' },
                  similarityClusterId: { type: 'string' },
                  isRepeatedConcept: { type: 'boolean' },
                },
                required: [
                  'year',
                  'paperName',
                  'questionText',
                  'answerOutline',
                  'unitTitle',
                  'topic',
                  'subtopic',
                  'marks',
                  'questionType',
                  'similarityClusterId',
                  'isRepeatedConcept',
                ],
              },
            },
            topicAnalytics: {
              type: 'array',
              items: {
                type: 'object',
                properties: {
                  topic: { type: 'string' },
                  unitTitle: { type: 'string' },
                  appearanceCount: { type: 'integer' },
                  yearsAppeared: { type: 'array', items: { type: 'integer' } },
                  totalMarksHistorical: { type: 'number' },
                  lastAskedYear: { type: 'integer' },
                  yearsSinceLastAsked: { type: 'integer' },
                  isNewSyllabusTopic: { type: 'boolean' },
                  patternShiftNote: { type: 'string' },
                  weightageShare: { type: 'number' },
                },
                required: [
                  'topic',
                  'unitTitle',
                  'appearanceCount',
                  'yearsAppeared',
                  'totalMarksHistorical',
                  'lastAskedYear',
                  'yearsSinceLastAsked',
                  'isNewSyllabusTopic',
                  'patternShiftNote',
                  'weightageShare',
                ],
              },
            },
            patternTrends: {
              type: 'array',
              items: {
                type: 'object',
                properties: {
                  year: { type: 'integer' },
                  dominantType: { type: 'string' },
                  conceptualRatio: { type: 'number' },
                  numericalRatio: { type: 'number' },
                  totalMarks: { type: 'number' },
                  observation: { type: 'string' },
                },
                required: [
                  'year',
                  'dominantType',
                  'conceptualRatio',
                  'numericalRatio',
                  'totalMarks',
                  'observation',
                ],
              },
            },
            overallSummary: { type: 'string' },
          },
          required: [
            'detectedPapers',
            'syllabusUnits',
            'extractedQuestions',
            'topicAnalytics',
            'patternTrends',
            'overallSummary',
          ],
        };

        const interaction = await withRetry(() =>
          ai.interactions.create({
            model: MODEL_ID,
            input: inputBlocks,
            system_instruction:
              'You are a rigorous academic examination analyst. Extract questions, syllabus units, topic mappings, and historical frequency metrics strictly from the provided documents without inventing fake papers.',
            generation_config: {
              thinking_level: 'high',
            },
            response_format: {
              type: 'text',
              mime_type: 'application/json',
              schema: analysisSchema,
            },
            store: false,
          })
        );

        const rawJson = interaction.output_text?.trim();
        if (!rawJson) {
          res.status(502).json({ error: 'Gemini returned an empty analysis response.' });
          return;
        }

        const parsed = JSON.parse(rawJson) as {
          detectedPapers: ExamAnalysisSummary['detectedPapers'];
          syllabusUnits: ExamAnalysisSummary['syllabusUnits'];
          extractedQuestions: Omit<ExtractedQuestion, 'id'>[];
          topicAnalytics: ExamAnalysisSummary['topicAnalytics'];
          patternTrends: ExamAnalysisSummary['patternTrends'];
          overallSummary: string;
        };

        const normalizedQuestions: ExtractedQuestion[] = (parsed.extractedQuestions || [])
          .slice(0, 120)
          .map((q, idx) => ({
            id: `q_${q.year || upcomingYear - 1}_${idx + 1}`,
            year: clamp(Math.round(Number(q.year) || upcomingYear - 1), 1980, 2040),
            paperName: String(q.paperName || 'Paper').slice(0, 180),
            questionText: String(q.questionText || '').slice(0, 2950),
            answerOutline: String(q.answerOutline || '').slice(0, 1950),
            unitTitle: String(q.unitTitle || 'General Unit').slice(0, 195),
            topic: String(q.topic || 'Core Concept').slice(0, 195),
            subtopic: String(q.subtopic || '').slice(0, 195),
            marks: Math.max(0, Math.min(200, Number(q.marks) || 0)),
            questionType: String(q.questionType || examPattern).slice(0, 75),
            similarityClusterId: sanitizeId(
              String(q.similarityClusterId || `cluster_${idx + 1}`),
              `cluster_${idx + 1}`
            ),
            isRepeatedConcept: Boolean(q.isRepeatedConcept),
          }));

        const detectedYearsSet = new Set<number>();
        for (const p of parsed.detectedPapers || []) {
          if (p.detectedYear) detectedYearsSet.add(Math.round(Number(p.detectedYear)));
        }
        for (const q of normalizedQuestions) {
          detectedYearsSet.add(q.year);
        }
        const analyzedYears = Array.from(detectedYearsSet).sort((a, b) => a - b);

        const summary: ExamAnalysisSummary = {
          detectedPapers: (parsed.detectedPapers || []).slice(0, 40).map((p) => ({
            fileName: String(p.fileName || 'Paper').slice(0, 180),
            detectedYear: clamp(Math.round(Number(p.detectedYear) || upcomingYear - 1), 1980, 2040),
            totalMarks: Math.max(0, Number(p.totalMarks) || 0),
            questionCount: Math.max(0, Math.round(Number(p.questionCount) || 0)),
            patternNotes: String(p.patternNotes || '').slice(0, 500),
          })),
          syllabusUnits: (parsed.syllabusUnits || []).slice(0, 60).map((u) => ({
            unitCode: String(u.unitCode || 'Unit').slice(0, 40),
            unitTitle: String(u.unitTitle || 'Unit').slice(0, 180),
            topics: Array.isArray(u.topics) ? u.topics.slice(0, 30).map((t) => String(t).slice(0, 150)) : [],
            isNewlyIntroduced: Boolean(u.isNewlyIntroduced),
            estimatedWeightage: clamp(round1(Number(u.estimatedWeightage) || 0), 0, 100),
          })),
          topicAnalytics: (parsed.topicAnalytics || []).slice(0, 120).map((t) => {
            const years = Array.isArray(t.yearsAppeared)
              ? t.yearsAppeared.map((y) => Math.round(Number(y))).filter((y) => y >= 1980 && y <= 2040)
              : [];
            const lastAsked = t.lastAskedYear
              ? Math.round(Number(t.lastAskedYear))
              : years.length > 0
                ? Math.max(...years)
                : upcomingYear - 2;
            return {
              topic: String(t.topic || '').slice(0, 180),
              unitTitle: String(t.unitTitle || '').slice(0, 180),
              appearanceCount: Math.max(0, Math.round(Number(t.appearanceCount) || years.length)),
              yearsAppeared: years,
              totalMarksHistorical: Math.max(0, round1(Number(t.totalMarksHistorical) || 0)),
              lastAskedYear: lastAsked,
              yearsSinceLastAsked: Math.max(0, upcomingYear - lastAsked),
              isNewSyllabusTopic: Boolean(t.isNewSyllabusTopic),
              patternShiftNote: String(t.patternShiftNote || '').slice(0, 400),
              weightageShare: clamp(round1(Number(t.weightageShare) || 0), 0, 100),
            };
          }),
          patternTrends: (parsed.patternTrends || [])
            .slice(0, 40)
            .map((pt) => ({
              year: clamp(Math.round(Number(pt.year) || upcomingYear - 1), 1980, 2040),
              dominantType: String(pt.dominantType || examPattern).slice(0, 80),
              conceptualRatio: clamp(round1(Number(pt.conceptualRatio) || 50), 0, 100),
              numericalRatio: clamp(round1(Number(pt.numericalRatio) || 50), 0, 100),
              totalMarks: Math.max(0, Number(pt.totalMarks) || 0),
              observation: String(pt.observation || '').slice(0, 500),
            }))
            .sort((a, b) => a.year - b.year),
          overallSummary: String(parsed.overallSummary || '').slice(0, 3900),
        };

        res.json({
          analyzedYears,
          summary,
          extractedQuestions: normalizedQuestions,
        });
      } catch (err) {
        const { status, message } = formatAiError(err);
        res.status(status).json({ error: message });
      }
    }
  );

  // 2. Explainable Question Prediction Engine
  app.post('/api/predict-questions', async (req, res) => {
    try {
      const ai = getAiClient();
      const { examConfig, summary, extractedQuestions } = req.body as {
        examConfig?: {
          examName: string;
          examCategory: string;
          subjectName: string;
          upcomingYear: number;
          examPattern: string;
          analyzedYears: number[];
        };
        summary?: ExamAnalysisSummary;
        extractedQuestions?: ExtractedQuestion[];
      };

      if (!examConfig || !summary || !Array.isArray(extractedQuestions)) {
        res.status(400).json({ error: 'Exam config, analysis summary, and extracted questions are required.' });
        return;
      }

      const totalPapersAnalyzed = Math.max(
        1,
        summary.detectedPapers.length || examConfig.analyzedYears.length || 1
      );
      const hasExplicitSyllabus = summary.syllabusUnits.length > 0;

      const predictionPrompt = `Generate an intelligent, evidence-backed set of 12 to 15 predicted exam questions for:
- Examination: ${examConfig.examName} (${examConfig.examCategory})
- Subject: ${examConfig.subjectName}
- Upcoming Year: ${examConfig.upcomingYear}
- Required Exam Pattern: ${examConfig.examPattern}
- Total Historical Papers Analyzed: ${totalPapersAnalyzed} (Years: ${examConfig.analyzedYears.join(', ') || 'Single sample'})

Use these extracted data tables to ground every prediction:
1. Syllabus Units:
${JSON.stringify(summary.syllabusUnits, null, 2)}

2. Topic Frequency & Recency Analytics:
${JSON.stringify(summary.topicAnalytics, null, 2)}

3. Historical Pattern Trends:
${JSON.stringify(summary.patternTrends, null, 2)}

4. Sample Extracted Previous-Year Questions (up to 60):
${JSON.stringify(
  extractedQuestions.slice(0, 60).map((q) => ({
    year: q.year,
    unitTitle: q.unitTitle,
    topic: q.topic,
    marks: q.marks,
    questionType: q.questionType,
    isRepeatedConcept: q.isRepeatedConcept,
    questionText: q.questionText,
  })),
  null,
  2
)}

Requirements:
- Generate questions matching the target pattern (${examConfig.examPattern}). If MCQ or Multiple Select, include concise options (A, B, C, D) inside predictedQuestion. If Descriptive/Long Answer/Short Answer, write realistic exam-grade questions with sub-parts where appropriate.
- Include a balanced mix across:
  * High-frequency core concepts asked repeatedly (with fresh wording aligned to pattern shifts)
  * Overdue cyclical high-weightage topics not asked in recent years (isOverdueTopic = true)
  * Newly introduced or modified syllabus topics with lower historical data (Moderate Probability tier)
- For EVERY prediction, report verified quantitative evidence parameters accurately from the input data (do NOT invent arbitrary percentages; the server computes the final transparent formula from your reported evidence metrics):
  * historicalFrequencyCount (integer: how many papers out of ${totalPapersAnalyzed} asked this topic/concept)
  * yearsAppeared (array of exact integer years from the input)
  * yearsSinceLastAsked (integer: ${examConfig.upcomingYear} minus most recent year asked, or 0 if newly introduced)
  * conceptRepetitionCount (integer: count of reworded variations seen)
  * unitWeightagePercent (number 0-100: unit's historical or syllabus weightage %)
  * isNewOrModifiedTopic (boolean)
  * patternAlignmentRatio (number 0.0 to 1.0: how well this question format matches ${examConfig.examPattern} and recent trend shifts)
  * evidenceClarityScore (number 0 to 100: clarity & directness of supporting PYQ + syllabus evidence)`;

      const predictionSchema = {
        type: 'object',
        properties: {
          candidates: {
            type: 'array',
            items: {
              type: 'object',
              properties: {
                predictedQuestion: { type: 'string' },
                subject: { type: 'string' },
                chapterUnit: { type: 'string' },
                syllabusTopic: { type: 'string' },
                expectedMarks: { type: 'number' },
                questionType: { type: 'string' },
                historicalFrequencyCount: { type: 'integer' },
                yearsAppeared: { type: 'array', items: { type: 'integer' } },
                yearsSinceLastAsked: { type: 'integer' },
                conceptRepetitionCount: { type: 'integer' },
                unitWeightagePercent: { type: 'number' },
                isNewOrModifiedTopic: { type: 'boolean' },
                patternAlignmentRatio: { type: 'number' },
                evidenceClarityScore: { type: 'number' },
                historicalEvidence: { type: 'string' },
                reasonForPrediction: { type: 'string' },
                isOverdueTopic: { type: 'boolean' },
                isRepeatedConcept: { type: 'boolean' },
              },
              required: [
                'predictedQuestion',
                'subject',
                'chapterUnit',
                'syllabusTopic',
                'expectedMarks',
                'questionType',
                'historicalFrequencyCount',
                'yearsAppeared',
                'yearsSinceLastAsked',
                'conceptRepetitionCount',
                'unitWeightagePercent',
                'isNewOrModifiedTopic',
                'patternAlignmentRatio',
                'evidenceClarityScore',
                'historicalEvidence',
                'reasonForPrediction',
                'isOverdueTopic',
                'isRepeatedConcept',
              ],
            },
          },
        },
        required: ['candidates'],
      };

      const interaction = await withRetry(() =>
        ai.interactions.create({
          model: MODEL_ID,
          input: predictionPrompt,
          system_instruction:
            'You are an analytical exam-prediction researcher. Generate realistic, non-trivial examination questions strictly grounded in syllabus coverage and historical paper evidence. Never claim certainty or leaked questions.',
          generation_config: {
            thinking_level: 'high',
          },
          response_format: {
            type: 'text',
            mime_type: 'application/json',
            schema: predictionSchema,
          },
          store: false,
        })
      );

      const rawJson = interaction.output_text?.trim();
      if (!rawJson) {
        res.status(502).json({ error: 'Gemini returned an empty prediction response.' });
        return;
      }

      const parsed = JSON.parse(rawJson) as {
        candidates: Array<{
          predictedQuestion: string;
          subject: string;
          chapterUnit: string;
          syllabusTopic: string;
          expectedMarks: number;
          questionType: string;
          historicalFrequencyCount: number;
          yearsAppeared: number[];
          yearsSinceLastAsked: number;
          conceptRepetitionCount: number;
          unitWeightagePercent: number;
          isNewOrModifiedTopic: boolean;
          patternAlignmentRatio: number;
          evidenceClarityScore: number;
          historicalEvidence: string;
          reasonForPrediction: string;
          isOverdueTopic: boolean;
          isRepeatedConcept: boolean;
        }>;
      };

      // Transparent, explainable server-side scoring formula
      const scoredPredictions: PredictedQuestion[] = (parsed.candidates || [])
        .slice(0, 20)
        .map((c, idx) => {
          const freqCount = clamp(Math.round(Number(c.historicalFrequencyCount) || 0), 0, totalPapersAnalyzed);
          const freqRatio = freqCount / totalPapersAnalyzed;
          const frequencyScore = round1(freqRatio * 35);

          const sinceLast = Math.max(0, Math.round(Number(c.yearsSinceLastAsked) || 0));
          let recencyCycleScore = 10;
          if (c.isNewOrModifiedTopic) {
            recencyCycleScore = 16;
          } else if (sinceLast >= 2) {
            recencyCycleScore = clamp(14 + sinceLast * 3, 14, 25);
          } else if (sinceLast <= 1 && freqRatio >= 0.55) {
            recencyCycleScore = 22;
          } else {
            recencyCycleScore = 13;
          }
          recencyCycleScore = round1(recencyCycleScore);

          const weightPct = clamp(Number(c.unitWeightagePercent) || 10, 0, 100);
          const weightageScore = round1(clamp((weightPct / 25) * 20, 4, 20));

          const repCount = Math.max(0, Math.round(Number(c.conceptRepetitionCount) || 0));
          const alignRatio = clamp(Number(c.patternAlignmentRatio) || 0.75, 0, 1);
          const patternFitScore = round1(
            clamp((repCount >= 2 ? 10 : repCount === 1 ? 7 : 4) + alignRatio * 10, 4, 20)
          );

          const statisticalProbability = round1(
            clamp(frequencyScore + recencyCycleScore + weightageScore + patternFitScore, 18, 94)
          );

          // Distinct Model Confidence (reflects sample size + syllabus presence + signal clarity)
          const sampleSizeFactor =
            totalPapersAnalyzed >= 5 ? 38 : totalPapersAnalyzed >= 3 ? 30 : totalPapersAnalyzed === 2 ? 22 : 12;
          const syllabusFactor = hasExplicitSyllabus ? 27 : 15;
          const clarityFactor = round1(clamp((Number(c.evidenceClarityScore) || 70) * 0.35, 10, 35));
          const modelConfidence = round1(clamp(sampleSizeFactor + syllabusFactor + clarityFactor, 25, 95));

          let category: ProbabilityCategory = 'Moderate Probability';
          let recommendedPriority: PriorityLevel = 'Standard';
          if (statisticalProbability >= 72) {
            category = 'Very High Probability';
            recommendedPriority = 'Critical';
          } else if (statisticalProbability >= 52) {
            category = 'High Probability';
            recommendedPriority = 'High';
          }

          const yearsAppeared = Array.isArray(c.yearsAppeared)
            ? c.yearsAppeared
                .map((y) => Math.round(Number(y)))
                .filter((y) => y >= 1980 && y <= 2040)
                .sort((a, b) => a - b)
            : [];

          return {
            id: `pred_${idx + 1}`,
            category,
            predictedQuestion: String(c.predictedQuestion || '').slice(0, 2950),
            subject: String(c.subject || examConfig.subjectName).slice(0, 155),
            chapterUnit: String(c.chapterUnit || 'Core Unit').slice(0, 195),
            syllabusTopic: String(c.syllabusTopic || 'Syllabus Topic').slice(0, 195),
            expectedMarks: Math.max(1, Math.min(200, Number(c.expectedMarks) || 5)),
            questionType: String(c.questionType || examConfig.examPattern).slice(0, 75),
            statisticalProbability,
            modelConfidence,
            scoreBreakdown: {
              frequencyScore,
              recencyCycleScore,
              weightageScore,
              patternFitScore,
            },
            historicalEvidence: String(c.historicalEvidence || '').slice(0, 1450),
            yearsAppeared,
            reasonForPrediction: String(c.reasonForPrediction || '').slice(0, 1950),
            recommendedPriority,
            isOverdueTopic: Boolean(c.isOverdueTopic) || sinceLast >= 2,
            isRepeatedConcept: Boolean(c.isRepeatedConcept) || repCount >= 2,
          };
        })
        .sort((a, b) => b.statisticalProbability - a.statisticalProbability);

      res.json({
        predictions: scoredPredictions,
        methodology: {
          totalPapersAnalyzed,
          formula:
            'Statistical Probability = Frequency (35 pts) + Recency/Due-Cycle (25 pts) + Unit Weightage (20 pts) + Pattern & Repetition Fit (20 pts)',
          confidenceNote:
            'Model Confidence measures evidence sufficiency (number of PYQ years analyzed, syllabus alignment, and signal consistency) rather than occurrence likelihood.',
        },
      });
    } catch (err) {
      const { status, message } = formatAiError(err);
      res.status(status).json({ error: message });
    }
  });

  // 3. Personalized Study Plan Generator
  app.post('/api/generate-study-plan', async (req, res) => {
    try {
      const ai = getAiClient();
      const { examConfig, predictions, daysAvailable, dailyHours } = req.body as {
        examConfig?: {
          examName: string;
          subjectName: string;
          upcomingYear: number;
          examPattern: string;
        };
        predictions?: PredictedQuestion[];
        daysAvailable?: number;
        dailyHours?: number;
      };

      if (!examConfig || !Array.isArray(predictions) || predictions.length === 0) {
        res.status(400).json({ error: 'Exam configuration and predicted questions are required.' });
        return;
      }

      const days = clamp(Math.round(Number(daysAvailable) || 14), 3, 60);
      const hours = clamp(Number(dailyHours) || 3, 1, 12);

      const studyPlanPrompt = `Create a structured, realistic, prioritized ${days}-day study plan (${hours} hours/day) for:
- Exam: ${examConfig.examName} (${examConfig.upcomingYear})
- Subject: ${examConfig.subjectName}
- Pattern: ${examConfig.examPattern}

Prioritize tasks directly from these predicted questions and probability tiers:
${JSON.stringify(
  predictions.map((p) => ({
    category: p.category,
    chapterUnit: p.chapterUnit,
    syllabusTopic: p.syllabusTopic,
    expectedMarks: p.expectedMarks,
    statisticalProbability: p.statisticalProbability,
    recommendedPriority: p.recommendedPriority,
  })),
  null,
  2
)}

Rules:
- Generate between ${Math.min(days, 18)} and ${Math.min(days * 2, 24)} concrete study tasks ordered by dayNumber (1 to ${days}).
- Phase 1 (first ~45% of days): Target "Very High Probability" topics and high-weightage core chapters.
- Phase 2 (next ~35% of days): Target "High Probability" & overdue topics.
- Phase 3 (final ~20% of days): Cover "Moderate Probability" new syllabus concepts + timed ${examConfig.examPattern} "Revision" mock practice.
- Each task must specify a concrete practiceDeliverable (e.g., solve 15 timed MCQs, write 2 structured long-answer derivations, etc.).`;

      const planSchema = {
        type: 'object',
        properties: {
          tasks: {
            type: 'array',
            items: {
              type: 'object',
              properties: {
                dayNumber: { type: 'integer' },
                phase: { type: 'string' },
                title: { type: 'string' },
                chapterUnit: { type: 'string' },
                focusTopics: { type: 'array', items: { type: 'string' } },
                targetProbabilityTier: {
                  type: 'string',
                  enum: ['Very High Probability', 'High Probability', 'Moderate Probability', 'Revision'],
                },
                estimatedHours: { type: 'number' },
                practiceDeliverable: { type: 'string' },
              },
              required: [
                'dayNumber',
                'phase',
                'title',
                'chapterUnit',
                'focusTopics',
                'targetProbabilityTier',
                'estimatedHours',
                'practiceDeliverable',
              ],
            },
          },
        },
        required: ['tasks'],
      };

      const interaction = await withRetry(() =>
        ai.interactions.create({
          model: MODEL_ID,
          input: studyPlanPrompt,
          system_instruction:
            'You are an expert academic strategist. Build actionable, time-bounded daily study tasks mapped directly to predicted exam priorities.',
          generation_config: {
            thinking_level: 'medium',
          },
          response_format: {
            type: 'text',
            mime_type: 'application/json',
            schema: planSchema,
          },
          store: false,
        })
      );

      const rawJson = interaction.output_text?.trim();
      if (!rawJson) {
        res.status(502).json({ error: 'Gemini returned an empty study plan response.' });
        return;
      }

      const parsed = JSON.parse(rawJson) as {
        tasks: Array<Omit<StudyTask, 'id' | 'completed'>>;
      };

      const tasks: StudyTask[] = (parsed.tasks || [])
        .slice(0, 40)
        .map((t, idx) => ({
          id: `task_${idx + 1}`,
          dayNumber: clamp(Math.round(Number(t.dayNumber) || 1), 1, 365),
          phase: String(t.phase || 'Phase 1').slice(0, 115),
          title: String(t.title || 'Focused Revision').slice(0, 195),
          chapterUnit: String(t.chapterUnit || 'Core Unit').slice(0, 195),
          focusTopics: Array.isArray(t.focusTopics)
            ? t.focusTopics.slice(0, 15).map((ft) => String(ft).slice(0, 140))
            : [],
          targetProbabilityTier: (
            ['Very High Probability', 'High Probability', 'Moderate Probability', 'Revision'].includes(
              t.targetProbabilityTier
            )
              ? t.targetProbabilityTier
              : 'High Probability'
          ) as StudyTask['targetProbabilityTier'],
          estimatedHours: clamp(round1(Number(t.estimatedHours) || hours), 0.5, 24),
          practiceDeliverable: String(t.practiceDeliverable || '').slice(0, 780),
          completed: false,
        }))
        .sort((a, b) => a.dayNumber - b.dayNumber);

      res.json({ tasks });
    } catch (err) {
      const { status, message } = formatAiError(err);
      res.status(status).json({ error: message });
    }
  });

  // Vite dev middleware or production static build
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    if (fs.existsSync(distDir)) {
      app.use(express.static(distDir));
      app.get('*', (_req, res) => {
        res.sendFile(path.join(distDir, 'index.html'));
      });
    }
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`ExamPredict AI server running on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
