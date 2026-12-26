# Krikbuzz Live — Architecture

## 1. System Diagram

```
React + Vite (PWA, Voice Ask, Offline Cache)
   │
   ├── REST (Fetch + Bearer JWT) ──► Express API (Helmet, CORS, Rate Limit)
   │                                    ├── /api/health
   │                                    ├── /api/auth/* (signup, login, me)
   │                                    ├── /api/matches/* (balls, predictions, leaderboard, chat, ask, simulate)
   │                                    ├── /api/ai/* (chat, live-analysis, analyze, search)
   │                                    ├── /api/opencricket/* (matches, competitions, search)
   │                                    └── /api/cricketdata/* (current-matches, ecricscore, ball-by-ball)
   │
   └── WebSocket (/ws?matchId=<id>&since=<seq>) ──► wsManager (Rooms + optional Redis Pub/Sub)
                                                        ▲
                                                        │
                                              ballSimulator (demo, 3s)
                                                        │
                                                        ▼
                                                  MongoDB Atlas
                                       (User, Match, Ball, Prediction, Chat)
```

---

## 2. Data Model (MongoDB / Mongoose)
- **User** (`models/User.js`): `name`, `email` (unique, normalized), `password` (bcrypt, `select: false`), `role` (`fan` | `admin`).
- **Match** (`models/Match.js`): `matchId` (unique), `externalProviderId` (sparse unique), `dataSource`, `teamA`, `teamB`, `format`, `status`, `currentInnings`, `currentRuns`, `currentWickets`, `legalBalls`, `currentOver`, `startTime`.
- **Ball** (`models/Ball.js`): `matchId`, `seq` (unique per match), `innings`, `over`, `ball`, `runs`, `extras`, `totalRuns`, `wicket`, `deliveryType`, `aiCommentary`.
- **Prediction** (`models/Prediction.js`): `userId`, `matchId`, `innings`, `over` (unique compound index), `bucket` (`0-5` | `6-10` | `11+`), `status` (`pending` | `won` | `lost`), `points`.
- **Chat** (`models/Chat.js`): `userId`, `matchId`, `matchSlug`, `text` (max 500 chars), `createdAt`.

---

## 3. Required Endpoints Contract
- `GET /api/health` → `{ "status": "ok" }`
- `POST /api/auth/signup` `{ email, password, name }` → `{ "token": "...", "user": {...} }`
- `POST /api/auth/login` `{ email, password }` → `{ "token": "...", "user": {...} }`
- `GET /api/matches`
- `GET /api/matches/:id/balls?since=<seq>` → `{ "balls": [...] }`
- `WebSocket /ws?matchId=<id>&since=<seq>` → `{ "type": "ball", "seq": <int>, ... }`
- `POST /api/matches/:id/predictions` `{ innings, over, bucket }`
- `GET /api/matches/:id/leaderboard`
- `POST /api/matches/:id/chat` `{ text }`
- `POST /api/matches/:id/ask` `{ question }` → `{ "answer": "..." }`
- `POST /api/matches/:id/simulate` (admin only)

---

## 4. Key Trade-Offs
1. **Native `ws` + Optional Redis Pub/Sub vs. Socket.IO**: Kept lightweight native `ws` with explicit `seq`-based reconnect catch-up (`?since=<seq>`), avoiding Socket.IO protocol overhead while supporting horizontal scaling via `REDIS_URL`.
2. **In-Memory Rate Limiter & Provider Cache**: Used in-memory `Map`s for the 5-msgs/10s chat limiter and 60s provider response cache for simplicity; for multi-instance production, these can be moved to Redis.
3. **Non-Blocking AI & Local Moderation Fallback**: AI commentary and innings summaries run asynchronously after `ball_update` broadcasts so Gemini latency/quotas never block the live scoreboard. Chat moderation falls back to deterministic local rules when Gemini is unavailable.
