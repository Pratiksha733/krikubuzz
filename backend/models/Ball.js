import mongoose from 'mongoose';

const ballSchema = new mongoose.Schema(
  {
    matchId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Match',
      required: true,
    },
    seq: {
      type: Number,
      required: true,
      min: 1,
    },
    innings: {
      type: Number,
      required: true,
      min: 1,
      max: 2,
    },
    over: {
      type: Number,
      required: true,
      min: 1,
    },
    ball: {
      type: Number,
      required: true,
      min: 1,
      max: 6,
    },
    runs: {
      type: Number,
      default: 0,
      min: 0,
    },
    extras: {
      type: Number,
      default: 0,
      min: 0,
    },
    totalRuns: {
      type: Number,
      required: true,
      min: 0,
    },
    wicket: {
      type: Boolean,
      default: false,
    },
    deliveryType: {
      type: String,
      enum: ['legal', 'wide', 'noball'],
      default: 'legal',
    },
    aiCommentary: {
      type: String,
      default: null,
    },
  },
  {
    timestamps: { createdAt: true, updatedAt: false },
  }
);

ballSchema.index({ matchId: 1, seq: 1 }, { unique: true });

export const Ball = mongoose.model('Ball', ballSchema);
