const request = require('supertest');
const { test } = require('node:test');
const assert = require('node:assert');
const { app } = require('../index');

test('POST /vault allows 3 then returns 429', async () => {
  const token = 'testToken1';
  const agent = request(app);

  const h = { Authorization: `Bearer ${token}` };
  await agent.post('/vault').set(h).expect(200);
  await agent.post('/vault').set(h).expect(200);
  await agent.post('/vault').set(h).expect(200);

  const res = await agent.post('/vault').set(h).expect(429);
  assert.ok(res.headers['retry-after']);
  assert.strictEqual(res.body.error, 'Rate limit exceeded');
});

test('GET /vault/items returns 200 and high remaining', async () => {
  const token = 'testToken2';
  const res = await request(app)
    .get('/vault/items')
    .set('Authorization', `Bearer ${token}`)
    .expect(200);
  assert.strictEqual(res.headers['x-ratelimit-limit'], '1200');
});

test('PUT /vault/items/:id is limited per item id', async () => {
  const token = 'testToken3';
  const agent = request(app);

  const h = { Authorization: `Bearer ${token}` };
  await agent.put('/vault/items/ABC').set(h).expect(200);
  await agent.put('/vault/items/XYZ').set(h).expect(200);
});


