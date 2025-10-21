const express = require('express');

const app = express();
app.use(express.json());

// Global config
const WINDOW_MS = 60 * 1000; // 1 minute

// In-memory buckets: key => { windowStart: number, count: number }
const buckets = new Map();

function extractToken(req) {
  const auth = req.headers['authorization'] || '';
  const match = auth.match(/^Bearer\s+(.+)$/i);
  return match ? match[1] : null;
}

function rateLimit({ limit, windowMs, keyGenerator }) {
  return (req, res, next) => {
    const token = extractToken(req);
    if (!token) {
      return res.status(401).json({ error: 'Missing or invalid Authorization header' });
    }

    const routeKey = keyGenerator(req);
    const key = `${token}:${routeKey}`;
    const now = Date.now();
    const bucket = buckets.get(key) || { windowStart: now, count: 0 };

    // Reset the window if needed
    if (now - bucket.windowStart >= windowMs) {
      bucket.windowStart = now;
      bucket.count = 0;
    }

    bucket.count += 1;
    const remaining = limit - bucket.count;

    if (bucket.count > limit) {
      const retryAfterMs = windowMs - (now - bucket.windowStart);
      const retryAfterSec = Math.ceil(retryAfterMs / 1000);
      res.set('Retry-After', String(retryAfterSec));
      return res.status(429).json({
        error: 'Rate limit exceeded',
        retryAfterSeconds: retryAfterSec,
        limitPerWindow: limit,
        windowMs,
      });
    }

    buckets.set(key, bucket);
    res.set('X-RateLimit-Limit', String(limit));
    res.set('X-RateLimit-Remaining', String(Math.max(0, remaining)));
    res.set('X-RateLimit-Reset', String(Math.floor((bucket.windowStart + windowMs) / 1000)));

    next();
  };
}

// Middlewares per route
const limitPostVault = rateLimit({
  limit: 3,
  windowMs: WINDOW_MS,
  keyGenerator: () => 'POST /vault',
});

const limitGetItems = rateLimit({
  limit: 1200,
  windowMs: WINDOW_MS,
  keyGenerator: () => 'GET /vault/items',
});

const limitPutItem = rateLimit({
  limit: 60,
  windowMs: WINDOW_MS,
  keyGenerator: (req) => `PUT /vault/items/${req.params.id}`,
});

// Routes (business logic intentionally stubbed)
app.post('/vault', limitPostVault, (req, res) => {
  res.status(200).json({ ok: true });
});

app.get('/vault/items', limitGetItems, (req, res) => {
  res.status(200).json({ ok: true });
});

app.put('/vault/items/:id', limitPutItem, (req, res) => {
  res.status(200).json({ ok: true });
});

if (require.main === module) {
  const PORT = process.env.PORT || 3000;
  app.listen(PORT, () => {
    console.log(`Server listening on http://localhost:${PORT}`);
  });
}

module.exports = { app };



