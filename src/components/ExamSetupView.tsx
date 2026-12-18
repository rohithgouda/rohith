import React, { useState } from 'react';
import {
  FileText,
  FolderUp,
  Loader2,
  Sparkles,
  Trash2,
  Upload,
} from 'lucide-react';
import { SAMPLE_EXAM_PRESETS, type SampleExamPreset } from '../data/sampleExamPack.ts';
import type { ExamCategory, ExamPattern, SampleDocumentInput } from '../types.ts';

const EXAM_CATEGORIES: ExamCategory[] = [
  'Competitive Exam',
  'University Exam',
  'Entrance Exam',
  'Government Exam',
];

const EXAM_PATTERNS: ExamPattern[] = [
  'MCQ',
  'Multiple Select',
  'Descriptive',
  'Short Answer',
  'Long Answer',
  'Mixed Pattern',
];

interface ExamSetupViewProps {
  isAnalyzing: boolean;
  analysisError: string | null;
  onRunAnalysis: (payload: {
    examName: string;
    examCategory: ExamCategory;
    subjectName: string;
    upcomingYear: number;
    examPattern: ExamPattern;
    pyqFiles: File[];
    syllabusFiles: File[];
    studyMaterials: File[];
    sampleDocuments?: SampleDocumentInput[];
  }) => Promise<void>;
}

export function ExamSetupView({
  isAnalyzing,
  analysisError,
  onRunAnalysis,
}: ExamSetupViewProps) {
  const [examName, setExamName] = useState('');
  const [examCategory, setExamCategory] = useState<ExamCategory>('Competitive Exam');
  const [subjectName, setSubjectName] = useState('');
  const [upcomingYear, setUpcomingYear] = useState<number>(2027);
  const [examPattern, setExamPattern] = useState<ExamPattern>('Mixed Pattern');

  const [pyqFiles, setPyqFiles] = useState<File[]>([]);
  const [syllabusFiles, setSyllabusFiles] = useState<File[]>([]);
  const [studyMaterials, setStudyMaterials] = useState<File[]>([]);
  const [loadedPreset, setLoadedPreset] = useState<SampleExamPreset | null>(null);
  const [localError, setLocalError] = useState<string | null>(null);

  const handleLoadPreset = (preset: SampleExamPreset) => {
    setExamName(preset.examName);
    setExamCategory(preset.examCategory);
    setSubjectName(preset.subjectName);
    setUpcomingYear(preset.upcomingYear);
    setExamPattern(preset.examPattern);
    setLoadedPreset(preset);
    setPyqFiles([]);
    setSyllabusFiles([]);
    setStudyMaterials([]);
    setLocalError(null);
  };

  const handleAddFiles = (
    event: React.ChangeEvent<HTMLInputElement>,
    setter: React.Dispatch<React.SetStateAction<File[]>>
  ) => {
    const selected = Array.from(event.target.files || []);
    if (selected.length > 0) {
      setter((prev) => [...prev, ...selected]);
      setLoadedPreset(null);
      setLocalError(null);
    }
    event.target.value = '';
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLocalError(null);

    if (!examName.trim() || !subjectName.trim()) {
      setLocalError('Please enter both the Examination Name and Subject / Paper Name.');
      return;
    }

    const hasUploads =
      pyqFiles.length > 0 || syllabusFiles.length > 0 || studyMaterials.length > 0;
    if (!hasUploads && !loadedPreset) {
      setLocalError(
        'Please upload at least one PDF/document or load a Sample Exam Pack on the right.'
      );
      return;
    }

    await onRunAnalysis({
      examName: examName.trim(),
      examCategory,
      subjectName: subjectName.trim(),
      upcomingYear,
      examPattern,
      pyqFiles,
      syllabusFiles,
      studyMaterials,
      sampleDocuments: hasUploads ? undefined : loadedPreset?.documents,
    });
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">
            Exam Setup & Document Ingestion
          </h1>
          <p className="text-sm text-slate-600 mt-1">
            Configure examination parameters and upload multiple previous-year PDFs, official
            syllabi, and study materials for AI extraction.
          </p>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left Column: Exam Parameters */}
        <section className="lg:col-span-5 bg-white border border-slate-200 rounded-xl p-6 space-y-5">
          <h2 className="text-base font-semibold text-slate-900 border-b border-slate-200 pb-3">
            01. Examination Profile
          </h2>

          <div className="space-y-4">
            <div>
              <label
                htmlFor="exam-name"
                className="block text-xs font-medium text-slate-700 mb-1.5"
              >
                Examination Name
              </label>
              <input
                id="exam-name"
                type="text"
                value={examName}
                onChange={(e) => setExamName(e.target.value)}
                placeholder="e.g., GATE Computer Science, UPSC CSE, B.Tech Sem VI"
                className="w-full px-3.5 py-2.5 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600 focus:border-blue-600"
                required
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label
                  htmlFor="exam-category"
                  className="block text-xs font-medium text-slate-700 mb-1.5"
                >
                  Examination Category
                </label>
                <select
                  id="exam-category"
                  value={examCategory}
                  onChange={(e) => setExamCategory(e.target.value as ExamCategory)}
                  className="w-full px-3 py-2.5 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
                >
                  {EXAM_CATEGORIES.map((cat) => (
                    <option key={cat} value={cat}>
                      {cat}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label
                  htmlFor="upcoming-year"
                  className="block text-xs font-medium text-slate-700 mb-1.5"
                >
                  Upcoming Exam Year
                </label>
                <select
                  id="upcoming-year"
                  value={upcomingYear}
                  onChange={(e) => setUpcomingYear(Number(e.target.value))}
                  className="w-full px-3 py-2.5 text-sm font-mono tabular-nums bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
                >
                  {[2026, 2027, 2028, 2029, 2030].map((yr) => (
                    <option key={yr} value={yr}>
                      {yr}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div>
              <label
                htmlFor="subject-name"
                className="block text-xs font-medium text-slate-700 mb-1.5"
              >
                Subject or Paper Name
              </label>
              <input
                id="subject-name"
                type="text"
                value={subjectName}
                onChange={(e) => setSubjectName(e.target.value)}
                placeholder="e.g., Operating Systems, Microeconomics, Constitutional Law"
                className="w-full px-3.5 py-2.5 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600 focus:border-blue-600"
                required
              />
            </div>

            <div>
              <span className="block text-xs font-medium text-slate-700 mb-2">
                Target Examination Pattern
              </span>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                {EXAM_PATTERNS.map((pattern) => {
                  const active = examPattern === pattern;
                  return (
                    <button
                      key={pattern}
                      type="button"
                      onClick={() => setExamPattern(pattern)}
                      className={`px-3 py-2 text-xs font-medium rounded-lg border text-center transition-colors whitespace-nowrap truncate ${
                        active
                          ? 'bg-blue-700 text-white border-blue-700'
                          : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                      }`}
                    >
                      {pattern}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          <div className="pt-4 border-t border-slate-200 space-y-2.5">
            <div className="text-xs font-medium text-slate-700">
              Quick-Load Sample Exam Dataset (Runs Live AI Analysis)
            </div>
            <div className="space-y-2">
              {SAMPLE_EXAM_PRESETS.map((preset) => (
                <button
                  key={preset.id}
                  type="button"
                  onClick={() => handleLoadPreset(preset)}
                  className={`w-full text-left px-3.5 py-2.5 text-xs rounded-lg border transition-colors flex items-center justify-between gap-2 ${
                    loadedPreset?.id === preset.id
                      ? 'bg-blue-50 border-blue-600 text-blue-900 font-medium'
                      : 'bg-slate-50 border-slate-200 text-slate-700 hover:bg-slate-100'
                  }`}
                >
                  <span className="truncate">{preset.label}</span>
                  <span className="text-blue-700 font-medium shrink-0">Load</span>
                </button>
              ))}
            </div>
          </div>
        </section>

        {/* Right Column: Multi-PDF Upload Slots */}
        <section className="lg:col-span-7 bg-white border border-slate-200 rounded-xl p-6 flex flex-col justify-between space-y-6">
          <div className="space-y-5">
            <h2 className="text-base font-semibold text-slate-900 border-b border-slate-200 pb-3">
              02. Upload Exam Documents (PDF / Text)
            </h2>

            {loadedPreset && (
              <div className="p-4 bg-blue-50 border border-blue-200 rounded-lg space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-blue-900">
                    Sample Exam Pack Ready: {loadedPreset.label}
                  </span>
                  <button
                    type="button"
                    onClick={() => setLoadedPreset(null)}
                    className="text-xs font-medium text-blue-700 hover:underline"
                  >
                    Clear
                  </button>
                </div>
                <div className="text-xs text-blue-800 space-y-1">
                  {loadedPreset.documents.map((d) => (
                    <div key={d.fileName} className="flex items-center gap-2 font-mono">
                      <FileText className="w-3.5 h-3.5 shrink-0" />
                      <span className="truncate">{d.fileName}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* PYQ Upload */}
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <label className="text-xs font-semibold text-slate-800">
                  Previous-Year Question Papers (Multiple PDFs supported)
                </label>
                <span className="text-xs font-mono text-slate-500">
                  {pyqFiles.length} file{pyqFiles.length === 1 ? '' : 's'}
                </span>
              </div>
              <label className="flex flex-col items-center justify-center p-5 border border-dashed border-slate-300 rounded-lg bg-slate-50 hover:bg-slate-100/80 cursor-pointer transition-colors">
                <Upload className="w-5 h-5 text-blue-700 mb-2" />
                <span className="text-sm font-medium text-slate-800">
                  Select previous-year question paper PDFs
                </span>
                <span className="text-xs text-slate-500 mt-0.5">
                  Multi-file PDF upload · Exam years are auto-detected from content
                </span>
                <input
                  type="file"
                  accept=".pdf,.txt,.md"
                  multiple
                  onChange={(e) => handleAddFiles(e, setPyqFiles)}
                  className="sr-only"
                />
              </label>
              {pyqFiles.length > 0 && (
                <ul className="divide-y divide-slate-200 border border-slate-200 rounded-lg">
                  {pyqFiles.map((file, idx) => (
                    <li
                      key={`${file.name}_${idx}`}
                      className="px-3 py-2 flex items-center justify-between gap-3 text-xs"
                    >
                      <span className="font-mono text-slate-700 truncate">{file.name}</span>
                      <div className="flex items-center gap-3 shrink-0">
                        <span className="text-slate-500 font-mono tabular-nums">
                          {(file.size / 1024).toFixed(0)} KB
                        </span>
                        <button
                          type="button"
                          onClick={() =>
                            setPyqFiles((prev) => prev.filter((_, i) => i !== idx))
                          }
                          className="text-slate-400 hover:text-rose-600"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </div>

            {/* Syllabus & Study Materials */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-2">
                <label className="block text-xs font-semibold text-slate-800">
                  Official Syllabus PDF
                </label>
                <label className="flex flex-col items-center justify-center p-4 border border-dashed border-slate-300 rounded-lg bg-slate-50 hover:bg-slate-100/80 cursor-pointer transition-colors text-center">
                  <FolderUp className="w-4 h-4 text-slate-600 mb-1.5" />
                  <span className="text-xs font-medium text-slate-800">
                    Upload Syllabus PDF
                  </span>
                  <span className="text-xs text-slate-500 mt-0.5">
                    {syllabusFiles.length} selected
                  </span>
                  <input
                    type="file"
                    accept=".pdf,.txt,.md"
                    multiple
                    onChange={(e) => handleAddFiles(e, setSyllabusFiles)}
                    className="sr-only"
                  />
                </label>
                {syllabusFiles.map((file, idx) => (
                  <div
                    key={`${file.name}_${idx}`}
                    className="px-2.5 py-1.5 bg-slate-50 border border-slate-200 rounded text-xs flex items-center justify-between gap-2"
                  >
                    <span className="font-mono truncate">{file.name}</span>
                    <button
                      type="button"
                      onClick={() =>
                        setSyllabusFiles((prev) => prev.filter((_, i) => i !== idx))
                      }
                      className="text-slate-400 hover:text-rose-600 shrink-0"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))}
              </div>

              <div className="space-y-2">
                <label className="block text-xs font-semibold text-slate-800">
                  Study Materials (Optional)
                </label>
                <label className="flex flex-col items-center justify-center p-4 border border-dashed border-slate-300 rounded-lg bg-slate-50 hover:bg-slate-100/80 cursor-pointer transition-colors text-center">
                  <FolderUp className="w-4 h-4 text-slate-600 mb-1.5" />
                  <span className="text-xs font-medium text-slate-800">
                    Upload Notes / Blueprint
                  </span>
                  <span className="text-xs text-slate-500 mt-0.5">
                    {studyMaterials.length} selected
                  </span>
                  <input
                    type="file"
                    accept=".pdf,.txt,.md"
                    multiple
                    onChange={(e) => handleAddFiles(e, setStudyMaterials)}
                    className="sr-only"
                  />
                </label>
                {studyMaterials.map((file, idx) => (
                  <div
                    key={`${file.name}_${idx}`}
                    className="px-2.5 py-1.5 bg-slate-50 border border-slate-200 rounded text-xs flex items-center justify-between gap-2"
                  >
                    <span className="font-mono truncate">{file.name}</span>
                    <button
                      type="button"
                      onClick={() =>
                        setStudyMaterials((prev) => prev.filter((_, i) => i !== idx))
                      }
                      className="text-slate-400 hover:text-rose-600 shrink-0"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {(localError || analysisError) && (
            <div className="p-3.5 bg-rose-50 border border-rose-200 rounded-lg text-xs text-rose-800">
              {localError || analysisError}
            </div>
          )}

          <div className="pt-4 border-t border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <p className="text-xs text-slate-500">
              Gemini extracts questions, detects repeated concepts, and maps topics to syllabus
              units.
            </p>
            <button
              type="submit"
              disabled={isAnalyzing}
              className="inline-flex items-center justify-center gap-2 px-5 py-2.5 text-sm font-semibold text-white bg-blue-700 hover:bg-blue-800 disabled:bg-blue-400 rounded-lg transition-colors whitespace-nowrap shrink-0"
            >
              {isAnalyzing ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  Analyzing Documents...
                </>
              ) : (
                <>
                  <Sparkles className="w-4 h-4" />
                  Analyze Documents with AI
                </>
              )}
            </button>
          </div>
        </section>
      </form>
    </div>
  );
}
