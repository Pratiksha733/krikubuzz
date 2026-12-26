import mongoose from 'mongoose';

const matchSchema = new mongoose.Schema(
  {
    matchId: {
      type: String,
      required: true,
      unique: true,
      trim: true,
    },
    teamA: {
      type: String,
      required: true,
      trim: true,
    },
    teamB: {
      type: String,
      required: true,
      trim: true,
    },
    format: {
      type: String,
      default: 'T20',
      trim: true,
    },
    status: {
      type: String,
      enum: ['not_started', 'in_progress', 'completed'],
      default: 'not_started',
    },
    currentInnings: {
      type: Number,
      default: 1,
      min: 1,
      max: 2,
    },
    currentRuns: {
      type: Number,
      default: 0,
      min: 0,
    },
    currentWickets: {
      type: Number,
      default: 0,
      min: 0,
      max: 10,
    },
    legalBalls: {
      type: Number,
      default: 0,
      min: 0,
    },
    currentOver: {
      type: Number,
      default: 1,
      min: 1,
    },
    externalProviderId: {
      type: String,
      trim: true,
    },
    dataSource: {
      type: String,
      default: 'demo',
      trim: true,
    },
    series: {
      type: String,
      trim: true,
    },
    venue: {
      type: String,
      trim: true,
    },
    city: {
      type: String,
      trim: true,
    },
    country: {
      type: String,
      trim: true,
    },
    startTime: {
      type: Date,
    },
    normalizedStatus: {
      type: String,
      enum: ['scheduled', 'live', 'completed', 'abandoned', 'postponed', 'cancelled'],
    },
    resultText: {
      type: String,
      trim: true,
    },
    lastSyncedAt: {
      type: Date,
    },
    coverageAvailable: {
      type: Boolean,
      default: false,
    },
  },
  {
    timestamps: true,
  }
);

matchSchema.index({ status: 1 });
matchSchema.index({ externalProviderId: 1 }, { unique: true, sparse: true });

export const Match = mongoose.model('Match', matchSchema);
