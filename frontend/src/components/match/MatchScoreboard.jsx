import { useState } from 'react';
import { Bell, BellOff } from 'lucide-react';
import { Card } from '../common/Card';
import { Button } from '../common/Button';
import { StatusBadge } from '../common/StatusBadge';
import { LoadingState, EmptyState } from '../common/StateFeedback';
import './MatchScoreboard.css';

export function MatchScoreboard({ match, isLoading = false }) {
  const [alertsEnabled, setAlertsEnabled] = useState(
    () => localStorage.getItem('krikbuzz_wicket_alerts') === 'true'
  );

  const toggleAlerts = async () => {
    if (alertsEnabled) {
      localStorage.setItem('krikbuzz_wicket_alerts', 'false');
      setAlertsEnabled(false);
      return;
    }
    if (!('Notification' in window)) return;
    const perm = await Notification.requestPermission();
    if (perm === 'granted') {
      localStorage.setItem('krikbuzz_wicket_alerts', 'true');
      setAlertsEnabled(true);
    }
  };

  if (isLoading) {
    return <LoadingState message="Loading match scoreboard..." />;
  }

  if (!match) {
    return (
      <EmptyState
        title="Match not available"
        description="We couldn't find scoreboard data for this match."
      />
    );
  }

  const {
    series,
    format,
    venue,
    status,
    statusText,
    currentInnings,
    target,
    battingTeam,
    bowlingTeam,
    currentOver,
    batters = [],
  } = match;

  const statusVariant =
    status === 'completed' ? 'success' : status === 'not_started' ? 'neutral' : 'warning';

  return (
    <Card className="kb-scoreboard" padding="lg" elevated>
      <div className="kb-scoreboard__top">
        <div>
          <span className="kb-scoreboard__series">{series}</span>
          <span className="kb-scoreboard__meta">
            {format} • {venue}
          </span>
        </div>
        <div className="kb-scoreboard__badges">
          <StatusBadge label={statusText || 'Demo Fixture'} variant={statusVariant} />
          <StatusBadge label={`Innings ${currentInnings}`} variant="info" />
          {'Notification' in window && (
            <Button
              variant="ghost"
              size="sm"
              onClick={toggleAlerts}
              aria-label={alertsEnabled ? 'Disable wicket alerts' : 'Enable wicket alerts'}
            >
              {alertsEnabled ? <Bell size={15} /> : <BellOff size={15} />}
              <span>{alertsEnabled ? 'Wicket Alerts On' : 'Wicket Alerts'}</span>
            </Button>
          )}
        </div>
      </div>

      {status === 'not_started' ? (
        <div className="kb-scoreboard__not-started">
          <div className="kb-scoreboard__vs">
            <span>{battingTeam.name}</span>
            <span className="kb-scoreboard__vs-sep">vs</span>
            <span>{bowlingTeam.name}</span>
          </div>
          <p className="kb-scoreboard__sub">Match has not started yet.</p>
        </div>
      ) : (
        <>
          <div className="kb-scoreboard__teams">
            <div className="kb-scoreboard__batting">
              <div className="kb-scoreboard__team-id">
                <span
                  className="kb-scoreboard__avatar"
                  style={{ backgroundColor: battingTeam.color }}
                >
                  {battingTeam.shortName}
                </span>
                <div>
                  <h2 className="kb-scoreboard__team-name">{battingTeam.name}</h2>
                  <span className="kb-scoreboard__role">Batting</span>
                </div>
              </div>

              <div className="kb-scoreboard__score-block">
                <div className="kb-scoreboard__runs mono">
                  {battingTeam.runs}/{battingTeam.wickets}
                </div>
                <div className="kb-scoreboard__overs mono">
                  ({battingTeam.overs} ov) • CRR {battingTeam.runRate}
                </div>
              </div>
            </div>

            <div className="kb-scoreboard__bowling">
              <div className="kb-scoreboard__team-id">
                <span
                  className="kb-scoreboard__avatar kb-scoreboard__avatar--sm"
                  style={{ backgroundColor: bowlingTeam.color }}
                >
                  {bowlingTeam.shortName}
                </span>
                <div>
                  <span className="kb-scoreboard__team-name--sm">{bowlingTeam.name}</span>
                  <span className="kb-scoreboard__role">
                    {bowlingTeam.runs}/{bowlingTeam.wickets} ({bowlingTeam.overs} ov)
                  </span>
                </div>
              </div>
              {target && (
                <div className="kb-scoreboard__target">
                  <span>Target: <strong className="mono">{target}</strong></span>
                  {battingTeam.requiredRunRate && (
                    <span className="kb-scoreboard__rrr">RRR {battingTeam.requiredRunRate}</span>
                  )}
                </div>
              )}
            </div>
          </div>

          {currentOver && (
            <div className="kb-scoreboard__over-bar">
              <div className="kb-scoreboard__over-info">
                <span className="kb-scoreboard__over-label">
                  Over {currentOver.overNumber} • {currentOver.bowler}
                </span>
                <div className="kb-scoreboard__balls">
                  {currentOver.balls.map((ball, idx) => (
                    <span
                      key={idx}
                      className={`kb-ball-chip ${
                        ball === '4'
                          ? 'kb-ball-chip--four'
                          : ball === '6'
                          ? 'kb-ball-chip--six'
                          : ball === 'W'
                          ? 'kb-ball-chip--wicket'
                          : ''
                      }`}
                    >
                      {ball}
                    </span>
                  ))}
                </div>
              </div>

              {batters.length > 0 && (
                <div className="kb-scoreboard__batters">
                  {batters.map((b) => (
                    <div key={b.name} className="kb-batter-pill">
                      <span className="kb-batter-pill__name">
                        {b.name}
                        {b.onStrike ? '*' : ''}
                      </span>
                      <span className="kb-batter-pill__stat mono">
                        {b.runs} ({b.balls})
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </>
      )}
    </Card>
  );
}
