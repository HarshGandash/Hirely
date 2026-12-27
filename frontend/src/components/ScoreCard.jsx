
export default function ScoreCard({
  score,
  label = 'Job match indicator',
  subtitle = '',
  scoreAvailable = true
}) {
  const safeScore = Math.max(0, Math.min(100, Number(score) || 0));

  return (
    <div className="score-card">
      <div
        className="score-ring"
        style={{
          '--score': scoreAvailable ? `${safeScore}%` : '0%'
        }}
      >
        <div className="score-inner">
          <strong>{scoreAvailable ? `${safeScore}%` : '--'}</strong>
          <span>{scoreAvailable ? 'SCORE' : 'N/A'}</span>
        </div>
      </div>

      <div>
        <span className="eyebrow">{label}</span>

        <h3>
          {!scoreAvailable
            ? 'Job match not calculated'
            : safeScore >= 75
              ? 'Strong alignment'
              : safeScore >= 50
                ? 'Good starting point'
                : 'Room to improve'}
        </h3>

        <p>
          {!scoreAvailable
            ? 'Add a job description to calculate your resume match percentage. Your resume feedback and skill suggestions are still available.'
            : subtitle || 'A comparison of your resume against the supplied job description.'}
        </p>
      </div>
    </div>
  );
}
