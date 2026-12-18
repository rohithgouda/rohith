import { useMemo, useState } from 'react';
import {
  AlertTriangle,
  CalendarCheck,
  ChevronDown,
  ChevronUp,
  Download,
  Info,
  Loader2,
  Repeat,
  ShieldAlert,
  Sparkles,
} from 'lucide-react';
import type { ExamConfig, PredictedQuestion, ProbabilityCategory } from '../types.ts';

type PredictionMode = 'tiers' | 'overdue' | 'repeated' | 'blueprint';

interface PredictionsViewProps {
  activeExam: ExamConfig | null;
  predictions: PredictedQuestion[];
  isPredicting: boolean;
  predictionError: string | null;
  hasAnalysis: boolean;
  onGeneratePredictions: () => Promise<void>;
  onBuildStudyPlan: () => void;
  onGoToSetup: () => void;
}

const TIER_ORDER: ProbabilityCategory[] = [
  'Very High Probability',
  'High Probability',
  'Moderate Probability',
];

function getTierTextTone(category: ProbabilityCategory): string {
  switch (category) {
    case 'Very High Probability':
      return 'text-emerald-700';
    case 'High Probability':
      return 'text-amber-700';
    case 'Moderate Probability':
      return 'text-blue-700';
  }
}

export function PredictionsView({
  activeExam,
  predictions,
  isPredicting,
  predictionError,
  hasAnalysis,
  onGeneratePredictions,
  onBuildStudyPlan,
  onGoToSetup,
}: PredictionsViewProps) {
  const [mode, setMode] = useState<PredictionMode>('tiers');
  const [expandedFormulaId, setExpandedFormulaId] = useState<string | null>(null);

  const filteredByMode = useMemo(() => {
    if (mode === 'overdue') {
      return predictions.filter((p) => p.isOverdueTopic);
    }
    if (mode === 'repeated') {
      return predictions.filter((p) => p.isRepeatedConcept);
    }
    return predictions;
  }, [predictions, mode]);

  const totalBlueprintMarks = useMemo(
    () => predictions.reduce((acc, p) => acc + p.expectedMarks, 0),
    [predictions]
  );

  const handleExportCsv = () => {
    if (predictions.length === 0) return;
    const headers = [
      'Category',
      'Priority',
      'Statistical Probability (%)',
      'Model Confidence (%)',
      'Subject',
      'Unit',
      'Topic',
      'Expected Marks',
      'Question Type',
      'Years Appeared',
      'Predicted Question',
      'Reason for Prediction',
    ];
    const escape = (val: string | number) =>
      `"${String(val).replaceAll('"', '""')}"`;

    const rows = predictions.map((p) =>
      [
        p.category,
        p.recommendedPriority,
        p.statisticalProbability,
        p.modelConfidence,
        p.subject,
        p.chapterUnit,
        p.syllabusTopic,
        p.expectedMarks,
        p.questionType,
        p.yearsAppeared.join('; '),
        p.predictedQuestion,
        p.reasonForPrediction,
      ]
        .map(escape)
        .join(',')
    );

    const csv = [headers.map(escape).join(','), ...rows].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `${(activeExam?.subjectName || 'exampredict').replace(/\s+/g, '_')}_predictions.csv`;
    link.click();
    URL.revokeObjectURL(url);
  };

  if (!hasAnalysis) {
    return (
      <div className="bg-white border border-slate-200 rounded-xl p-12 text-center space-y-4">
        <h2 className="text-xl font-semibold text-slate-900">
          Document Analysis Required First
        </h2>
        <p className="text-sm text-slate-600 max-w-lg mx-auto">
          Upload your previous-year question papers and official syllabus in Exam Setup so the
          prediction engine has verified historical frequency and syllabus coverage data.
        </p>
        <button
          type="button"
          onClick={onGoToSetup}
          className="px-5 py-2.5 text-sm font-semibold text-white bg-blue-700 hover:bg-blue-800 rounded-lg transition-colors whitespace-nowrap shrink-0"
        >
          Go to Exam Setup
        </button>
      </div>
    );
  }

  if (predictions.length === 0) {
    return (
      <div className="bg-white border border-slate-200 rounded-xl p-12 text-center space-y-4">
        <h2 className="text-xl font-semibold text-slate-900">
          Ready to Predict Questions for {activeExam?.upcomingYear}
        </h2>
        <p className="text-sm text-slate-600 max-w-xl mx-auto">
          Run the explainable prediction engine on your extracted question bank to rank topics
          by statistical probability, model confidence, recency gaps, and syllabus alignment.
        </p>
        {predictionError && (
          <div className="max-w-lg mx-auto p-3 bg-rose-50 border border-rose-200 rounded-lg text-xs text-rose-800">
            {predictionError}
          </div>
        )}
        <button
          type="button"
          onClick={onGeneratePredictions}
          disabled={isPredicting}
          className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold text-white bg-blue-700 hover:bg-blue-800 disabled:bg-blue-400 rounded-lg transition-colors whitespace-nowrap shrink-0"
        >
          {isPredicting ? (
            <>
              <Loader2 className="w-4 h-4 animate-spin" />
              Calculating Probabilities...
            </>
          ) : (
            <>
              <Sparkles className="w-4 h-4" />
              Generate Question Predictions
            </>
          )}
        </button>
      </div>
    );
  }

  const renderPredictionCard = (p: PredictedQuestion) => {
    const isExpanded = expandedFormulaId === p.id;
    return (
      <article
        key={p.id}
        className="bg-white border border-slate-200 rounded-xl p-5 space-y-4"
      >
        {/* Top Row: Clean unboxed metadata + separated Probability vs Confidence */}
        <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-4">
          <div className="space-y-1.5 min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-slate-500">
              <span className={`font-semibold ${getTierTextTone(p.category)}`}>
                {p.category}
              </span>
              <span aria-hidden="true">·</span>
              <span className="font-medium text-slate-800">{p.chapterUnit}</span>
              <span aria-hidden="true">·</span>
              <span>{p.syllabusTopic}</span>
              <span aria-hidden="true">·</span>
              <span className="font-mono tabular-nums">{p.expectedMarks} Marks</span>
              <span aria-hidden="true">·</span>
              <span>{p.questionType}</span>
              <span aria-hidden="true">·</span>
              <span className="font-medium text-slate-700">
                Priority: {p.recommendedPriority}
              </span>
            </div>

            <h3 className="text-base font-medium text-slate-900 leading-relaxed whitespace-pre-line">
              {p.predictedQuestion}
            </h3>
          </div>

          {/* Transparent Dual Metrics: Statistical Probability vs Model Confidence */}
          <div className="flex items-center gap-5 shrink-0 bg-slate-50 border border-slate-200 rounded-lg px-4 py-2.5">
            <div>
              <div className="text-[11px] text-slate-500">Statistical Probability</div>
              <div className="text-xl font-bold font-mono tabular-nums text-slate-900">
                {p.statisticalProbability}%
              </div>
            </div>
            <div className="h-8 w-px bg-slate-200" />
            <div>
              <div className="text-[11px] text-slate-500">Model Confidence</div>
              <div className="text-xl font-bold font-mono tabular-nums text-blue-700">
                {p.modelConfidence}%
              </div>
            </div>
          </div>
        </div>

        {/* Evidence & Rationale */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-3 border-t border-slate-200 text-xs">
          <div className="space-y-1">
            <div className="font-semibold text-slate-800">
              Historical Evidence{' '}
              <span className="font-mono font-normal text-slate-500">
                ({p.yearsAppeared.length > 0 ? `Years: ${p.yearsAppeared.join(', ')}` : 'New / Unasked Syllabus Topic'})
              </span>
            </div>
            <p className="text-slate-600 leading-relaxed">{p.historicalEvidence}</p>
          </div>

          <div className="space-y-1">
            <div className="font-semibold text-slate-800 flex items-center gap-2">
              <span>Reason for Prediction</span>
              {p.isOverdueTopic && (
                <span className="inline-flex items-center gap-1 text-amber-700 font-medium">
                  <AlertTriangle className="w-3 h-3" />
                  Overdue Cycle
                </span>
              )}
              {p.isRepeatedConcept && (
                <span className="inline-flex items-center gap-1 text-blue-700 font-medium">
                  <Repeat className="w-3 h-3" />
                  Repeated Concept
                </span>
              )}
            </div>
            <p className="text-slate-600 leading-relaxed">{p.reasonForPrediction}</p>
          </div>
        </div>

        {/* Expandable Formula Breakdown */}
        <div className="pt-2 border-t border-slate-100">
          <button
            type="button"
            onClick={() => setExpandedFormulaId(isExpanded ? null : p.id)}
            className="inline-flex items-center gap-1.5 text-xs font-medium text-blue-700 hover:underline"
          >
            <Info className="w-3.5 h-3.5" />
            {isExpanded ? 'Hide Scoring Formula Breakdown' : 'Inspect Scoring Formula Breakdown'}
            {isExpanded ? (
              <ChevronUp className="w-3.5 h-3.5" />
            ) : (
              <ChevronDown className="w-3.5 h-3.5" />
            )}
          </button>

          {isExpanded && (
            <div className="mt-3 grid grid-cols-2 sm:grid-cols-4 gap-3 p-3 bg-slate-50 border border-slate-200 rounded-lg text-xs">
              <div>
                <div className="text-slate-500">Frequency (max 35)</div>
                <div className="font-mono tabular-nums font-semibold text-slate-900 mt-0.5">
                  +{p.scoreBreakdown.frequencyScore} pts
                </div>
              </div>
              <div>
                <div className="text-slate-500">Recency / Cycle (max 25)</div>
                <div className="font-mono tabular-nums font-semibold text-slate-900 mt-0.5">
                  +{p.scoreBreakdown.recencyCycleScore} pts
                </div>
              </div>
              <div>
                <div className="text-slate-500">Unit Weightage (max 20)</div>
                <div className="font-mono tabular-nums font-semibold text-slate-900 mt-0.5">
                  +{p.scoreBreakdown.weightageScore} pts
                </div>
              </div>
              <div>
                <div className="text-slate-500">Pattern Fit (max 20)</div>
                <div className="font-mono tabular-nums font-semibold text-slate-900 mt-0.5">
                  +{p.scoreBreakdown.patternFitScore} pts
                </div>
              </div>
            </div>
          )}
        </div>
      </article>
    );
  };

  return (
    <div className="space-y-6">
      {/* Header + Actions */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">
            Predicted Questions for {activeExam?.upcomingYear}
          </h1>
          <p className="text-sm text-slate-600 mt-1">
            {activeExam?.examName} · {activeExam?.subjectName} · Pattern:{' '}
            {activeExam?.examPattern}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={handleExportCsv}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-300 hover:bg-slate-50 rounded-lg transition-colors whitespace-nowrap shrink-0"
          >
            <Download className="w-3.5 h-3.5" />
            Export CSV
          </button>
          <button
            type="button"
            onClick={onGeneratePredictions}
            disabled={isPredicting}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-300 hover:bg-slate-50 rounded-lg transition-colors whitespace-nowrap shrink-0"
          >
            {isPredicting ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
            ) : (
              <Sparkles className="w-3.5 h-3.5" />
            )}
            Regenerate
          </button>
          <button
            type="button"
            onClick={onBuildStudyPlan}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-blue-700 hover:bg-blue-800 rounded-lg transition-colors whitespace-nowrap shrink-0"
          >
            <CalendarCheck className="w-3.5 h-3.5" />
            Build Study Plan
          </button>
        </div>
      </div>

      {/* Explicit Non-Guarantee Academic Disclaimer */}
      <div className="bg-amber-50/70 border border-amber-200 rounded-xl p-4 flex items-start gap-3 text-xs text-amber-950">
        <ShieldAlert className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" />
        <div className="leading-relaxed">
          <span className="font-semibold">AI Statistical Estimate Disclaimer: </span>
          These questions are AI-generated projections derived from historical frequency,
          recency cycles, syllabus coverage, and pattern shifts. They are study guidance
          estimates — not guaranteed or leaked examination questions.{' '}
          <span className="font-medium">
            Statistical Probability
          </span>{' '}
          estimates historical/syllabus likelihood, whereas{' '}
          <span className="font-medium">Model Confidence</span> measures the sufficiency and
          clarity of uploaded evidence.
        </div>
      </div>

      {predictionError && (
        <div className="p-3.5 bg-rose-50 border border-rose-200 rounded-lg text-xs text-rose-800">
          {predictionError}
        </div>
      )}

      {/* Prediction Mode Switcher */}
      <div className="flex flex-wrap items-center gap-1 p-1 bg-slate-100 border border-slate-200 rounded-lg w-fit">
        {(
          [
            { id: 'tiers', label: 'All Probability Tiers' },
            { id: 'overdue', label: 'Overdue & Gap Topics' },
            { id: 'repeated', label: 'Repeated Concept Clusters' },
            { id: 'blueprint', label: 'Mock Paper Blueprint' },
          ] as const
        ).map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setMode(tab.id)}
            className={`px-3.5 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
              mode === tab.id
                ? 'bg-white text-slate-900 shadow-sm'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Mode 1: Probability Tiers */}
      {mode === 'tiers' && (
        <div className="space-y-8">
          {TIER_ORDER.map((tier) => {
            const tierItems = predictions.filter((p) => p.category === tier);
            if (tierItems.length === 0) return null;
            return (
              <section key={tier} className="space-y-3">
                <div className="flex items-baseline justify-between border-b border-slate-200 pb-2">
                  <h2 className={`text-base font-semibold ${getTierTextTone(tier)}`}>
                    {tier}
                  </h2>
                  <span className="text-xs font-mono tabular-nums text-slate-500">
                    {tierItems.length} prediction{tierItems.length === 1 ? '' : 's'}
                  </span>
                </div>
                <div className="space-y-4">{tierItems.map(renderPredictionCard)}</div>
              </section>
            );
          })}
        </div>
      )}

      {/* Mode 2 & Mode 3 */}
      {(mode === 'overdue' || mode === 'repeated') && (
        <div className="space-y-4">
          {filteredByMode.length > 0 ? (
            filteredByMode.map(renderPredictionCard)
          ) : (
            <div className="bg-white border border-slate-200 rounded-xl p-8 text-center text-sm text-slate-500">
              No predictions matched this specific filter in the current run. Switch to All
              Probability Tiers to inspect all items.
            </div>
          )}
        </div>
      )}

      {/* Mode 4: Mock Paper Blueprint */}
      {mode === 'blueprint' && (
        <section className="bg-white border border-slate-200 rounded-xl p-6 space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-200 pb-4">
            <div>
              <h2 className="text-lg font-semibold text-slate-900">
                Simulated {activeExam?.upcomingYear} Practice Blueprint ({activeExam?.examPattern})
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Structured practice set prioritized by statistical probability and unit marks
              </p>
            </div>
            <div className="text-sm font-mono tabular-nums font-semibold text-slate-900">
              Total Expected Marks: {totalBlueprintMarks}
            </div>
          </div>

          <div className="divide-y divide-slate-200">
            {predictions.map((p, idx) => (
              <div key={p.id} className="py-4 space-y-2">
                <div className="flex items-center justify-between gap-4 text-xs text-slate-500">
                  <span className="font-mono tabular-nums font-semibold text-slate-900">
                    Q{idx + 1} · {p.questionType} · {p.chapterUnit}
                  </span>
                  <span className="font-mono tabular-nums font-semibold text-slate-800">
                    [{p.expectedMarks} Marks · {p.statisticalProbability}% Prob]
                  </span>
                </div>
                <p className="text-sm text-slate-900 leading-relaxed whitespace-pre-line">
                  {p.predictedQuestion}
                </p>
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
