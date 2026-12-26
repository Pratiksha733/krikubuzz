import mongoose from 'mongoose';

const chatSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    matchId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Match',
      required: false,
    },
    matchSlug: {
      type: String,
      trim: true,
      index: true,
    },
    text: {
      type: String,
      required: [true, 'Message text is required'],
      trim: true,
      maxlength: [500, 'Message cannot exceed 500 characters'],
    },
  },
  {
    timestamps: { createdAt: true, updatedAt: false },
  }
);

chatSchema.index({ matchId: 1, createdAt: -1 });
chatSchema.index({ matchSlug: 1, createdAt: -1 });

export const Chat = mongoose.model('Chat', chatSchema);
