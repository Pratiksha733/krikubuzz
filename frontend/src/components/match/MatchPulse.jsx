import { Card } from '../common/Card';
import { SectionHeading } from '../common/SectionHeading';
import { StatusBadge } from '../common/StatusBadge';
import { EmptyState } from '../common/StateFeedback';
import './MatchPulse.css';

export function MatchPulse({ overProgression = [], commentary = [] }) {
  if (overProgression.length === 0) {
    return (
      <EmptyState
        title="Match Pulse unavailable"
        description="Detailed ball-by-ball over analytics are not available for this match."
      />
    );
  }

  const maxRuns = Math.max(...overProgression.map((o) => o.runs), 12);
  const foursCount = commentary.filter((c) => c.type === 'boundary').length;
  const sixesCount = commentary.filter((c) => c.type === 'six').length;
  const wicketsCount = overProgression.reduce((acc, o) => acc + o.wickets, 0);
  const totalRecentRuns = overProgression.reduce((acc, o) => acc + o.runs, 0);

  return (
    <section className="kb-pulse">
      <SectionHeading
        title="Match Pulse Analytics"
        subtitle="Derived from available fixture over progression"
        badge={<StatusBadge label="Fixture Data" variant="neutral" />}
      />

      <div className="kb-pulse__grid">
        <Card className="kb-pulse__chart-card" padding="md">
          <div className="kb-pulse__chart-header">
            <h3 className="kb-pulse__card-title">Runs & Wickets by Over</h3>
            <div className="kb-pulse__legend">
              <span className="kb-pulse__legend-item">
                <span className="kb-pulse__dot kb-pulse__dot--runs" /> Runs
              </span>
              <span className="kb-pulse__legend-item">
                <span className="kb-pulse__dot kb-pulse__dot--wicket" /> Wicket
              </span>
            </div>
          </div>

          <div className="kb-pulse__bars" role="img" aria-label="Runs scored per over">
            {overProgression.map((item) => {
              const heightPct = Math.max(12, Math.round((item.runs / maxRuns) * 100));
              return (
                <div key={item.over} className="kb-pulse__bar-col">
                  <span className="kb-pulse__bar-val mono">{item.runs}</span>
                  <div className="kb-pulse__bar-track">
                    <div
                      className={`kb-pulse__bar-fill ${
                        item.wickets > 0 ? 'kb-pulse__bar-fill--wicket' : ''
                      }`}
                      style={{ height: `${heightPct}%` }}
                    />
                  </div>
                  <span className="kb-pulse__bar-label mono">Ov {item.over}</span>
                </div>
              );
            })}
          </div>
        </Card>

        <Card className="kb-pulse__summary-card" padding="md">
          <h3 className="kb-pulse__card-title">Recent Momentum</h3>
          <div className="kb-pulse__stats">
            <div className="kb-pulse__stat">
              <span className="kb-pulse__stat-label">Last {overProgression.length} Overs</span>
              <span className="kb-pulse__stat-value mono">{totalRecentRuns} runs</span>
            </div>
            <div className="kb-pulse__stat">
              <span className="kb-pulse__stat-label">Fours (Feed)</span>
              <span className="kb-pulse__stat-value mono">{foursCount}</span>
            </div>
            <div className="kb-pulse__stat">
              <span className="kb-pulse__stat-label">Sixes (Feed)</span>
              <span className="kb-pulse__stat-value mono">{sixesCount}</span>
            </div>
            <div className="kb-pulse__stat">
              <span className="kb-pulse__stat-label">Wickets (Window)</span>
              <span className="kb-pulse__stat-value mono">{wicketsCount}</span>
            </div>
          </div>
        </Card>
      </div>
    </section>
  );
}
