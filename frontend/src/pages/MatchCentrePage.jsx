import { useEffect, useState } from 'react';
import { useParams, useSearchParams } from 'react-router-dom';
import { MatchScoreboard } from '../components/match/MatchScoreboard';
import { BallCommentaryFeed } from '../components/match/BallCommentaryFeed';
import { MatchPulse } from '../components/match/MatchPulse';
import { PredictionArena } from '../components/predictions/PredictionArena';
import { FanChat } from '../components/chat/FanChat';
import { AskMatchAI } from '../components/ai/AskMatchAI';
import { EmptyState, ErrorState, LoadingState } from '../components/common/StateFeedback';
import { getMatchById } from '../services/matchService';
import { useMatchRealtime } from '../hooks/useMatchRealtime';
import './MatchCentrePage.css';

const TABS = [
  { id: 'overview', label: 'Commentary & Pulse' },
  { id: 'predictions', label: 'Predictions' },
  { id: 'chat', label: 'Fan Chat' },
  { id: 'ai', label: 'Ask Match AI' },
];

export function MatchCentrePage() {
  const { id } = useParams();
  const [searchParams, setSearchParams] = useSearchParams();
  const activeTab = searchParams.get('tab') || 'overview';

  const [matchData, setMatchData] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(null);
  const [isOffline, setIsOffline] = useState(!navigator.onLine);
  const [cachedAt, setCachedAt] = useState(null);

  useMatchRealtime(id);

  useEffect(() => {
    const goOnline = () => setIsOffline(false);
    const goOffline = () => setIsOffline(true);
    window.addEventListener('online', goOnline);
    window.addEventListener('offline', goOffline);
    return () => {
      window.removeEventListener('online', goOnline);
      window.removeEventListener('offline', goOffline);
    };
  }, []);

  useEffect(() => {
    let active = true;
    const cacheKey = `krikbuzz_cached_match_${id}`;
    const load = async () => {
      setIsLoading(true);
      setError(null);
      try {
        const data = await getMatchById(id);
        if (active && data) {
          setMatchData(data);
          const ts = new Date().toISOString();
          setCachedAt(ts);
          localStorage.setItem(cacheKey, JSON.stringify({ data, cachedAt: ts }));
        } else if (active) {
          setMatchData(null);
        }
      } catch (err) {
        const raw = localStorage.getItem(cacheKey);
        if (raw && active) {
          const parsed = JSON.parse(raw);
          setMatchData(parsed.data);
          setCachedAt(parsed.cachedAt);
        } else if (active) {
          setError(err.message);
        }
      } finally {
        if (active) setIsLoading(false);
      }
    };
    load();
    return () => {
      active = false;
    };
  }, [id, isOffline]);

  if (isLoading) {
    return (
      <div className="container">
        <LoadingState message="Loading match centre..." />
      </div>
    );
  }

  if (error) {
    return (
      <div className="container">
        <ErrorState title="Unable to load match" description={error} />
      </div>
    );
  }

  if (!matchData) {
    return (
      <div className="container">
        <EmptyState
          title="Match not found"
          description={`No match data found for ID "${id}". Try the featured demo match.`}
        />
      </div>
    );
  }

  const { match, commentary, overProgression } = matchData;

  return (
    <div className="container kb-match-centre">
      {isOffline && (
        <div
          role="status"
          style={{
            padding: '0.65rem 1rem',
            borderRadius: '10px',
            backgroundColor: 'rgba(245, 158, 11, 0.16)',
            border: '1px solid rgba(245, 158, 11, 0.35)',
            color: '#fcd34d',
            fontSize: '0.88rem',
          }}
        >
          Offline Mode — Showing cached scorecard (not live)
          {cachedAt ? ` • Last updated ${new Date(cachedAt).toLocaleTimeString()}` : ''}
        </div>
      )}
      <MatchScoreboard match={match} />

      <div className="kb-tabs" role="tablist" aria-label="Match Centre Sections">
        {TABS.map((tab) => (
          <button
            key={tab.id}
            type="button"
            role="tab"
            aria-selected={activeTab === tab.id}
            className={`kb-tab ${activeTab === tab.id ? 'kb-tab--active' : ''}`}
            onClick={() => setSearchParams({ tab: tab.id })}
          >
            {tab.label}
          </button>
        ))}
      </div>

      <div className="kb-match-centre__panel">
        {activeTab === 'overview' && (
          <div className="kb-match-centre__overview">
            <MatchPulse overProgression={overProgression} commentary={commentary} />
            <BallCommentaryFeed commentary={commentary} />
          </div>
        )}

        {activeTab === 'predictions' && (
          <PredictionArena
            matchId={id}
            currentInnings={match.currentInnings}
            targetOver={(match.currentOver?.overNumber || 16) + 1}
          />
        )}

        {activeTab === 'chat' && <FanChat matchId={id} />}

        {activeTab === 'ai' && <AskMatchAI matchId={id} />}
      </div>
    </div>
  );
}
