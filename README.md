# Krikbuzz Live

Real-time cricket match centre with ball-by-ball WebSocket updates, over predictions, live leaderboard, AI-moderated fan chat, OpenCricket & CricketData integrations, and Gemini AI match intelligence.

---

## 1. Local Setup

### Prerequisites
- Node.js 20+
- MongoDB Atlas connection string (`MONGO_URI`)

### Backend
```powershell
cd backend
npm install
# Configure backend/.env (see backend/.env.example)
npm run dev
```

### Frontend
```powershell
cd frontend
npm install
npm run dev
```

---

## 2. Environment Variables (`backend/.env.example`)
See [backend/.env.example](backend/.env.example):
- `PORT=5000`
- `NODE_ENV=development`
- `FRONTEND_URL=http://localhost:5173`
- `MONGO_URI=your_mongodb_atlas_connection_string`
- `JWT_SECRET=your_strong_jwt_secret`
- `JWT_EXPIRES_IN=7d`
- `ADMIN_NAME`, `ADMIN_EMAIL`, `ADMIN_PASSWORD` (used by `npm run seed:admin`)
- `GEMINI_API_KEY=your_gemini_api_key`
- `REDIS_URL=redis://localhost:6379` (optional, for multi-instance WebSocket pub/sub)
- `OPENCRICKET_API_KEY=your_opencricket_api_key`
- `CRICKETDATA_LIVE_SCORE`, `CRICKETDATA_LIVE_MATCH`, `CRICKETDATA_BALL_BY_BALL`

---

## 3. Test Logins
- **Fan Account**: Register any fan account via `/signup` (`POST /api/auth/signup`), which assigns `role: "fan"`.
- **Admin Account**: Configure `ADMIN_EMAIL` and `ADMIN_PASSWORD` in `backend/.env` and run:
  ```powershell
  cd backend
  npm run seed:admin
  ```

---

## 4. Feature Status
| Feature | Status | Notes |
| :--- | :--- | :--- |
| Auth & Roles (`fan` / `admin`) | Complete | `POST /api/auth/signup`, `POST /api/auth/login`, JWT Bearer |
| Always-Live Demo Simulator (`demo`) | Complete | 1 delivery every 3s, loops forever |
| WebSocket Hub (`/ws`) | Complete | Room-scoped fan-out + `?since=<seq>` catch-up + optional Redis pub/sub |
| Predictions & Leaderboard | Complete | `0-5`, `6-10`, `11+` buckets; 10/3/0 scoring; Global/Weekly/Monthly |
| Fan Chat & Moderation | Complete | 5 msgs/10s rate limit + Gemini moderation with local fallback (`422`) |
| Gemini AI (`gemini-3.8-flash`) | Complete | Cricket Chat, Live Match AI, Player/Match Analysis, per-ball commentary, innings summary |
| OpenCricket & CricketData | Complete | `/api/opencricket/*` and `/api/cricketdata/*` |
| PWA & Offline Scorecard | Complete | `manifest.webmanifest`, `sw.js`, cached scorecard + Voice Ask |

---

## 5. AI Usage Log
- **Model**: `gemini-3.8-flash` via `@google/genai` (`backend/services/geminiService.js`) and REST (`moderationService.js`, `aiService.js`).
- **Use Cases**:
  1. **Ask the Match AI** (`POST /api/matches/:id/ask`): Grounded in MongoDB `Match`/`Ball` and OpenCricket data.
  2. **AI Cricket Assistant** (`POST /api/ai/chat`, `/api/ai/live-analysis`, `/api/ai/analyze`): General cricket Q&A, live analysis, player/team comparison, with OpenCricket search fallback (`GET /api/ai/search`).
  3. **Fan Chat Moderation** (`moderationService.js`): Evaluates messages before MongoDB persistence, with local fallback when Gemini is rate-limited.
  4. **Per-Ball Commentary & Innings Summary**: Non-blocking async generation in `ballSimulator.js`.
