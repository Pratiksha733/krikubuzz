import { Match } from '../models/Match.js';
import { Ball } from '../models/Ball.js';
import { broadcastToMatch } from './wsManager.js';
import { scoreCompletedOver } from './predictionScoringService.js';
import { generateBallCommentary, generateInningsSummary } from './aiService.js';

const OUTCOMES = [
  { runs: 0, extras: 0, wicket: false, deliveryType: 'legal', weight: 30 },
  { runs: 1, extras: 0, wicket: false, deliveryType: 'legal', weight: 30 },
  { runs: 2, extras: 0, wicket: false, deliveryType: 'legal', weight: 12 },
  { runs: 4, extras: 0, wicket: false, deliveryType: 'legal', weight: 12 },
  { runs: 6, extras: 0, wicket: false, deliveryType: 'legal', weight: 7 },
  { runs: 0, extras: 1, wicket: false, deliveryType: 'wide', weight: 4 },
  { runs: 0, extras: 0, wicket: true, deliveryType: 'legal', weight: 5 },
];

function pickOutcome() {
  const total = OUTCOMES.reduce((s, o) => s + o.weight, 0);
  let r = Math.random() * total;
  for (const o of OUTCOMES) {
    r -= o.weight;
    if (r <= 0) return o;
  }
  return OUTCOMES[0];
}

async function ensureDemoMatchRecord() {
  let match = await Match.findOne({ matchId: 'demo' });
  if (!match) {
    match = await Match.create({
      matchId: 'demo',
      teamA: 'India',
      teamB: 'Australia',
      format: 'T20',
      status: 'in_progress',
      currentInnings: 1,
      currentRuns: 0,
      currentWickets: 0,
      legalBalls: 0,
      currentOver: 1,
    });
  }
  return match;
}

export async function tickDemoSimulator() {
  const match = await ensureDemoMatchRecord();

  // Loop forever: reset when 20 overs (120 legal balls) or 10 wickets reached
  if (match.legalBalls >= 120 || match.currentWickets >= 10) {
    const inningsBalls = await Ball.find({ matchId: match._id }).lean();
    generateInningsSummary(match, inningsBalls)
      .then((summary) => {
        if (!summary) return;
        broadcastToMatch('demo', 'innings_summary', {
          innings: match.currentInnings,
          summary,
        });
        broadcastToMatch(match._id.toString(), 'innings_summary', {
          innings: match.currentInnings,
          summary,
        });
      })
      .catch(() => {});

    await Ball.deleteMany({ matchId: match._id });
    match.currentInnings = match.currentInnings === 1 ? 2 : 1;
    match.currentRuns = 0;
    match.currentWickets = 0;
    match.legalBalls = 0;
    match.currentOver = 1;
    match.status = 'in_progress';
    await match.save();
  }

  const outcome = pickOutcome();
  const lastBall = await Ball.findOne({ matchId: match._id }).sort({ seq: -1 }).lean();
  const seq = (lastBall?.seq || 0) + 1;

  const isLegal = outcome.deliveryType === 'legal';
  const nextLegalBalls = match.legalBalls + (isLegal ? 1 : 0);
  const overNumber = Math.floor(match.legalBalls / 6) + 1;
  const ballInOver = (match.legalBalls % 6) + 1;
  const totalRuns = outcome.runs + outcome.extras;

  const ball = await Ball.create({
    matchId: match._id,
    seq,
    innings: match.currentInnings,
    over: overNumber,
    ball: ballInOver,
    runs: outcome.runs,
    extras: outcome.extras,
    totalRuns,
    wicket: outcome.wicket,
    deliveryType: outcome.deliveryType,
  });

  match.currentRuns += totalRuns;
  if (outcome.wicket) match.currentWickets = Math.min(10, match.currentWickets + 1);
  match.legalBalls = nextLegalBalls;
  match.currentOver = Math.floor(nextLegalBalls / 6) + 1;
  match.status = 'in_progress';
  await match.save();

  if (isLegal && nextLegalBalls % 6 === 0) {
    await scoreCompletedOver(match._id, match.currentInnings, overNumber);
  }

  const payload = { match, ball };
  broadcastToMatch('demo', 'ball_update', payload);
  broadcastToMatch(match._id.toString(), 'ball_update', payload);

  // Non-blocking AI commentary generation
  generateBallCommentary(ball)
    .then(async (commentary) => {
      if (!commentary) return;
      await Ball.updateOne({ _id: ball._id }, { $set: { aiCommentary: commentary } });
      broadcastToMatch('demo', 'ball_commentary', { seq: ball.seq, aiCommentary: commentary });
      broadcastToMatch(match._id.toString(), 'ball_commentary', {
        seq: ball.seq,
        aiCommentary: commentary,
      });
    })
    .catch(() => {});

  return payload;
}

export function startBallSimulator(intervalMs = 3000) {
  console.log(`Ball simulator started for match "demo" (every ${intervalMs}ms)`);
  const timer = setInterval(() => {
    tickDemoSimulator().catch((err) => {
      console.error('Ball simulator tick error:', err.message);
    });
  }, intervalMs);
  return timer;
}
