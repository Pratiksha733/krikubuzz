import test from 'node:test';
import assert from 'node:assert/strict';
import request from 'supertest';
import jwt from 'jsonwebtoken';
import app from '../app.js';

process.env.JWT_SECRET = process.env.JWT_SECRET || 'test_jwt_secret_for_phase2';

test('GET /api/health returns 200 { status: "ok" }', async () => {
  const res = await request(app).get('/api/health');
  assert.equal(res.status, 200);
  assert.deepEqual(res.body, { status: 'ok' });
});

test('POST /api/auth/signup rejects missing name', async () => {
  const res = await request(app)
    .post('/api/auth/signup')
    .send({ email: 'fan@example.com', password: 'password123' });
  assert.equal(res.status, 400);
  assert.equal(res.body.success, false);
});

test('POST /api/auth/signup rejects invalid email', async () => {
  const res = await request(app)
    .post('/api/auth/signup')
    .send({ name: 'Fan Name', email: 'not-an-email', password: 'password123' });
  assert.equal(res.status, 400);
  assert.equal(res.body.success, false);
});

test('POST /api/auth/signup rejects missing password', async () => {
  const res = await request(app)
    .post('/api/auth/signup')
    .send({ name: 'Fan Name', email: 'fan@example.com' });
  assert.equal(res.status, 400);
  assert.equal(res.body.success, false);
});

test('POST /api/auth/login rejects missing credentials', async () => {
  const res = await request(app).post('/api/auth/login').send({});
  assert.equal(res.status, 400);
  assert.equal(res.body.success, false);
});

test('GET /api/auth/me rejects missing token with 401', async () => {
  const res = await request(app).get('/api/auth/me');
  assert.equal(res.status, 401);
});

test('GET /api/auth/me rejects invalid token with 401', async () => {
  const res = await request(app)
    .get('/api/auth/me')
    .set('Authorization', 'Bearer invalid.token.here');
  assert.equal(res.status, 401);
});

test('GET /api/auth/me rejects expired token with 401', async () => {
  const expiredToken = jwt.sign(
    { sub: '507f1f77bcf86cd799439011', role: 'fan' },
    process.env.JWT_SECRET,
    { expiresIn: '-1s' }
  );
  const res = await request(app)
    .get('/api/auth/me')
    .set('Authorization', `Bearer ${expiredToken}`);
  assert.equal(res.status, 401);
});

test('GET /api/matches/:id/balls rejects invalid match identifier with 400', async () => {
  const res = await request(app).get('/api/matches/invalid-id/balls');
  assert.equal(res.status, 400);
  assert.equal(res.body.success, false);
});

test('GET /api/matches/:id/balls rejects negative since query with 400', async () => {
  const res = await request(app).get('/api/matches/507f1f77bcf86cd799439011/balls?since=-1');
  assert.equal(res.status, 400);
  assert.equal(res.body.success, false);
});

test('Unknown route returns 404 JSON error', async () => {
  const res = await request(app).get('/api/does-not-exist');
  assert.equal(res.status, 404);
  assert.equal(res.body.success, false);
});
