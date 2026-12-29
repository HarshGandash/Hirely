const API = (import.meta.env.VITE_API_URL || 'http://localhost:8000').replace(/\/$/, '');

async function req(path, opts = {}) {
  let res;
  try {
    res = await fetch(API + path, opts);
  } catch {
    throw Error('Cannot reach backend. Start FastAPI or check VITE_API_URL.');
  }
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw Error(data.detail || `Request failed (${res.status})`);
  return data;
}

export const checkHealth = () => req('/api/health');
export const searchOccupations = (q = '', limit = 12) =>
  req(`/api/occupations?q=${encodeURIComponent(q)}&limit=${limit}`);

export function analyzeResume(file, job, role, industry = '', responsibilities = '') {
  const f = new FormData();
  f.append('resume', file);
  f.append('job_description', job);
  f.append('target_role', role);
  f.append('industry', industry);
  f.append('responsibilities', responsibilities);
  return req('/api/analysis', { method: 'POST', body: f });
}

export const getHistory = () => req('/api/history');
export const getAnalysis = (id) => req('/api/history/' + id);
export const deleteAnalysis = (id) => req('/api/history/' + id, { method: 'DELETE' });

export async function downloadReport(id) {
  let res;
  try {
    res = await fetch(API + '/api/analysis/' + id + '/report');
  } catch {
    throw Error('Cannot reach backend while downloading PDF report.');
  }
  if (!res.ok) throw Error('Report download failed');
  const url = URL.createObjectURL(await res.blob());
  const a = document.createElement('a');
  a.href = url;
  a.download = `hirely-report-${id}.pdf`;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
