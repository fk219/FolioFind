# FolioFind architecture

FolioFind is a two-app repository: an Express API over MongoDB and a React single-page storefront. The catalogue is copy-level: one document is one physical book with its own condition, price, and seller.

## System shape

```text
Browser (React + Vite)
  |  /api/* with Authorization: Bearer <jwt>
  v
Express API
  |-- /api/auth    register, verify, login, reset, me
  |-- /api/books   catalogue, seller listings, enquiries, admin stats
  |-- /api/shelf   the Reading Room
  |-- /api/orders  claim a copy, purchases, sales, transitions
  v
MongoDB (Atlas in production)
```

The API can serve the compiled frontend from `backend/public`. The Vercel deployment instead proxies `/api/*` to the Render service and serves the SPA itself.

## Backend

The backend uses the raw MongoDB driver, not an ODM.

```text
backend/src/
  app.js                 Express app, security middleware, route mounting
  server.js              connection, indexes, seeds, reservation sweeper, listen
  config.js              environment parsing
  routes/                auth, books, shelf, orders
  controllers/           request-independent business logic
  middleware/            requireAuth, requireAdmin, error handler
  validation/            Zod request schemas
  services/mailService   log fallback or Resend transport
  db/                    client, indexes, seeder, transaction helper
```

`createApp({ collections })` receives the database handles explicitly. `app.locals.collections` exists only for the auth middleware, which needs the user document to enforce token versions.

### Request pipeline

1. Helmet headers, CORS for one configured origin, JSON body parsing.
2. Auth rate limit: 50 requests per 15 minutes per IP outside tests. `GET /api/auth/me` is exempt.
3. Route-level validation with Zod. Validation failures are normalised to `400`.
4. Authentication and role checks.
5. Controller logic against MongoDB.
6. The shared error handler returns `{ success, statusCode, error, code?, message }`.

### Authentication and recovery

- Passwords are hashed with bcryptjs. JWTs are signed with `JWT_SECRET` and last seven days by default.
- A token carries `sub`, `email`, `role`, `fullName`, and `tv` (token version).
- `requireAuth` verifies the signature, loads the user, and rejects a token whose `tv` does not match the stored `tokenVersion`. This makes password resets revocable without a session store.
- Email verification and password reset use random 32-byte tokens. Only SHA-256 hashes and expiry timestamps are stored. Links are single-use.
- Resetting a password consumes the link, marks the email verified, and increments `tokenVersion`, so older JWTs fail on their next request.
- Recovery mail is sent by `mailService`. `MAIL_MODE=log` writes the link to the API log; `MAIL_MODE=resend` posts to the Resend API. In production, recovery routes fail with `503 MAIL_NOT_CONFIGURED` until Resend is configured rather than claiming a link was sent.

### Inventory and orders

A book document tracks `status`, `sellerId`, reservation metadata, and timestamps. Orders carry buyer and seller snapshots, shipping details, line totals, a status, a history array, and a client idempotency key.

Creating an order:

1. Validate the shipping payload and idempotency key.
2. Find the copy by idempotency key or claim it with `findOneAndUpdate({ status: "available" })`. Only one request can move it to `reserved`.
3. Insert the order with `pending` status and a reservation expiry.
4. If the deployment is a replica set, steps 2 and 3 share a MongoDB transaction. A standalone server falls back to the same conditional write, and a failed insert releases the copy.

The lifecycle is `pending -> paid -> fulfilled`, with `cancelled` from `pending` and `refunded` from `paid` or `fulfilled`. Cancelling or refunding returns the copy to `available`. A 60-second sweeper releases expired pending reservations and records a `system` history entry. The order and book updates share the same transaction so a crash cannot leave a live order pointing at an available copy.

### Indexes

- `users.email` unique.
- Sparse indexes on verification and reset token hashes.
- Orders by buyer, seller, and book/status.
- A unique partial index on `{ buyerId, idempotencyKey }` where the key is a string.
- Books by status/category/date, seller/date, status/price, and status/reservation expiry.
- Enquiries by seller/date.

## Frontend

```text
frontend/src/
  api/                   fetch wrapper and per-resource calls
  contexts/              AuthProvider, ShelfProvider
  pages/                 Home, Shop, SingleBook, ReadingRoom, Orders,
                         MyListings, SellBook, Login, Signup, AccountRecovery
  Dashboard/             seller and admin catalogue screens
  PrivateRoute/          auth and admin guards
  routers/router.jsx     lazy-loaded routes
  components/            shared frame, cards, covers, navigation
```

- Routing is client-side with React Router. Heavy pages are lazy-loaded.
- `AuthProvider` owns the JWT in `localStorage`, refreshes `/api/auth/me`, and exposes login, registration, and logout. Registration without a returned token leaves the session empty and sends the reader to the verification screen.
- `ShelfProvider` keeps the Reading Room in sync so shelf changes survive navigation and reloads.
- The UI has light and dark themes. Public pages treat the shop as a physical place; the Reading Room renders entries as book spines.
- Account recovery pages: `/forgot-password`, `/reset-password?token=...`, `/verify-email?token=...`.

## Data model

### users

```text
_id, email (unique), passwordHash, fullName, role ("user" | "admin"),
emailVerified, tokenVersion, createdAt,
verificationTokenHash?, verificationTokenExpiresAt?,
resetTokenHash?, resetTokenExpiresAt?,
shelf: [{ bookId, status, note, addedAt, updatedAt }]
```

### books

```text
_id, bookTitle, authorName, category, bookDescription, price,
condition ("New" | "Like New" | "Good" | "Acceptable"),
conditionNote, edition, publishedYear, pages, isbn,
imageURL, bookPDFURL,
sellerId, sellerEmail, sellerName,
status ("available" | "reserved" | "pending" | "sold"),
reservedAt?, reservedBy?, reservationExpiresAt?,
createdAt, updatedAt
```

### orders

```text
_id, bookId,
bookSnapshot: { bookTitle, authorName, imageURL, condition, edition, price },
buyerId, buyerName, buyerEmail,
sellerId, sellerName, amount,
shipping { name, address, city, postalCode, country, phone },
note, idempotencyKey,
status ("pending" | "paid" | "fulfilled" | "cancelled" | "refunded"),
history: [{ status, at, actor }],
createdAt, updatedAt
```

### inquiries

```text
_id, bookId, bookTitle, sellerId, sellerEmail,
buyerId, buyerName, buyerEmail, message, createdAt
```

## Failure and consistency choices

- **Claim first, insert second.** The copy's conditional status update is the lock. A failed order insert releases the copy; a retry with the same key returns the existing order.
- **Transactions where available.** Atlas and replica sets wrap order/copy writes. A standalone local MongoDB uses the same conditional writes without a transaction.
- **Revocation over stateless purity.** JWT verification now includes one user lookup. That is the cost of making password reset invalidate existing sessions.
- **Hashed bearer links.** Verification and reset tokens are never stored raw. Logs and mail are the only place a raw token appears.
- **Honest mail fallback.** The log transport is for development and tests. Production refuses to pretend mail was sent.

## Deployment

- **API:** Render web service from `backend/`, health check `/health`, MongoDB Atlas replica set.
- **Web:** Vercel static build from `frontend/`, with `/api/*` proxied to Render.
- **Single-origin fallback:** the Render build copies `frontend/dist` into `backend/public` and serves the SPA.
- **CI:** GitHub Actions runs backend tests and lint, frontend tests/lint/build, then Playwright against a disposable API and in-memory MongoDB.

## Known limits

- No refresh-token rotation, account deletion, or email-change flow.
- No payment provider. Orders record a lifecycle, not a charge.
- No carrier integration. Shipping is a stored address.
- Search covers title and author only.
- The demo admin credentials are public by design; the database is disposable.
- Recovery mail needs a Resend key. Without it, production returns `503` instead of silently dropping the message.
