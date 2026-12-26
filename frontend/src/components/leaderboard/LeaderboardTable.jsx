import { Trophy } from 'lucide-react';
import { Card } from '../common/Card';
import { StatusBadge } from '../common/StatusBadge';
import { EmptyState, ErrorState, LoadingState } from '../common/StateFeedback';
import './LeaderboardTable.css';

export function LeaderboardTable({
  entries = [],
  currentUserId = null,
  isLoading = false,
  error = null,
  onRetry,
}) {
  if (isLoading) {
    return <LoadingState message="Loading leaderboard..." />;
  }

  if (error) {
    return <ErrorState title="Could not load leaderboard" description={error} onRetry={onRetry} />;
  }

  if (entries.length === 0) {
    return (
      <EmptyState
        title="No leaderboard entries yet"
        description="Predictions will be scored once overs are completed."
      />
    );
  }

  const topThree = entries.slice(0, 3);

  return (
    <div className="kb-lb-wrap">
      {topThree.length > 0 && (
        <div className="kb-podium" aria-label="Top Three Fans">
          {topThree.map((entry) => (
            <Card
              key={entry.userId}
              className={`kb-podium__card kb-podium__card--${entry.rank}`}
              padding="md"
            >
              <span className={`kb-rank-badge kb-rank-badge--${entry.rank} mono`}>
                #{entry.rank}
              </span>
              <div className="kb-podium__name">{entry.name}</div>
              <div className="kb-podium__points mono">{entry.points} pts</div>
              <div className="kb-podium__meta">
                {entry.correctPredictions} correct
              </div>
            </Card>
          ))}
        </div>
      )}

      <Card padding="none" className="kb-leaderboard">
      <div className="kb-leaderboard__header">
        <span className="kb-leaderboard__title">
          <Trophy size={16} /> Match Standings
        </span>
        <StatusBadge label="Live Standings" variant="success" />
      </div>

      <div className="kb-leaderboard__table-wrap">
        <table className="kb-leaderboard__table">
          <thead>
            <tr>
              <th>Rank</th>
              <th>Fan</th>
              <th>Correct</th>
              <th className="kb-align-right">Points</th>
            </tr>
          </thead>
          <tbody>
            {entries.map((entry) => {
              const isTopThree = entry.rank <= 3;
              const isCurrentUser = currentUserId && entry.userId === currentUserId;
              return (
                <tr
                  key={entry.userId}
                  className={isCurrentUser ? 'kb-leaderboard__row--current' : ''}
                >
                  <td>
                    <span
                      className={`kb-rank-badge ${
                        isTopThree ? `kb-rank-badge--${entry.rank}` : ''
                      } mono`}
                    >
                      #{entry.rank}
                    </span>
                  </td>
                  <td className="kb-leaderboard__name">
                    {entry.name}
                    {isCurrentUser && <span className="kb-you-tag">You</span>}
                  </td>
                  <td className="mono">{entry.correctPredictions}</td>
                  <td className="kb-align-right mono kb-leaderboard__points">{entry.points}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </Card>
    </div>
  );
}
