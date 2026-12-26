import mongoose from 'mongoose';
import { Chat } from '../models/Chat.js';
import { Match } from '../models/Match.js';
import { moderateMessage } from '../services/moderationService.js';
import { broadcastToMatch } from '../services/wsManager.js';

// In-memory sliding window rate limiter: 5 messages per 10 seconds per user
const userMessageTimestamps = new Map();

function checkChatRateLimit(userId) {
  const now = Date.now();
  const windowMs = 10_000;
  const maxMessages = 5;

  const timestamps = (userMessageTimestamps.get(userId) || []).filter(
    (ts) => now - ts < windowMs
  );

  if (timestamps.length >= maxMessages) {
    return false;
  }

  timestamps.push(now);
  userMessageTimestamps.set(userId, timestamps);
  return true;
}

async function resolveMatch(idOrMatchId) {
  if (mongoose.Types.ObjectId.isValid(idOrMatchId)) {
    const byId = await Match.findById(idOrMatchId);
    if (byId) return byId;
  }
  return Match.findOne({ matchId: idOrMatchId });
}

export async function getChatHistory(req, res, next) {
  try {
    const match = await resolveMatch(req.params.id);
    const query = match ? { $or: [{ matchId: match._id }, { matchSlug: req.params.id }] } : { matchSlug: req.params.id };

    const messages = await Chat.find(query)
      .sort({ createdAt: 1 })
      .limit(100)
      .populate('userId', 'name')
      .lean();

    const formatted = messages.map((m) => ({
      id: m._id.toString(),
      userId: m.userId?._id?.toString() || null,
      sender: m.userId?.name || 'Fan',
      text: m.text,
      createdAt: m.createdAt,
    }));

    res.status(200).json({ messages: formatted });
  } catch (error) {
    next(error);
  }
}

export async function postChatMessage(req, res, next) {
  try {
    const { text } = req.body;
    if (!text || !text.trim()) {
      return res.status(400).json({ success: false, message: 'Message text is required.' });
    }
    if (text.trim().length > 500) {
      return res.status(400).json({ success: false, message: 'Message cannot exceed 500 characters.' });
    }

    const match = await resolveMatch(req.params.id);

    if (!checkChatRateLimit(req.user.id)) {
      return res.status(429).json({
        success: false,
        message: 'You are sending messages too quickly. Please wait before sending another message.',
      });
    }

    const moderation = await moderateMessage(text.trim());
    if (!moderation.approved) {
      return res.status(422).json({
        success: false,
        message: 'Your message could not be sent because it violates chat guidelines.',
      });
    }

    const saved = await Chat.create({
      userId: req.user.id,
      matchId: match?._id || undefined,
      matchSlug: req.params.id,
      text: text.trim(),
    });

    const payload = {
      id: saved._id.toString(),
      userId: req.user.id,
      sender: req.user.name,
      text: saved.text,
      createdAt: saved.createdAt,
    };

    broadcastToMatch(req.params.id, 'chat_message', payload);
    if (match && match._id.toString() !== req.params.id) {
      broadcastToMatch(match._id.toString(), 'chat_message', payload);
    }

    res.status(201).json({ message: payload });
  } catch (error) {
    next(error);
  }
}
