# FolioFind API

Base URL: `http://localhost:5000` in development, or the deployed Render origin. All request and response bodies are JSON.

The unit of inventory is the **copy**, not the title. A book document is one physical copy with its own condition, edition, price, and seller.

## Authentication

Send the JWT as a bearer token:

```
Authorization: Bearer <token>
```

Tokens contain `sub`, `email`, `role`, `fullName`, and `tv` (the account token version). Changing the password increments `tv`, so old tokens stop working.

### Register

`POST /api/auth/register`

```json
{
  "email": "reader@example.com",
  "password": "at-least-8-characters",
  "fullName": "Reader Name"
}
```

Creates the account, sends a verification link, and returns a token unless `REQUIRE_EMAIL_VERIFICATION=true`. With verification required, the response has `requiresVerification: true` and no token.

### Login

`POST /api/auth/login`

```json
{ "email": "reader@example.com", "password": "at-least-8-characters" }
```

Returns `{ token, user }`. An unverified account returns `403` with `code: "EMAIL_NOT_VERIFIED"` when verification is required.

### Verify email

`GET /api/auth/verify-email?token=<token>`

Marks the address verified and consumes the link. A used or expired link returns `400`.

### Resend verification

`POST /api/auth/resend-verification`

```json
{ "email": "reader@example.com" }
```

Always returns `202` with a generic message, whether or not the account exists. A new link invalidates the previous one.

### Forgot password

`POST /api/auth/forgot-password`

```json
{ "email": "reader@example.com" }
```

Always returns `202` with a generic message. The link expires in `RESET_TOKEN_TTL_MINUTES` (default 30).

### Reset password

`POST /api/auth/reset-password`

```json
{ "token": "<reset-token>", "newPassword": "at-least-8-characters" }
```

Consumes the link, updates the password hash, marks the email verified, and increments the token version so existing sessions are rejected.

### Current user

`GET /api/auth/me`

Requires a bearer token. Returns the current user from the database and rejects a token whose `tv` no longer matches.

## Catalogue

Public reads return only copies with `status: "available"`.

- `GET /api/books` — filters: `q`, `category`, `minPrice`, `maxPrice`, `sort` (`newest`, `price-asc`, `price-desc`, `title`), `page`, `limit` (max 100).
- `GET /api/books/:id` — one copy.
- `POST /api/books` — signed-in seller creates a copy. Required fields: `bookTitle`, `authorName`, `category`, `bookDescription`, `price`, `condition` (`New`, `Like New`, `Good`, `Acceptable`). Optional: `imageURL`, `bookPDFURL`, `conditionNote`, `edition`, `publishedYear`, `pages`, `isbn`.
- `PATCH /api/books/:id` — seller or admin updates a copy.
- `PATCH /api/books/:id/status` — seller or admin changes `status` (`available`, `sold`, `pending`, `reserved`). A copy with an open order cannot be relisted or deleted.
- `DELETE /api/books/:id` — seller or admin deletes an unreserved copy.
- `GET /api/books/mine` — the signed-in seller's listings.
- `POST /api/books/:id/inquiry` — signed-in buyer sends `{ "message": "10-500 characters" }`.
- `GET /api/books/inquiries/mine` — enquiries on the seller's copies.
- `GET /api/books/stats` — admin catalogue totals and category counts.

## Reading Room

All routes require a token.

- `GET /api/shelf` — the three shelves and their entries.
- `PUT /api/shelf/:bookId` — `{ "status": "want-to-read" | "reading" | "finished", "note": "optional, max 280" }`.
- `DELETE /api/shelf/:bookId` — remove a copy from the shelf.

## Orders

The copy is reserved by a conditional update. Only the request that moves `Books.status` from `available` to `reserved` may insert the order.

All routes require a token.

- `POST /api/orders` — create an order:

```json
{
  "bookId": "<copy-id>",
  "idempotencyKey": "client-generated-8-to-128-characters",
  "shippingName": "Reader",
  "shippingAddress": "12 Shelf Street",
  "shippingCity": "Lahore",
  "shippingPostalCode": "54000",
  "shippingCountry": "PK",
  "shippingPhone": "optional",
  "note": "optional"
}
```

A replay with the same buyer and key returns the same order with `idempotentReplay: true`.

- `GET /api/orders/mine` — purchases.
- `GET /api/orders/seller` — sales.
- `GET /api/orders/:id` — buyer, seller, or admin.
- `POST /api/orders/:id/pay` — seller or admin: `pending` to `paid`.
- `POST /api/orders/:id/fulfill` — seller or admin: `paid` to `fulfilled`.
- `POST /api/orders/:id/cancel` — buyer, seller, or admin: `pending` to `cancelled`; the copy returns to `available`.
- `POST /api/orders/:id/refund` — seller or admin: `paid` or `fulfilled` to `refunded`; the copy returns to `available`.

Order and copy updates run in one MongoDB transaction when the deployment is a replica set. A standalone server falls back to conditional writes. Full state machine and race notes: [orders.md](orders.md).

## Errors

```json
{
  "success": false,
  "statusCode": 400,
  "error": "REQUEST_ERROR",
  "code": "EMAIL_NOT_VERIFIED",
  "message": "Verify your email before signing in"
}
```

`code` is present only when a route sets a specific machine-readable reason. Auth routes are limited to 50 requests per 15 minutes per IP outside tests; `GET /api/auth/me` is exempt.

In production, resend-verification and forgot-password return `503` with `code: "MAIL_NOT_CONFIGURED"` when `MAIL_MODE` is not `resend` or `RESEND_API_KEY` is empty. Register does the same only when `REQUIRE_EMAIL_VERIFICATION=true`. Development and tests keep the log fallback so links can be followed from the console.

Under `NODE_ENV=test`, register, resend-verification, and forgot-password include `devVerificationToken` or `devResetToken` so the Playwright suite can follow a link without a mailbox. Those fields are never returned outside the test environment.

## Scripts

```bash
cd backend
npm test          # Jest + Supertest + mongodb-memory-server
npm run lint
npm start
```
