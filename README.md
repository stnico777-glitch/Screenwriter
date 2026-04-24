# Screenwriter

A web-based screenwriting tool inspired by Final Draft, with screenplay formatting, breakdowns, navigation, beat boards, and exports (PDF + FDX).

## Tech stack

- **Frontend**: React (Create React App) with TypeScript
- **Backend**: Node.js / Express (TypeScript)
- **Database**: Supabase (managed Postgres + Auth)
- **State management**: Redux Toolkit

## Project structure

```
Screenwriter/
├── backend/    # Express API (TypeScript)
├── frontend/   # React app (CRA)
├── docs/       # Documentation and runbooks
├── db/         # Supabase SQL migrations
└── README.md
```

## Maintainer handoff

For ownership transfer, operations, and startup/runbook expectations, use [`docs/PROJECT_HANDOFF.md`](docs/PROJECT_HANDOFF.md).

## Prerequisites

- Node.js v18+
- npm or yarn
- Supabase project (managed Postgres + Auth)

---

## 1. Supabase setup (database + auth)

Follow the step-by-step instructions in [`docs/SUPABASE_SETUP_GUIDE.md`](docs/SUPABASE_SETUP_GUIDE.md). In short:

1. Create a Supabase project.
2. From the Supabase dashboard, copy:
   - **Project URL** (e.g. `https://xxxxx.supabase.co`)
   - **anon public key**
3. In the Supabase SQL editor, run the **migrations in order**:
   1. `db/migrations/01_base_schema_supabase.sql`
   2. `db/migrations/add_beat_board.sql`
   3. `db/migrations/add_production_tags.sql`
   4. `db/migrations/add_revision_tracking_supabase.sql`
   5. `db/migrations/02_hybrid_schema_alignment.sql`
   6. `db/migrations/add_scene_ydoc_state.sql` (required for realtime collaboration persistence)

You do **not** need to run `db/schema.sql` for the Supabase path; the migrations above create the full schema.

---

## 2. Environment configuration

### Backend (`backend/.env`)

Create `backend/.env` from [`backend/.env.example`](backend/.env.example) and set at least:

```bash
PORT=5000
NODE_ENV=development
DB_URL=postgres://<user>:<password>@<host>:5432/<database>   # Supabase connection string or equivalent
SUPABASE_URL=https://YOUR_PROJECT_ID.supabase.co
SUPABASE_JWT_AUDIENCE=authenticated
REQUIRE_SUPABASE_AUTH=true
CORS_ORIGIN=http://localhost:3000
ALLOW_LEGACY_AUTH=false
ALLOW_LEGACY_JWT=false
```

Leave `JWT_SECRET` unset unless you intentionally enable legacy auth/JWT compatibility.

### Frontend (`frontend/.env`)

Create `frontend/.env` from [`frontend/.env.example`](frontend/.env.example) and set:

```bash
REACT_APP_DATA_MODE=hybrid
REACT_APP_API_URL=http://localhost:5000/api
REACT_APP_SUPABASE_URL=https://YOUR_PROJECT_ID.supabase.co
REACT_APP_SUPABASE_ANON_KEY=your_anon_key_here
```

This configuration uses:
- Supabase for auth and primary data storage.
- The Express backend for privileged/compute-heavy operations.

---

## 3. Local development

### Backend

```bash
cd backend
npm install
npm run dev
```

The API listens on `http://localhost:5000` and exposes health endpoints:
- `GET /health`
- `GET /ready`

### Frontend

In a separate terminal:

```bash
cd frontend
npm install
npm start
```

The app runs on `http://localhost:3000` and talks to the backend via `REACT_APP_API_URL`.

---

## 4. Production deployment (high level)

See [`docs/HYBRID_BACKEND_DEPLOYMENT.md`](docs/HYBRID_BACKEND_DEPLOYMENT.md) for the full runbook. At a high level:

- **Frontend**: Build and deploy the static bundle to a CDN host (e.g. Vercel, Netlify, CloudFront).
  - Build with: `cd frontend && npm run build`.
- **Backend**: Build and deploy the Express API as a service or container (e.g. Render, Railway, Fly.io, ECS).
  - Build with: `cd backend && npm run build`.
  - Start with: `npm start` (runs `node dist/server.js`).
- Point `REACT_APP_API_URL` to the backend’s public `/api` URL.
- Keep all secrets in your hosting platform’s secret manager (never commit real keys to git).

Before a public launch, follow the checklist in [`docs/MASTER_SUBMISSION_CHECKLIST.md`](docs/MASTER_SUBMISSION_CHECKLIST.md) to verify exports, core flows, security, and deployment/rollback readiness.

---

## License

Private project – All rights reserved.

