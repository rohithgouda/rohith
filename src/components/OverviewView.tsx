import {
  ArrowRight,
  BookOpen,
  CalendarCheck,
  FileSearch,
  Layers,
  Plus,
  Sparkles,
  Trash2,
} from 'lucide-react';
import type {
  ExamAnalysisSummary,
  ExamConfig,
  ExtractedQuestion,
  PredictedQuestion,
  StudyTask,
} from '../types.ts';

interface OverviewViewProps {
  activeExam: ExamConfig | null;
  savedExams: ExamConfig[];
  summary: ExamAnalysisSummary | null;
  questions: ExtractedQuestion[];
  predictions: PredictedQuestion[];
  studyTasks: StudyTask[];
  isSignedIn: boolean;
  onSelectExam: (examId: string) => void;
  onDeleteExam: (examId: string) => void;
  onStartNewExam: () => void;
  onNavigate: (tab: 'overview' | 'setup' | 'bank' | 'predictions' | 'study') => void;
}

export function OverviewView({
  activeExam,
  savedExams,
  summary,
  questions,
  predictions,
  studyTasks,
  isSignedIn,
  onSelectExam,
  onDeleteExam,
  onStartNewExam,
  onNavigate,
}: OverviewViewProps) {
  const completedTasks = studyTasks.filter((t) => t.completed).length;
  const readinessPct =
    studyTasks.length > 0 ? Math.round((completedTasks / studyTasks.length) * 100) : 0;

  const veryHighCount = predictions.filter(
    (p) => p.category === 'Very High Probability'
  ).length;
  const highCount = predictions.filter((p) => p.category === 'High Probability').length;
  const moderateCount = predictions.filter(
    (p) => p.category === 'Moderate Probability'
  ).length;

  return (
    <div className="space-y-8">
      {/* Editorial Hero Split */}
      <section className="bg-white border border-slate-200 rounded-xl p-6 lg:p-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch">
          <div className="lg:col-span-7 flex flex-col justify-between space-y-6">
            <div className="space-y-3">
              <p className="text-xs font-medium text-blue-700 tracking-wide">
                Study Smart. Predict Better. Score Higher.
              </p>
              <h1 className="text-3xl lg:text-4xl font-bold text-slate-900 tracking-tight text-balance">
                Evidence-driven question prediction from previous papers and official syllabi
              </h1>
              <p className="text-base text-slate-600 leading-relaxed max-w-2xl">
                Upload multi-year question papers and official syllabus PDFs to map topic
                frequency, detect overdue high-weightage concepts, and generate a transparent,
                prioritized study roadmap.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={onStartNewExam}
                className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold text-white bg-blue-700 hover:bg-blue-800 rounded-lg transition-colors whitespace-nowrap shrink-0"
              >
                <Plus className="w-4 h-4" />
                Configure New Exam
              </button>
              {predictions.length > 0 ? (
                <button
                  type="button"
                  onClick={() => onNavigate('predictions')}
                  className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors whitespace-nowrap shrink-0"
                >
                  Open Predictions
                  <ArrowRight className="w-4 h-4" />
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => onNavigate('setup')}
                  className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors whitespace-nowrap shrink-0"
                >
                  Try Sample Exam Pack
                  <ArrowRight className="w-4 h-4" />
                </button>
              )}
            </div>
          </div>

          <div className="lg:col-span-5 bg-slate-50 border border-slate-200 rounded-lg p-5 flex flex-col justify-between space-y-4">
            <div className="flex items-center justify-between border-b border-slate-200 pb-3">
              <span className="text-sm font-semibold text-slate-900 font-display">
                Active Workspace
              </span>
              <span className="text-xs font-mono text-slate-500">
                {activeExam ? `${activeExam.upcomingYear} Target` : 'Not configured'}
              </span>
            </div>

            {activeExam ? (
              <div className="space-y-3">
                <div>
                  <div className="text-base font-semibold text-slate-900">
                    {activeExam.examName}
                  </div>
                  <div className="text-xs text-slate-500 mt-1 flex flex-wrap items-center gap-x-2 gap-y-1">
                    <span>{activeExam.subjectName}</span>
                    <span aria-hidden="true">·</span>
                    <span>{activeExam.examCategory}</span>
                    <span aria-hidden="true">·</span>
                    <span>{activeExam.examPattern}</span>
                  </div>
                </div>
                <div className="grid grid-cols-3 gap-3 pt-2 border-t border-slate-200 text-xs">
                  <div>
                    <div className="text-slate-500">PYQ Years</div>
                    <div className="font-mono tabular-nums font-semibold text-slate-900 mt-0.5">
                      {activeExam.analyzedYears.length > 0
                        ? activeExam.analyzedYears.join(', ')
                        : 'Pending'}
                    </div>
                  </div>
                  <div>
                    <div className="text-slate-500">Extracted</div>
                    <div className="font-mono tabular-nums font-semibold text-slate-900 mt-0.5">
                      {questions.length} Qs
                    </div>
                  </div>
                  <div>
                    <div className="text-slate-500">Predicted</div>
                    <div className="font-mono tabular-nums font-semibold text-slate-900 mt-0.5">
                      {predictions.length} Qs
                    </div>
                  </div>
                </div>
              </div>
            ) : (
              <p className="text-sm text-slate-500 leading-relaxed">
                No exam workspace selected yet. Set up an exam and upload your previous-year
                papers or load a sample exam pack to begin.
              </p>
            )}

            <p className="text-xs text-slate-500 border-t border-slate-200 pt-3">
              Note: Predictions are AI-generated statistical and syllabus estimates — not
              guaranteed or leaked examination questions.
            </p>
          </div>
        </div>

        {/* Full-Width 4-Column KPI Row Below Split */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mt-8 pt-6 border-t border-slate-200">
          <div className="space-y-1">
            <div className="text-xs text-slate-500 flex items-center gap-1.5">
              <FileSearch className="w-3.5 h-3.5 text-slate-400" />
              Papers Analyzed
            </div>
            <div className="text-2xl font-bold font-mono tabular-nums text-slate-900">
              {summary?.detectedPapers.length ?? 0}
            </div>
            <div className="text-xs text-slate-500">
              {summary?.syllabusUnits.length ?? 0} syllabus units mapped
            </div>
          </div>

          <div className="space-y-1">
            <div className="text-xs text-slate-500 flex items-center gap-1.5">
              <Layers className="w-3.5 h-3.5 text-slate-400" />
              Structured Question Bank
            </div>
            <div className="text-2xl font-bold font-mono tabular-nums text-slate-900">
              {questions.length}
            </div>
            <div className="text-xs text-slate-500">
              {questions.filter((q) => q.isRepeatedConcept).length} repeated concept matches
            </div>
          </div>

          <div className="space-y-1">
            <div className="text-xs text-slate-500 flex items-center gap-1.5">
              <Sparkles className="w-3.5 h-3.5 text-slate-400" />
              Predicted Questions
            </div>
            <div className="text-2xl font-bold font-mono tabular-nums text-slate-900">
              {predictions.length}
            </div>
            <div className="text-xs text-slate-500 font-mono tabular-nums">
              {veryHighCount} Very High · {highCount} High · {moderateCount} Mod
            </div>
          </div>

          <div className="space-y-1">
            <div className="text-xs text-slate-500 flex items-center gap-1.5">
              <CalendarCheck className="w-3.5 h-3.5 text-slate-400" />
              Study Plan Readiness
            </div>
            <div className="text-2xl font-bold font-mono tabular-nums text-slate-900">
              {readinessPct}%
            </div>
            <div className="text-xs text-slate-500 font-mono tabular-nums">
              {completedTasks} / {studyTasks.length} tasks completed
            </div>
          </div>
        </div>
      </section>

      {/* Pipeline & Syllabus Weightage Split */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Syllabus Weightage Visualization */}
        <section className="lg:col-span-7 bg-white border border-slate-200 rounded-xl p-6 space-y-5">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-lg font-semibold text-slate-900">
                Syllabus Unit Weightage & Coverage
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Estimated weightage across official chapters and newly added syllabus sections
              </p>
            </div>
            {summary && (
              <button
                type="button"
                onClick={() => onNavigate('bank')}
                className="text-xs font-medium text-blue-700 hover:underline whitespace-nowrap shrink-0"
              >
                Inspect Question Bank
              </button>
            )}
          </div>

          {summary && summary.syllabusUnits.length > 0 ? (
            <div className="space-y-4">
              {summary.syllabusUnits.map((unit, idx) => (
                <div key={`${unit.unitCode}_${idx}`} className="space-y-1.5">
                  <div className="flex items-center justify-between text-sm gap-4">
                    <div className="font-medium text-slate-800 truncate">
                      {unit.unitCode ? `${unit.unitCode}: ` : ''}
                      {unit.unitTitle}
                      {unit.isNewlyIntroduced && (
                        <span className="ml-2 text-xs font-medium text-blue-700">
                          · Newly Introduced
                        </span>
                      )}
                    </div>
                    <span className="font-mono tabular-nums text-xs font-semibold text-slate-700 shrink-0">
                      {unit.estimatedWeightage}%
                    </span>
                  </div>
                  <div className="w-full h-2 bg-slate-100 rounded-sm overflow-hidden">
                    <div
                      className={`h-full rounded-sm ${
                        unit.isNewlyIntroduced ? 'bg-amber-500' : 'bg-blue-700'
                      }`}
                      style={{ width: `${Math.min(100, Math.max(4, unit.estimatedWeightage))}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="py-10 text-center space-y-3 border border-dashed border-slate-200 rounded-lg">
              <BookOpen className="w-6 h-6 text-slate-400 mx-auto" />
              <div className="text-sm font-medium text-slate-700">
                No syllabus analysis loaded yet
              </div>
              <p className="text-xs text-slate-500 max-w-sm mx-auto">
                Upload your official syllabus and previous-year papers in Exam Setup to map
                chapter weightage automatically.
              </p>
              <button
                type="button"
                onClick={() => onNavigate('setup')}
                className="px-4 py-2 text-xs font-semibold text-white bg-blue-700 hover:bg-blue-800 rounded-lg transition-colors whitespace-nowrap shrink-0"
              >
                Go to Exam Setup
              </button>
            </div>
          )}
        </section>

        {/* Saved Workspaces / Workflow Steps */}
        <section className="lg:col-span-5 bg-white border border-slate-200 rounded-xl p-6 space-y-5">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-semibold text-slate-900">Saved Exam Workspaces</h2>
            <span className="text-xs text-slate-500">
              {isSignedIn ? 'Cloud Synced' : 'Session Only'}
            </span>
          </div>

          {!isSignedIn && (
            <p className="text-xs text-slate-600 bg-slate-50 border border-slate-200 rounded-lg p-3 leading-relaxed">
              Sign in with Google from the top bar to save and reload multiple exam workspaces,
              question banks, predictions, and study progress across sessions.
            </p>
          )}

          {savedExams.length > 0 ? (
            <div className="divide-y divide-slate-200 border border-slate-200 rounded-lg">
              {savedExams.map((exam) => {
                const isActive = activeExam?.id === exam.id;
                return (
                  <div
                    key={exam.id}
                    className={`p-3.5 flex items-center justify-between gap-3 ${
                      isActive ? 'bg-blue-50/50' : 'bg-white hover:bg-slate-50'
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => onSelectExam(exam.id)}
                      className="text-left min-w-0 flex-1"
                    >
                      <div className="text-sm font-semibold text-slate-900 truncate">
                        {exam.examName}
                      </div>
                      <div className="text-xs text-slate-500 mt-0.5 truncate">
                        {exam.subjectName} · {exam.upcomingYear} · {exam.questionCount} Qs ·{' '}
                        {exam.predictionCount} Predictions
                      </div>
                    </button>
                    <button
                      type="button"
                      onClick={() => onDeleteExam(exam.id)}
                      title="Delete workspace"
                      className="p-2 text-slate-400 hover:text-rose-600 rounded-md transition-colors shrink-0"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="space-y-3 text-sm text-slate-600">
              <div className="p-3.5 border border-slate-200 rounded-lg">
                <div className="font-semibold text-slate-900">01. Upload Papers & Syllabus</div>
                <p className="text-xs text-slate-500 mt-1">
                  Add multiple PDF previous-year papers, official syllabus, and notes.
                </p>
              </div>
              <div className="p-3.5 border border-slate-200 rounded-lg">
                <div className="font-semibold text-slate-900">02. Extract & Map Topics</div>
                <p className="text-xs text-slate-500 mt-1">
                  Gemini structures questions, repetition clusters, and year-over-year shifts.
                </p>
              </div>
              <div className="p-3.5 border border-slate-200 rounded-lg">
                <div className="font-semibold text-slate-900">03. Predict & Plan Revision</div>
                <p className="text-xs text-slate-500 mt-1">
                  Inspect transparent probability scores and build a daily study roadmap.
                </p>
              </div>
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
