import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Search } from 'lucide-react';
import { Card } from '../components/common/Card';
import { Button } from '../components/common/Button';
import { SectionHeading } from '../components/common/SectionHeading';
import { StatusBadge } from '../components/common/StatusBadge';
import { EmptyState, ErrorState, LoadingState } from '../components/common/StateFeedback';
import { apiRequest } from '../services/apiClient';
import './MatchCentreListPage.css';

const STATUS_TABS = [
  { id: 'all', label: 'All' },
  { id: 'in_progress', label: 'Live' },
  { id: 'not_started', label: 'Upcoming' },
  { id: 'completed', label: 'Completed' },
];

export function MatchCentreListPage() {
  const [matches, setMatches] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(null);
  const [statusFilter, setStatusFilter] = useState('all');
  const [formatFilter, setFormatFilter] = useState('all');
  const [search, setSearch] = useState('');

  const loadMatches = async () => {
    setIsLoading(true);
    setError(null);
    try {
      const [localData, ocData] = await Promise.all([
        apiRequest('/api/matches'),
        apiRequest('/api/opencricket/matches?limit=9').catch(() => ({ data: [] })),
      ]);

      const localMatches = localData.matches || [];
      const ocMatches = (ocData?.data || []).map((m) => ({
        _id: m.id,
        matchId: m.id,
        teamA: m.teams?.[0]?.name || 'Team A',
        teamB: m.teams?.[1]?.name || 'Team B',
        format: m.format || 'Cricket',
        status: 'completed',
        currentRuns: 0,
        currentWickets: 0,
        legalBalls: 0,
        startTime: m.date,
        dataSource: 'opencricket',
        series: m.competition?.name || '',
        venue: m.venue?.name || '',
      }));

      setMatches([...localMatches, ...ocMatches]);
    } catch (err) {
      setError(err.message || 'Unable to load matches.');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadMatches();
  }, []);

  const formats = useMemo(() => {
    const set = new Set(matches.map((m) => m.format).filter(Boolean));
    return ['all', ...Array.from(set)];
  }, [matches]);

  const filtered = useMemo(() => {
    return matches.filter((m) => {
      if (statusFilter !== 'all' && m.status !== statusFilter) return false;
      if (formatFilter !== 'all' && m.format !== formatFilter) return false;
      if (search.trim()) {
        const q = search.trim().toLowerCase();
        const text = `${m.teamA} ${m.teamB} ${m.format} ${m.matchId}`.toLowerCase();
        if (!text.includes(q)) return false;
      }
      return true;
    });
  }, [matches, statusFilter, formatFilter, search]);

  return (
    <div className="container kb-matches-page">
      <SectionHeading
        title="Match Centre"
        subtitle="Browse live, upcoming, and completed matches from the database"
      />

      <div className="kb-matches-controls">
        <div className="kb-matches-tabs" role="tablist">
          {STATUS_TABS.map((t) => (
            <button
              key={t.id}
              type="button"
              role="tab"
              aria-selected={statusFilter === t.id}
              className={`kb-matches-tab ${statusFilter === t.id ? 'kb-matches-tab--active' : ''}`}
              onClick={() => setStatusFilter(t.id)}
            >
              {t.label}
            </button>
          ))}
        </div>

        <div className="kb-matches-filters">
          <div className="kb-search-box">
            <Search size={16} />
            <input
              type="text"
              placeholder="Search teams or match ID..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              aria-label="Search matches"
            />
          </div>

          <select
            className="kb-format-select"
            value={formatFilter}
            onChange={(e) => setFormatFilter(e.target.value)}
            aria-label="Filter by format"
          >
            {formats.map((f) => (
              <option key={f} value={f}>
                {f === 'all' ? 'All Formats' : f}
              </option>
            ))}
          </select>
        </div>
      </div>

      {isLoading ? (
        <LoadingState message="Loading matches..." />
      ) : error ? (
        <ErrorState title="Could not load matches" description={error} onRetry={loadMatches} />
      ) : filtered.length === 0 ? (
        <EmptyState
          title="No matches available"
          description="No matches match your current filter criteria."
        />
      ) : (
        <div className="kb-matches-grid">
          {filtered.map((m) => {
            const overs = `${Math.floor((m.legalBalls || 0) / 6)}.${(m.legalBalls || 0) % 6}`;
            const statusVariant =
              m.status === 'in_progress'
                ? 'success'
                : m.status === 'completed'
                ? 'info'
                : 'neutral';
            return (
              <Card key={m._id || m.matchId} className="kb-match-item" padding="lg">
                <div className="kb-match-item__top">
                  <span className="kb-match-item__format">{m.format}</span>
                  <StatusBadge label={m.status.replace('_', ' ')} variant={statusVariant} />
                </div>
                <h3 className="kb-match-item__teams">
                  {m.teamA} vs {m.teamB}
                </h3>
                <p className="kb-match-item__score mono">
                  {m.currentRuns}/{m.currentWickets} ({overs} ov)
                </p>
                {m.startTime && (
                  <p className="kb-match-item__format" style={{ marginTop: '0.35rem' }}>
                    {new Intl.DateTimeFormat('en-IN', {
                      timeZone: 'Asia/Kolkata',
                      dateStyle: 'medium',
                      timeStyle: 'short',
                    }).format(new Date(m.startTime))}{' '}
                    IST
                  </p>
                )}
                {m.dataSource === 'demo' && (
                  <p className="kb-match-item__format" style={{ marginTop: '0.25rem' }}>
                    Simulated Demo Match
                  </p>
                )}
                <div className="kb-match-item__footer">
                  <Link to={`/match/${m.matchId}`}>
                    <Button variant="primary" size="sm">
                      Match Details <ArrowRight size={14} />
                    </Button>
                  </Link>
                </div>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}
