import mongoose from 'mongoose';
import { Match } from '../models/Match.js';
import { Ball } from '../models/Ball.js';
import { broadcastToMatch } from '../services/wsManager.js';
import { scoreCompletedOver } from '../services/predictionScoringService.js';

async function resolveMatch(idOrMatchId) {
  if (mongoose.Types.ObjectId.isValid(idOrMatchId)) {
    const byId = await Match.findById(idOrMatchId);
    if (byId) return byId;
  }
  return Match.findOne({ matchId: idOrMatchId });
}

export async function getMatches(req, res, next) {
  try {
    const { status, format, team, competition } = req.query;
    const filter = {};
    if (status) filter.status = status;
    if (format) filter.format = new RegExp(format, 'i');
    if (competition) filter.series = new RegExp(competition, 'i');
    if (team) {
      const rx = new RegExp(team, 'i');
      filter.$or = [{ teamA: rx }, { teamB: rx }];
    }

    const matches = await Match.find(filter).sort({ createdAt: -1 }).lean();
    res.status(200).json({
      success: true,
      matches,
    });
  } catch (error) {
    next(error);
  }
}

export async function getMatchById(req, res, next) {
  try {
    const match = await resolveMatch(req.params.id);
    if (!match) {
      return res.status(404).json({ success: false, message: 'Match not found.' });
    }
    res.status(200).json({ success: true, match });
  } catch (error) {
    next(error);
  }
}

export async function getMatchBalls(req, res, next) {
  try {
    const { id } = req.params;
    const since = req.query.since !== undefined ? Number(req.query.since) : 0;

    const match = await resolveMatch(id);
    if (!match) {
      return res.status(404).json({
        success: false,
        message: 'Match not found.',
      });
    }

    const balls = await Ball.find({
      matchId: match._id,
      seq: { $gt: since },
    })
      .sort({ seq: 1 })
      .lean();

    res.status(200).json({
      balls,
    });
  } catch (error) {
    next(error);
  }
}

export async function recordBall(req, res, next) {
  try {
    const match = await resolveMatch(req.params.id);
    if (!match) {
      return res.status(404).json({ success: false, message: 'Match not found.' });
    }

    const { runs = 0, extras = 0, wicket = false, deliveryType = 'legal' } = req.body;
    const lastBall = await Ball.findOne({ matchId: match._id }).sort({ seq: -1 }).lean();
    const seq = (lastBall?.seq || 0) + 1;

    const isLegal = deliveryType === 'legal';
    const nextLegalBalls = match.legalBalls + (isLegal ? 1 : 0);
    const overNumber = Math.floor(match.legalBalls / 6) + 1;
    const ballInOver = (match.legalBalls % 6) + 1;
    const totalRuns = Number(runs) + Number(extras);

    const ball = await Ball.create({
      matchId: match._id,
      seq,
      innings: match.currentInnings,
      over: overNumber,
      ball: ballInOver,
      runs: Number(runs),
      extras: Number(extras),
      totalRuns,
      wicket: Boolean(wicket),
      deliveryType,
    });

    match.currentRuns += totalRuns;
    if (wicket) match.currentWickets = Math.min(10, match.currentWickets + 1);
    match.legalBalls = nextLegalBalls;
    match.currentOver = Math.floor(nextLegalBalls / 6) + 1;
    if (match.status === 'not_started') match.status = 'in_progress';
    await match.save();

    if (isLegal && nextLegalBalls % 6 === 0) {
      await scoreCompletedOver(match._id, match.currentInnings, overNumber);
    }

    const payload = { match, ball };
    broadcastToMatch(req.params.id, 'ball_update', payload);
    if (match._id.toString() !== req.params.id) {
      broadcastToMatch(match._id.toString(), 'ball_update', payload);
    }

    res.status(201).json({ success: true, ...payload });
  } catch (error) {
    next(error);
  }
}
