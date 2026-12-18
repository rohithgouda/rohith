import { useMemo, useState } from 'react';
import {
  CalendarCheck,
  CheckSquare,
  Clock,
  Loader2,
  Sparkles,
  Square,
} from 'lucide-react';
import type { ExamConfig, PredictedQuestion, StudyTask } from '../types.ts';

interface StudyPlanViewProps {
  activeExam: ExamConfig | null;
  predictions: PredictedQuestion[];
  studyTasks: StudyTask[];
  isGeneratingPlan: boolean;
  planError: string | null;
  onGeneratePlan: (daysAvailable: number, dailyHours: number) => Promise<void>;
  onToggleTask: (taskId: string, completed: boolean) => Promise<void>;
  onGoToPredictions: () => void;
}

export function StudyPlanView({
  activeExam,
  predictions,
  studyTasks,
  isGeneratingPlan,
  planError,
  onGeneratePlan,
  onToggleTask,
  onGoToPredictions,
}: StudyPlanViewProps) {
  const [daysAvailable, setDaysAvailable] = useState<number>(14);
  const [dailyHours, setDailyHours] = useState<number>(3);

  const completedCount = useMemo(
    () => studyTasks.filter((t) => t.completed).length,
    [studyTasks]
  );

  const totalHours = useMemo(
    () => studyTasks.reduce((acc, t) => acc + t.estimatedHours, 0),
    [studyTasks]
  );

  const completionPct =
    studyTasks.length > 0 ? Math.round((completedCount / studyTasks.length) * 100) : 0;

  if (predictions.length === 0) {
    return (
      <div className="bg-white border border-slate-200 rounded-xl p-12 text-center space-y-4">
        <h2 className="text-xl font-semibold text-slate-900">
          Generate Predictions Before Building Your Study Plan
        </h2>
        <p className="text-sm text-slate-600 max-w-lg mx-auto">
          Your personalized study roadmap schedules daily sessions in order of probability tier
          and chapter marks weightage.
        </p>
        <button
          type="button"
          onClick={onGoToPredictions}
          className="px-5 py-2.5 text-sm font-semibold text-white bg-blue-700 hover:bg-blue-800 rounded-lg transition-colors whitespace-nowrap shrink-0"
        >
          Go to Predictions
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">
            Personalized Study Plan & Revision Tracker
          </h1>
          <p className="text-sm text-slate-600 mt-1">
            {activeExam?.examName} · {activeExam?.subjectName} · Prioritized by Very High,
            High, and Moderate probability tiers
          </p>
        </div>

        {/* Schedule Generator Controls */}
        <div className="flex flex-wrap items-end gap-3 bg-white border border-slate-200 rounded-xl p-3">
          <div>
            <label
              htmlFor="days-available"
              className="block text-[11px] font-medium text-slate-600 mb-1"
            >
              Days Remaining
            </label>
            <input
              id="days-available"
              type="number"
              min={3}
              max={60}
              value={daysAvailable}
              onChange={(e) => setDaysAvailable(Number(e.target.value) || 14)}
              className="w-24 px-2.5 py-1.5 text-xs font-mono tabular-nums border border-slate-300 rounded-lg"
            />
          </div>
          <div>
            <label
              htmlFor="daily-hours"
              className="block text-[11px] font-medium text-slate-600 mb-1"
            >
              Hours / Day
            </label>
            <input
              id="daily-hours"
              type="number"
              min={1}
              max={12}
              step={0.5}
              value={dailyHours}
              onChange={(e) => setDailyHours(Number(e.target.value) || 3)}
              className="w-24 px-2.5 py-1.5 text-xs font-mono tabular-nums border border-slate-300 rounded-lg"
            />
          </div>
          <button
            type="button"
            onClick={() => onGeneratePlan(daysAvailable, dailyHours)}
            disabled={isGeneratingPlan}
            className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-white bg-blue-700 hover:bg-blue-800 disabled:bg-blue-400 rounded-lg transition-colors whitespace-nowrap shrink-0"
          >
            {isGeneratingPlan ? (
              <>
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
                Building Roadmap...
              </>
            ) : (
              <>
                <Sparkles className="w-3.5 h-3.5" />
                {studyTasks.length > 0 ? 'Regenerate Plan' : 'Generate Study Plan'}
              </>
            )}
          </button>
        </div>
      </div>

      {planError && (
        <div className="p-3.5 bg-rose-50 border border-rose-200 rounded-lg text-xs text-rose-800">
          {planError}
        </div>
      )}

      {studyTasks.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-xl p-10 text-center space-y-3">
          <CalendarCheck className="w-7 h-7 text-blue-700 mx-auto" />
          <div className="text-base font-semibold text-slate-900">
            Configure your timeline above and generate your study plan
          </div>
          <p className="text-xs text-slate-500 max-w-md mx-auto">
            Gemini will allocate daily preparation deliverables targeting your{' '}
            {predictions.length} predicted questions and high-weightage syllabus chapters.
          </p>
        </div>
      ) : (
        <>
          {/* Progress Summary Row */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="bg-white border border-slate-200 rounded-xl p-4 space-y-1">
              <div className="text-xs text-slate-500">Roadmap Completion</div>
              <div className="text-2xl font-bold font-mono tabular-nums text-slate-900">
                {completionPct}%
              </div>
              <div className="w-full h-1.5 bg-slate-100 rounded-sm overflow-hidden mt-2">
                <div
                  className="h-full bg-emerald-600 transition-all"
                  style={{ width: `${completionPct}%` }}
                />
              </div>
            </div>

            <div className="bg-white border border-slate-200 rounded-xl p-4 space-y-1">
              <div className="text-xs text-slate-500">Tasks Completed</div>
              <div className="text-2xl font-bold font-mono tabular-nums text-slate-900">
                {completedCount} / {studyTasks.length}
              </div>
              <div className="text-xs text-slate-500">Daily actionable milestones</div>
            </div>

            <div className="bg-white border border-slate-200 rounded-xl p-4 space-y-1">
              <div className="text-xs text-slate-500">Scheduled Focus Effort</div>
              <div className="text-2xl font-bold font-mono tabular-nums text-slate-900">
                {totalHours.toFixed(1)} hrs
              </div>
              <div className="text-xs text-slate-500">
                Across {daysAvailable} planned days
              </div>
            </div>
          </div>

          {/* Task List */}
          <section className="bg-white border border-slate-200 rounded-xl divide-y divide-slate-200">
            {studyTasks.map((task) => (
              <div
                key={task.id}
                className={`p-4 flex items-start gap-4 transition-colors ${
                  task.completed ? 'bg-slate-50/80' : 'bg-white hover:bg-slate-50/50'
                }`}
              >
                <button
                  type="button"
                  onClick={() => onToggleTask(task.id, !task.completed)}
                  className="mt-0.5 text-blue-700 hover:text-blue-900 shrink-0"
                  aria-label={task.completed ? 'Mark incomplete' : 'Mark complete'}
                >
                  {task.completed ? (
                    <CheckSquare className="w-5 h-5 text-emerald-600" />
                  ) : (
                    <Square className="w-5 h-5 text-slate-400" />
                  )}
                </button>

                <div className="min-w-0 flex-1 space-y-1.5">
                  <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-slate-500">
                    <span className="font-mono tabular-nums font-semibold text-slate-900">
                      Day {task.dayNumber}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span>{task.phase}</span>
                    <span aria-hidden="true">·</span>
                    <span className="font-medium text-blue-700">
                      {task.targetProbabilityTier}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span className="inline-flex items-center gap-1 font-mono tabular-nums">
                      <Clock className="w-3 h-3" />
                      {task.estimatedHours}h
                    </span>
                  </div>

                  <div
                    className={`text-sm font-semibold ${
                      task.completed ? 'line-through text-slate-400' : 'text-slate-900'
                    }`}
                  >
                    {task.title}
                  </div>

                  <p className="text-xs text-slate-600 leading-relaxed">
                    <span className="font-medium text-slate-700">Deliverable: </span>
                    {task.practiceDeliverable}
                  </p>

                  {task.focusTopics.length > 0 && (
                    <div className="text-xs text-slate-500">
                      Focus: {task.focusTopics.join(' · ')}
                    </div>
                  )}
                </div>
              </div>
            ))}
          </section>
        </>
      )}
    </div>
  );
}
