# FolioFind setup

FolioFind is two apps in one repository:

- `backend/` — Express API, MongoDB driver, JWT auth, order lifecycle.
- `frontend/` — React + Vite storefront, Reading Room, seller tools, and admin ledger.

The API can also serve the compiled frontend from `backend/public`.

## Requirements

- Node.js 22 (`.nvmrc`)
- npm 10+
- MongoDB 7, either Atlas or a local server

## Install

```bash
cd backend && npm install
cd ../frontend && npm install
```

## Backend environment

```bash
cd backend
cp .env.example .env
```

Fill in:

```env
PORT=5000
NODE_ENV=development
MONGO_URI=mongodb+srv://user:pass@cluster.mongodb.net/foliofind
CORS_ORIGIN=http://localhost:5173
JWT_SECRET=<64-character random hex>
JWT_EXPIRES_IN=7d
ADMIN_EMAIL=admin@example.com
ADMIN_PASSWORD=<strong password>
DEMO_READER_EMAIL=reader@foliofind.example
DEMO_READER_PASSWORD=FolioFind123!
RESERVATION_TTL_MINUTES=30

FRONTEND_URL=http://localhost:5173
MAIL_MODE=log
RESEND_API_KEY=
EMAIL_FROM=no-reply@furqankhan.dev
VERIFY_TOKEN_TTL_MINUTES=60
RESET_TOKEN_TTL_MINUTES=30
REQUIRE_EMAIL_VERIFICATION=false
```

Generate a JWT secret:

```bash
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```

`MAIL_MODE=log` prints verification and reset links to the API log. To send real mail, set `MAIL_MODE=resend`, `RESEND_API_KEY`, a verified `EMAIL_FROM`, and a public `FRONTEND_URL` so links resolve.

`REQUIRE_EMAIL_VERIFICATION=false` keeps the demo signup immediate. Set it to `true` to block login until the email link is used.

## Frontend environment

```bash
cd frontend
cp .env.example .env
```

```env
VITE_API_BASE_URL=http://localhost:5000
```

## Run

Terminal 1:

```bash
cd backend
npm run dev
```

Terminal 2:

```bash
cd frontend
npm run dev
```

Open `http://localhost:5173`.

The API seeds the admin, demo reader, and demo catalogue on startup. The demo accounts are also on the sign-in page.

## Tests

```bash
cd backend
npm test
npm run lint

cd ../frontend
npm test
npm run lint
npm run build
```

Backend tests use `mongodb-memory-server`, not the configured Atlas database. Frontend Playwright tests start a disposable API:

```bash
cd frontend
npm run test:e2e
```

## Account recovery

- Verification links open `/verify-email?token=...`.
- Reset links open `/reset-password?token=...`.
- Forgot password always returns the same message, so it cannot be used to enumerate accounts.
- Reset consumes the link and increments the account token version, which rejects existing JWTs.

## Deploy

- **API:** Render service from `backend/`, health check `/health`.
- **Web:** Vercel from `frontend/`, with `/api/*` proxied to the Render API.
- **Database:** MongoDB Atlas replica set for transactional order transitions.
- Set `CORS_ORIGIN`, `FRONTEND_URL`, and the mail variables in Render before enabling verification or reset email. Production refuses recovery mail with `503 MAIL_NOT_CONFIGURED` until `MAIL_MODE=resend` and `RESEND_API_KEY` are set.

## Troubleshooting

- `Server misconfigured: missing JWT_SECRET` — set `JWT_SECRET` and restart.
- `connect ECONNREFUSED` — start MongoDB or correct `MONGO_URI`.
- Verification link points at localhost in production — set `FRONTEND_URL` to the public web origin.
- Mail did not arrive — with `MAIL_MODE=log`, read the API log; with Resend, check `RESEND_API_KEY` and sender verification.
