'use client';

import { useState } from 'react';
import UploadForm from '@/components/UploadForm';
import ResultsPanel from '@/components/ResultsPanel';
import { Analysis } from '@/lib/api';

export default function Home() {
  const [result, setResult] = useState<Analysis | null>(null);
  const [loading, setLoading] = useState(false);

  return (
    <div className="min-h-screen relative overflow-hidden">
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top,_var(--tw-gradient-stops))] from-ai-900/40 via-[#0c0a1d] to-[#0c0a1d]" />
      <div className="absolute top-0 left-1/2 -translate-x-1/2 w-[600px] h-[400px] bg-ai-600/10 rounded-full blur-3xl" />
      <div className="absolute bottom-0 right-0 w-[400px] h-[400px] bg-purple-600/10 rounded-full blur-3xl" />

      <div className="relative z-10 max-w-4xl mx-auto px-4 py-8 sm:py-12">
        <header className="text-center mb-10">
          <div className="inline-flex items-center gap-2 bg-ai-500/15 border border-ai-500/25 rounded-full px-4 py-1.5 text-xs font-semibold text-ai-400 mb-4">
            <span className="w-1.5 h-1.5 rounded-full bg-ai-400 animate-pulse" />
            Powered by OpenAI + NestJS
          </div>
          <h1 className="text-3xl sm:text-5xl font-extrabold bg-gradient-to-r from-white via-ai-200 to-purple-300 bg-clip-text text-transparent mb-3">
            CareerCipher
          </h1>
          <p className="text-slate-400 max-w-lg mx-auto text-sm sm:text-base">
            Decode your hireability — upload your resume, paste a job description, and get instant ATS scoring, keyword analysis, and AI-powered feedback.
          </p>
        </header>

        <div className="grid grid-cols-3 gap-3 sm:gap-4 mb-8 max-w-lg mx-auto">
          {['ATS Score', 'Keyword Match', 'AI Feedback'].map((f) => (
            <div key={f} className="ai-card p-3 text-center">
              <p className="text-xs text-slate-400">{f}</p>
            </div>
          ))}
        </div>

        <div className="ai-card p-6 sm:p-8">
          {!result ? (
            <UploadForm onResult={setResult} loading={loading} setLoading={setLoading} />
          ) : (
            <ResultsPanel data={result} onReset={() => setResult(null)} />
          )}
        </div>

        <p className="text-center text-xs text-slate-600 mt-8">
          Built with Next.js · NestJS · MongoDB · OpenAI API
        </p>
      </div>
    </div>
  );
}
