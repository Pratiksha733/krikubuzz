import { WebSocketServer } from 'ws';
import mongoose from 'mongoose';
import Redis from 'ioredis';
import { Match } from '../models/Match.js';
import { Ball } from '../models/Ball.js';

// Map<matchId, Set<WebSocket>>
const rooms = new Map();
const REDIS_CHANNEL = 'krikbuzz:ws';
let redisPub = null;
let redisSub = null;

async function resolveMatch(idOrMatchId) {
  if (!idOrMatchId) return null;
  if (mongoose.Types.ObjectId.isValid(idOrMatchId)) {
    const byId = await Match.findById(idOrMatchId).lean();
    if (byId) return byId;
  }
  return Match.findOne({ matchId: idOrMatchId }).lean();
}

export function initWebSocket(server) {
  const wss = new WebSocketServer({ server, path: '/ws' });

  const redisUrl = process.env.REDIS_URL?.trim();
  if (redisUrl && !redisPub) {
    redisPub = new Redis(redisUrl);
    redisSub = new Redis(redisUrl);
    redisSub.subscribe(REDIS_CHANNEL).catch(() => {});
    redisSub.on('message', (_channel, raw) => {
      try {
        const { matchId, wirePayload } = JSON.parse(raw);
        deliverLocal(matchId, wirePayload);
      } catch {
        // Ignore malformed pub/sub frames
      }
    });
  }

  wss.on('connection', async (ws, req) => {
    const url = new URL(req.url, `http://${req.headers.host || 'localhost'}`);
    const matchId = url.searchParams.get('matchId');
    const sinceParam = url.searchParams.get('since');

    if (matchId) {
      joinRoom(ws, matchId);

      if (sinceParam !== null && !Number.isNaN(Number(sinceParam))) {
        try {
          const match = await resolveMatch(matchId);
          if (match) {
            const missed = await Ball.find({
              matchId: match._id,
              seq: { $gt: Number(sinceParam) },
            })
              .sort({ seq: 1 })
              .lean();
            for (const b of missed) {
              if (ws.readyState === 1) {
                ws.send(JSON.stringify({ type: 'ball', seq: b.seq, ball: b }));
              }
            }
          }
        } catch {
          // Ignore catch-up errors
        }
      }
    }

    ws.on('message', (raw) => {
      try {
        const data = JSON.parse(raw.toString());
        if (data.type === 'join_match' && data.matchId) {
          joinRoom(ws, data.matchId);
        }
      } catch {
        // Ignore malformed client frames
      }
    });

    ws.on('close', () => {
      leaveAllRooms(ws);
    });
  });

  return wss;
}

function joinRoom(ws, matchId) {
  leaveAllRooms(ws);
  if (!rooms.has(matchId)) {
    rooms.set(matchId, new Set());
  }
  rooms.get(matchId).add(ws);
  ws.matchId = matchId;
}

function leaveAllRooms(ws) {
  if (ws.matchId && rooms.has(ws.matchId)) {
    const set = rooms.get(ws.matchId);
    set.delete(ws);
    if (set.size === 0) {
      rooms.delete(ws.matchId);
    }
  }
}

function deliverLocal(matchId, wirePayload) {
  const clients = rooms.get(String(matchId));
  if (!clients) return;
  for (const client of clients) {
    if (client.readyState === 1) {
      client.send(wirePayload);
    }
  }
}

export function broadcastToMatch(matchId, event, payload) {
  const wirePayload =
    event === 'ball_update' && payload?.ball
      ? JSON.stringify({ type: 'ball', seq: payload.ball.seq, event, payload, ...payload })
      : JSON.stringify({ event, payload });

  if (redisPub) {
    redisPub.publish(REDIS_CHANNEL, JSON.stringify({ matchId: String(matchId), wirePayload })).catch(() => {
      deliverLocal(matchId, wirePayload);
    });
    return;
  }

  deliverLocal(matchId, wirePayload);
}
