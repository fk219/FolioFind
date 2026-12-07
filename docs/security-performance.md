# FolioFind — security and performance pass

Scope: catalogue, copy reservation, order lifecycle, reading room, and admin access.

## Authentication and authorization

- bcryptjs password hashing; JWTs carry `sub`, `email`, `role`, and a token version (`tv`).
- `requireAuth` verifies the signature, loads the user, and rejects a token whose `tv` does not match the stored version.
- `requireAdmin` gates the admin routes; buyer/seller ownership is checked on order reads and writes.
- Email verification and password reset use random 32-byte tokens; only SHA-256 hashes and expiry timestamps are stored. Links are single-use.
- A password reset increments `tokenVersion`, so older JWTs fail on the next request.

## Rate limits and input validation

- Auth routes: 50 requests / 15 minutes per IP outside tests; `GET /api/auth/me` is exempt.
- Live check: `POST /api/auth/login` returns `x-ratelimit-limit: 50`.
- Helmet sets security headers; CORS is restricted to the configured origin.
- Zod schemas validate auth, book, order, and shelf requests; failures normalize to `400`.
- JSON body parsing uses Express defaults, which cap the body at 100 kB.

## Data integrity and indexes

- `users.email` unique; sparse indexes on verification and reset token hashes.
- Books by `(status, category, createdAt)`, `(sellerId, createdAt)`, `(status, price)`, and `(status, reservationExpiresAt)`.
- Orders by buyer/date, seller/date, and book/status; unique partial index on `(buyerId, idempotencyKey)`.
- Inquiries by seller/date.
- A copy is claimed with a conditional `findOneAndUpdate`; the order and copy writes share a transaction on a replica set, with a documented fallback.
- A 60-second sweeper releases expired pending reservations.

## Availability and failure behavior

- `/health` performs a database count and returns 503 if MongoDB is unavailable.
- Production mail returns `503 MAIL_NOT_CONFIGURED` when Resend is not configured, rather than silently dropping recovery links.
- Reservation expiry is explicit; a crash between claim and insert cannot leave a copy reserved forever.

## Performance

Measured on the live shop at 1440×900:

| Condition | LCP | DOMContentLoaded | Load |
|---|---|---|---|
| Warm API | 0.57 s | 1.71 s | 1.89 s |
| Cold API | 4.72 s | 1.65 s | 1.89 s |

The cold result is the free-tier API wake, not the image: the hero cover is 37 kB. Once the API is warm, the LCP is well inside the 2.5 s “good” threshold.

Build output:

| Bundle | Size | Gzip |
|---|---|---|
| Main app entry | 247.88 kB | 78.68 kB |
| Shop route | 10.93 kB | 3.35 kB |
| Admin dashboard | 8.78 kB | 2.34 kB |

Routes are lazy-loaded, so the admin and secondary pages do not ship in the first storefront chunk.

## Cold start

The free-tier API is the cold-start cost: warm LCP is 0.57 s, cold LCP is 4.72 s, while DOMContentLoaded stays at 1.65–1.71 s. Warm the API before a live review; the shop itself does not need a code change for this.

## Findings

- **No critical authorization or validation gap found** on the reviewed path.
- Recovery tokens are hashed and single-use; older sessions are revoked on reset.
- The auth limit is generous (50/15 min). A production shop should tighten login specifically and add a separate reset limit.
- There is no refresh-token rotation. Add it before storing long-lived sessions.
- Next performance step: give the hero cover explicit dimensions and `fetchpriority="high"` once the data source is server-rendered; today the cover arrives after the catalogue fetch.

## Verification commands

```bash
cd backend && npm test
cd frontend && npm test && npm run build && npm run lint
```
