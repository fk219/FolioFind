# FolioFind

> A used-book marketplace where the copy on the shelf is the product.

[![Live demo](https://img.shields.io/badge/live-foliofind.furqankhan.dev-2ea44f?style=flat-square)](https://foliofind.furqankhan.dev)
[![Portfolio](https://img.shields.io/badge/portfolio-furqankhan.dev-111111?style=flat-square)](https://furqankhan.dev)
[![License](https://img.shields.io/badge/license-MIT-blue?style=flat-square)](LICENSE)

FolioFind is a marketplace for second-hand books where every listing describes a specific copy: its edition, condition, price, and the seller's note about the book in their hands. Signed-in readers keep a private three-shelf Reading Room, sellers list and manage their own copies, and an admin ledger keeps the catalogue in view. Part of [Furqan Khan's portfolio](https://furqankhan.dev).

## Review this project

- [Case study](docs/case-study.md): one-copy inventory, the claim/order split, revocation, and trade-offs.
- [Architecture](docs/architecture.svg): storefront/admin, API, MongoDB, Resend, the sweeper, and indexes.
- [90-second walkthrough](docs/walkthrough.md): the exact shop and admin demo path.
- [Security and performance pass](docs/security-performance.md): token-version revocation, rate limits, Zod, indexes, and live LCP.
- [CI](https://github.com/fk219/FolioFind/actions/workflows/ci.yml): 64 API tests, 5 frontend tests, and the Playwright flows.

The landing page treats the shop as a physical place: the Reading Room is a three-shelf cabinet, and new arrivals sit upright on a book cart that scrolls sideways.

**Live:** https://foliofind.furqankhan.dev Â· **Source:** https://github.com/fk219/FolioFind Â· **Case study:** https://furqankhan.dev

## What it is

FolioFind is the second shelf: a catalogue for books that have already been read. It is not a new-book retailer with a cart. The unit is the copy, and two copies of the same title can be different products because the edition, condition, and seller's description differ.

The shop supports search, category and price filters, sorting, and server-side pagination. A copy page carries the full record, a buyer enquiry form, and shelf controls. The Reading Room stores three account-scoped shelves with an optional private note per book. The admin side is a catalogue ledger with totals, category spread, inventory, upload, edit, and delete.

The visual direction is documented in [DESIGN.md](DESIGN.md).

## The signature idea

Most book marketplaces flatten a used book into a title, a cover, and a price. FolioFind keeps the details that make one copy different from another:

- A listing names the **edition**, **published year**, **pages**, **ISBN**, and **condition**.
- A **condition note** describes the actual book, from a square spine to a creased cover.
- The seller is part of the record, and a buyer can send an enquiry from the copy page.
- A reader can file the copy under **Want to read**, **Reading**, or **Finished**, with a private note.

The Reading Room renders those shelves as book spines on dark wood, then lists the same entries as an editable record. The shelf lives in the user's account, so it survives a reload and a new session. The catalogue has no invented ratings, testimonials, reader counts, or shop history.

## What works

- **Catalogue browsing.** Search by title or author, filter by category and price range, sort by newest, price ascending, price descending, or title, and paginate on the server.
- **Copy-level records.** Every listing carries edition, published year, pages, ISBN, condition grade (`New`, `Like New`, `Good`, `Acceptable`), and a seller-written condition note.
- **Reading Room.** Three account-scoped shelves with counts, a spine-based visualisation, private notes up to 280 characters, move, edit, and remove.
- **Selling.** Any signed-in reader can list a copy with its condition, price, cover URL, and description, then manage it from My listings.
- **Buyer enquiries.** A signed-in reader can send a 10 to 500 character enquiry on an available copy. The seller sees the message, buyer name, and buyer email in My listings.
- **Ordered checkout.** A buyer claims one specific copy with a shipping address and an idempotency key. The copy is reserved while the order is pending, then marked sold on payment and returned to the shelf on cancellation or refund. The Orders desk has separate Purchases and Sales tabs for the four transitions.
- **Listing management.** Mark a copy sold to remove it from the public shelves, relist it, or delete it with an inline confirmation. A reserved copy cannot be deleted or relisted while an order is open.
- **Admin ledger.** Catalogue totals, category spread, recent additions, an inventory table, upload, edit, and delete, protected by an admin route guard.
- **Accounts and recovery.** Register, verify an email, sign in, reset a password, and sign out with JWT auth. Password resets revoke existing sessions through the account token version.
- **Cover handling.** Bundled local covers under `/covers/*`, with a typographic fallback when an image is missing or fails to load.

## Screens

| Home | Shop | Copy record |
|---|---|---|
| ![FolioFind home](docs/screenshots/home.png) | ![FolioFind shop](docs/screenshots/shop.png) | ![FolioFind copy record](docs/screenshots/book.png) |

| Reading Room | Admin ledger | Inventory |
|---|---|---|
| ![FolioFind Reading Room](docs/screenshots/reading-room.png) | ![FolioFind admin ledger](docs/screenshots/admin-dashboard.png) | ![FolioFind inventory](docs/screenshots/admin-manage.png) |

## Tech stack in detail

| Layer | Technology | What it does here |
|---|---|---|
| Web app | React 18, Vite 4, React Router 6, Tailwind CSS 3 | Storefront, copy pages, Reading Room, seller tools, and admin pages, written in JSX. |
| API | Node.js 22, Express 4 | REST routes for auth, catalogue, sellers, enquiries, admin statistics, and the shelf. |
| Data | MongoDB with the native `mongodb` driver 6 | `users` hold an embedded shelf array; `books` hold copy records; `orders` hold the purchase lifecycle; `inquiries` hold buyer messages. |
| Validation | Zod 4 | Registration, login, book create/patch, status changes, enquiries, shelf updates, and order checkout/actions. |
| Auth | JWT Bearer tokens, bcryptjs | Seven-day tokens by default, hashed passwords, and a role check for admin routes. |
| Security | Helmet with CSP, single-origin CORS, express-rate-limit | Security headers, one allowed browser origin, and 50 auth requests per 15 minutes per IP. |
| API tests | Jest 29, Supertest, `mongodb-memory-server` | 64 tests across auth, verification, password reset, catalogue, admin statistics, the shelf, and the order lifecycle. |
| Web tests | Vitest, Testing Library, jsdom | Auth provider and admin route-guard tests. |
| Browser tests | Playwright | Four end-to-end flows covering the order lifecycle, password reset, and email verification against a disposable API and database. |
| Build and hosting | Vite build, Node copy script, Render, Vercel, MongoDB Atlas, GitHub Actions | The frontend build is copied into `backend/public`; Render can serve the whole app, while Vercel proxies `/api` to it. |

## Architecture

The React SPA talks to an Express API under `/api`. Auth routes issue a JWT; the browser stores it in `localStorage` and sends it as `Authorization: Bearer <token>`. Book routes are public for reads and authenticated for writes. The shelf and order routers are authenticated as a whole.

Each book document stores the seller's id, email, and display name at listing time, so a listing can be rendered without a join. The shelf is an array on the user document, with `bookId`, `status`, `note`, and timestamps. The public catalogue query returns only `available` copies, so sold and reserved copies disappear from the shop.

Checkout treats the copy as the inventory unit. A conditional `findOneAndUpdate` flips `Books.status` from `available` to `reserved`; only the winner of that write can insert the order. The order stores a price and copy snapshot, a shipping address, a status history, and a buyer-scoped idempotency key. A unique partial index on `(buyerId, idempotencyKey)` makes double submits and retries return the same order. The full state machine, index list, race tests, and limits are in [docs/orders.md](docs/orders.md).

```
Browser (React SPA, JWT in localStorage)
   |  fetch /api/* with Authorization: Bearer
   v
Express API
   |-- /api/auth    register, login, verify, reset, me
   |-- /api/books   catalogue, seller listings, enquiries, admin stats
   |-- /api/shelf   Reading Room
   |-- /api/orders  claim a copy, purchase/sales lists, transitions
   v
MongoDB
   |-- users      account + role + embedded shelf[]
   |-- books      copy record + seller snapshot + status
   |-- orders     buyer/seller snapshot + status history + idempotency key
   |-- inquiries  buyer message + seller snapshot
```

```text
backend/
  index.js                   optional Vercel serverless entry
  src/
    app.js                   Express app, Helmet, CORS, static SPA
    server.js                startup, seeding, listen
    config.js                environment parsing
    routes/                  auth, books, shelf
    controllers/             authController, booksController, shelfController
    middleware/              requireAuth, requireAdmin, errorHandler
    validation/              Zod schemas
    db/                      Mongo client + demo seeder
  tests/                     auth, books, shelf, test database helper
  public/                    compiled SPA and bundled covers
  vercel.json                optional serverless API config
frontend/
  src/
    api/                     fetch client + auth, books, shelf endpoints
    components/              BookCard, BookCover, AuthFrame, ScrollToTop
    contexts/                AuthProvider, ShelfProvider
    Dashboard/               admin ledger, upload, manage, edit
    pages/                   Home, Shop, SingleBook, ReadingRoom,
                             SellBook, MyListings, About, Blog, shared
    PrivateRoute/            admin guard
    routers/                 React Router configuration
  public/covers/             bundled cover images
docs/
  API.md, ARCHITECTURE.md, SETUP.md
  screenshots/
render.yaml
```

## Run it locally

### Prerequisites

- Node.js 22 (see `.nvmrc`)
- A local MongoDB instance or a MongoDB Atlas connection string

### Install

```bash
npm run bootstrap
```

This installs dependencies in both `backend` and `frontend`. The equivalent manual commands are:

```bash
npm install --prefix backend
npm install --prefix frontend
```

### Environment

Create `backend/.env` from `backend/.env.example`:

```bash
cp backend/.env.example backend/.env
```

| Name | Required | Purpose |
|---|---|---|
| `NODE_ENV` | No | Defaults to `development`. |
| `PORT` | No | API port. Defaults to `5000`. |
| `MONGO_URI` | Yes | MongoDB connection string. |
| `CORS_ORIGIN` | No | Allowed browser origin. Defaults to `http://localhost:5173`. |
| `JWT_SECRET` | Yes | Signs and verifies JWTs. The server refuses to sign tokens without it. |
| `JWT_EXPIRES_IN` | No | Token lifetime. Defaults to `7d`. |
| `ADMIN_EMAIL` | For admin seed | Email for the seeded administrator. |
| `ADMIN_PASSWORD` | For admin seed | Password for the seeded administrator. |
| `DEMO_READER_EMAIL` | No | Demo reader email. Defaults to `reader@foliofind.example`. |
| `DEMO_READER_PASSWORD` | No | Demo reader password. Defaults to `FolioFind123!`. |
| `FRONTEND_URL` | For email | Public web origin used in verification and reset links. |
| `MAIL_MODE` | No | `log` prints links; `resend` sends through Resend. |
| `RESEND_API_KEY` | For email | Resend key used by verification and reset mail. |
| `EMAIL_FROM` | No | Sender address. Defaults to `no-reply@furqankhan.dev`. |
| `VERIFY_TOKEN_TTL_MINUTES` | No | Verification link lifetime. Defaults to 60. |
| `RESET_TOKEN_TTL_MINUTES` | No | Reset link lifetime. Defaults to 30. |
| `REQUIRE_EMAIL_VERIFICATION` | No | `true` blocks login until the email is verified. |

Create `frontend/.env` from `frontend/.env.example`:

| Name | Required | Purpose |
|---|---|---|
| `VITE_API_BASE_URL` | Yes for local development | API origin. Use `http://localhost:5000` with the local backend. |

### Run

```bash
# Terminal 1: API on http://localhost:5000
npm run dev:backend

# Terminal 2: web app on http://localhost:5173
npm run dev:frontend
```

The API seeds eight demo books on first start. Covers are bundled in `frontend/public/covers`. The demo reader is seeded on every start from `DEMO_READER_EMAIL` / `DEMO_READER_PASSWORD`, falling back to the defaults above.

### Production build

```bash
npm run build
npm run start:backend
```

`npm run build` builds the React app and copies `frontend/dist` into `backend/public`. The Express server then serves the compiled app and the API from one origin. The health path is `/health`.

### Demo access

Open `/login` and use either demo panel:

| Role | Email | Password |
|---|---|---|
| Demo reader | `reader@foliofind.example` | `FolioFind123!` |
| Demo admin | `admin@example.com` | `admin123` |

Readers can also create their own account from `/create-user`.

The admin user is created on startup only when `ADMIN_EMAIL` and `ADMIN_PASSWORD` are set. The login page's demo button expects `admin@example.com` / `admin123`; if your `backend/.env` uses different values, the button will not work and you should sign in with the configured credentials instead. Changing `ADMIN_PASSWORD` later does not update an existing admin account.

All seeded books, sellers, and condition notes are demo data. Do not enter personal or payment information.

## API

| Method | Path | Purpose |
|---|---|---|
| `POST` | `/api/auth/register` | Create a reader account. Password length is 8 to 128 characters. |
| `POST` | `/api/auth/login` | Sign in and receive a JWT. |
| `GET` | `/api/auth/verify-email?token=` | Verify an email link. |
| `POST` | `/api/auth/resend-verification` | Send a new verification link without revealing whether the account exists. |
| `POST` | `/api/auth/forgot-password` | Send a reset link without revealing whether the account exists. |
| `POST` | `/api/auth/reset-password` | Set a new password, consume the link, and revoke old sessions. |
| `GET` | `/api/auth/me` | Return the authenticated user. |
| `GET` | `/api/books` | Public catalogue. Supports `q`, `category`, `minPrice`, `maxPrice`, `sort`, `page`, and `limit`; returns only available copies. |
| `GET` | `/api/books/stats` | Admin-only catalogue totals and category counts. |
| `GET` | `/api/books/mine` | Listings owned by the signed-in seller. |
| `GET` | `/api/books/inquiries/mine` | Enquiries received by the signed-in seller. |
| `GET` | `/api/books/:id` | One copy record. |
| `POST` | `/api/books` | Create a listing. Any signed-in user becomes the seller. |
| `PATCH` | `/api/books/:id` | Update a listing. Owner or admin. |
| `PATCH` | `/api/books/:id/status` | Set `available`, `sold`, `pending`, or `reserved`. Owner or admin. |
| `POST` | `/api/books/:id/inquiry` | Send a 10 to 500 character enquiry on an available copy. |
| `DELETE` | `/api/books/:id` | Delete a listing. Owner or admin. |
| `GET` | `/api/shelf` | Return the signed-in reader's shelf and per-shelf counts. |
| `PUT` | `/api/shelf/:bookId` | Add or move a copy. Body: `status` (`want-to-read`, `reading`, `finished`) and optional `note`. |
| `DELETE` | `/api/shelf/:bookId` | Remove a copy from the shelf. |
| `POST` | `/api/orders` | Claim an available copy. Body: `bookId`, `idempotencyKey`, shipping fields, optional note. Returns 201, or 200 with the existing order on replay. |
| `GET` | `/api/orders/mine` | The signed-in buyer's purchases. |
| `GET` | `/api/orders/seller` | Orders for copies the signed-in user is selling. |
| `GET` | `/api/orders/:id` | One order. Buyer, seller, or admin only. |
| `POST` | `/api/orders/:id/pay` | Seller/admin: `pending` to `paid`; marks the copy sold. |
| `POST` | `/api/orders/:id/fulfill` | Seller/admin: `paid` to `fulfilled`. |
| `POST` | `/api/orders/:id/cancel` | Buyer/seller/admin: `pending` to `cancelled`; releases the copy. |
| `POST` | `/api/orders/:id/refund` | Seller/admin: `paid` or `fulfilled` to `refunded`; releases the copy. |

## Tests

```bash
npm test --prefix backend          # 64 API tests
npm test --prefix frontend         # 5 web tests
npm run test:e2e --prefix frontend # 4 Playwright browser flows
```

- **API:** `jest --runInBand`, 64 tests across auth, email verification, password reset, catalogue, admin statistics, the shelf, and orders. Each suite starts its own `mongodb-memory-server`; set `TEST_MONGO_URI` to use a CI service instead. The unique order index is created in the test database, so replay and double-submit protection are tested against the real constraint.
- **Web:** `vitest run`, 5 tests: one for the auth provider and four for the admin route guard.
- **Browser:** `playwright test`, 4 flows. The config starts a disposable API on port 5055 and the Vite app on 5173. The order flows buy a copy as the demo reader, sign in as the demo admin to mark it paid and fulfilled, and verify the reader sees it; the second cancels an order and checks the copy returns to the shop. The recovery flows request a reset link and sign in with the new password, then open a verification link.

The order tests specifically cover the inventory race: two buyers calling `POST /api/orders` for the same copy produce exactly one 201 and one 409, with one order document and a reserved copy.

## Evidence

| Claim | Where it is proven |
|---|---|
| One copy cannot be sold twice | Concurrent buyer test in `backend/tests/orders.test.js` |
| A repeated submit returns the same order | Idempotency replay test plus the unique partial index |
| Reserved copies leave the shop | `list` filters `status: "available"`; order tests assert the flip |
| Buyers cannot read or pay other orders | Ownership/role assertions in the order tests |
| The full lifecycle works through the UI | `frontend/e2e/orders.spec.js` |
| Reset revokes old sessions and verification is single-use | Auth tests in `backend/tests/auth.test.js`; browser flows in `frontend/e2e/recovery.spec.js` |

## Deployment

- **Render:** `render.yaml` defines one Node web service named `foliofind` on the free plan in Singapore. Build: `npm install --prefix backend && npm install --prefix frontend && npm run build`. Start: `node backend/src/server.js`. Health check: `/health`. The live service is https://foliofind.onrender.com.
- **Render environment:** `NODE_ENV=production`, `NODE_VERSION=22`, `MONGO_URI`, `JWT_SECRET`, `JWT_EXPIRES_IN=7d`, `ADMIN_EMAIL=admin@example.com`, `ADMIN_PASSWORD`, `CORS_ORIGIN`, and the mail variables if recovery email is enabled.
- **Vercel:** `frontend/vercel.json` proxies `/api/:path*` to `https://foliofind.onrender.com/api/:path*` and rewrites other paths to `index.html`. The Render service also serves the complete app as a same-origin fallback.
- **Split deployment:** host `frontend/dist` as a static site and set `CORS_ORIGIN` to its exact origin. Covers remain under `/covers/*` in both layouts.
- **Serverless API option:** `backend/vercel.json` and `backend/index.js` provide a Vercel handler, but the checked-in `render.yaml` and the live setup use Render.
- **CI:** `.github/workflows/ci.yml` runs backend tests and lint with a `mongo:7` service, then frontend lint, tests, and build on Node 22, then the Playwright E2E job against the disposable API.

## Limits and notes

- **No card payments.** Checkout records an order and reserves the copy; "paid" is a seller/admin action, not a Stripe or Razorpay charge. There is no card form, receipt, payout, or provider refund.
- **Reservations expire.** A pending order holds its copy for `RESERVATION_TTL_MINUTES` (default 30). A server sweeper releases expired copies and cancels the pending order with a `system` history entry.
- **Transitions use a transaction when the deployment supports one.** Atlas and any replica set wrap the order update and book update in a MongoDB transaction. A standalone local test database falls back to the same conditional writes, which is why the tests use a disposable server.
- **Demo admin is public.** The seeded `admin@example.com` account is intentionally reachable from the login page and can edit the demo catalogue. Do not put real inventory or personal data in this database.
- **Shipping is a form, not a carrier integration.** The address is stored and shown to the seller; there is no label, tracking number, or delivery estimate.
- **Auth scope.** The JWT lives in `localStorage` and lasts seven days by default. Password reset increments the account token version, so old tokens stop working. There is no refresh-token rotation or account deletion. Treat it as a portfolio implementation, not a hardened marketplace.
- **Search scope.** Catalogue search matches book title and author name only. It does not search descriptions or condition notes.
- **Admin creation is one-shot.** `seedAdminIfNeeded` returns if an account with `ADMIN_EMAIL` already exists, so changing `ADMIN_PASSWORD` in the environment does not rotate an existing admin password.
- **Render cold starts.** The service runs on Render's free plan, so the first request after idle can be slow.
- **Recovery email uses Resend.** `MAIL_MODE=log` prints verification and reset links to the API log; the deployed API runs with `MAIL_MODE=resend`, a Resend key, `no-reply@furqankhan.dev`, and `FRONTEND_URL`. If the mail variables are missing, production refuses recovery mail with `503 MAIL_NOT_CONFIGURED` rather than claiming a link was sent.
- **Demo data and cover art.** Cover images are the covers of the named editions, downloaded from OpenLibrary for this portfolio demo. Cover art remains the property of the respective publishers and designers. The listings, sellers, and condition notes are seeded demo data, not real inventory.
- **No invented social proof.** There are no fake testimonials, ratings, reader counts, or invented shop history.

## License

MIT. See [LICENSE](LICENSE).
