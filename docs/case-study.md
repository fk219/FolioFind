# FolioFind — case study

**Live:** [foliofind.furqankhan.dev](https://foliofind.furqankhan.dev) · **Admin:** [foliofind.furqankhan.dev/admin/dashboard](https://foliofind.furqankhan.dev/admin/dashboard) · **Source:** [github.com/fk219/FolioFind](https://github.com/fk219/FolioFind) · **CI:** [ci.yml](https://github.com/fk219/FolioFind/actions/workflows/ci.yml)

![Architecture](architecture.svg)

| Proof | Where |
|---|---|
| Live shop | https://foliofind.furqankhan.dev |
| Live admin | https://foliofind.furqankhan.dev/admin/dashboard |
| Demo admin | `admin@example.com` / `admin123` |
| Demo reader | `reader@foliofind.example` / `FolioFind123!` |
| Tests | 64 API tests + 5 frontend tests + Playwright flows; `cd backend && npm test` |
| CI | https://github.com/fk219/FolioFind/actions/workflows/ci.yml |

## Problem

A second-hand bookshop is not a normal catalogue. Every listing is one physical copy with its own condition, price, seller, and reservation state. Two buyers can try to claim the same copy at the same time; a buyer can retry a checkout after a timeout; a seller can list a book that is already reserved. The storefront also needs a reading room and an admin ledger without turning the shop into a generic product grid.

## Constraints

- One copy equals one document, not a title with a stock count.
- The API uses the raw MongoDB driver, not an ODM.
- Email verification and password recovery must be revocable.
- There is no payment provider; orders record a lifecycle, not a charge.
- The SPA is served by Vercel with `/api/*` proxied to a Render service.
- Recovery mail must not pretend to send if Resend is not configured.

## Architecture

- **Frontend:** React/Vite SPA with lazy-loaded routes, an `AuthProvider`, a `ShelfProvider`, and a separate `/admin` dashboard.
- **API:** Express with Helmet, CORS, an auth rate limit, Zod validation, `requireAuth`, `requireAdmin`, and a shared error handler.
- **Claiming a copy:** `findOneAndUpdate({ status: "available" })` is the lock. Only one request can move a copy to `reserved`.
- **Order creation:** insert the order with a reservation expiry; a failed insert releases the copy. The two writes share a transaction on a replica set and fall back to conditional writes on standalone MongoDB.
- **Lifecycle:** `pending → paid → fulfilled`, with `cancelled` from pending and `refunded` from paid/fulfilled. Cancelling or refunding returns the copy to `available`.
- **Sweeper:** a 60-second job releases expired pending reservations and records a system history entry.
- **Accounts:** bcryptjs passwords; JWT carries a `tv` token version; password reset increments the version, so older tokens fail on the next request.
- **Recovery:** verification and reset tokens are random 32-byte values; only SHA-256 hashes and expiry timestamps are stored. Links are single-use.

## Failure handling

1. **Two buyers, one copy:** the conditional status update decides the winner; the loser gets a conflict.
2. **Retried checkout:** a client idempotency key returns the existing order; the unique partial index backs it.
3. **Crash between claim and insert:** the failed insert releases the copy; the sweeper catches expired reservations.
4. **Password reset with live sessions:** token version revocation invalidates old JWTs.
5. **Mail outage:** production returns `503 MAIL_NOT_CONFIGURED` instead of claiming a link was sent.
6. **Admin data leak:** every admin route is behind `requireAdmin`, and order reads check buyer/seller ownership.

## Tests and evidence

- **64 backend tests across 4 suites:** auth/recovery, catalogue, orders, shelf.
- **5 frontend tests:** auth provider and admin route guard.
- **Playwright flows** cover the order lifecycle, password reset, and email verification.
- `npm test` in `backend/` and `frontend/`; `npm run build` and `npm run lint` in `frontend/`.

## Trade-offs

- **Raw MongoDB driver.** Explicit queries and indexes, at the cost of more boilerplate than an ODM.
- **No payment provider.** The lifecycle is real, but money movement is out of scope. Adding Stripe would need reconciliation and refunds.
- **No refresh-token rotation.** Short-lived access tokens plus token-version revocation cover the demo; a production shop should add rotating refresh tokens.
- **Title/author search only.** Good enough for a curated shop; a real catalogue would need a search index.
- **Public demo admin.** Intentional for review; a real shop would use invitation-only staff accounts.

## What I would change next

- Add a payment provider and an escrow/refund path.
- Move search to MongoDB Atlas Search or a dedicated index.
- Add structured logging, request latency, and a reservation-sweeper metric.
- Add image processing and responsive cover sizes for the storefront.
- Add rotating refresh tokens and staff invitations before a real launch.

## Review path

Use the [90-second walkthrough](walkthrough.md) and the [security and performance pass](security-performance.md).
