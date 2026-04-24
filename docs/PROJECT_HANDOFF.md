# Screenwriter Project Handoff

This is the canonical handoff document for maintainers taking ownership of Screenwriter.

## Source Of Truth And Doc Precedence

Use these documents in this order when guidance conflicts:

1. `docs/PROJECT_HANDOFF.md` (this document)
2. `README.md`
3. `docs/HYBRID_BACKEND_DEPLOYMENT.md`
4. `docs/SUPABASE_SETUP_GUIDE.md`
5. `docs/ENVIRONMENT_SECRETS_MATRIX.md`
6. `docs/MASTER_SUBMISSION_CHECKLIST.md`
7. `docs/EDITOR_VERIFICATION_CHECKLIST.md`

`docs/context.md` is historical project context and is not the active operational runbook.

## System Overview

- Frontend: React/TypeScript app in `frontend/`
- Backend API: Express/TypeScript service in `backend/`
- Realtime collaboration service: Hocuspocus/Yjs websocket service in `backend/src/collabServer.ts`
- Data/Auth: Supabase Postgres + Supabase Auth

## Ownership Model

These are role responsibilities for handoff. One person can hold multiple roles.

- Release manager: owns release timeline, go/no-go, and sign-off checklist completion.
- App maintainer: owns feature changes, bug fixes, and local/staging validation.
- Infra/ops owner: owns secrets, deployment config, service uptime, and rollbacks.
- Escalation contact: final decision maker for production incidents.

## Day 0 Setup (New Maintainer)

1. Install dependencies:
   - `cd backend && npm install`
   - `cd frontend && npm install`
2. Configure environment from templates:
   - `backend/.env.example -> backend/.env`
   - `frontend/.env.example -> frontend/.env`
3. Set up Supabase and run SQL migrations per `docs/SUPABASE_SETUP_GUIDE.md`.
4. Start backend API:
   - `cd backend && npm run dev`
5. Start collaboration websocket service:
   - `cd backend && npm run collab`
6. Start frontend:
   - `cd frontend && npm start`

## Runtime Startup Order And Health Checks

Recommended startup order:

1. Database reachable (Supabase Postgres).
2. Backend API starts and responds:
   - `GET /health`
   - `GET /ready`
3. Collaboration server starts (default `COLLAB_PORT=1234`) and accepts websocket connections.
4. Frontend app starts and can call backend via `REACT_APP_API_URL`.

If realtime sync is expected, the collaboration server is required.

## Operational Responsibilities

Release manager:
- Coordinates release windows and checklist completion.
- Verifies rollback owner is assigned before deploy.

App maintainer:
- Validates editor flows, exports, and auth behavior.
- Runs smoke checks from `docs/EDITOR_VERIFICATION_CHECKLIST.md`.

Infra/ops owner:
- Manages hosting environment variables and secret rotation.
- Maintains deploy + rollback procedures in `docs/HYBRID_BACKEND_DEPLOYMENT.md`.

Escalation contact:
- Approves incident severity and rollback decisions.
- Owns final communication when service degradation occurs.

## Troubleshooting Quick Paths

- Login/auth failures:
  - Verify `SUPABASE_URL`, `SUPABASE_JWT_AUDIENCE`, `REQUIRE_SUPABASE_AUTH`, and frontend Supabase values.
- API unavailable:
  - Validate backend process, `PORT`, `DB_URL`, and `/health` response.
- Realtime sync broken:
  - Verify collab process is running on `COLLAB_PORT`.
  - Confirm migration for `scene_ydoc_state` exists in DB.
- Storyboard image generation unavailable:
  - Confirm `OPENAI_API_KEY` in backend environment.

## Handoff Completion Criteria

Incoming maintainer can do all of the following without original author support:

- Run local setup from clean machine
- Start frontend, backend API, and collab websocket service
- Execute validation checklist and pass critical flows
- Perform staging deployment and rollback drill

## Reference Documents

- `README.md`
- `docs/SUPABASE_SETUP_GUIDE.md`
- `docs/HYBRID_BACKEND_DEPLOYMENT.md`
- `docs/ENVIRONMENT_SECRETS_MATRIX.md`
- `docs/MASTER_SUBMISSION_CHECKLIST.md`
- `docs/EDITOR_VERIFICATION_CHECKLIST.md`
- `docs/HANDOFF_ACCEPTANCE_CHECKLIST.md`
- `docs/HANDOFF_TRANSFER_LOG.md`
