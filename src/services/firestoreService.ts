import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import type { User } from 'firebase/auth';
import { db, handleFirestoreError, OperationType } from '../firebase.ts';
import type {
  ExamAnalysisSummary,
  ExamConfig,
  ExtractedQuestion,
  PredictedQuestion,
  StudyTask,
} from '../types.ts';

function safeId(raw: string, prefix: string): string {
  const cleaned = raw.replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 100);
  return cleaned || `${prefix}_${Date.now()}`;
}

export async function upsertUserProfile(user: User): Promise<void> {
  const path = `users/${user.uid}`;
  try {
    const ref = doc(db, 'users', user.uid);
    const snap = await getDoc(ref);
    const displayName = (user.displayName || user.email?.split('@')[0] || 'Student').slice(0, 120);
    const email = (user.email || 'user@example.com').slice(0, 200);

    if (!snap.exists()) {
      await setDoc(ref, {
        uid: user.uid,
        displayName,
        email,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } else {
      await updateDoc(ref, {
        displayName,
        email,
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function listUserExams(uid: string): Promise<ExamConfig[]> {
  const path = `users/${uid}/exams`;
  try {
    const q = query(
      collection(db, 'users', uid, 'exams'),
      where('ownerId', '==', uid),
      orderBy('updatedAt', 'desc'),
      limit(25)
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => {
      const data = d.data();
      return {
        id: d.id,
        examName: String(data.examName || ''),
        examCategory: data.examCategory || 'Competitive Exam',
        subjectName: String(data.subjectName || ''),
        upcomingYear: Number(data.upcomingYear) || 2027,
        examPattern: data.examPattern || 'Mixed Pattern',
        analyzedYears: Array.isArray(data.analyzedYears) ? data.analyzedYears : [],
        questionCount: Number(data.questionCount) || 0,
        predictionCount: Number(data.predictionCount) || 0,
        status: data.status || 'draft',
      } as ExamConfig;
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function loadExamWorkspaceData(
  uid: string,
  examId: string
): Promise<{
  summary: ExamAnalysisSummary | null;
  questions: ExtractedQuestion[];
  predictions: PredictedQuestion[];
  studyTasks: StudyTask[];
}> {
  const basePath = `users/${uid}/exams/${examId}`;
  try {
    const summarySnap = await getDoc(doc(db, 'users', uid, 'exams', examId, 'summaries', 'primary'));
    let summary: ExamAnalysisSummary | null = null;
    if (summarySnap.exists()) {
      const s = summarySnap.data();
      summary = {
        detectedPapers: s.detectedPapers || [],
        syllabusUnits: s.syllabusUnits || [],
        topicAnalytics: s.topicAnalytics || [],
        patternTrends: s.patternTrends || [],
        overallSummary: String(s.overallSummary || ''),
      };
    }

    const qSnap = await getDocs(
      query(
        collection(db, 'users', uid, 'exams', examId, 'questions'),
        where('ownerId', '==', uid),
        limit(120)
      )
    );
    const questions: ExtractedQuestion[] = qSnap.docs.map((d) => {
      const data = d.data();
      return {
        id: d.id,
        year: Number(data.year),
        paperName: String(data.paperName || ''),
        questionText: String(data.questionText || ''),
        answerOutline: String(data.answerOutline || ''),
        unitTitle: String(data.unitTitle || ''),
        topic: String(data.topic || ''),
        subtopic: String(data.subtopic || ''),
        marks: Number(data.marks) || 0,
        questionType: String(data.questionType || ''),
        similarityClusterId: String(data.similarityClusterId || ''),
        isRepeatedConcept: Boolean(data.isRepeatedConcept),
      };
    });

    const pSnap = await getDocs(
      query(
        collection(db, 'users', uid, 'exams', examId, 'predictions'),
        where('ownerId', '==', uid),
        limit(40)
      )
    );
    const predictions: PredictedQuestion[] = pSnap.docs
      .map((d) => {
        const data = d.data();
        return {
          id: d.id,
          category: data.category,
          predictedQuestion: String(data.predictedQuestion || ''),
          subject: String(data.subject || ''),
          chapterUnit: String(data.chapterUnit || ''),
          syllabusTopic: String(data.syllabusTopic || ''),
          expectedMarks: Number(data.expectedMarks) || 0,
          questionType: String(data.questionType || ''),
          statisticalProbability: Number(data.statisticalProbability) || 0,
          modelConfidence: Number(data.modelConfidence) || 0,
          scoreBreakdown: data.scoreBreakdown,
          historicalEvidence: String(data.historicalEvidence || ''),
          yearsAppeared: Array.isArray(data.yearsAppeared) ? data.yearsAppeared : [],
          reasonForPrediction: String(data.reasonForPrediction || ''),
          recommendedPriority: data.recommendedPriority,
          isOverdueTopic: Boolean(data.isOverdueTopic),
          isRepeatedConcept: Boolean(data.isRepeatedConcept),
        } as PredictedQuestion;
      })
      .sort((a, b) => b.statisticalProbability - a.statisticalProbability);

    const tSnap = await getDocs(
      query(
        collection(db, 'users', uid, 'exams', examId, 'studyTasks'),
        where('ownerId', '==', uid),
        limit(60)
      )
    );
    const studyTasks: StudyTask[] = tSnap.docs
      .map((d) => {
        const data = d.data();
        return {
          id: d.id,
          dayNumber: Number(data.dayNumber) || 1,
          phase: String(data.phase || ''),
          title: String(data.title || ''),
          chapterUnit: String(data.chapterUnit || ''),
          focusTopics: Array.isArray(data.focusTopics) ? data.focusTopics : [],
          targetProbabilityTier: data.targetProbabilityTier,
          estimatedHours: Number(data.estimatedHours) || 1,
          practiceDeliverable: String(data.practiceDeliverable || ''),
          completed: Boolean(data.completed),
        } as StudyTask;
      })
      .sort((a, b) => a.dayNumber - b.dayNumber);

    return { summary, questions, predictions, studyTasks };
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, basePath);
  }
}

export async function saveExamAnalysisToFirestore(
  uid: string,
  examConfig: ExamConfig,
  summary: ExamAnalysisSummary,
  questions: ExtractedQuestion[]
): Promise<void> {
  const examId = safeId(examConfig.id, 'exam');
  const examDocPath = `users/${uid}/exams/${examId}`;

  try {
    const examRef = doc(db, 'users', uid, 'exams', examId);
    const existingExam = await getDoc(examRef);

    const boundedYears = examConfig.analyzedYears.slice(0, 30).map((y) => Math.round(y));

    if (!existingExam.exists()) {
      await setDoc(examRef, {
        ownerId: uid,
        examName: examConfig.examName.slice(0, 140),
        examCategory: examConfig.examCategory,
        subjectName: examConfig.subjectName.slice(0, 140),
        upcomingYear: Math.round(examConfig.upcomingYear),
        examPattern: examConfig.examPattern,
        analyzedYears: boundedYears,
        questionCount: questions.length,
        predictionCount: 0,
        status: 'analyzed',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } else {
      await updateDoc(examRef, {
        analyzedYears: boundedYears,
        questionCount: questions.length,
        predictionCount: 0,
        status: 'analyzed',
        updatedAt: serverTimestamp(),
      });
    }

    // Clear previous questions if re-analyzing
    const oldQuestions = await getDocs(
      query(
        collection(db, 'users', uid, 'exams', examId, 'questions'),
        where('ownerId', '==', uid),
        limit(120)
      )
    );
    if (!oldQuestions.empty) {
      const delBatch = writeBatch(db);
      oldQuestions.docs.forEach((d) => delBatch.delete(d.ref));
      await delBatch.commit();
    }

    // Save summary document
    const summaryRef = doc(db, 'users', uid, 'exams', examId, 'summaries', 'primary');
    const existingSummary = await getDoc(summaryRef);
    const summaryPayload = {
      detectedPapers: summary.detectedPapers.slice(0, 40),
      syllabusUnits: summary.syllabusUnits.slice(0, 60),
      topicAnalytics: summary.topicAnalytics.slice(0, 120),
      patternTrends: summary.patternTrends.slice(0, 40),
      overallSummary: summary.overallSummary.slice(0, 3900),
    };

    if (!existingSummary.exists()) {
      await setDoc(summaryRef, {
        ownerId: uid,
        examId,
        ...summaryPayload,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } else {
      await updateDoc(summaryRef, {
        ...summaryPayload,
        updatedAt: serverTimestamp(),
      });
    }

    // Batch write questions (max 120, well within 500 batch limit)
    if (questions.length > 0) {
      const batch = writeBatch(db);
      for (const q of questions.slice(0, 120)) {
        const qId = safeId(q.id, 'q');
        const qRef = doc(db, 'users', uid, 'exams', examId, 'questions', qId);
        batch.set(qRef, {
          ownerId: uid,
          examId,
          year: Math.round(q.year),
          paperName: q.paperName.slice(0, 180) || 'Paper',
          questionText: q.questionText.slice(0, 2950) || 'Question',
          answerOutline: q.answerOutline.slice(0, 1950),
          unitTitle: q.unitTitle.slice(0, 195) || 'General Unit',
          topic: q.topic.slice(0, 195) || 'Core Topic',
          subtopic: q.subtopic.slice(0, 195),
          marks: Number(q.marks) || 0,
          questionType: q.questionType.slice(0, 75) || 'Mixed',
          similarityClusterId: safeId(q.similarityClusterId, 'cluster'),
          isRepeatedConcept: Boolean(q.isRepeatedConcept),
          createdAt: serverTimestamp(),
        });
      }
      await batch.commit();
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, examDocPath);
  }
}

export async function savePredictionsToFirestore(
  uid: string,
  examConfig: ExamConfig,
  predictions: PredictedQuestion[]
): Promise<void> {
  const examId = safeId(examConfig.id, 'exam');
  const predPath = `users/${uid}/exams/${examId}/predictions`;

  try {
    const existingPreds = await getDocs(
      query(
        collection(db, 'users', uid, 'exams', examId, 'predictions'),
        where('ownerId', '==', uid),
        limit(50)
      )
    );
    if (!existingPreds.empty) {
      const delBatch = writeBatch(db);
      existingPreds.docs.forEach((d) => delBatch.delete(d.ref));
      await delBatch.commit();
    }

    if (predictions.length > 0) {
      const batch = writeBatch(db);
      for (const p of predictions.slice(0, 40)) {
        const pId = safeId(p.id, 'pred');
        const pRef = doc(db, 'users', uid, 'exams', examId, 'predictions', pId);
        batch.set(pRef, {
          ownerId: uid,
          examId,
          category: p.category,
          predictedQuestion: p.predictedQuestion.slice(0, 2950),
          subject: p.subject.slice(0, 155),
          chapterUnit: p.chapterUnit.slice(0, 195),
          syllabusTopic: p.syllabusTopic.slice(0, 195),
          expectedMarks: Number(p.expectedMarks) || 1,
          questionType: p.questionType.slice(0, 75),
          statisticalProbability: Number(p.statisticalProbability) || 0,
          modelConfidence: Number(p.modelConfidence) || 0,
          scoreBreakdown: {
            frequencyScore: Number(p.scoreBreakdown.frequencyScore) || 0,
            recencyCycleScore: Number(p.scoreBreakdown.recencyCycleScore) || 0,
            weightageScore: Number(p.scoreBreakdown.weightageScore) || 0,
            patternFitScore: Number(p.scoreBreakdown.patternFitScore) || 0,
          },
          historicalEvidence: p.historicalEvidence.slice(0, 1450),
          yearsAppeared: p.yearsAppeared.slice(0, 30).map((y) => Math.round(y)),
          reasonForPrediction: p.reasonForPrediction.slice(0, 1950),
          recommendedPriority: p.recommendedPriority,
          isOverdueTopic: Boolean(p.isOverdueTopic),
          isRepeatedConcept: Boolean(p.isRepeatedConcept),
          createdAt: serverTimestamp(),
        });
      }
      await batch.commit();
    }

    await updateDoc(doc(db, 'users', uid, 'exams', examId), {
      analyzedYears: examConfig.analyzedYears.slice(0, 30),
      questionCount: examConfig.questionCount,
      predictionCount: predictions.length,
      status: 'predicted',
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, predPath);
  }
}

export async function saveStudyPlanToFirestore(
  uid: string,
  examIdRaw: string,
  tasks: StudyTask[]
): Promise<void> {
  const examId = safeId(examIdRaw, 'exam');
  const taskPath = `users/${uid}/exams/${examId}/studyTasks`;

  try {
    const existingTasks = await getDocs(
      query(
        collection(db, 'users', uid, 'exams', examId, 'studyTasks'),
        where('ownerId', '==', uid),
        limit(60)
      )
    );
    if (!existingTasks.empty) {
      const delBatch = writeBatch(db);
      existingTasks.docs.forEach((d) => delBatch.delete(d.ref));
      await delBatch.commit();
    }

    if (tasks.length > 0) {
      const batch = writeBatch(db);
      for (const t of tasks.slice(0, 40)) {
        const tId = safeId(t.id, 'task');
        const tRef = doc(db, 'users', uid, 'exams', examId, 'studyTasks', tId);
        batch.set(tRef, {
          ownerId: uid,
          examId,
          dayNumber: Math.max(1, Math.min(365, Math.round(t.dayNumber))),
          phase: t.phase.slice(0, 115) || 'Phase 1',
          title: t.title.slice(0, 195) || 'Study Task',
          chapterUnit: t.chapterUnit.slice(0, 195),
          focusTopics: t.focusTopics.slice(0, 18).map((ft) => ft.slice(0, 140)),
          targetProbabilityTier: t.targetProbabilityTier,
          estimatedHours: Math.max(0.5, Math.min(24, Number(t.estimatedHours) || 1)),
          practiceDeliverable: t.practiceDeliverable.slice(0, 780),
          completed: Boolean(t.completed),
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      }
      await batch.commit();
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, taskPath);
  }
}

export async function toggleStudyTaskCompleted(
  uid: string,
  examIdRaw: string,
  taskId: string,
  completed: boolean
): Promise<void> {
  const examId = safeId(examIdRaw, 'exam');
  const path = `users/${uid}/exams/${examId}/studyTasks/${taskId}`;
  try {
    await updateDoc(doc(db, 'users', uid, 'exams', examId, 'studyTasks', taskId), {
      completed,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteExamWorkspace(uid: string, examIdRaw: string): Promise<void> {
  const examId = safeId(examIdRaw, 'exam');
  const path = `users/${uid}/exams/${examId}`;
  try {
    const subcollections = ['questions', 'predictions', 'studyTasks', 'summaries'] as const;
    for (const sub of subcollections) {
      const snap = await getDocs(
        query(
          collection(db, 'users', uid, 'exams', examId, sub),
          where('ownerId', '==', uid),
          limit(120)
        )
      );
      if (!snap.empty) {
        const batch = writeBatch(db);
        snap.docs.forEach((d) => batch.delete(d.ref));
        await batch.commit();
      }
    }
    await deleteDoc(doc(db, 'users', uid, 'exams', examId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}
