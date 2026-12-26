import 'dotenv/config';
import request from 'supertest';
import mongoose from 'mongoose';
import { connectDB } from '../config/db.js';
import app from '../app.js';
import { User } from '../models/User.js';
import { Match } from '../models/Match.js';
import { Chat } from '../models/Chat.js';

async function run() {
  await connectDB();

  const slug = 'mod-' + Date.now();
  const match = await Match.create({ matchId: slug, teamA: 'IND', teamB: 'AUS' });
  const email = 'mod_' + Date.now() + '@test.com';
  const signup = await request(app)
    .post('/api/auth/signup')
    .send({ name: 'Mod Tester', email, password: 'password123' });
  const token = signup.body.token;

  // Test 1: Unauthenticated -> 401
  const unauth = await request(app)
    .post(`/api/matches/${slug}/chat`)
    .send({ text: 'Hello' });
  console.log('Unauthenticated:', unauth.status);

  // Test 2: Empty message -> 400
  const empty = await request(app)
    .post(`/api/matches/${slug}/chat`)
    .set('Authorization', `Bearer ${token}`)
    .send({ text: '   ' });
  console.log('Empty message:', empty.status);

  // Test 3: AI provider unavailable (no GEMINI_API_KEY) -> 503, not saved
  const savedKey = process.env.GEMINI_API_KEY;
  delete process.env.GEMINI_API_KEY;
  const aiFail = await request(app)
    .post(`/api/matches/${slug}/chat`)
    .set('Authorization', `Bearer ${token}`)
    .send({ text: 'What a brilliant shot!' });
  const countAfterFail = await Chat.countDocuments({ matchId: match._id });
  console.log('AI unavailable:', aiFail.status, aiFail.body.message, 'Saved count:', countAfterFail);
  if (savedKey) process.env.GEMINI_API_KEY = savedKey;

  // Test 4: Rate limiting (6th request within 10s -> 429)
  for (let i = 0; i < 4; i++) {
    await request(app)
      .post(`/api/matches/${slug}/chat`)
      .set('Authorization', `Bearer ${token}`)
      .send({ text: `msg ${i}` });
  }
  const rateLimited = await request(app)
    .post(`/api/matches/${slug}/chat`)
    .set('Authorization', `Bearer ${token}`)
    .send({ text: 'msg 5' });
  console.log('Rate limit:', rateLimited.status, rateLimited.body.message);

  await Promise.all([
    Chat.deleteMany({ matchId: match._id }),
    Match.deleteOne({ _id: match._id }),
    User.deleteOne({ email }),
  ]);
  await mongoose.disconnect();
}

run().catch((err) => {
  console.error(err);
  process.exit(1);
});
