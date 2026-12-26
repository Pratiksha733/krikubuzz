import mongoose from 'mongoose';
import { Match } from '../models/Match.js';
import { Prediction } from '../models/Prediction.js';

const ALLOWED_BUCKETS = ['0-5', '6-10', '11+'];

async function resolveMatch(idOrMatchId) {
  if (mongoose.Types.ObjectId.isValid(idOrMatchId)) {
    const byId = await Match.findById(idOrMatchId);
    if (byId) return byId;
  }
  return Match.findOne({ matchId: idOrMatchId });
}

export async function submitPrediction(req, res, next) {
  try {
    const { innings, over, bucket } = req.body;
    const parsedInnings = Number(innings);
    const parsedOver = Number(over);

    if (![1, 2].includes(parsedInnings)) {
      return res.status(400).json({ success: false, message: 'Innings must be 1 or 2.' });
    }
    if (!Number.isInteger(parsedOver) || parsedOver < 1) {
      return res.status(400).json({ success: false, message: 'Over must be a positive integer.' });
    }
    if (!ALLOWED_BUCKETS.includes(bucket)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid bucket. Allowed values: 0-5, 6-10, 11+.',
      });
    }

    const match = await resolveMatch(req.params.id);
    if (!match) {
      return res.status(404).json({ success: false, message: 'Match not found.' });
    }

    if (match.status === 'completed') {
      return res.status(400).json({
        success: false,
        message: 'Prediction window closed: match is already completed.',
      });
    }

    // Predictions are allowed only before the target over begins
    const isCurrentOrPastInnings = parsedInnings < match.currentInnings;
    const isCurrentOrPastOver =
      parsedInnings === match.currentInnings &&
      match.status === 'in_progress' &&
      parsedOver <= match.currentOver;

    if (isCurrentOrPastInnings || isCurrentOrPastOver) {
      return res.status(400).json({
        success: false,
        message: `Prediction window closed: Over ${parsedOver} has already started.`,
      });
    }

    const existing = await Prediction.findOne({
      userId: req.user.id,
      matchId: match._id,
      innings: parsedInnings,
      over: parsedOver,
    });

    if (existing) {
      return res.status(409).json({
        success: false,
        message: `You have already submitted a prediction for Innings ${parsedInnings}, Over ${parsedOver}.`,
      });
    }

    const prediction = await Prediction.create({
      userId: req.user.id,
      matchId: match._id,
      innings: parsedInnings,
      over: parsedOver,
      bucket,
      status: 'pending',
      points: 0,
    });

    res.status(201).json({
      prediction: {
        id: prediction._id.toString(),
        innings: prediction.innings,
        over: prediction.over,
        bucket: prediction.bucket,
        status: prediction.status,
        points: prediction.points,
      },
    });
  } catch (error) {
    next(error);
  }
}

export async function getMyPredictions(req, res, next) {
  try {
    const match = await resolveMatch(req.params.id);
    if (!match) {
      return res.status(404).json({ success: false, message: 'Match not found.' });
    }

    const predictions = await Prediction.find({
      userId: req.user.id,
      matchId: match._id,
    })
      .sort({ innings: -1, over: -1 })
      .lean();

    res.status(200).json({
      predictions: predictions.map((p) => ({
        id: p._id.toString(),
        innings: p.innings,
        over: p.over,
        bucket: p.bucket,
        status: p.status,
        points: p.points,
      })),
    });
  } catch (error) {
    next(error);
  }
}

export async function getMatchLeaderboard(req, res, next) {
  try {
    const match = await resolveMatch(req.params.id);
    if (!match) {
      return res.status(404).json({ success: false, message: 'Match not found.' });
    }

    const period = ['global', 'weekly', 'monthly'].includes(req.query.period)
      ? req.query.period
      : 'global';

    const matchStage = { matchId: match._id };
    if (period === 'weekly') {
      matchStage.createdAt = { $gte: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000) };
    } else if (period === 'monthly') {
      matchStage.createdAt = { $gte: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000) };
    }

    const aggregated = await Prediction.aggregate([
      { $match: matchStage },
      {
        $group: {
          _id: '$userId',
          points: { $sum: '$points' },
          correctPredictions: {
            $sum: { $cond: [{ $eq: ['$status', 'won'] }, 1, 0] },
          },
          evaluatedPredictions: {
            $sum: { $cond: [{ $ne: ['$status', 'pending'] }, 1, 0] },
          },
        },
      },
      {
        $lookup: {
          from: 'users',
          localField: '_id',
          foreignField: '_id',
          as: 'user',
        },
      },
      { $unwind: '$user' },
      {
        $project: {
          _id: 0,
          userId: { $toString: '$_id' },
          name: '$user.name',
          points: 1,
          correctPredictions: 1,
          evaluatedPredictions: 1,
          accuracy: {
            $cond: [
              { $gt: ['$evaluatedPredictions', 0] },
              {
                $round: [
                  { $multiply: [{ $divide: ['$correctPredictions', '$evaluatedPredictions'] }, 100] },
                  0,
                ],
              },
              0,
            ],
          },
        },
      },
      { $sort: { points: -1, correctPredictions: -1, accuracy: -1, name: 1 } },
    ]);

    const leaderboard = aggregated.map((entry, idx) => ({
      rank: idx + 1,
      ...entry,
    }));

    res.status(200).json({ period, leaderboard });
  } catch (error) {
    next(error);
  }
}
