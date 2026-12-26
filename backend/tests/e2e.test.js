import 'dotenv/config';
import http from 'http';
import WebSocket from 'ws';
import request from 'supertest';
import mongoose from 'mongoose';
import { connectDB } from '../config/db.js';
import app from '../app.js';
import { initWebSocket } from '../services/wsManager.js';
import { scoreCompletedOver } from '../services/predictionScoringService.js';
import { User } from '../models/User.js';
import { Match } from '../models/Match.js';
import { Ball } from '../models/Ball.js';
import { Chat } from '../models/Chat.js';
import { Prediction } from '../models/Prediction.js';

async function run() {
  await connectDB();
  const server = http.createServer(app);
  initWebSocket(server);
  await new Promise((r) => server.listen(0, r));
  const port = server.address().port;

  const slug = 'e2e-' + Date.now();
  const match = await Match.create({
    matchId: slug,
    teamA: 'IND',
    teamB: 'AUS',
    status: 'in_progress',
    currentInnings: 1,
    currentOver: 4,
    currentRuns: 32,
    currentWickets: 1,
    legalBalls: 20,
  });

  const e1 = 'u1_' + Date.now() + '@test.com';
  const e2 = 'u2_' + Date.now() + '@test.com';
  const s1 = await request(app)
    .post('/api/auth/signup')
    .send({ name: 'User A', email: e1, password: 'password123' });
  const s2 = await request(app)
    .post('/api/auth/signup')
    .send({ name: 'User B', email: e2, password: 'password123' });
  const t1 = s1.body.token;
  const t2 = s2.body.token;

  // WebSocket room test
  const wsB = new WebSocket(`ws://localhost:${port}/ws?matchId=${slug}`);
  const wsC = new WebSocket(`ws://localhost:${port}/ws?matchId=other-match`);
  await Promise.all([
    new Promise((r) => wsB.on('open', r)),
    new Promise((r) => wsC.on('open', r)),
  ]);

  let bGot = false;
  let cGot = false;
  wsB.on('message', () => {
    bGot = true;
  });
  wsC.on('message', () => {
    cGot = true;
  });

  const c1 = await request(app)
    .post(`/api/matches/${slug}/chat`)
    .set('Authorization', `Bearer ${t1}`)
    .send({ text: 'Great shot!' });
  await new Promise((r) => setTimeout(r, 150));
  console.log('Chat 201:', c1.status, 'WS B:', bGot, 'WS C:', cGot);

  const cEmpty = await request(app)
    .post(`/api/matches/${slug}/chat`)
    .set('Authorization', `Bearer ${t1}`)
    .send({ text: '   ' });
  const cMod = await request(app)
    .post(`/api/matches/${slug}/chat`)
    .set('Authorization', `Bearer ${t1}`)
    .send({ text: 'you are an idiot' });
  console.log('Chat Empty:', cEmpty.status, 'Mod 422:', cMod.status);

  for (let i = 0; i < 4; i++) {
    await request(app)
      .post(`/api/matches/${slug}/chat`)
      .set('Authorization', `Bearer ${t1}`)
      .send({ text: `msg ${i}` });
  }
  const cRate = await request(app)
    .post(`/api/matches/${slug}/chat`)
    .set('Authorization', `Bearer ${t1}`)
    .send({ text: 'msg 5' });
  console.log('Rate Limit 429:', cRate.status);

  // AI test
  const aiRes = await request(app)
    .post(`/api/matches/${slug}/ask`)
    .send({ question: 'What is the score?' });
  console.log('AI without key:', aiRes.status);

  // Predictions & Leaderboard test
  const p1 = await request(app)
    .post(`/api/matches/${slug}/predictions`)
    .set('Authorization', `Bearer ${t1}`)
    .send({ innings: 1, over: 5, bucket: '6-10' });
  const p2 = await request(app)
    .post(`/api/matches/${slug}/predictions`)
    .set('Authorization', `Bearer ${t2}`)
    .send({ innings: 1, over: 5, bucket: '0-5' });
  const pDup = await request(app)
    .post(`/api/matches/${slug}/predictions`)
    .set('Authorization', `Bearer ${t1}`)
    .send({ innings: 1, over: 5, bucket: '6-10' });
  const pPast = await request(app)
    .post(`/api/matches/${slug}/predictions`)
    .set('Authorization', `Bearer ${t1}`)
    .send({ innings: 1, over: 4, bucket: '6-10' });
  const pInv = await request(app)
    .post(`/api/matches/${slug}/predictions`)
    .set('Authorization', `Bearer ${t1}`)
    .send({ innings: 1, over: 6, bucket: '99' });
  console.log('Preds:', p1.status, p2.status, 'Dup:', pDup.status, 'Past:', pPast.status, 'Inv:', pInv.status);

  await Ball.insertMany([
    { matchId: match._id, seq: 1, innings: 1, over: 5, ball: 1, runs: 0, extras: 1, totalRuns: 1, deliveryType: 'wide' },
    { matchId: match._id, seq: 2, innings: 1, over: 5, ball: 1, runs: 1, extras: 0, totalRuns: 1, deliveryType: 'legal' },
    { matchId: match._id, seq: 3, innings: 1, over: 5, ball: 2, runs: 4, extras: 0, totalRuns: 4, deliveryType: 'legal' },
    { matchId: match._id, seq: 4, innings: 1, over: 5, ball: 3, runs: 0, extras: 0, totalRuns: 0, deliveryType: 'legal' },
    { matchId: match._id, seq: 5, innings: 1, over: 5, ball: 4, runs: 2, extras: 0, totalRuns: 2, deliveryType: 'legal' },
    { matchId: match._id, seq: 6, innings: 1, over: 5, ball: 5, runs: 0, extras: 0, totalRuns: 0, deliveryType: 'legal' },
    { matchId: match._id, seq: 7, innings: 1, over: 5, ball: 6, runs: 0, extras: 0, totalRuns: 0, deliveryType: 'legal' },
  ]);

  const sc1 = await scoreCompletedOver(match._id, 1, 5);
  const sc2 = await scoreCompletedOver(match._id, 1, 5);
  const lb = await request(app).get(`/api/matches/${slug}/leaderboard`);
  console.log(
    'Score1:',
    sc1.scoredCount,
    sc1.actualRuns,
    'Score2:',
    sc2.scoredCount,
    'LB:',
    lb.body.leaderboard.map((x) => `${x.name}:${x.points}`)
  );

  wsB.close();
  wsC.close();
  await Promise.all([
    Chat.deleteMany({ matchId: match._id }),
    Prediction.deleteMany({ matchId: match._id }),
    Ball.deleteMany({ matchId: match._id }),
    Match.deleteOne({ _id: match._id }),
    User.deleteMany({ email: { $in: [e1, e2] } }),
  ]);
  server.close();
  await mongoose.disconnect();
}

run().catch((err) => {
  console.error(err);
  process.exit(1);
});
