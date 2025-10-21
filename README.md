Back-end Rate Limiting (Node + Express)

This is a minimal Express API demonstrating configurable, in-memory, per-token rate limiting with per-route limits, including per-item limiting for `PUT /vault/items/:id`.

## Requirements

- Node.js 18+ (or any modern LTS)
- npm

## Install & Run

```bash
npm install
npm start
```

The server starts on `http://localhost:3000` (configurable via `PORT`).

## Routes

- `POST /vault` — limit: 3 requests/minute per token
- `GET /vault/items` — limit: 1200 requests/minute per token
- `PUT /vault/items/:id` — limit: 60 requests/minute per token per item id

All routes return `200 OK` when within limits. When limited, the API returns `429` with `Retry-After` header and a JSON body indicating the wait time.

## Auth

All requests require a Bearer token in the `Authorization` header:

```
Authorization: Bearer <token>
```

Rate limits are tracked separately for each token.

## cURL Examples

Use any string as token.

- POST /vault (3/min):

```bash
curl.exe -i -X POST http://localhost:3000/vault -H "Authorization: Bearer tokenA"
```

- GET /vault/items (1200/min):

```bash
curl.exe -i http://localhost:3000/vault/items -H "Authorization: Bearer tokenA"
```

- PUT /vault/items/:id (60/min per id):

```bash
curl.exe -i -X PUT http://localhost:3000/vault/items/ITEM123 -H "Authorization: Bearer tokenA"
```

### 429 Example (exceed limit)

```bash
# Run 4 POSTs within a minute with the same token
for i in 1 2 3 4; do
  curl.exe -i -X POST http://localhost:3000/vault -H "Authorization: Bearer tokenA"; echo; echo;
done
```

You can use this cmd in powershell

```
1..4 | ForEach-Object {
  curl.exe -i -X POST http://localhost:3000/vault -H "Authorization: Bearer tokenA"
  echo ""
  Start-Sleep -Milliseconds 200
}
```

Response includes:

- HTTP 429
- `Retry-After: <seconds>`
- JSON body `{ "error": "Rate limit exceeded", "retryAfterSeconds": <n>, ... }`

## Assumptions & Shortcuts

- Single server; in-memory state (Map) is acceptable for this exercise. No persistence or clustering.
- Fixed window per-minute limiting for simplicity. Retry time equals time left in current window.
- Missing/invalid auth returns `401`. No token validation beyond header format.
- No logging/monitoring; no request body validation; business logic for endpoints is stubbed to `200 OK`.
- Minimal headers are returned: `Retry-After`, `X-RateLimit-Limit`, `X-RateLimit-Remaining`, `X-RateLimit-Reset` (epoch seconds).

## How it works

- A middleware `rateLimit({ limit, windowMs, keyGenerator })` maintains counters per `(token + routeKey)` in a `Map`.
- For `PUT /vault/items/:id`, the `routeKey` includes the `:id`, enforcing per-item limits.
- When the count exceeds the limit within the window, a `429` is returned with `Retry-After` and a JSON payload indicating how long to wait.

## Improve in production

- Use a distributed store (e.g., Redis) and a more accurate algorithm (sliding window, token bucket/leaky bucket) to avoid boundary bursts and ensure horizontal scalability.
- Add request-id based logging/metrics, dashboards, and alerting.
- Add configuration management and dynamic limit changes per tenant.
- Consider soft limits with headers first, then hard enforcement.

# Rate Limiting
