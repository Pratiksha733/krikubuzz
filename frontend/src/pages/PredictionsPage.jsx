import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Calendar, CheckCircle2, Target, TrendingUp, Trophy } from 'lucide-react';
import { Card } from '../components/common/Card';
import { Button } from '../components/common/Button';
import { StatusBadge } from '../components/common/StatusBadge';
import { EmptyState, LoadingState } from '../components/common/StateFeedback';
import { PredictionArena } from '../components/predictions/PredictionArena';
import { getMyPredictions } from '../services/predictionService';
import { apiRequest } from '../services/apiClient';
import stadiumHeroImg from '../assets/stadium-hero.jpg';
import './PredictionsPage.css';

const STEPS = [
  { num: 1, icon: Calendar, title: 'Select Match', desc: 'Choose an upcoming or active cricket match.' },
  { num: 2, icon: Target, title: 'Make Prediction', desc: 'Pick your run bucket before the over locks.' },
  { num: 3, icon: Trophy, title: 'Earn Points', desc: '10 pts for exact bucket, 3 pts for adjacent.' },
  { num: 4, icon: TrendingUp, title: 'Rise in Rankings', desc: 'Climb the live fan leaderboard.' },
];

export function PredictionsPage() {
  const [matches, setMatches] = useState([]);
  const [selectedMatch, setSelectedMatch] = useState(null);
  const [myPredictions, setMyPredictions] = useState([]);
  const [filter, setFilter] = useState('all');
  const [loading, setLoading] = useState(true);

  const isLoggedIn = Boolean(localStorage.getItem('krikbuzz_token'));

  useEffect(() => {
    let active = true;
    const load = async () => {
      setLoading(true);
      try {
        const mRes = await apiRequest('/api/matches');
        const list = mRes?.matches || [];
        if (active) {
          setMatches(list);
          if (list.length > 0) setSelectedMatch(list[0]);
        }
        if (isLoggedIn && list.length > 0) {
          const preds = await getMyPredictions(list[0].matchId).catch(() => []);
          if (active) setMyPredictions(preds);
        }
      } finally {
        if (active) setLoading(false);
      }
    };
    load();
    return () => {
      active = false;
    };
  }, [isLoggedIn]);

  const evaluated = myPredictions.filter((p) => p.status !== 'pending');
  const correct = evaluated.filter((p) => p.status === 'won');
  const totalPoints = myPredictions.reduce((sum, p) => sum + (p.points || 0), 0);
  const accuracy = evaluated.length > 0 ? Math.round((correct.length / evaluated.length) * 100) : 0;

  const filteredPredictions = myPredictions.filter((p) => {
    if (filter === 'all') return true;
    if (filter === 'correct') return p.status === 'won';
    if (filter === 'incorrect') return p.status === 'lost';
    if (filter === 'upcoming') return p.status === 'pending';
    return true;
  });

  return (
    <div className="kb-arena">
      {/* Section B: Hero Banner */}
      <section className="kb-arena-hero">
        <div className="container kb-arena-hero__inner">
          <div>
            <StatusBadge label="Krikbuzz Live • Prediction Arena" variant="warning" />
            <h1 className="kb-arena-hero__title">Cricket Prediction Arena</h1>
            <p className="kb-arena-hero__sub">Predict Smart. Play Fair. Earn Points.</p>
            <p className="kb-arena-hero__desc">
              Make your predictions, earn points and climb the leaderboard.
            </p>
          </div>
          <img
            src={stadiumHeroImg}
            alt="Cricket stadium floodlights"
            className="kb-arena-hero__img"
          />
        </div>
      </section>

      <div className="container kb-arena-body">
        {/* Section C: User Statistics Panel */}
        <div className="kb-arena-stats">
          <Card className="kb-stat-box" padding="md">
            <span className="kb-stat-box__label">Total Points</span>
            <strong className="kb-stat-box__val mono">{totalPoints}</strong>
          </Card>
          <Card className="kb-stat-box" padding="md">
            <span className="kb-stat-box__label">Evaluated</span>
            <strong className="kb-stat-box__val mono">{evaluated.length}</strong>
          </Card>
          <Card className="kb-stat-box" padding="md">
            <span className="kb-stat-box__label">Correct</span>
            <strong className="kb-stat-box__val mono">{correct.length}</strong>
          </Card>
          <Card className="kb-stat-box" padding="md">
            <span className="kb-stat-box__label">Accuracy</span>
            <strong className="kb-stat-box__val mono">{accuracy}%</strong>
          </Card>
        </div>

        {/* Section D + E: How It Works Sidebar & Active Match Prediction */}
        <div className="kb-arena-grid">
          <Card className="kb-how-it-works" padding="lg">
            <h2 className="kb-how-it-works__title">How It Works</h2>
            <div className="kb-steps-list">
              {STEPS.map((s) => {
                const Icon = s.icon;
                return (
                  <div key={s.num} className="kb-step-item">
                    <span className="kb-step-num mono">{s.num}</span>
                    <div>
                      <div className="kb-step-title">
                        <Icon size={15} /> {s.title}
                      </div>
                      <p className="kb-step-desc">{s.desc}</p>
                    </div>
                  </div>
                );
              })}
            </div>
            <Link to="/leaderboard" className="kb-arena-lb-cta">
              <Button variant="primary" fullWidth>
                Check Leaderboard
              </Button>
            </Link>
          </Card>

          <div className="kb-arena-main">
            {loading ? (
              <LoadingState message="Loading prediction matches..." />
            ) : !selectedMatch ? (
              <EmptyState
                title="No prediction matches available"
                description="There are currently no active matches open for predictions."
              />
            ) : (
              <PredictionArena
                matchId={selectedMatch.matchId}
                currentInnings={selectedMatch.currentInnings || 1}
                targetOver={(selectedMatch.currentOver || 1) + 1}
              />
            )}
          </div>
        </div>

        {/* Section: My Predictions */}
        <section className="kb-my-preds">
          <div className="kb-my-preds__header">
            <div>
              <h2>My Predictions</h2>
              <p>Track your submitted predictions and see results.</p>
            </div>
            <div className="kb-my-preds__filters">
              {['all', 'upcoming', 'correct', 'incorrect'].map((f) => (
                <button
                  key={f}
                  type="button"
                  className={`kb-filter-pill ${filter === f ? 'kb-filter-pill--active' : ''}`}
                  onClick={() => setFilter(f)}
                >
                  {f.charAt(0).toUpperCase() + f.slice(1)}
                </button>
              ))}
            </div>
          </div>

          {!isLoggedIn ? (
            <EmptyState
              title="Sign in to view your predictions"
              description="Log in to track your submitted predictions and points."
            />
          ) : filteredPredictions.length === 0 ? (
            <EmptyState
              title="No predictions found"
              description="Submit a prediction above to see it tracked here."
            />
          ) : (
            <div className="kb-preds-list">
              {filteredPredictions.map((p) => (
                <Card key={p.id} className="kb-pred-row" padding="md">
                  <div>
                    <strong>
                      Innings {p.innings} • Over {p.over}
                    </strong>
                    <span className="kb-pred-row__bucket">Predicted: {p.bucket} runs</span>
                  </div>
                  <div className="kb-pred-row__right">
                    <StatusBadge
                      label={p.status}
                      variant={p.status === 'won' ? 'success' : p.status === 'lost' ? 'danger' : 'warning'}
                    />
                    <span className="mono">{p.points} pts</span>
                  </div>
                </Card>
              ))}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
