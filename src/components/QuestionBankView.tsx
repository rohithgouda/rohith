import { useMemo, useState } from 'react';
import {
  AlertCircle,
  ArrowRight,
  ChevronDown,
  ChevronUp,
  Repeat,
  Search,
  Sparkles,
} from 'lucide-react';
import type { ExamAnalysisSummary, ExamConfig, ExtractedQuestion } from '../types.ts';

interface QuestionBankViewProps {
  activeExam: ExamConfig | null;
  summary: ExamAnalysisSummary | null;
  questions: ExtractedQuestion[];
  isPredicting: boolean;
  onGeneratePredictions: () => Promise<void>;
  onGoToSetup: () => void;
}

export function QuestionBankView({
  activeExam,
  summary,
  questions,
  isPredicting,
  onGeneratePredictions,
  onGoToSetup,
}: QuestionBankViewProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedYear, setSelectedYear] = useState<string>('all');
  const [selectedUnit, setSelectedUnit] = useState<string>('all');
  const [onlyRepeated, setOnlyRepeated] = useState(false);
  const [expandedId, setExpandedId] = useState<string | null>(null);

  const years = useMemo(() => {
    const s = new Set<number>(questions.map((q) => q.year));
    return Array.from(s).sort((a, b) => b - a);
  }, [questions]);

  const units = useMemo(() => {
    const s = new Set<string>(questions.map((q) => q.unitTitle));
    return Array.from(s).sort();
  }, [questions]);

  const filteredQuestions = useMemo(() => {
    const qLower = searchQuery.trim().toLowerCase();
    return questions.filter((item) => {
      if (selectedYear !== 'all' && String(item.year) !== selectedYear) return false;
      if (selectedUnit !== 'all' && item.unitTitle !== selectedUnit) return false;
      if (onlyRepeated && !item.isRepeatedConcept) return false;
      if (qLower) {
        const hay =
          `${item.questionText} ${item.topic} ${item.subtopic} ${item.unitTitle}`.toLowerCase();
        if (!hay.includes(qLower)) return false;
      }
      return true;
    });
  }, [questions, searchQuery, selectedYear, selectedUnit, onlyRepeated]);

  if (!summary || questions.length === 0) {
    return (
      <div className="bg-white border border-slate-200 rounded-xl p-12 text-center space-y-4">
        <h2 className="text-xl font-semibold text-slate-900">
          Structured Question & Topic Database is Empty
        </h2>
        <p className="text-sm text-slate-600 max-w-lg mx-auto">
          Run AI document analysis in Exam Setup to extract previous-year questions, syllabus
          mappings, and topic frequency metrics.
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

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">
            Extracted Question Bank & Historical Trends
          </h1>
          <p className="text-sm text-slate-600 mt-1">
            {activeExam?.examName} · {activeExam?.subjectName} · {questions.length} structured
            questions mapped across {summary.syllabusUnits.length} syllabus units
          </p>
        </div>

        <button
          type="button"
          onClick={onGeneratePredictions}
          disabled={isPredicting}
          className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold text-white bg-blue-700 hover:bg-blue-800 disabled:bg-blue-400 rounded-lg transition-colors whitespace-nowrap shrink-0"
        >
          <Sparkles className="w-4 h-4" />
          {isPredicting ? 'Running Prediction Engine...' : 'Run Question Prediction Engine'}
          <ArrowRight className="w-4 h-4" />
        </button>
      </div>

      {/* Analysis Summary */}
      {summary.overallSummary && (
        <section className="bg-white border border-slate-200 rounded-xl p-5">
          <h2 className="text-sm font-semibold text-slate-900 mb-1.5">
            AI Pattern & Syllabus Synthesis
          </h2>
          <p className="text-sm text-slate-600 leading-relaxed">{summary.overallSummary}</p>
        </section>
      )}

      {/* Pattern Trends + Topic Analytics Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Year-over-Year Pattern Shifts */}
        <section className="lg:col-span-5 bg-white border border-slate-200 rounded-xl p-5 space-y-4">
          <h2 className="text-base font-semibold text-slate-900">
            Year-over-Year Pattern Shifts
          </h2>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-slate-200 text-slate-500">
                  <th className="py-2 pr-3 font-medium">Year</th>
                  <th className="py-2 pr-3 font-medium">Dominant Format</th>
                  <th className="py-2 pr-3 font-medium text-right">Concept / Num</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {summary.patternTrends.map((trend) => (
                  <tr key={trend.year} className="align-top">
                    <td className="py-2.5 pr-3 font-mono tabular-nums font-semibold text-slate-900">
                      {trend.year}
                    </td>
                    <td className="py-2.5 pr-3 text-slate-700">
                      <div className="font-medium">{trend.dominantType}</div>
                      <div className="text-slate-500 mt-0.5">{trend.observation}</div>
                    </td>
                    <td className="py-2.5 pr-3 font-mono tabular-nums text-right text-slate-700 whitespace-nowrap">
                      {trend.conceptualRatio}% / {trend.numericalRatio}%
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        {/* Topic Frequency & Gap Matrix */}
        <section className="lg:col-span-7 bg-white border border-slate-200 rounded-xl p-5 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-semibold text-slate-900">
              Topic Frequency & Recency Gap Matrix
            </h2>
            <span className="text-xs text-slate-500">
              Sorted by historical weightage
            </span>
          </div>
          <div className="overflow-x-auto max-h-80 overflow-y-auto">
            <table className="w-full text-left text-xs">
              <thead className="sticky top-0 bg-white border-b border-slate-200 text-slate-500">
                <tr>
                  <th className="py-2 pr-3 font-medium">Topic / Unit</th>
                  <th className="py-2 px-2 font-medium text-right">Freq</th>
                  <th className="py-2 px-2 font-medium text-right">Last Asked</th>
                  <th className="py-2 pl-2 font-medium text-right">Share</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {[...summary.topicAnalytics]
                  .sort((a, b) => b.weightageShare - a.weightageShare)
                  .map((t, idx) => (
                    <tr key={`${t.topic}_${idx}`} className="hover:bg-slate-50">
                      <td className="py-2.5 pr-3">
                        <div className="font-medium text-slate-900 flex items-center gap-1.5">
                          <span>{t.topic}</span>
                          {t.isNewSyllabusTopic && (
                            <span className="text-blue-700 font-medium">· New Topic</span>
                          )}
                          {!t.isNewSyllabusTopic && t.yearsSinceLastAsked >= 2 && (
                            <span className="inline-flex items-center gap-1 text-amber-700 font-medium">
                              <AlertCircle className="w-3 h-3" />
                              Due ({t.yearsSinceLastAsked}y gap)
                            </span>
                          )}
                        </div>
                        <div className="text-slate-500 mt-0.5">{t.unitTitle}</div>
                      </td>
                      <td className="py-2.5 px-2 text-right font-mono tabular-nums text-slate-800">
                        {t.appearanceCount}×
                      </td>
                      <td className="py-2.5 px-2 text-right font-mono tabular-nums text-slate-700">
                        {t.lastAskedYear || '—'}
                      </td>
                      <td className="py-2.5 pl-2 text-right font-mono tabular-nums font-semibold text-slate-900">
                        {t.weightageShare}%
                      </td>
                    </tr>
                  ))}
              </tbody>
            </table>
          </div>
        </section>
      </div>

      {/* Filterable Extracted Question Database */}
      <section className="bg-white border border-slate-200 rounded-xl p-5 space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <h2 className="text-base font-semibold text-slate-900">
            Extracted Previous-Year Questions ({filteredQuestions.length})
          </h2>

          <div className="flex flex-wrap items-center gap-2.5">
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search questions or topics..."
                className="pl-8 pr-3 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600 w-56"
              />
            </div>

            <select
              value={selectedYear}
              onChange={(e) => setSelectedYear(e.target.value)}
              className="px-3 py-1.5 text-xs font-mono bg-slate-50 border border-slate-200 rounded-lg"
            >
              <option value="all">All Years</option>
              {years.map((y) => (
                <option key={y} value={String(y)}>
                  {y}
                </option>
              ))}
            </select>

            <select
              value={selectedUnit}
              onChange={(e) => setSelectedUnit(e.target.value)}
              className="px-3 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded-lg max-w-48 truncate"
            >
              <option value="all">All Units</option>
              {units.map((u) => (
                <option key={u} value={u}>
                  {u}
                </option>
              ))}
            </select>

            <button
              type="button"
              onClick={() => setOnlyRepeated((v) => !v)}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg border transition-colors whitespace-nowrap shrink-0 ${
                onlyRepeated
                  ? 'bg-blue-700 text-white border-blue-700'
                  : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
              }`}
            >
              <Repeat className="w-3.5 h-3.5" />
              Repeated Concepts
            </button>
          </div>
        </div>

        <div className="divide-y divide-slate-200 border border-slate-200 rounded-lg">
          {filteredQuestions.map((q) => {
            const isOpen = expandedId === q.id;
            return (
              <div key={q.id} className="p-4 hover:bg-slate-50/70 transition-colors">
                <div className="flex items-start justify-between gap-4">
                  <div className="space-y-1.5 min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-slate-500">
                      <span className="font-mono tabular-nums font-semibold text-slate-900">
                        {q.year}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span>{q.unitTitle}</span>
                      <span aria-hidden="true">·</span>
                      <span className="font-medium text-slate-700">{q.topic}</span>
                      <span aria-hidden="true">·</span>
                      <span className="font-mono tabular-nums">{q.marks} Marks</span>
                      <span aria-hidden="true">·</span>
                      <span>{q.questionType}</span>
                      {q.isRepeatedConcept && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span className="inline-flex items-center gap-1 text-blue-700 font-medium">
                            <Repeat className="w-3 h-3" />
                            Repeated Concept
                          </span>
                        </>
                      )}
                    </div>
                    <p className="text-sm text-slate-900 leading-relaxed">{q.questionText}</p>
                  </div>

                  <button
                    type="button"
                    onClick={() => setExpandedId(isOpen ? null : q.id)}
                    className="p-1.5 text-slate-500 hover:text-slate-900 rounded-md shrink-0"
                    aria-label="Toggle answer outline"
                  >
                    {isOpen ? (
                      <ChevronUp className="w-4 h-4" />
                    ) : (
                      <ChevronDown className="w-4 h-4" />
                    )}
                  </button>
                </div>

                {isOpen && (
                  <div className="mt-3 pt-3 border-t border-slate-200 text-xs text-slate-600 space-y-1.5">
                    <div>
                      <span className="font-semibold text-slate-800">Answer Outline: </span>
                      {q.answerOutline || 'Concept-based derivation / solution.'}
                    </div>
                    <div className="font-mono text-slate-500">
                      Source: {q.paperName} · Subtopic: {q.subtopic || q.topic} · Cluster:{' '}
                      {q.similarityClusterId}
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}
