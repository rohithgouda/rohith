import { useEffect, useState } from 'react';
import { onAuthStateChanged, type User } from 'firebase/auth';
import { LogIn, LogOut } from 'lucide-react';
import { auth, signInWithGoogle, signOutUser } from './firebase.ts';
import {
  deleteExamWorkspace,
  listUserExams,
  loadExamWorkspaceData,
  saveExamAnalysisToFirestore,
  savePredictionsToFirestore,
  saveStudyPlanToFirestore,
  toggleStudyTaskCompleted,
  upsertUserProfile,
} from './services/firestoreService.ts';
import { ErrorBoundary } from './components/ErrorBoundary.tsx';
import { OverviewView } from './components/OverviewView.tsx';
import { ExamSetupView } from './components/ExamSetupView.tsx';
import { QuestionBankView } from './components/QuestionBankView.tsx';
import { PredictionsView } from './components/PredictionsView.tsx';
import { StudyPlanView } from './components/StudyPlanView.tsx';
import type {
  ExamAnalysisSummary,
  ExamCategory,
  ExamConfig,
  ExamPattern,
  ExtractedQuestion,
  PredictedQuestion,
  SampleDocumentInput,
  StudyTask,
} from './types.ts';

type NavTab = 'overview' | 'setup' | 'bank' | 'predictions' | 'study';

function AppShell() {
  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);

  const [activeTab, setActiveTab] = useState<NavTab>('overview');
  const [savedExams, setSavedExams] = useState<ExamConfig[]>([]);
  const [activeExam, setActiveExam] = useState<ExamConfig | null>(null);
  const [summary, setSummary] = useState<ExamAnalysisSummary | null>(null);
  const [questions, setQuestions] = useState<ExtractedQuestion[]>([]);
  const [predictions, setPredictions] = useState<PredictedQuestion[]>([]);
  const [studyTasks, setStudyTasks] = useState<StudyTask[]>([]);

  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [analysisError, setAnalysisError] = useState<string | null>(null);
  const [isPredicting, setIsPredicting] = useState(false);
  const [predictionError, setPredictionError] = useState<string | null>(null);
  const [isGeneratingPlan, setIsGeneratingPlan] = useState(false);
  const [planError, setPlanError] = useState<string | null>(null);
  const [authNotice, setAuthNotice] = useState<string | null>(null);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (nextUser) => {
      setUser(nextUser);
      setAuthReady(true);

      if (nextUser) {
        try {
          await upsertUserProfile(nextUser);
          const exams = await listUserExams(nextUser.uid);
          setSavedExams(exams);
          if (exams.length > 0 && !activeExam) {
            const first = exams[0];
            setActiveExam(first);
            const data = await loadExamWorkspaceData(nextUser.uid, first.id);
            setSummary(data.summary);
            setQuestions(data.questions);
            setPredictions(data.predictions);
            setStudyTasks(data.studyTasks);
          }
        } catch (err) {
          console.error('Failed loading user workspaces:', err);
        }
      } else {
        setSavedExams([]);
      }
    });
    return unsubscribe;
  }, []);

  const handleSignIn = async () => {
    setAuthNotice(null);
    try {
      await signInWithGoogle();
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      setAuthNotice(`Sign-in was not completed: ${msg}`);
    }
  };

  const handleSignOut = async () => {
    await signOutUser();
    setSavedExams([]);
  };

  const handleSelectExam = async (examId: string) => {
    if (!user) return;
    const found = savedExams.find((e) => e.id === examId);
    if (!found) return;
    setActiveExam(found);
    const data = await loadExamWorkspaceData(user.uid, examId);
    setSummary(data.summary);
    setQuestions(data.questions);
    setPredictions(data.predictions);
    setStudyTasks(data.studyTasks);
    setActiveTab('overview');
  };

  const handleDeleteExam = async (examId: string) => {
    if (!user) return;
    await deleteExamWorkspace(user.uid, examId);
    const remaining = savedExams.filter((e) => e.id !== examId);
    setSavedExams(remaining);
    if (activeExam?.id === examId) {
      setActiveExam(null);
      setSummary(null);
      setQuestions([]);
      setPredictions([]);
      setStudyTasks([]);
    }
  };

  const handleRunAnalysis = async (payload: {
    examName: string;
    examCategory: ExamCategory;
    subjectName: string;
    upcomingYear: number;
    examPattern: ExamPattern;
    pyqFiles: File[];
    syllabusFiles: File[];
    studyMaterials: File[];
    sampleDocuments?: SampleDocumentInput[];
  }) => {
    setIsAnalyzing(true);
    setAnalysisError(null);

    try {
      const formData = new FormData();
      formData.append('examName', payload.examName);
      formData.append('examCategory', payload.examCategory);
      formData.append('subjectName', payload.subjectName);
      formData.append('upcomingYear', String(payload.upcomingYear));
      formData.append('examPattern', payload.examPattern);

      for (const f of payload.pyqFiles) formData.append('pyqFiles', f);
      for (const f of payload.syllabusFiles) formData.append('syllabusFiles', f);
      for (const f of payload.studyMaterials) formData.append('studyMaterials', f);
      if (payload.sampleDocuments) {
        formData.append('sampleDocuments', JSON.stringify(payload.sampleDocuments));
      }

      const res = await fetch('/api/analyze-documents', {
        method: 'POST',
        body: formData,
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Document analysis failed.');
      }

      const newExam: ExamConfig = {
        id: `exam_${Date.now()}`,
        examName: payload.examName,
        examCategory: payload.examCategory,
        subjectName: payload.subjectName,
        upcomingYear: payload.upcomingYear,
        examPattern: payload.examPattern,
        analyzedYears: data.analyzedYears || [],
        questionCount: (data.extractedQuestions || []).length,
        predictionCount: 0,
        status: 'analyzed',
      };

      setActiveExam(newExam);
      setSummary(data.summary);
      setQuestions(data.extractedQuestions || []);
      setPredictions([]);
      setStudyTasks([]);

      if (user) {
        await saveExamAnalysisToFirestore(
          user.uid,
          newExam,
          data.summary,
          data.extractedQuestions || []
        );
        const updatedList = await listUserExams(user.uid);
        setSavedExams(updatedList);
      }

      setActiveTab('bank');
    } catch (err) {
      setAnalysisError(err instanceof Error ? err.message : 'Failed to analyze documents.');
    } finally {
      setIsAnalyzing(false);
    }
  };

  const handleGeneratePredictions = async () => {
    if (!activeExam || !summary) return;
    setIsPredicting(true);
    setPredictionError(null);

    try {
      const res = await fetch('/api/predict-questions', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          examConfig: activeExam,
          summary,
          extractedQuestions: questions,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Prediction generation failed.');
      }

      const generated: PredictedQuestion[] = data.predictions || [];
      setPredictions(generated);

      const updatedExam: ExamConfig = {
        ...activeExam,
        predictionCount: generated.length,
        status: 'predicted',
      };
      setActiveExam(updatedExam);

      if (user) {
        await savePredictionsToFirestore(user.uid, updatedExam, generated);
        const updatedList = await listUserExams(user.uid);
        setSavedExams(updatedList);
      }

      setActiveTab('predictions');
    } catch (err) {
      setPredictionError(
        err instanceof Error ? err.message : 'Failed to generate predictions.'
      );
    } finally {
      setIsPredicting(false);
    }
  };

  const handleGenerateStudyPlan = async (daysAvailable: number, dailyHours: number) => {
    if (!activeExam || predictions.length === 0) return;
    setIsGeneratingPlan(true);
    setPlanError(null);

    try {
      const res = await fetch('/api/generate-study-plan', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          examConfig: activeExam,
          predictions,
          daysAvailable,
          dailyHours,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Study plan generation failed.');
      }

      const tasks: StudyTask[] = data.tasks || [];
      setStudyTasks(tasks);

      if (user) {
        await saveStudyPlanToFirestore(user.uid, activeExam.id, tasks);
      }
    } catch (err) {
      setPlanError(err instanceof Error ? err.message : 'Failed to generate study plan.');
    } finally {
      setIsGeneratingPlan(false);
    }
  };

  const handleToggleStudyTask = async (taskId: string, completed: boolean) => {
    setStudyTasks((prev) =>
      prev.map((t) => (t.id === taskId ? { ...t, completed } : t))
    );
    if (user && activeExam) {
      await toggleStudyTaskCompleted(user.uid, activeExam.id, taskId, completed);
    }
  };

  const navItems: Array<{ id: NavTab; label: string }> = [
    { id: 'overview', label: 'Overview' },
    { id: 'setup', label: 'Exam Setup' },
    { id: 'bank', label: 'Question Bank' },
    { id: 'predictions', label: 'Predictions' },
    { id: 'study', label: 'Study Plan' },
  ];

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 text-slate-900">
      {/* Strict 3-Zone Top Bar Contract */}
      <header className="sticky top-0 z-30 bg-white border-b border-slate-200">
        <div className="max-w-[1280px] mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-8">
          {/* Zone 1: Single-line brand wordmark */}
          <button
            type="button"
            onClick={() => setActiveTab('overview')}
            className="text-lg font-bold tracking-tight text-slate-900 font-display whitespace-nowrap shrink-0"
          >
            ExamPredict AI
          </button>

          {/* Zone 2: 5 concise single-line navigation links */}
          <nav className="hidden md:flex items-center gap-6 text-sm font-medium">
            {navItems.map((item) => {
              const isActive = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setActiveTab(item.id)}
                  className={`py-5 border-b-2 transition-colors whitespace-nowrap shrink-0 ${
                    isActive
                      ? 'border-blue-700 text-slate-900 font-semibold'
                      : 'border-transparent text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </nav>

          {/* Zone 3: 1 primary action */}
          <div className="flex items-center gap-3 shrink-0">
            {!authReady ? (
              <span className="text-xs text-slate-400 whitespace-nowrap">Loading...</span>
            ) : user ? (
              <button
                type="button"
                onClick={handleSignOut}
                className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors whitespace-nowrap shrink-0"
              >
                <span className="max-w-[130px] truncate">
                  {user.displayName || user.email}
                </span>
                <LogOut className="w-3.5 h-3.5 shrink-0" />
              </button>
            ) : (
              <button
                type="button"
                onClick={handleSignIn}
                className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-white bg-blue-700 hover:bg-blue-800 rounded-lg transition-colors whitespace-nowrap shrink-0"
              >
                <LogIn className="w-3.5 h-3.5 shrink-0" />
                Sign in with Google
              </button>
            )}
          </div>
        </div>

        {/* Mobile navigation row */}
        <nav className="md:hidden flex items-center gap-4 px-4 pb-2.5 overflow-x-auto text-xs font-medium border-t border-slate-100">
          {navItems.map((item) => {
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveTab(item.id)}
                className={`pt-2 pb-1 border-b-2 whitespace-nowrap shrink-0 ${
                  isActive
                    ? 'border-blue-700 text-slate-900 font-semibold'
                    : 'border-transparent text-slate-600'
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </nav>
      </header>

      {authNotice && (
        <div className="max-w-[1280px] w-full mx-auto px-4 sm:px-6 pt-4">
          <div className="p-3 bg-amber-50 border border-amber-200 rounded-lg text-xs text-amber-900">
            {authNotice}
          </div>
        </div>
      )}

      <main className="flex-1 max-w-[1280px] w-full mx-auto px-4 sm:px-6 py-8">
        {activeTab === 'overview' && (
          <OverviewView
            activeExam={activeExam}
            savedExams={savedExams}
            summary={summary}
            questions={questions}
            predictions={predictions}
            studyTasks={studyTasks}
            isSignedIn={Boolean(user)}
            onSelectExam={handleSelectExam}
            onDeleteExam={handleDeleteExam}
            onStartNewExam={() => setActiveTab('setup')}
            onNavigate={setActiveTab}
          />
        )}

        {activeTab === 'setup' && (
          <ExamSetupView
            isAnalyzing={isAnalyzing}
            analysisError={analysisError}
            onRunAnalysis={handleRunAnalysis}
          />
        )}

        {activeTab === 'bank' && (
          <QuestionBankView
            activeExam={activeExam}
            summary={summary}
            questions={questions}
            isPredicting={isPredicting}
            onGeneratePredictions={handleGeneratePredictions}
            onGoToSetup={() => setActiveTab('setup')}
          />
        )}

        {activeTab === 'predictions' && (
          <PredictionsView
            activeExam={activeExam}
            predictions={predictions}
            isPredicting={isPredicting}
            predictionError={predictionError}
            hasAnalysis={Boolean(summary && questions.length > 0)}
            onGeneratePredictions={handleGeneratePredictions}
            onBuildStudyPlan={() => setActiveTab('study')}
            onGoToSetup={() => setActiveTab('setup')}
          />
        )}

        {activeTab === 'study' && (
          <StudyPlanView
            activeExam={activeExam}
            predictions={predictions}
            studyTasks={studyTasks}
            isGeneratingPlan={isGeneratingPlan}
            planError={planError}
            onGeneratePlan={handleGenerateStudyPlan}
            onToggleTask={handleToggleStudyTask}
            onGoToPredictions={() => setActiveTab('predictions')}
          />
        )}
      </main>

      <footer className="border-t border-slate-200 bg-white py-5">
        <div className="max-w-[1280px] mx-auto px-4 sm:px-6 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-slate-500">
          <span>
            ExamPredict AI – Smart Exam Preparation &amp; Question Predictor
          </span>
          <span>
            AI predictions are statistical and syllabus-based study estimates, not guaranteed
            exam questions.
          </span>
        </div>
      </footer>
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <AppShell />
    </ErrorBoundary>
  );
}
