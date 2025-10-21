Submission Notes

1. How much time did it take you?

- About 60–75 minutes end-to-end, including writing the README and examples.

2. How did you think about testing your code?

- Manual HTTP calls with curl to validate happy-path and limit breaches.
- Verified per-token isolation by alternating tokens in headers.
- Verified per-item limiting by using different `:id` values for `PUT /vault/items/:id`.
- Checked headers: `Retry-After`, `X-RateLimit-Limit`, `X-RateLimit-Remaining`, `X-RateLimit-Reset`.

3. How did you verify your solution meets the requirements?

- Implemented the three routes with specified limits:
  - POST /vault — 3/min
  - GET /vault/items — 1200/min
  - PUT /vault/items/:id — 60/min per item
- Confirmed `401` when Authorization header is missing/invalid.
- Confirmed `429` and `Retry-After` when exceeding limits.
- Confirmed limits are per bearer token and per item for PUT.

4. What tradeoffs did you make and why?

- Fixed window per-minute algorithm instead of sliding window/token bucket to keep implementation simple and time-bounded. This can allow small bursts near window boundaries but is acceptable for the exercise.
- In-memory Map for counters to keep scope focused and avoid infra; not horizontally scalable.
- Minimal headers and no structured logging to stay within time constraints.

5. Shortcuts taken (encouraged to keep time minimal)

- No persistence/distributed store (e.g., Redis). Single-process only.
- No production-grade sliding window or leaky bucket.
- No input validation or business logic for endpoints—always 200 OK when within limits.
- No telemetry/metrics, retries, or circuit breakers.
- Simple `Authorization` parsing; no real auth/token verification.

6. Anything you specifically want to mention that you wouldn't normally do?

- Using a fixed window without jitter/backoff logic, and no logging/metrics. In a real system, I would add structured logs, metrics, correlation IDs, and more nuanced rate limit algorithms and policies per tenant.

7. What was tricky and why?

- Designing keys to cover both per-token and per-item limits succinctly (token + route + item id).
- Getting `Retry-After` correct for the remaining window time and exposing useful headers for clients.
- Edge cases at window boundaries in a fixed-window approach; opted to keep it simple given the scope.

