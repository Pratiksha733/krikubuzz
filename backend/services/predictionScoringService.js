import { Ball } from '../models/Ball.js';
import { Prediction } from '../models/Prediction.js';

const BUCKET_ORDER = ['0-5', '6-10', '11+'];

export function getBucketForRuns(runs) {
  if (runs <= 5) return '0-5';
  if (runs <= 10) return '6-10';
  return '11+';
}

export function calculateBucketPoints(predictedBucket, actualRuns) {
  const actualBucket = getBucketForRuns(actualRuns);
  const predIdx = BUCKET_ORDER.indexOf(predictedBucket);
  const actualIdx = BUCKET_ORDER.indexOf(actualBucket);

  if (predIdx === -1 || actualIdx === -1) return { points: 0, status: 'lost' };

  const diff = Math.abs(predIdx - actualIdx);
  if (diff === 0) return { points: 10, status: 'won' };
  if (diff === 1) return { points: 3, status: 'lost' };
  return { points: 0, status: 'lost' };
}

/**
 * Scores all pending predictions for a completed over using stored Ball records.
 * Ensures each prediction is scored only once (status === 'pending').
 */
export async function scoreCompletedOver(matchObjectId, innings, over) {
  const balls = await Ball.find({
    matchId: matchObjectId,
    innings,
    over,
  }).lean();

  const legalDeliveries = balls.filter((b) => b.deliveryType === 'legal').length;
  if (legalDeliveries < 6) {
    return { scoredCount: 0, reason: 'Over is not yet completed (fewer than 6 legal deliveries).' };
  }

  const actualRuns = balls.reduce((sum, b) => sum + (b.totalRuns || 0), 0);
  const pendingPredictions = await Prediction.find({
    matchId: matchObjectId,
    innings,
    over,
    status: 'pending',
  });

  let scoredCount = 0;
  for (const pred of pendingPredictions) {
    const { points, status } = calculateBucketPoints(pred.bucket, actualRuns);
    pred.points = points;
    pred.status = status;
    await pred.save();
    scoredCount += 1;
  }

  return { scoredCount, actualRuns };
}
