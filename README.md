# MentaCare Admin Backend

Express API for the MentaCare admin panel and mobile integrations. Reads primarily from **Supabase**; **Firebase Firestore** supports legacy writes and optional dual-write during migration.

## Requirements

- Node.js 18+ (tested with Node 22)
- npm
- Supabase project (recommended)
- Firebase service account (required at startup)
- M-Pesa Daraja credentials (only if using `/api/payments`)

## Quick start

### 1. Clone and install

```bash
git clone https://github.com/MentaCare/mentacare-backend-app.git
cd mentacare-backend-app
npm install
```

### 2. Environment

```bash
cp .env.example .env
```

Fill in `.env` with your credentials. **Never commit `.env`.**

| Variable | Required | Notes |
|----------|----------|-------|
| `JWT_SECRET`, `JWT_REFRESH_SECRET` | Yes | Long random strings |
| `FIREBASE_*` | Yes | Firebase Admin service account |
| `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY` | Recommended | Primary read source + admin seed |
| `DEFAULT_ADMIN_PASSWORD` | For seeding | Strong password for bootstrap admin |
| `MPESA_*` | Payments only | Safaricom Daraja sandbox/production |

Generate JWT secrets:

```bash
openssl rand -hex 32
```

For `FIREBASE_PRIVATE_KEY`, paste the key from your service account JSON. Keep `\n` line breaks or wrap in quotes.

### 3. Supabase migrations

Run these SQL files **in order** on your Supabase project (SQL Editor or Supabase CLI):

1. `supabase/migrations/20260511_firebase_compatibility.sql`
2. `supabase/migrations/20260511_add_firebase_id_mapping.sql`
3. `supabase/migrations/20260511_admin_hardening.sql`

For payments, also run:

- `scripts/payment_schema.sql`

### 4. Seed admin user

Set `DEFAULT_ADMIN_PASSWORD` in `.env`, then:

```bash
npm run seed
```

Creates a super admin (default email: `admin@mentacare.co.ke`). Override with `DEFAULT_ADMIN_EMAIL` / `DEFAULT_ADMIN_NAME` if needed.

### 5. Run

```bash
npm run dev    # development with nodemon
npm start      # production
```

Health check: [http://localhost:5000/](http://localhost:5000/)

## Scripts

| Command | Description |
|---------|-------------|
| `npm run dev` | Start with hot reload |
| `npm start` | Start server |
| `npm run seed` | Create bootstrap admin |
| `npm run parity:run` | Compare Firebase vs Supabase data |
| `npm run backfill:run` | Backfill Firebase → Supabase (set `ENABLE_BACKFILL_TO_SUPABASE=true`) |

## API endpoints

| Route | Description |
|-------|-------------|
| `/api/auth` | Admin login, refresh, logout |
| `/api/admins` | Admin management |
| `/api/patients` | Patient records |
| `/api/therapists` | Therapist records |
| `/api/appointments` | Appointments |
| `/api/sessions` | Sessions (backward compatible alias) |
| `/api/articles` | Articles |
| `/api/notifications` | Notifications |
| `/api/analytics` | Analytics |
| `/api/conversations` | Conversations (read-only) |
| `/api/payments` | M-Pesa payments |

## Data migration flags

Optional `.env` overrides (defaults in `.env.example`):

- `DATA_READ_SOURCE` — `supabase` (default) or `firebase`
- `DATA_WRITE_MODE` — `single` (default) or `dual`
- `DUAL_WRITE_COLLECTIONS` — comma-separated collection names for dual-write

## Security

- `.env`, `env`, and service account JSON files are gitignored.
- Do **not** commit secrets. Use `.env.example` as the template only.
- Set a strong `DEFAULT_ADMIN_PASSWORD` before running `npm run seed`.
- Rotate JWT secrets and service keys before production deploy.
- Store production secrets in your host's secret manager (Railway, Render, etc.), not in the repo.

## Project structure

```
config/           Firebase, Supabase, migration flags
controllers/      Route handlers
middleware/       Auth, errors, caching
repositories/     Data access (Supabase + Firebase)
routes/           Express routers
seeders/          Database seed scripts
services/         Payments, Supabase mirror, metrics
supabase/         SQL migrations
scripts/          Parity check, backfill, payment schema
```

## Deploying

1. Set all required env vars on your hosting platform.
2. Run Supabase migrations on your production Supabase project.
3. Run `npm run seed` once (or create admin manually).
4. Start with `npm start`.
5. Point your admin frontend `CLIENT_URL` to the deployed frontend origin for CORS.

## Troubleshooting

**Server exits immediately — Firebase env missing**

Copy `.env.example` → `.env` and fill in all `FIREBASE_*` variables.

**Supabase warning on startup**

Set `SUPABASE_URL` and `SUPABASE_SERVICE_ROLE_KEY`. The server runs without them but reads fall back and dual-write is disabled.

**npm install errors on OneDrive**

Move the project outside OneDrive sync folders if you see `TAR_ENTRY_ERROR` warnings.

**Seed fails — DEFAULT_ADMIN_PASSWORD**

Add `DEFAULT_ADMIN_PASSWORD=your-strong-password` to `.env`.

## License

ISC
