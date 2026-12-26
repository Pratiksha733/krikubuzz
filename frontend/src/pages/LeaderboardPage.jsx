import { useEffect, useState } from 'react';
import { SectionHeading } from '../components/common/SectionHeading';
import { LeaderboardTable } from '../components/leaderboard/LeaderboardTable';
import { getMatchLeaderboard } from '../services/leaderboardService';
import leaderboardPodiumImg from '../assets/leaderboard-podium.jpg';

const PERIODS = [
  { id: 'global', label: 'Global' },
  { id: 'weekly', label: 'Weekly' },
  { id: 'monthly', label: 'Monthly' },
];

export function LeaderboardPage() {
  const [entries, setEntries] = useState([]);
  const [period, setPeriod] = useState('global');
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(null);

  const loadLeaderboard = async (selectedPeriod = period) => {
    setIsLoading(true);
    setError(null);
    try {
      const data = await getMatchLeaderboard('demo-t20-01', selectedPeriod);
      setEntries(data);
    } catch (err) {
      setError(err.message);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadLeaderboard(period);
  }, [period]);

  const currentUserId = (() => {
    try {
      const u = JSON.parse(localStorage.getItem('krikbuzz_user') || 'null');
      return u?.id || null;
    } catch {
      return null;
    }
  })();

  return (
    <div className="container">
      <SectionHeading
        title="Cricket Champions Arena"
        subtitle="Compete with cricket fans and climb the rankings"
        action={
          <div style={{ display: 'flex', gap: '0.45rem' }}>
            {PERIODS.map((p) => (
              <button
                key={p.id}
                type="button"
                onClick={() => setPeriod(p.id)}
                style={{
                  padding: '0.4rem 0.85rem',
                  borderRadius: '9999px',
                  fontSize: '0.82rem',
                  fontWeight: 600,
                  backgroundColor: period === p.id ? 'var(--cricket-green)' : 'var(--bg-tertiary)',
                  color: period === p.id ? '#0b1220' : 'var(--text-secondary)',
                  border: '1px solid var(--border-color)',
                }}
              >
                {p.label}
              </button>
            ))}
          </div>
        }
      />
      <div
        style={{
          marginBottom: '1.5rem',
          borderRadius: '16px',
          overflow: 'hidden',
          border: '1px solid var(--border-color)',
          maxHeight: '240px',
        }}
      >
        <img
          src={leaderboardPodiumImg}
          alt="Cricket Champions Arena top three podium"
          style={{ width: '100%', height: '240px', objectFit: 'cover', display: 'block' }}
        />
      </div>
      <LeaderboardTable
        entries={entries}
        currentUserId={currentUserId}
        isLoading={isLoading}
        error={error}
        onRetry={() => loadLeaderboard(period)}
      />
    </div>
  );
}
