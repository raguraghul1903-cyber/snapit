const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { describe, it, before, after } = require('node:test');
const assert = require('node:assert/strict');

// Isolate tests from any real MongoDB Atlas URI or local dev-store.json
const tempDir = fs.mkdtempSync(path.join(os.tmpdir(), 'snapit-test-'));
const tempStoreFile = path.join(tempDir, 'test-store.json');
process.env.MONGO_URI = '';
process.env.ENABLE_DEV_FALLBACK = 'true';
process.env.DEV_STORE_FILE = tempStoreFile;
process.env.JWT_SECRET = 'snapit-test-jwt-secret-key-minimum-32-chars';
process.env.GEMINI_API_KEY = '';
process.env.OPENAI_API_KEY = '';
process.env.NODE_ENV = 'test';

const { app } = require('../server');
const { connectDB } = require('../config/db');

let server;
let baseUrl;
let token;
let createdMealId;
let scanId;

const jsonFetch = async (endpoint, options = {}) => {
  const res = await fetch(`${baseUrl}${endpoint}`, options);
  const body = await res.json().catch(() => null);
  return { status: res.status, headers: res.headers, body };
};

before(async () => {
  await connectDB();
  server = await new Promise((resolve) => {
    const s = app.listen(0, () => resolve(s));
  });
  const { port } = server.address();
  baseUrl = `http://127.0.0.1:${port}/api`;
});

after(async () => {
  if (server) {
    await new Promise((resolve) => server.close(resolve));
  }
  fs.rmSync(tempDir, { recursive: true, force: true });
});

describe('SNAPIT API Integration Tests (Phases 3–5 & AI Coach)', () => {
  it('GET /api/health returns service status and security headers', async () => {
    const { status, headers, body } = await jsonFetch('/health');
    assert.equal(status, 200);
    assert.equal(body.success, true);
    assert.equal(body.database.mode, 'local-dev-fallback');
    assert.equal(headers.get('x-content-type-options'), 'nosniff');
    assert.equal(headers.get('x-frame-options'), 'DENY');
  });

  it('POST /api/auth/register creates account and blocks duplicates', async () => {
    const first = await jsonFetch('/auth/register', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name: 'Test User', email: 'qa@snapit.test', password: 'password123' }),
    });
    assert.equal(first.status, 201);
    assert.ok(first.body.token);
    token = first.body.token;

    const dup = await jsonFetch('/auth/register', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name: 'Test User', email: 'qa@snapit.test', password: 'password123' }),
    });
    assert.equal(dup.status, 409);
  });

  it('POST /api/auth/login validates password and protects /api/auth/me', async () => {
    const unauth = await jsonFetch('/auth/me');
    assert.equal(unauth.status, 401);

    const badLogin = await jsonFetch('/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: 'qa@snapit.test', password: 'wrongpassword' }),
    });
    assert.equal(badLogin.status, 401);

    const goodLogin = await jsonFetch('/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: 'qa@snapit.test', password: 'password123' }),
    });
    assert.equal(goodLogin.status, 200);
    assert.ok(goodLogin.body.token);

    const me = await jsonFetch('/auth/me', {
      headers: { Authorization: `Bearer ${token}` },
    });
    assert.equal(me.status, 200);
    assert.equal(me.body.user.email, 'qa@snapit.test');
  });

  it('PUT /api/auth/goals updates user daily targets and body weight', async () => {
    const res = await jsonFetch('/auth/goals', {
      method: 'PUT',
      headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ calories: 2000, protein: 140, carbs: 200, fat: 65, weight: '72', weightGoal: 'Lose weight' }),
    });
    assert.equal(res.status, 200);
    assert.equal(res.body.goals.calories, 2000);
    assert.equal(res.body.goals.weight, '72');
  });

  it('Meals CRUD & 7-day summary work end-to-end', async () => {
    const auth = { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' };
    const today = new Date().toISOString().slice(0, 10);

    const initial = await jsonFetch('/meals', { headers: auth });
    assert.equal(initial.status, 200);
    assert.equal(initial.body.count, 3);

    const created = await jsonFetch('/meals', {
      method: 'POST',
      headers: auth,
      body: JSON.stringify({
        name: 'QA Grilled Paneer Bowl',
        category: 'Dinner',
        date: today,
        time: '19:30',
        calories: 520,
        protein: 32,
        carbs: 40,
        fat: 24,
        fiber: 8,
      }),
    });
    assert.equal(created.status, 201);
    createdMealId = created.body.meal.id;

    const filtered = await jsonFetch('/meals?search=Paneer&category=Dinner', { headers: auth });
    assert.equal(filtered.status, 200);
    assert.equal(filtered.body.count, 1);

    const edited = await jsonFetch(`/meals/${createdMealId}`, {
      method: 'PUT',
      headers: auth,
      body: JSON.stringify({ calories: 540 }),
    });
    assert.equal(edited.status, 200);
    assert.equal(edited.body.meal.calories, 540);

    const summary = await jsonFetch(`/meals/summary?date=${today}`, { headers: auth });
    assert.equal(summary.status, 200);
    assert.equal(summary.body.week.length, 7);
    assert.ok(summary.body.totals.calories >= 540);

    const del = await jsonFetch(`/meals/${createdMealId}`, { method: 'DELETE', headers: auth });
    assert.equal(del.status, 200);

    const missing = await jsonFetch(`/meals/${createdMealId}`, { headers: auth });
    assert.equal(missing.status, 404);
  });

  it('Phase 4 & 5: rejects non-images and recognizes food PNG + estimates text nutrition', async () => {
    const auth = { Authorization: `Bearer ${token}` };

    const badForm = new FormData();
    badForm.append('image', new Blob(['not an image'], { type: 'text/plain' }), 'notes.txt');
    const badRes = await jsonFetch('/ai/recognize', { method: 'POST', headers: auth, body: badForm });
    assert.equal(badRes.status, 400);

    const pngBytes = Buffer.from(
      'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==',
      'base64'
    );
    const okForm = new FormData();
    okForm.append('image', new Blob([pngBytes], { type: 'image/png' }), 'dinner.png');
    okForm.append('hint', 'chicken biryani with cucumber raita');
    const okRes = await jsonFetch('/ai/recognize', { method: 'POST', headers: auth, body: okForm });
    assert.equal(okRes.status, 200);
    assert.ok(okRes.body.scan.items.length >= 2);
    assert.ok(okRes.body.scan.nutritionSummary.calories > 0);
    scanId = okRes.body.scan.id;

    const saved = await jsonFetch(`/ai/scans/${scanId}/save-meal`, {
      method: 'POST',
      headers: { ...auth, 'Content-Type': 'application/json' },
      body: JSON.stringify({ category: 'Lunch' }),
    });
    assert.equal(saved.status, 201);
    assert.equal(saved.body.meal.source, 'ai-scan');

    const est = await jsonFetch('/ai/estimate-nutrition', {
      method: 'POST',
      headers: { ...auth, 'Content-Type': 'application/json' },
      body: JSON.stringify({ description: '2 idli with sambar and coconut chutney' }),
    });
    assert.equal(est.status, 200);
    assert.equal(est.body.scan.items.length, 3);
    assert.ok(est.body.scan.healthScore >= 15);
  });

  it('AI Coach: chats using body weight ratio, persists history, and clears cleanly', async () => {
    const auth = { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' };

    const chat1 = await jsonFetch('/ai/coach/chat', {
      method: 'POST',
      headers: auth,
      body: JSON.stringify({ message: 'Suggest a high-protein vegetarian Indian dinner', dietPreference: 'Vegetarian' }),
    });
    assert.equal(chat1.status, 200);
    assert.equal(chat1.body.metrics.weightKg, 72);
    assert.ok(chat1.body.assistantMessage.suggestedCombos.length >= 2);

    const chat2 = await jsonFetch('/ai/coach/chat', {
      method: 'POST',
      headers: auth,
      body: JSON.stringify({ message: 'I weigh 165 lbs, build a full-day meal plan' }),
    });
    assert.equal(chat2.status, 200);
    assert.ok(chat2.body.metrics.weightKg >= 74 && chat2.body.metrics.weightKg <= 76);
    assert.equal(chat2.body.assistantMessage.suggestedCombos.length, 4);

    const history = await jsonFetch('/ai/coach/history', { headers: auth });
    assert.equal(history.status, 200);
    assert.equal(history.body.messages.length, 4);

    const cleared = await jsonFetch('/ai/coach/history', { method: 'DELETE', headers: auth });
    assert.equal(cleared.status, 200);
  });

  it('Returns 404 JSON for unknown routes (Express 5)', async () => {
    const res = await jsonFetch('/does-not-exist');
    assert.equal(res.status, 404);
    assert.equal(res.body.success, false);
  });
});
