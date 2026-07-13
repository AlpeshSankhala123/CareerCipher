'use client';

import { useState, useRef, DragEvent, ChangeEvent } from 'react';
import { Analysis } from '@/lib/api';

interface Props {
  onResult: (data: Analysis) => void;
  loading: boolean;
  setLoading: (v: boolean) => void;
}

export default function UploadForm({ onResult, loading, setLoading }: Props) {
  const [file, setFile] = useState<File | null>(null);
  const [jobTitle, setJobTitle] = useState('');
  const [jobDescription, setJobDescription] = useState('');
  const [dragging, setDragging] = useState(false);
  const [error, setError] = useState('');
  const inputRef = useRef<HTMLInputElement>(null);

  const handleFile = (f: File | null) => {
    if (f && f.type !== 'application/pdf') { setError('Only PDF files are supported'); return; }
    setError('');
    setFile(f);
  };

  const onDrop = (e: DragEvent) => {
    e.preventDefault();
    setDragging(false);
    handleFile(e.dataTransfer.files?.[0] || null);
  };

  const handleSubmit = async () => {
    if (!file || !jobTitle || jobDescription.length < 20) {
      setError('Please upload a PDF, enter job title, and job description (min 20 chars)');
      return;
    }
    setLoading(true);
    setError('');
    try {
      const formData = new FormData();
      formData.append('resume', file);
      formData.append('jobTitle', jobTitle);
      formData.append('jobDescription', jobDescription);
      const res = await fetch('/api/resume/analyze', { method: 'POST', body: formData });
      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error(err.message || 'Analysis failed');
      }
      onResult(await res.json());
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-5">
      <div
        onClick={() => inputRef.current?.click()}
        onDragOver={(e) => { e.preventDefault(); setDragging(true); }}
        onDragLeave={() => setDragging(false)}
        onDrop={onDrop}
        className={`ai-card p-8 text-center cursor-pointer transition-all ${dragging ? 'border-ai-500 bg-ai-500/10 scale-[1.01]' : 'hover:border-ai-500/30'}`}
      >
        {file ? (
          <div className="flex items-center justify-center gap-3">
            <span className="text-3xl">📄</span>
            <div className="text-left">
              <p className="font-semibold text-sm">{file.name}</p>
              <p className="text-xs text-slate-500">{(file.size / 1024).toFixed(0)} KB · PDF</p>
            </div>
            <button type="button" onClick={(e) => { e.stopPropagation(); setFile(null); }}
              className="text-xs text-red-400 hover:text-red-300 ml-4">Remove</button>
          </div>
        ) : (
          <>
            <div className="w-16 h-16 mx-auto rounded-2xl bg-ai-500/15 flex items-center justify-center text-3xl mb-4">📤</div>
            <p className="font-medium">Drop your resume PDF here</p>
            <p className="text-sm text-slate-500 mt-1">or click to browse · Max 5MB</p>
          </>
        )}
        <input ref={inputRef} type="file" accept=".pdf" className="hidden"
          onChange={(e: ChangeEvent<HTMLInputElement>) => handleFile(e.target.files?.[0] || null)} />
      </div>

      <div className="grid grid-cols-1 gap-4">
        <div>
          <label className="text-xs font-semibold text-slate-400 uppercase tracking-wide mb-1.5 block">Target Job Title</label>
          <input className="ai-input" placeholder="e.g. MERN Full Stack Developer" value={jobTitle}
            onChange={(e) => setJobTitle(e.target.value)} />
        </div>
        <div>
          <label className="text-xs font-semibold text-slate-400 uppercase tracking-wide mb-1.5 block">Job Description</label>
          <textarea className="ai-input min-h-[120px] resize-y" placeholder="Paste the full job description for keyword matching and AI analysis..."
            value={jobDescription} onChange={(e) => setJobDescription(e.target.value)} />
        </div>
      </div>

      {error && <p className="text-red-400 text-sm bg-red-500/10 border border-red-500/20 rounded-xl p-3">{error}</p>}

      <button onClick={handleSubmit} disabled={loading} className="ai-btn w-full flex items-center justify-center gap-2">
        {loading ? (
          <>
            <span className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
            Analyzing with AI...
          </>
        ) : (
          <>✨ Analyze Resume</>
        )}
      </button>
    </div>
  );
}
