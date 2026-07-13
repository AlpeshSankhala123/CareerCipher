'use client';

import { Analysis, downloadReport } from '@/lib/api';
import ScoreRing from './ScoreRing';

export default function ResultsPanel({ data, onReset }: { data: Analysis; onReset: () => void }) {
  const sections = Object.entries(data.sectionScores || {});

  return (
    <div className="space-y-6 animate-in fade-in">
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold">Analysis Results</h2>
          <p className="text-sm text-slate-400">{data.fileName} · {data.jobTitle}</p>
        </div>
        <div className="flex gap-2">
          <button onClick={() => downloadReport(data._id, data.jobTitle)} className="ai-btn text-sm !py-2 !px-4">
            ↓ Download Report
          </button>
          <button onClick={onReset} className="text-sm text-slate-400 hover:text-white px-4 py-2 rounded-xl border border-white/10 hover:bg-white/5">
            New Analysis
          </button>
        </div>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="ai-card p-6 flex flex-col items-center relative">
          <ScoreRing score={data.atsScore} label="ATS Score" color="#a855f7" />
        </div>
        <div className="ai-card p-6 flex flex-col items-center relative">
          <ScoreRing score={data.jobMatchScore} label="Job Match" color="#34d399" />
        </div>
        <div className="ai-card p-5 col-span-2">
          <h3 className="text-sm font-semibold text-slate-300 mb-3">Section Breakdown</h3>
          {sections.map(([key, val]) => (
            <div key={key} className="flex items-center gap-3 mb-2.5">
              <span className="text-xs text-slate-400 w-24 capitalize">{key}</span>
              <div className="flex-1 h-2 bg-white/5 rounded-full overflow-hidden">
                <div className="h-full bg-gradient-to-r from-ai-600 to-purple-400 rounded-full transition-all duration-700"
                  style={{ width: `${val}%` }} />
              </div>
              <span className="text-xs font-bold w-8 text-right">{val}%</span>
            </div>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="ai-card p-5">
          <h3 className="text-sm font-semibold mb-3 flex items-center gap-2">
            <span className="w-2 h-2 rounded-full bg-emerald-400" />
            Matched Keywords ({data.matchedKeywords.length})
          </h3>
          <div className="flex flex-wrap gap-2">
            {data.matchedKeywords.length ? data.matchedKeywords.map((k) => (
              <span key={k} className="ai-tag-match">{k}</span>
            )) : <p className="text-sm text-slate-500">No keyword matches detected</p>}
          </div>
        </div>
        <div className="ai-card p-5">
          <h3 className="text-sm font-semibold mb-3 flex items-center gap-2">
            <span className="w-2 h-2 rounded-full bg-red-400" />
            Missing Keywords ({data.missingKeywords.length})
          </h3>
          <div className="flex flex-wrap gap-2">
            {data.missingKeywords.length ? data.missingKeywords.map((k) => (
              <span key={k} className="ai-tag-miss">{k}</span>
            )) : <p className="text-sm text-slate-500">Great coverage — no gaps found!</p>}
          </div>
        </div>
      </div>

      <div className="ai-card p-5">
        <h3 className="text-sm font-semibold mb-3">💡 Improvement Suggestions</h3>
        <div className="space-y-2">
          {data.suggestions.map((s, i) => (
            <div key={i} className="flex gap-3 text-sm text-slate-300 py-2 border-b border-white/5 last:border-0">
              <span className="text-ai-400 font-bold shrink-0">{i + 1}.</span>
              <span>{s}</span>
            </div>
          ))}
        </div>
      </div>

      <div className="ai-card p-6 border-ai-500/20">
        <h3 className="text-sm font-semibold mb-3 flex items-center gap-2">
          <span className="text-lg">🤖</span> AI Feedback
        </h3>
        <p className="text-sm text-slate-300 leading-relaxed whitespace-pre-line">
          {data.aiFeedback || 'Generating feedback...'}
        </p>
      </div>
    </div>
  );
}
