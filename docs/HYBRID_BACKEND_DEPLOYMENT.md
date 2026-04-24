# Hybrid Backend Deployment Runbook

This runbook is the production path for a public launch using:
- Supabase for auth + managed Postgres
- Express API for privileged/compute-heavy operations

## 1) Environment Configuration

### Backend required variables

```bash
PORT=5000
NODE_ENV=production
DB_URL=postgres://...
SUPABASE_URL=https://<project>.supabase.co
SUPABASE_JWT_AUDIENCE=authenticated
REQUIRE_SUPABASE_AUTH=true
CORS_ORIGIN=https://<frontend-domain>
RATE_LIMIT_WINDOW_MS=900000
RATE_LIMIT_MAX=300
DB_POOL_MAX=20
DB_POOL_IDLE_TIMEOUT_MS=30000
DB_POOL_CONNECT_TIMEOUT_MS=5000
ALLOW_LEGACY_AUTH=false
ALLOW_LEGACY_JWT=false
COLLAB_PORT=1234
# Optional, default false in production
# COLLAB_ALLOW_DEV_ANON=false
# Optional, required only for storyboard image generation
# OPENAI_API_KEY=sk-...
```

Only set `JWT_SECRET` if legacy auth/jwt compatibility is intentionally enabled.

### Frontend required variables

```bash
REACT_APP_DATA_MODE=hybrid
REACT_APP_API_URL=https://<api-domain>/api
REACT_APP_SUPABASE_URL=https://<project>.supabase.co
REACT_APP_SUPABASE_ANON_KEY=<anon-key>
```

## 2) Canonical Migration Order

Run in order:

1. `db/migrations/01_base_schema_supabase.sql`
2. `db/migrations/add_beat_board.sql`
3. `db/migrations/add_production_tags.sql`
4. `db/migrations/add_revision_tracking_supabase.sql`
5. `db/migrations/02_hybrid_schema_alignment.sql`
6. `db/migrations/add_scene_ydoc_state.sql` (required for realtime Yjs collaboration persistence)

This order preserves compatibility with older environments and aligns schema naming/columns expected by backend controllers.

## 3) Service Topology And Process Model

- Frontend static app (CDN host)
- Backend API service (`node dist/server.js`)
- Realtime collaboration websocket service (`node dist/collabServer.js`)

If you deploy realtime editing, run the collaboration service as an independently monitored process with websocket routing enabled.

## 4) Pre-Deploy Checklist

- Backend build passes: `cd backend && npm run build`
- Frontend build passes: `cd frontend && npm run build`
- Collab build artifact exists after backend build: `dist/collabServer.js`
- Health and readiness endpoints return success:
  - `GET /health`
  - `GET /ready`
- Authenticated API calls succeed with Supabase JWT
- Beat board update/delete paths verify project ownership
- Collaboration checks:
  - Websocket endpoint reachable on `COLLAB_PORT`
  - `scene_ydoc_state` table exists and accepts updates
- Storyboard checks (if feature enabled):
  - `OPENAI_API_KEY` present and valid

## 5) Deployment Topology

- Deploy frontend static bundle to CDN host (Vercel/Netlify/CloudFront).
- Deploy backend as container/web service (Render/Fly/Railway/ECS).
- Deploy collaboration websocket as its own long-running service/process.
- Point frontend `REACT_APP_API_URL` to backend public `/api`.
- Point frontend `REACT_APP_COLLAB_WS_URL` to websocket endpoint when realtime sync is enabled.
- Keep all secrets in host secret manager (not in git).

## 6) Rollback Procedure

If deployment fails or errors spike:

1. Roll frontend to previous deployment.
2. Roll backend service to previous image/revision.
3. Roll collaboration websocket process to previous revision if realtime behavior regresses.
4. If issue is schema-related, apply rollback SQL only for the latest migration changes that are reversible.
5. For feature-key incidents (for example OpenAI outage), disable feature path or remove key while keeping core editor available.
4. Validate:
   - `GET /health` and `GET /ready`
   - Login/session
   - Project list, scene load, save, export
   - Realtime scene sync (if enabled)

## 7) Post-Deploy Sanity Checks

- Create/open project
- Add scene and elements
- Confirm autosave/persistence
- Confirm realtime sync with a second browser session (if enabled)
- Run storyboard generation endpoint (if configured)
- Verify export and revision endpoints
