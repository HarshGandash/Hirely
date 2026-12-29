import { useEffect, useMemo, useState } from 'react';
import {
  Activity,
  ArrowDownToLine,
  ArrowRight,
  BriefcaseBusiness,
  Check,
  ChevronRight,
  Clock3,
  FileSearch,
  FileText,
  GraduationCap,
  History,
  LayoutDashboard,
  LoaderCircle,
  Mail,
  Moon,
  Phone,
  Play,
  RefreshCw,
  Search,
  ShieldCheck,
  Sun,
  Trash2,
  UploadCloud,
  UserRound,
  X,
  Zap,
} from 'lucide-react';
import IntroSequence from './IntroSequence';
import {
  analyzeResume,
  checkHealth,
  deleteAnalysis,
  downloadReport,
  getAnalysis,
  getHistory,
  searchOccupations,
} from './api';

const NAV_LINKS = [
  ['overview', 'Overview', LayoutDashboard],
  ['analyze', 'Analyzer', FileSearch],
  ['history', 'History', History],
];

function formatBytes(bytes) {
  if (!bytes) return '';
  if (bytes < 1024 * 1024) return `${Math.max(1, Math.round(bytes / 1024))} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

function formatDate(iso) {
  if (!iso) return '—';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '—';
  return d.toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' });
}

function ScoreGauge({ value, label, sublabel, isMatch = false }) {
  const radius = 31;
  const circumference = 2 * Math.PI * radius;
  const numeric = typeof value === 'number' ? Math.max(0, Math.min(100, value)) : 0;
  const offset = circumference - (numeric / 100) * circumference;

  return (
    <div className="gauge">
      <svg viewBox="0 0 78 78" aria-label={label}>
        <circle className="gauge-track" cx="39" cy="39" r={radius} />
        <circle
          className={`gauge-fill ${isMatch ? 'match' : ''}`}
          cx="39"
          cy="39"
          r={radius}
          strokeDasharray={circumference}
          strokeDashoffset={value == null ? circumference : offset}
        />
      </svg>
      <div className="gauge-center">{value == null ? 'N/A' : sublabel}</div>
    </div>
  );
}

function LogoMark() {
  return (
    <svg width="32" height="32" viewBox="0 0 32 32" fill="none" aria-hidden="true">
      <path d="M6 7.5C6 6.12 7.12 5 8.5 5H11.5V27H8.5C7.12 27 6 25.88 6 24.5V7.5Z" fill="#2563EB" />
      <path d="M20.5 5H23.5C24.88 5 26 6.12 26 7.5V24.5C26 25.88 24.88 27 23.5 27H20.5V5Z" fill="#3B82F6" />
      <path d="M11.5 13.5L20.5 10.2V18.5L11.5 21.8V13.5Z" fill="#60A5FA" />
      <path d="M11.5 13.5L20.5 10.2V13.2L11.5 16.5V13.5Z" fill="#BAE6FD" />
    </svg>
  );
}

function Sidebar({ page, onNavigate }) {
  return (
    <aside className="sidebar">
      <div className="brand">
        <div className="brand-icon">
          <LogoMark />
        </div>
        <div className="brand-text">
          <b>Hirely</b>
          <small>Local resume checker</small>
        </div>
      </div>

      <div className="nav-section">Workspace</div>
      {NAV_LINKS.map(([id, label, Icon]) => (
        <button
          key={id}
          type="button"
          className={`nav-link ${page === id ? 'active' : ''}`}
          onClick={() => onNavigate(id)}
        >
          <Icon size={16} />
          <span>{label}</span>
        </button>
      ))}

      <div className="push" />

      <div className="sidebar-note">
        <div className="sidebar-note-head">
          <ShieldCheck size={14} />
          <span>Runs locally</span>
        </div>
        <p>Rule-based PDF parsing in Python. No external AI APIs or keys required.</p>
      </div>
    </aside>
  );
}

function Empty({ onStart }) {
  return (
    <div className="empty">
      <FileSearch />
      <h3>No resume reviews yet</h3>
      <p>
        Upload a PDF resume to check section structure, inspect matched skills, and see suggested
        roles.
      </p>
      <button type="button" className="primary" onClick={onStart}>
        Upload a resume <ArrowRight size={15} />
      </button>
    </div>
  );
}

function Panel({ title, right, children }) {
  return (
    <section className="card panel">
      <div className="panel-head">
        <h3>{title}</h3>
        {right}
      </div>
      {children}
    </section>
  );
}

export default function App() {
  const [theme, setTheme] = useState(
    () => localStorage.getItem('hirely-theme') || localStorage.getItem('resumeiq-theme') || 'dark'
  );
  const [showIntro, setShowIntro] = useState(true);
  const [page, setPage] = useState('overview');
  const [file, setFile] = useState(null);
  const [dragging, setDragging] = useState(false);
  const [role, setRole] = useState('');
  const [roleSuggestions, setRoleSuggestions] = useState([]);
  const [industry, setIndustry] = useState('');
  const [responsibilities, setResponsibilities] = useState('');
  const [job, setJob] = useState('');
  const [busy, setBusy] = useState(false);
  const [downloading, setDownloading] = useState(false);
  const [error, setError] = useState('');
  const [current, setCurrent] = useState(null);
  const [history, setHistory] = useState([]);
  const [query, setQuery] = useState('');
  const [engineOnline, setEngineOnline] = useState(null);
  const [selectedSkill, setSelectedSkill] = useState('');
  const [evidenceMode, setEvidenceMode] = useState('focused');
  const [confirmDeleteId, setConfirmDeleteId] = useState(null);

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
    localStorage.setItem('hirely-theme', theme);
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute('content', theme === 'dark' ? '#111113' : '#f8f9fb');
  }, [theme]);

  async function refresh() {
    try {
      const [hist] = await Promise.all([
        getHistory(),
        checkHealth()
          .then(() => setEngineOnline(true))
          .catch(() => setEngineOnline(false)),
      ]);
      setHistory(hist);
    } catch (e) {
      setEngineOnline(false);
      setError(e.message);
    }
  }

  useEffect(() => {
    refresh();
  }, []);

  useEffect(() => {
    const q = role.trim();
    const timer = setTimeout(() => {
      searchOccupations(q, 14)
        .then((res) => setRoleSuggestions(res.items || []))
        .catch(() => {});
    }, 120);
    return () => clearTimeout(timer);
  }, [role]);

  useEffect(() => {
    const skills = current?.result?.detected_skills || [];
    setSelectedSkill(skills[0] || '');
    setEvidenceMode('focused');
  }, [current?.id]);

  function selectFile(f) {
    if (!f) return;
    const isPdf = f.type === 'application/pdf' || f.name.toLowerCase().endsWith('.pdf');
    if (isPdf) {
      setError('');
      setFile(f);
    } else {
      setError('Please choose a PDF file.');
    }
  }

  async function submit(e) {
    e.preventDefault();
    setError('');
    if (!file) {
      setError('Choose a PDF resume first.');
      return;
    }
    setBusy(true);
    try {
      const res = await analyzeResume(file, job, role, industry, responsibilities);
      setCurrent(res);
      setPage('analyze');
      await refresh();
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  async function openAnalysis(id) {
    setError('');
    try {
      const data = await getAnalysis(id);
      setCurrent(data);
      setPage('analyze');
    } catch (err) {
      setError(err.message);
    }
  }

  async function handleDelete(id) {
    setError('');
    try {
      await deleteAnalysis(id);
      setHistory((prev) => prev.filter((item) => item.id !== id));
      if (current?.id === id) setCurrent(null);
      setConfirmDeleteId(null);
    } catch (err) {
      setError(err.message);
    }
  }

  async function handleDownload(id) {
    setError('');
    setDownloading(true);
    try {
      await downloadReport(id);
    } catch (err) {
      setError(err.message);
    } finally {
      setDownloading(false);
    }
  }

  function applySuggestedJob(jobRole) {
    const required = [...(jobRole.matched_skills || []), ...(jobRole.missing_skills || [])];
    setRole(jobRole.title);
    setJob(
      `${jobRole.title} (${jobRole.category}): ${jobRole.summary} Key skills: ${required.join(', ')}.`
    );
    setCurrent(null);
    setPage('analyze');
  }

  const filtered = useMemo(
    () =>
      history.filter((x) =>
        `${x.filename} ${x.target_role || ''}`.toLowerCase().includes(query.toLowerCase())
      ),
    [history, query]
  );

  const avgQualityNum = useMemo(() => {
    if (!history.length) return 0;
    const total = history.reduce((sum, item) => sum + (Number(item.quality_score) || 0), 0);
    return Math.round(total / history.length);
  }, [history]);

  const avgQuality = history.length ? `${avgQualityNum}/100` : '—';

  const r = current?.result || {};
  const qualityChecksEntries = Object.entries(r.quality_checks || {});
  const passedChecks = qualityChecksEntries.filter(([, passed]) => passed).length;
  const suggestedJobs = r.suggested_jobs || [];
  const pageTitle = page === 'overview' ? 'Overview' : page === 'analyze' ? 'Analyzer' : 'History';
  const latestItem = history[0];

  function renderMetric(label, value, detail, Icon) {
    return (
      <div className="metric">
        <div className="metric-head">
          <span>{label}</span>
          <Icon size={15} />
        </div>
        <b>{value}</b>
        <em>{detail}</em>
      </div>
    );
  }

  return (
    <div className="shell">
      {showIntro && (
        <IntroSequence
          historyCount={history.length}
          avgQualityNum={avgQualityNum}
          onDone={() => setShowIntro(false)}
        />
      )}
      <Sidebar
        page={page}
        onNavigate={(nextPage) => {
          setPage(nextPage);
          if (nextPage !== 'analyze') setCurrent(null);
          setError('');
        }}
      />

      <main>
        <header className="topbar">
          <div className="breadcrumb">
            <span>Hirely</span>
            <span>/</span>
            <strong>{pageTitle}</strong>
          </div>

          <div className="topbar-actions">
            <div
              className="status-pill"
              title="Local Python server status (no external AI API)"
            >
              <span className={`status-dot ${engineOnline === false ? 'offline' : ''}`} />
              {engineOnline === false ? 'Local engine offline' : 'Local engine ready'}
            </div>

            <button
              type="button"
              className="theme-btn"
              onClick={() => setShowIntro(true)}
              title="Replay startup intro"
            >
              <Play size={13} />
              <span>Intro</span>
            </button>

            <button
              type="button"
              className="theme-btn"
              onClick={() => setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'))}
              aria-label={`Switch to ${theme === 'dark' ? 'light' : 'dark'} mode`}
            >
              {theme === 'dark' ? <Sun size={14} /> : <Moon size={14} />}
              <span>{theme === 'dark' ? 'Light' : 'Dark'}</span>
            </button>
          </div>
        </header>

        <div className="content">
          {error && page !== 'analyze' && (
            <div className="error" style={{ marginBottom: 16 }}>
              <span>{error}</span>
              <button type="button" onClick={() => setError('')} aria-label="Dismiss error">
                <X size={15} />
              </button>
            </div>
          )}

          {page === 'overview' && (
            <>
              <div className="page-header">
                <div>
                  <h1>Resume overview</h1>
                  <p>
                    Upload a PDF resume to check structure, extract skills with context, compare
                    against a job description, and see matching roles.
                  </p>
                </div>
                <button
                  type="button"
                  className="primary"
                  onClick={() => {
                    setCurrent(null);
                    setPage('analyze');
                  }}
                >
                  New analysis <ArrowRight size={15} />
                </button>
              </div>

              <div className="metrics">
                {renderMetric('Total analyses', history.length, 'Saved locally in SQLite', FileSearch)}
                {renderMetric('Average quality', avgQuality, 'Across reviewed resumes', Activity)}
                {renderMetric(
                  'Last review',
                  latestItem ? formatDate(latestItem.created_at) : '—',
                  latestItem ? latestItem.target_role || 'General review' : 'No uploads yet',
                  Clock3
                )}
                {renderMetric('Engine', 'Offline', 'Deterministic rules', Zap)}
              </div>

              <div className="section-head">
                <h2>Recent analyses</h2>
                <button type="button" className="ghost" onClick={() => setPage('history')}>
                  View all <ArrowRight size={14} />
                </button>
              </div>

              {history.length ? (
                <div className="list">
                  {history.slice(0, 5).map((x) => (
                    <button
                      type="button"
                      className="list-row"
                      key={x.id}
                      onClick={() => openAnalysis(x.id)}
                    >
                      <FileText size={16} className="row-icon" />
                      <div className="row-main">
                        <b>{x.filename}</b>
                        <small>
                          {x.target_role || 'General review'} · {formatDate(x.created_at)}
                        </small>
                      </div>
                      <span
                        className="score-pill good has-tip"
                        data-tip={`Resume Quality (${x.quality_score}/100) — Sections, contact info, skills & clarity`}
                        aria-label={`Resume quality score ${x.quality_score} out of 100`}
                      >
                        {x.quality_score}/100
                      </span>
                      <span
                        className={`score-pill has-tip ${x.match_score == null ? 'muted' : ''}`}
                        data-tip={
                          x.match_score == null
                            ? 'Job Match: Not calculated (no job description or target role)'
                            : `Job Match (${x.match_score}%) — Skill overlap${x.target_role ? ` for ${x.target_role}` : ''}`
                        }
                        aria-label={
                          x.match_score == null
                            ? 'No job match score'
                            : `Job match score ${x.match_score} percent`
                        }
                      >
                        {x.match_score == null ? 'Quality only' : `${x.match_score}% match`}
                      </span>
                      <ChevronRight size={16} className="row-icon" />
                    </button>
                  ))}
                </div>
              ) : (
                <Empty
                  onStart={() => {
                    setCurrent(null);
                    setPage('analyze');
                  }}
                />
              )}
            </>
          )}

          {page === 'analyze' && !current && (
            <>
              <div className="page-header">
                <div>
                  <h1>Analyze a resume</h1>
                  <p>
                    Upload a selectable-text PDF and optionally paste a job description to measure
                    skill overlap.
                  </p>
                </div>
              </div>

              <div className="layout">
                <form className="card" onSubmit={submit}>
                  <div className="card-heading">
                    <div>
                      <h2>Resume PDF</h2>
                      <p>Text-based PDF · Max 5 MB</p>
                    </div>
                  </div>

                  <label
                    className={`drop ${dragging ? 'dragging' : ''}`}
                    onDragOver={(e) => {
                      e.preventDefault();
                      setDragging(true);
                    }}
                    onDragLeave={() => setDragging(false)}
                    onDrop={(e) => {
                      e.preventDefault();
                      setDragging(false);
                      selectFile(e.dataTransfer.files[0]);
                    }}
                  >
                    <input
                      type="file"
                      accept=".pdf,application/pdf"
                      onChange={(e) => selectFile(e.target.files[0])}
                    />
                    <UploadCloud size={26} />
                    <b>{file ? file.name : 'Drop a PDF file here, or click to browse'}</b>
                    <span>{file ? 'Click to choose a different file' : 'PDF files only'}</span>
                    {file && <span className="file-meta">{formatBytes(file.size)}</span>}
                  </label>

                  {file && (
                    <div style={{ marginTop: 8, textAlign: 'right' }}>
                      <button type="button" className="ghost" onClick={() => setFile(null)}>
                        <X size={13} /> Clear file
                      </button>
                    </div>
                  )}

                  <div className="field">
                    <label htmlFor="target-role">
                      Target role <small>Optional</small>
                    </label>
                    <input
                      id="target-role"
                      list="role-suggestions"
                      value={role}
                      onChange={(e) => setRole(e.target.value)}
                      placeholder="e.g. Medical Consultant, Backend Python Developer"
                    />
                    <datalist id="role-suggestions">
                      {roleSuggestions.map((item) => (
                        <option key={item.title} value={item.title}>
                          {item.category}
                        </option>
                      ))}
                    </datalist>
                  </div>

                  <div className="field">
                    <label htmlFor="target-industry">
                      Industry <small>Optional</small>
                    </label>
                    <input
                      id="target-industry"
                      value={industry}
                      onChange={(e) => setIndustry(e.target.value)}
                      placeholder="e.g. Healthcare, SaaS, Finance"
                    />
                  </div>

                  <div className="field">
                    <label htmlFor="target-resp">
                      Key responsibilities <small>Optional</small>
                    </label>
                    <textarea
                      id="target-resp"
                      rows="2"
                      value={responsibilities}
                      maxLength={2000}
                      onChange={(e) => setResponsibilities(e.target.value)}
                      placeholder="e.g. Patient consultation, differential diagnosis, treatment planning..."
                    />
                  </div>

                  <div className="field">
                    <label htmlFor="job-desc">
                      Job description <small className="num">{job.length.toLocaleString()} / 12,000</small>
                    </label>
                    <textarea
                      id="job-desc"
                      rows="6"
                      value={job}
                      maxLength={12000}
                      onChange={(e) => setJob(e.target.value)}
                      placeholder="Paste a job description to check matched and missing skills..."
                    />
                    <p>
                      Leave blank to auto-generate a role benchmark from your Target role (if
                      entered), or run general resume checks.
                    </p>
                  </div>

                  {error && (
                    <div className="error">
                      <span>{error}</span>
                      <button type="button" onClick={() => setError('')} aria-label="Dismiss error">
                        <X size={15} />
                      </button>
                    </div>
                  )}

                  <button type="submit" className="primary wide" disabled={busy}>
                    {busy ? (
                      <>
                        <LoaderCircle size={15} className="spin" /> Analyzing resume…
                      </>
                    ) : (
                      <>
                        Run analysis <ArrowRight size={15} />
                      </>
                    )}
                  </button>
                </form>

                <aside className="card">
                  <div className="card-heading">
                    <div>
                      <h2>What gets checked</h2>
                      <p>Deterministic rule-based checks</p>
                    </div>
                  </div>

                  <ul className="info-list">
                    <li>Extracts selectable text and page count via PyMuPDF</li>
                    <li>Detects candidate name, email, phone, and core resume sections</li>
                    <li>Extracts domain &amp; technical skills along with exact resume lines</li>
                    <li>Selects the right benchmark using job title, industry &amp; responsibilities</li>
                    <li>
                      Compares overlap against a pasted job description or generates a benchmark JD
                      from your target role
                    </li>
                  </ul>

                  <hr className="divider" />

                  <p style={{ margin: 0, fontSize: 12.5, color: 'var(--text-muted)', lineHeight: 1.55 }}>
                    Scanned image PDFs without a text layer are rejected because OCR is not enabled.
                    Scores are heuristic indicators, not an official ATS score.
                  </p>
                </aside>
              </div>
            </>
          )}

          {page === 'analyze' && current && (
            <>
              <div className="report-actions">
                <button type="button" className="secondary" onClick={() => setCurrent(null)}>
                  ← New analysis
                </button>
                <button
                  type="button"
                  className="primary"
                  disabled={downloading}
                  onClick={() => handleDownload(current.id)}
                >
                  {downloading ? (
                    <>
                      <LoaderCircle size={15} className="spin" /> Preparing PDF…
                    </>
                  ) : (
                    <>
                      <ArrowDownToLine size={15} /> Download PDF report
                    </>
                  )}
                </button>
              </div>

              {error && (
                <div className="error" style={{ marginBottom: 14 }}>
                  <span>{error}</span>
                  <button type="button" onClick={() => setError('')} aria-label="Dismiss error">
                    <X size={15} />
                  </button>
                </div>
              )}

              <section className="card profile-banner">
                <h1>
                  {r.candidate_name && r.candidate_name !== 'Not identified'
                    ? r.candidate_name
                    : 'Resume report'}
                </h1>
                <p className="profile-sub">
                  {current.filename} · {current.target_role || 'General review'} ·{' '}
                  {formatDate(current.created_at)}
                </p>

                <div className="profile-meta">
                  <span className="meta-chip">
                    <Mail size={13} />
                    {r.contact_email || 'Not identified'}
                  </span>
                  <span className="meta-chip">
                    <Phone size={13} />
                    {r.contact_phone || 'Not identified'}
                  </span>
                  {r.page_count != null && (
                    <span className="meta-chip">
                      <FileText size={13} />
                      {r.page_count} {r.page_count === 1 ? 'page' : 'pages'}
                    </span>
                  )}
                  <span className="meta-chip" title="Saved locally for future reference">
                    <Check size={13} color="var(--good)" />
                    {current.saved_files?.pdf ? 'PDF report saved' : 'Saved in history'}
                  </span>
                </div>
              </section>

              <div className="score-grid">
                <div className="score-card">
                  <ScoreGauge
                    value={r.quality_score}
                    label="Resume quality score"
                    sublabel={`${r.quality_score ?? 0}`}
                  />
                  <div className="score-info">
                    <small>Resume quality</small>
                    <h3>{r.quality_score}/100</h3>
                    <p>
                      {passedChecks} of {qualityChecksEntries.length} section & readability checks
                      passed.
                    </p>
                  </div>
                </div>

                <div className="score-card">
                  <ScoreGauge
                    value={r.job_match_score}
                    label="Job match score"
                    sublabel={`${r.job_match_score ?? 0}%`}
                    isMatch
                  />
                  <div className="score-info" style={{ flex: 1 }}>
                    <small>
                      {r.match_source === 'target_role' ? 'Estimated role fit' : 'Job description match'}
                    </small>
                    <h3 style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                      <span>{r.job_match_score == null ? 'N/A' : `${r.job_match_score}%`}</span>
                      {r.role_prediction && (
                        <span
                          className={`fit-tag ${
                            r.role_prediction === 'Strong fit'
                              ? 'strong'
                              : r.role_prediction === 'Emerging fit' || r.role_prediction === 'Early stage'
                                ? 'emerging'
                                : ''
                          }`}
                        >
                          {r.role_prediction}
                        </span>
                      )}
                    </h3>
                    <p>{r.score_explanation}</p>
                    {r.keyword_coverage != null && (
                      <div className="coverage-bar" title={`Skill coverage: ${r.keyword_coverage}%`}>
                        <div style={{ width: `${r.keyword_coverage}%` }} />
                      </div>
                    )}
                  </div>
                </div>
              </div>

              <div className="metrics report-metrics">
                {renderMetric('Skills found', r.detected_skills?.length || 0, 'Detected in resume text', Zap)}
                {renderMetric(
                  'Matched skills',
                  r.job_match_score == null ? 'N/A' : r.matched_skills?.length || 0,
                  'Present in job description',
                  Check
                )}
                {renderMetric(
                  'Missing skills',
                  r.job_match_score == null ? 'N/A' : r.missing_skills?.length || 0,
                  'Listed in job description',
                  BriefcaseBusiness
                )}
              </div>

              {r.professional_summary && (
                <Panel title="Summary" right={<UserRound size={15} color="var(--text-muted)" />}>
                  <p className="summary-quote">{r.professional_summary}</p>
                </Panel>
              )}

              <div className="report-grid">
                <Panel
                  title="Detected skills & resume context"
                  right={
                    (r.detected_skills || []).length > 0 && (
                      <button
                        type="button"
                        className="ghost"
                        onClick={() =>
                          setEvidenceMode((m) => (m === 'focused' ? 'all' : 'focused'))
                        }
                      >
                        {evidenceMode === 'focused' ? 'Show all' : 'Single view'}
                      </button>
                    )
                  }
                >
                  {(r.detected_skills || []).length ? (
                    <>
                      <div className="chips">
                        {r.detected_skills.map((skill) => (
                          <button
                            type="button"
                            key={skill}
                            className={`skill-chip ${
                              evidenceMode === 'focused' && selectedSkill === skill ? 'selected' : ''
                            }`}
                            onClick={() => {
                              setSelectedSkill(skill);
                              setEvidenceMode('focused');
                            }}
                          >
                            {skill}
                          </button>
                        ))}
                      </div>

                      {evidenceMode === 'focused' && selectedSkill && (
                        <div className="evidence-box">
                          <small>Matched line · {selectedSkill}</small>
                          <p>{r.skill_evidence?.[selectedSkill] || selectedSkill}</p>
                        </div>
                      )}

                      {evidenceMode === 'all' && (
                        <div className="evidence-list" style={{ marginTop: 12 }}>
                          {r.detected_skills.map((skill) => (
                            <div className="evidence-item" key={skill}>
                              <b>{skill}</b>
                              <span>{r.skill_evidence?.[skill] || skill}</span>
                            </div>
                          ))}
                        </div>
                      )}
                    </>
                  ) : (
                    <p style={{ margin: 0, color: 'var(--text-muted)', fontSize: 13 }}>
                      No recognised technical skills were found in this PDF.
                    </p>
                  )}
                </Panel>

                <Panel title="Section checklist">
                  {qualityChecksEntries.map(([label, ok]) => (
                    <div className="check-row" key={label}>
                      <span>{label}</span>
                      <span className={ok ? 'good' : 'bad'}>
                        {ok ? 'Detected' : 'Missing'}
                      </span>
                    </div>
                  ))}
                </Panel>

                <Panel title="Strengths">
                  <ul>
                    {(r.strengths || []).map((x) => (
                      <li key={x}>{x}</li>
                    ))}
                  </ul>
                </Panel>

                <Panel title="Areas to improve">
                  <ul>
                    {(r.improvements || []).map((x) => (
                      <li key={x}>{x}</li>
                    ))}
                  </ul>
                </Panel>

                {(r.education?.length > 0 || r.experience_summary?.length > 0) && (
                  <>
                    <Panel
                      title="Education"
                      right={<GraduationCap size={15} color="var(--text-muted)" />}
                    >
                      {r.education?.length ? (
                        <ul>
                          {r.education.map((item, i) => (
                            <li key={i}>{item}</li>
                          ))}
                        </ul>
                      ) : (
                        <p style={{ margin: 0, color: 'var(--text-muted)', fontSize: 13 }}>
                          No education lines extracted.
                        </p>
                      )}
                    </Panel>

                    <Panel
                      title="Experience & projects"
                      right={<BriefcaseBusiness size={15} color="var(--text-muted)" />}
                    >
                      {r.experience_summary?.length ? (
                        <ul>
                          {r.experience_summary.map((item, i) => (
                            <li key={i}>{item}</li>
                          ))}
                        </ul>
                      ) : (
                        <p style={{ margin: 0, color: 'var(--text-muted)', fontSize: 13 }}>
                          No experience or project lines extracted.
                        </p>
                      )}
                    </Panel>
                  </>
                )}
              </div>

              <Panel title="Recommendations">
                {(r.suggestions || []).map((s, i) => (
                  <div className="recommend" key={i}>
                    <b>{s.area}</b>
                    <p>{s.issue}</p>
                    <span>{s.recommendation}</span>
                  </div>
                ))}
              </Panel>

              <Panel
                title="Suggested jobs for this resume"
                right={
                  <span style={{ fontSize: 12, color: 'var(--text-muted)' }}>
                    {suggestedJobs.length} role{suggestedJobs.length === 1 ? '' : 's'}
                  </span>
                }
              >
                {suggestedJobs.length ? (
                  <div className="jobs-grid">
                    {suggestedJobs.map((jobItem) => {
                      const fitClass =
                        jobItem.fit_level === 'Strong fit'
                          ? 'strong'
                          : jobItem.fit_level === 'Emerging fit'
                            ? 'emerging'
                            : '';
                      return (
                        <article className="job-card" key={jobItem.title}>
                          <div className="job-head">
                            <div>
                              <span className="job-cat">{jobItem.category}</span>
                              <h4>{jobItem.title}</h4>
                            </div>
                            <div className="job-score">
                              <b>{jobItem.match_score}%</b>
                              <span className={`fit-tag ${fitClass}`}>{jobItem.fit_level}</span>
                            </div>
                          </div>

                          <div className="coverage-bar" style={{ marginTop: 0 }}>
                            <div style={{ width: `${jobItem.match_score}%` }} />
                          </div>

                          <p className="job-desc">{jobItem.summary}</p>
                          <p className="job-reason">{jobItem.reason}</p>

                          <div className="job-tags">
                            {(jobItem.matched_skills || []).map((skill) => (
                              <span className="hit" key={`hit-${skill}`}>
                                ✓ {skill}
                              </span>
                            ))}
                            {(jobItem.missing_skills || []).map((skill) => (
                              <span className="gap" key={`gap-${skill}`}>
                                + {skill}
                              </span>
                            ))}
                          </div>

                          <div className="job-foot">
                            <button
                              type="button"
                              className="ghost"
                              onClick={() => applySuggestedJob(jobItem)}
                            >
                              Test against this role <ArrowRight size={13} />
                            </button>
                          </div>
                        </article>
                      );
                    })}
                  </div>
                ) : (
                  <p style={{ margin: 0, color: 'var(--text-muted)', fontSize: 13 }}>
                    No suggested roles because no recognised technical skills were found in this
                    resume.
                  </p>
                )}
              </Panel>

              {r.generated_job_description && (
                <Panel
                  title="Generated job description (from target role)"
                  right={
                    <button
                      type="button"
                      className="ghost"
                      onClick={() => {
                        setRole(current.target_role || r.matched_role_profile || '');
                        setJob(r.generated_job_description);
                        setCurrent(null);
                        setPage('analyze');
                      }}
                    >
                      Edit &amp; re-run <ArrowRight size={13} />
                    </button>
                  }
                >
                  <div className="generated-jd">{r.generated_job_description}</div>
                </Panel>
              )}

              {r.job_match_score != null && (
                <Panel
                  title={
                    r.match_source === 'target_role'
                      ? `Target role skill comparison${r.matched_role_profile ? ` (${r.matched_role_profile})` : ''}`
                      : 'Job description skill breakdown'
                  }
                >
                  {(r.skill_matches || []).map((s) => (
                    <div className="check-row" key={s.name}>
                      <span className="skill-row-name">
                        {s.name}
                        {s.importance === 'high' && (
                          <small className="priority-tag required">Required</small>
                        )}
                        {s.importance === 'low' && (
                          <small className="priority-tag">Supporting</small>
                        )}
                      </span>
                      <span className={s.status === 'matched' ? 'good' : 'bad'}>{s.status}</span>
                    </div>
                  ))}
                </Panel>
              )}

              {r.formatting_feedback?.length > 0 && (
                <Panel title="Formatting notes">
                  <ul>
                    {r.formatting_feedback.map((note, i) => (
                      <li key={i}>{note}</li>
                    ))}
                  </ul>
                </Panel>
              )}

              <p className="disclaimer">{r.disclaimer}</p>
            </>
          )}

          {page === 'history' && (
            <>
              <div className="page-header">
                <div>
                  <h1>Analysis history</h1>
                  <p>Reopen or remove previously saved resume reviews.</p>
                </div>
              </div>

              <div className="toolbar">
                <div className="search-box">
                  <Search size={15} />
                  <input
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                    placeholder="Filter by filename or role..."
                  />
                </div>

                <button type="button" className="secondary" onClick={refresh}>
                  <RefreshCw size={14} /> Refresh
                </button>
              </div>

              {filtered.length ? (
                <div className="list">
                  {filtered.map((x) => (
                    <div className="list-row" key={x.id}>
                      <FileText size={16} className="row-icon" />
                      <button
                        type="button"
                        className="history-name"
                        onClick={() => openAnalysis(x.id)}
                      >
                        <b>{x.filename}</b>
                        <small>
                          {x.target_role || 'General review'} · {formatDate(x.created_at)}
                        </small>
                      </button>

                      <span
                        className="score-pill good has-tip"
                        data-tip={`Resume Quality (${x.quality_score}/100) — Sections, contact info, skills & clarity`}
                        aria-label={`Resume quality score ${x.quality_score} out of 100`}
                      >
                        {x.quality_score}/100
                      </span>
                      <span
                        className={`score-pill has-tip ${x.match_score == null ? 'muted' : ''}`}
                        data-tip={
                          x.match_score == null
                            ? 'Job Match: Not calculated (no job description or target role)'
                            : `Job Match (${x.match_score}%) — Skill overlap${x.target_role ? ` for ${x.target_role}` : ''}`
                        }
                        aria-label={
                          x.match_score == null
                            ? 'No job match score'
                            : `Job match score ${x.match_score} percent`
                        }
                      >
                        {x.match_score == null ? 'N/A' : `${x.match_score}%`}
                      </span>

                      {confirmDeleteId === x.id ? (
                        <div className="confirm-group">
                          <button
                            type="button"
                            className="confirm-yes"
                            onClick={() => handleDelete(x.id)}
                          >
                            Delete
                          </button>
                          <button
                            type="button"
                            className="confirm-no"
                            onClick={() => setConfirmDeleteId(null)}
                          >
                            Cancel
                          </button>
                        </div>
                      ) : (
                        <button
                          type="button"
                          className="delete"
                          onClick={() => setConfirmDeleteId(x.id)}
                          title="Delete analysis"
                          aria-label={`Delete ${x.filename}`}
                        >
                          <Trash2 size={14} />
                        </button>
                      )}
                    </div>
                  ))}
                </div>
              ) : (
                <Empty
                  onStart={() => {
                    setCurrent(null);
                    setPage('analyze');
                  }}
                />
              )}
            </>
          )}

          <footer>
            <span>Hirely</span>
            <span>Local rule-based resume analysis</span>
          </footer>
        </div>
      </main>
    </div>
  );
}
