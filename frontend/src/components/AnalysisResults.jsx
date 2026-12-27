
import {
  CheckCircle2,
  AlertCircle,
  Lightbulb,
  Download,
  FileText,
  Sparkles
} from 'lucide-react';

import ScoreCard from './ScoreCard';

function List({ items, empty = 'Nothing identified.' }) {
  return items?.length ? (
    <ul className="clean-list">
      {items.map((item, index) => (
        <li key={index}>{item}</li>
      ))}
    </ul>
  ) : (
    <p className="muted">{empty}</p>
  );
}

export default function AnalysisResults({
  data,
  onDownload,
  downloading
}) {
  const r = data.result || {};

  // Check whether a job description was supplied.
  const scoreUnavailable =
    /job description.*(not supplied|required|not provided)|requires a job description/i.test(
      r.score_explanation || ''
    );

  return (
    <div className="results-wrap">

      {/* RESULTS HEADER */}
      <div className="results-heading">
        <div>
          <span className="eyebrow">ANALYSIS COMPLETE</span>
          <h2>Your resume breakdown</h2>
          <p>
            AI-assisted feedback for{' '}
            <b>{r.candidate_name || data.filename}</b>
          </p>
        </div>

        <button
          className="button secondary"
          onClick={onDownload}
          disabled={downloading}
        >
          <Download size={16} />
          {downloading ? 'Preparing…' : 'Download report'}
        </button>
      </div>

      {/* JOB MATCH SCORE */}
      <ScoreCard
        score={r.job_match_score}
        subtitle={r.score_explanation}
        scoreAvailable={!scoreUnavailable}
      />

      {/* METRICS */}
      <div className="metric-grid">

        <div className="metric-card">
          <span>Keyword coverage</span>
          <b>{r.keyword_coverage || 0}%</b>
          <div className="mini-track">
            <i style={{ width: `${r.keyword_coverage || 0}%` }} />
          </div>
        </div>

        <div className="metric-card">
          <span>Skills identified</span>
          <b>{r.detected_skills?.length || 0}</b>
          <small>From resume text</small>
        </div>

        <div className="metric-card">
          <span>Matched skills</span>
          <b>{r.matched_skills?.length || 0}</b>
          <small>Relevant to target role</small>
        </div>

        <div className="metric-card">
          <span>Missing skills</span>
          <b>{r.missing_skills?.length || 0}</b>
          <small>Consider developing</small>
        </div>

      </div>

      {/* STRENGTHS AND IMPROVEMENTS */}
      <div className="two-col">

        <section className="panel">
          <div className="panel-title">
            <CheckCircle2 className="green" />
            <h3>Key strengths</h3>
          </div>
          <List items={r.strengths} />
        </section>

        <section className="panel">
          <div className="panel-title">
            <AlertCircle className="orange" />
            <h3>Areas to improve</h3>
          </div>
          <List items={r.improvements} />
        </section>

      </div>

      {/* SKILL COMPARISON */}
      <section className="panel">
        <div className="panel-title">
          <FileText />
          <h3>Skills comparison</h3>
        </div>

        {r.skill_matches?.length ? (
          <div className="skill-list">
            {r.skill_matches.map((skill, index) => (
              <div className="skill-row" key={index}>
                <span>{skill.name}</span>

                <span className={`status ${skill.status}`}>
                  {skill.status}
                </span>

                <small>{skill.importance} priority</small>
              </div>
            ))}
          </div>
        ) : (
          <p className="muted">
            No job-specific skill comparison was generated.
            Add a job description to enable matching.
          </p>
        )}
      </section>

      {/* AI RECOMMENDATIONS */}
      <section className="panel">
        <div className="panel-title">
          <Sparkles className="purple" />
          <h3>AI recommendations</h3>
        </div>

        {r.suggestions?.length ? (
          <div className="suggestion-list">
            {r.suggestions.map((suggestion, index) => (
              <article className="suggestion" key={index}>
                <span>{suggestion.area}</span>
                <p>
                  <b>Opportunity:</b> {suggestion.issue}
                </p>
                <p>
                  <b>Try this:</b> {suggestion.recommendation}
                </p>
              </article>
            ))}
          </div>
        ) : (
          <p className="muted">No additional recommendations available.</p>
        )}
      </section>

      {/* DETECTED SKILLS AND EDUCATION */}
      <div className="two-col">

        <section className="panel">
          <h3>Detected skills</h3>
          <div className="chips">
            {r.detected_skills?.length ? (
              r.detected_skills.map((skill, index) => (
                <span className="chip" key={index}>
                  {skill}
                </span>
              ))
            ) : (
              <p className="muted">No skills detected.</p>
            )}
          </div>
        </section>

        <section className="panel">
          <h3>Education & experience</h3>

          <b className="subhead">Education</b>
          <List items={r.education} />

          <b className="subhead">Experience</b>
          <List items={r.experience_summary} />
        </section>

      </div>

      {/* FORMATTING FEEDBACK */}
      <section className="panel">
        <div className="panel-title">
          <Lightbulb />
          <h3>Formatting feedback</h3>
        </div>

        <List items={r.formatting_feedback} />
      </section>

      {/* DISCLAIMER */}
      <p className="disclaimer">
        {r.disclaimer}
        {' '}
        ResumeIQ provides informational feedback only.
        It is not an official ATS score, hiring decision,
        or guarantee of interview selection.
      </p>

    </div>
  );
}
