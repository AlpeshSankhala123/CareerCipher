import axios from 'axios';

const api = axios.create({ baseURL: '/api' });

export interface Analysis {
  _id: string;
  fileName: string;
  jobTitle: string;
  atsScore: number;
  jobMatchScore: number;
  matchedKeywords: string[];
  missingKeywords: string[];
  suggestions: string[];
  aiFeedback: string;
  sectionScores: Record<string, number>;
  createdAt: string;
}

export async function analyzeResume(formData: FormData): Promise<Analysis> {
  const { data } = await api.post('/resume/analyze', formData, {
    headers: { 'Content-Type': 'multipart/form-data' },
  });
  return data;
}

export async function getHistory(): Promise<Analysis[]> {
  const { data } = await api.get('/resume/history');
  return data;
}

export async function downloadReport(id: string, jobTitle?: string) {
  const { data } = await api.get(`/resume/${id}/report`, { responseType: 'blob' });
  const safeName = (jobTitle || 'report').replace(/[^a-z0-9]+/gi, '-').replace(/^-|-$/g, '');
  const url = URL.createObjectURL(new Blob([data], { type: 'application/pdf' }));
  const link = document.createElement('a');
  link.href = url;
  link.download = `resume-report-${safeName}.pdf`;
  link.click();
  URL.revokeObjectURL(url);
}
