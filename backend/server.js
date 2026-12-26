import 'dotenv/config';
import http from 'http';
import app from './app.js';
import { connectDB } from './config/db.js';
import { initWebSocket } from './services/wsManager.js';
import { ensureDemoMatch } from './utils/ensureDemoMatch.js';
import { startBallSimulator } from './services/ballSimulator.js';
import { startMatchSync } from './services/matchSyncService.js';

const PORT = process.env.PORT || 5000;

async function startServer() {
  const connected = await connectDB();
  if (connected) {
    await ensureDemoMatch();
    startBallSimulator(3000);
    startMatchSync(60_000);
  }

  const server = http.createServer(app);
  initWebSocket(server);

  server.listen(PORT, () => {
    console.log(`Krikbuzz Live backend listening on port ${PORT}`);
  });
}

startServer();
