import { useEffect, useState } from 'react';
import { CheckCircle2, Lock } from 'lucide-react';
import { Card } from '../common/Card';
import { Button } from '../common/Button';
import { SectionHeading } from '../common/SectionHeading';
import { StatusBadge } from '../common/StatusBadge';
import { getMyPredictions, submitPrediction } from '../../services/predictionService';
import './PredictionArena.css';

const BUCKETS = [
  { id: '0-5', label: '0–5 runs', hint: 'Tight over / wicket' },
  { id: '6-10', label: '6–10 runs', hint: 'Balanced scoring' },
  { id: '11+', label: '11+ runs', hint: 'Big over / boundaries' },
];

export function PredictionArena({ matchId = 'demo-t20-01', currentInnings = 2, targetOver = 17 }) {
  const [selectedBucket, setSelectedBucket] = useState(null);
  const [submittedPrediction, setSubmittedPrediction] = useState(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    const token = localStorage.getItem('krikbuzz_token');
    if (!token) return;

    getMyPredictions(matchId)
      .then((list) => {
        const matchPred = list.find(
          (p) => p.innings === currentInnings && p.over === targetOver
        );
        if (matchPred) {
          setSubmittedPrediction(matchPred);
          setSelectedBucket(matchPred.bucket);
        }
      })
      .catch(() => {
        // Ignore initial fetch errors when match is not yet in DB
      });
  }, [matchId, currentInnings, targetOver]);

  const handleSubmit = async () => {
    if (!selectedBucket || isSubmitting) return;

    if (!localStorage.getItem('krikbuzz_token')) {
      setError('Please log in to submit a prediction.');
      return;
    }

    setIsSubmitting(true);
    setError('');
    try {
      const prediction = await submitPrediction(matchId, {
        innings: currentInnings,
        over: targetOver,
        bucket: selectedBucket,
      });
      setSubmittedPrediction(prediction);
    } catch (err) {
      setError(err.message || 'Unable to submit prediction.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const isLocked = submittedPrediction !== null;

  return (
    <section className="kb-prediction">
      <SectionHeading
        title="Fan Prediction Arena"
        subtitle={`Innings ${currentInnings} • Target Over ${targetOver}`}
        badge={
          submittedPrediction ? (
            <StatusBadge
              label={`${submittedPrediction.status} (${submittedPrediction.points} pts)`}
              variant={submittedPrediction.status === 'won' ? 'success' : 'info'}
            />
          ) : (
            <StatusBadge label="Open" variant="info" />
          )
        }
      />

      <Card padding="lg">
        <p className="kb-prediction__instructions">
          Predict how many runs will be scored in <strong>Over {targetOver}</strong>. Exact
          match earns <strong>10 pts</strong>, adjacent bucket earns <strong>3 pts</strong>.
        </p>

        <div className="kb-prediction__buckets" role="radiogroup" aria-label="Run prediction buckets">
          {BUCKETS.map((bucket) => {
            const isSelected = selectedBucket === bucket.id;
            return (
              <button
                key={bucket.id}
                type="button"
                role="radio"
                aria-checked={isSelected}
                disabled={isLocked || isSubmitting}
                onClick={() => setSelectedBucket(bucket.id)}
                className={`kb-bucket ${isSelected ? 'kb-bucket--selected' : ''}`}
              >
                <span className="kb-bucket__label">{bucket.label}</span>
                <span className="kb-bucket__hint">{bucket.hint}</span>
              </button>
            );
          })}
        </div>

        {error && (
          <div className="kb-prediction__status kb-prediction__status--locked" role="alert" style={{ marginBottom: '1rem' }}>
            <Lock size={16} />
            <span>{error}</span>
          </div>
        )}

        <div className="kb-prediction__footer">
          {submittedPrediction ? (
            <div className="kb-prediction__status kb-prediction__status--submitted">
              <CheckCircle2 size={16} />
              <span>
                Prediction saved for <strong>{submittedPrediction.bucket} runs</strong> — Status:{' '}
                <strong>{submittedPrediction.status}</strong> ({submittedPrediction.points} pts)
              </span>
            </div>
          ) : (
            <Button
              variant="primary"
              disabled={!selectedBucket || isSubmitting}
              onClick={handleSubmit}
            >
              {isSubmitting ? 'Submitting...' : 'Submit Prediction'}
            </Button>
          )}
        </div>
      </Card>
    </section>
  );
}
