export type ExamCategory =
  | 'Competitive Exam'
  | 'University Exam'
  | 'Entrance Exam'
  | 'Government Exam';

export type ExamPattern =
  | 'MCQ'
  | 'Multiple Select'
  | 'Descriptive'
  | 'Short Answer'
  | 'Long Answer'
  | 'Mixed Pattern';

export type ProbabilityCategory =
  | 'Very High Probability'
  | 'High Probability'
  | 'Moderate Probability';

export type PriorityLevel = 'Critical' | 'High' | 'Standard';

export interface ExamConfig {
  id: string;
  examName: string;
  examCategory: ExamCategory;
  subjectName: string;
  upcomingYear: number;
  examPattern: ExamPattern;
  analyzedYears: number[];
  questionCount: number;
  predictionCount: number;
  status: 'draft' | 'analyzed' | 'predicted' | 'archived';
}

export interface DetectedPaper {
  fileName: string;
  detectedYear: number;
  totalMarks: number;
  questionCount: number;
  patternNotes: string;
}

export interface SyllabusUnit {
  unitCode: string;
  unitTitle: string;
  topics: string[];
  isNewlyIntroduced: boolean;
  estimatedWeightage: number;
}

export interface TopicAnalytic {
  topic: string;
  unitTitle: string;
  appearanceCount: number;
  yearsAppeared: number[];
  totalMarksHistorical: number;
  lastAskedYear: number;
  yearsSinceLastAsked: number;
  isNewSyllabusTopic: boolean;
  patternShiftNote: string;
  weightageShare: number;
}

export interface PatternTrend {
  year: number;
  dominantType: string;
  conceptualRatio: number;
  numericalRatio: number;
  totalMarks: number;
  observation: string;
}

export interface ExamAnalysisSummary {
  detectedPapers: DetectedPaper[];
  syllabusUnits: SyllabusUnit[];
  topicAnalytics: TopicAnalytic[];
  patternTrends: PatternTrend[];
  overallSummary: string;
}

export interface ExtractedQuestion {
  id: string;
  year: number;
  paperName: string;
  questionText: string;
  answerOutline: string;
  unitTitle: string;
  topic: string;
  subtopic: string;
  marks: number;
  questionType: string;
  similarityClusterId: string;
  isRepeatedConcept: boolean;
}

export interface ScoreBreakdown {
  frequencyScore: number;
  recencyCycleScore: number;
  weightageScore: number;
  patternFitScore: number;
}

export interface PredictedQuestion {
  id: string;
  category: ProbabilityCategory;
  predictedQuestion: string;
  subject: string;
  chapterUnit: string;
  syllabusTopic: string;
  expectedMarks: number;
  questionType: string;
  statisticalProbability: number;
  modelConfidence: number;
  scoreBreakdown: ScoreBreakdown;
  historicalEvidence: string;
  yearsAppeared: number[];
  reasonForPrediction: string;
  recommendedPriority: PriorityLevel;
  isOverdueTopic: boolean;
  isRepeatedConcept: boolean;
}

export interface StudyTask {
  id: string;
  dayNumber: number;
  phase: string;
  title: string;
  chapterUnit: string;
  focusTopics: string[];
  targetProbabilityTier: ProbabilityCategory | 'Revision';
  estimatedHours: number;
  practiceDeliverable: string;
  completed: boolean;
}

export interface SampleDocumentInput {
  role: 'pyq' | 'syllabus' | 'material';
  fileName: string;
  content: string;
}
