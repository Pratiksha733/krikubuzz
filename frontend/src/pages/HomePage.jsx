import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Activity, ArrowRight, Bot, Calendar, CheckCircle2, Trophy } from 'lucide-react';
import { Button } from '../components/common/Button';
import { Card } from '../components/common/Card';
import { SectionHeading } from '../components/common/SectionHeading';
import { StatusBadge } from '../components/common/StatusBadge';
import { EmptyState, LoadingState } from '../components/common/StateFeedback';
import { apiRequest } from '../services/apiClient';
import stadiumHeroImg from '../assets/stadium-hero.jpg';
import './HomePage.css';

function MatchPreviewCard({ match }) {
  const overs = `${Math.floor((match.legalBalls || 0) / 6)}.${(match.legalBalls || 0) % 6}`;
  const isLive = match.status === 'in_progress';
  const isCompleted = match.status === 'completed';

  return (
    <Card className="kb-home-match-card" padding="md">
      <div className="kb-home-match-card__top">
        <span className="kb-home-match-card__format">
          {match.format} {match.dataSource === 'demo' ? '• Demo' : ''}
        </span>
        <StatusBadge
          label={isLive ? 'LIVE' : isCompleted ? 'Completed' : 'Upcoming'}
          variant={isLive ? 'success' : isCompleted ? 'info' : 'neutral'}
          dot={isLive}
        />
      </div>
      <h3 className="kb-home-match-card__teams">
        {match.teamA} vs {match.teamB}
      </h3>
      <p className="kb-home-match-card__score mono">
        {match.currentRuns}/{match.currentWickets} ({overs} ov)
      </p>
      {match.startTime && (
        <p className="kb-home-match-card__meta">
          {new Intl.DateTimeFormat('en-IN', {
            timeZone: 'Asia/Kolkata',
            dateStyle: 'medium',
            timeStyle: 'short',
          }).format(new Date(match.startTime))}{' '}
          IST
        </p>
      )}
      <div className="kb-home-match-card__footer">
        <Link to={`/match/${match.matchId}`}>
          <Button variant="primary" size="sm">
            {isLive ? 'View Match' : isCompleted ? 'View Scorecard' : 'View Details'}{' '}
            <ArrowRight size={14} />
          </Button>
        </Link>
      </div>
    </Card>
  );
}

export function HomePage() {
  const [matches, setMatches] = useState([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    let active = true;
    Promise.all([
      apiRequest('/api/matches').catch(() => ({ matches: [] })),
      apiRequest('/api/opencricket/matches?limit=6').catch(() => ({ data: [] })),
    ])
      .then(([localData, ocData]) => {
        if (!active) return;
        const localMatches = localData?.matches || [];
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
        }));
        setMatches([...localMatches, ...ocMatches]);
      })
      .finally(() => {
        if (active) setIsLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const liveMatches = matches.filter((m) => m.status === 'in_progress');
  const upcomingMatches = matches.filter((m) => m.status === 'not_started');
  const completedMatches = matches.filter((m) => m.status === 'completed');

  return (
    <div className="kb-home-wrap">
      {/* Two-Column Broadcast Hero */}
      <section className="kb-stadium-hero">
        <div className="container kb-stadium-hero__inner">
          <div className="kb-stadium-hero__content">
            <StatusBadge label="Live Cricket Match Centre" variant="success" dot />
            <h1 className="kb-stadium-hero__title">
              Every Ball. Every Moment. <span className="kb-stadium-hero__accent">Every Emotion.</span>
            </h1>
            <p className="kb-stadium-hero__subtitle">
              Real-time ball-by-ball scorecards, over predictions, fan chat, and Gemini-powered
              match intelligence.
            </p>
            <div className="kb-stadium-hero__actions">
              <Link to="/matches">
                <Button variant="primary" size="lg">
                  Explore Live Matches <ArrowRight size={18} />
                </Button>
              </Link>
              <Link to="/ai">
                <Button variant="secondary" size="lg">
                  <Bot size={18} /> Ask the Match AI
                </Button>
              </Link>
            </div>
          </div>

          <div className="kb-stadium-hero__media">
            <img
              src={stadiumHeroImg}
              alt="International cricket stadium under floodlights"
              className="kb-stadium-hero__img"
            />
            <div className="kb-stadium-hero__img-overlay" />
          </div>
        </div>
      </section>

      <div className="container kb-home-sections">
        {isLoading ? (
          <LoadingState message="Loading live and upcoming fixtures..." />
        ) : (
          <>
            <section>
              <SectionHeading
                title="Live Matches"
                subtitle="Active matches from the Krikbuzz Live backend"
                action={
                  <Link to="/matches">
                    <Button variant="ghost" size="sm">
                      All Matches <ArrowRight size={14} />
                    </Button>
                  </Link>
                }
              />
              {liveMatches.length === 0 ? (
                <EmptyState
                  title="No live matches right now"
                  description="Check back soon or explore upcoming fixtures."
                />
              ) : (
                <div className="kb-home-grid">
                  {liveMatches.slice(0, 3).map((m) => (
                    <MatchPreviewCard key={m._id || m.matchId} match={m} />
                  ))}
                </div>
              )}
            </section>

            <section>
              <SectionHeading
                title="Upcoming Fixtures"
                subtitle="Scheduled matches in Asia/Kolkata (IST)"
              />
              {upcomingMatches.length === 0 ? (
                <EmptyState
                  title="No upcoming fixtures available"
                  description="Upcoming fixtures are not included in the current OpenCricket Starter plan."
                />
              ) : (
                <div className="kb-home-grid">
                  {upcomingMatches.slice(0, 3).map((m) => (
                    <MatchPreviewCard key={m._id || m.matchId} match={m} />
                  ))}
                </div>
              )}
            </section>

            <section>
              <SectionHeading
                title="Recently Completed"
                subtitle="Final scores and results"
              />
              {completedMatches.length === 0 ? (
                <EmptyState
                  title="No completed matches yet"
                  description="Completed match scorecards will appear here."
                />
              ) : (
                <div className="kb-home-grid">
                  {completedMatches.slice(0, 3).map((m) => (
                    <MatchPreviewCard key={m._id || m.matchId} match={m} />
                  ))}
                </div>
              )}
            </section>
          </>
        )}
      </div>
    </div>
  );
}
