# Environment And Secrets Matrix

Use this matrix as the canonical list of runtime configuration variables for Screenwriter.

## Ownership Definitions

- App maintainer: validates feature behavior in dev/staging.
- Infra/ops owner: sets and rotates values in host secret manager.
- Security owner: approves rotation policy and incident response.

## Redaction Policy

- Never include real secret values in docs, tickets, screenshots, or recordings.
- Share only variable names and masked examples (for example `sk-***`).
- Store production values in hosting secret manager only.

## Backend (`backend/.env`)

| Variable | Required | Secret | Owner | Rotation Cadence | Purpose | Failure Symptom |
|---|---|---|---|---|---|---|
| `PORT` | Yes | No | Infra/ops owner | N/A | API listen port | Service fails to bind or is unreachable |
| `NODE_ENV` | Yes | No | Infra/ops owner | N/A | Runtime mode (`development`/`production`) | Wrong logging/perf behavior |
| `DB_URL` | Yes | Yes | Infra/ops owner | 90 days or credential event | Postgres connection string | API cannot start or returns DB errors |
| `CORS_ORIGIN` | Yes | No | Infra/ops owner | On domain changes | Allowed browser origin | Browser requests blocked by CORS |
| `SUPABASE_URL` | Yes | No | Infra/ops owner | On project migration | Supabase project URL for auth checks | JWT verification and auth calls fail |
| `SUPABASE_JWT_AUDIENCE` | Yes | No | App maintainer + infra/ops | On auth model changes | Expected JWT audience (`authenticated`) | Protected endpoints return 401 |
| `REQUIRE_SUPABASE_AUTH` | Yes | No | App maintainer | On auth policy change | Enforces Supabase JWT auth | Unexpected auth bypass or hard failures |
| `ALLOW_LEGACY_AUTH` | Yes | No | App maintainer | Default false; temporary only | Enables deprecated auth endpoints | Legacy auth unintentionally exposed |
| `ALLOW_LEGACY_JWT` | Yes | No | App maintainer | Default false; temporary only | Enables legacy JWT verifier fallback | Inconsistent token acceptance behavior |
| `JWT_SECRET` | Conditional | Yes | Infra/ops owner | 90 days if used | Secret for legacy JWT mode only | Legacy JWT endpoints fail when enabled |
| `RATE_LIMIT_WINDOW_MS` | Yes | No | App maintainer | On abuse tuning | Rate limit window | Too strict blocks valid users or too loose abuse risk |
| `RATE_LIMIT_MAX` | Yes | No | App maintainer | On abuse tuning | Max requests per window | Unexpected 429s or insufficient protection |
| `DB_POOL_MAX` | Yes | No | Infra/ops owner | On scaling changes | Max DB pool connections | DB exhaustion or lower throughput |
| `DB_POOL_IDLE_TIMEOUT_MS` | Yes | No | Infra/ops owner | On scaling changes | DB idle timeout | Connection churn or stale connections |
| `DB_POOL_CONNECT_TIMEOUT_MS` | Yes | No | Infra/ops owner | On scaling changes | DB connect timeout | Slow failures/hangs on DB issues |
| `COLLAB_PORT` | Yes (for collab) | No | Infra/ops owner | N/A | Websocket collab service port | Realtime sync unavailable |
| `COLLAB_ALLOW_DEV_ANON` | Optional | No | App maintainer | Default false in production | Allows dev anonymous collab fallback | Unauthorized dev-anon access risk if left enabled |
| `OPENAI_API_KEY` | Optional feature key | Yes | Infra/ops owner + security owner | 90 days or provider compromise | Enables storyboard image generation | Storyboard generation returns placeholder/503 |

## Frontend (`frontend/.env`)

| Variable | Required | Secret | Owner | Rotation Cadence | Purpose | Failure Symptom |
|---|---|---|---|---|---|---|
| `REACT_APP_DATA_MODE` | Yes | No | App maintainer | On architecture changes | Selects data strategy (`hybrid`) | App calls wrong source paths |
| `REACT_APP_API_URL` | Yes (hybrid) | No | Infra/ops owner | On domain changes | Base URL for backend API | Frontend API requests fail |
| `REACT_APP_SUPABASE_URL` | Yes | No | Infra/ops owner | On project migration | Supabase endpoint for frontend auth/data | Login and session bootstrap fail |
| `REACT_APP_SUPABASE_ANON_KEY` | Yes | Public key | Infra/ops owner | On key rotation | Supabase anon key for browser client | Auth initialization fails |
| `REACT_APP_AUTH_SOURCE` | Optional | No | App maintainer | On data-source testing | Per-domain auth source override | Inconsistent auth behavior |
| `REACT_APP_PROJECTS_SOURCE` | Optional | No | App maintainer | On data-source testing | Per-domain projects source override | Project list mismatch/errors |
| `REACT_APP_SCENES_SOURCE` | Optional | No | App maintainer | On data-source testing | Per-domain scenes source override | Scene load/save inconsistencies |
| `REACT_APP_ELEMENTS_SOURCE` | Optional | No | App maintainer | On data-source testing | Per-domain elements source override | Script block persistence issues |
| `REACT_APP_REVISIONS_SOURCE` | Optional | No | App maintainer | On data-source testing | Per-domain revisions source override | Revision history failures |
| `REACT_APP_ALLOW_GUEST` | Optional | No | App maintainer | Default disabled before public launch | Enables guest-mode entry points | Unexpected anonymous access path |
| `REACT_APP_USE_YJS_SYNC` | Optional | No | App maintainer | On collab rollout | Enables realtime Yjs scene sync | Realtime sync disabled when expected |
| `REACT_APP_COLLAB_WS_URL` | Optional | No | Infra/ops owner | On collab host changes | Websocket URL for collab server | Collab connection failures/timeouts |

## Rotation Playbook

1. Rotate in staging first (`DB_URL`, `OPENAI_API_KEY`, Supabase keys when required).
2. Validate login, project load, scene save, and storyboard generation (if enabled).
3. Promote rotated values to production.
4. Re-run handoff acceptance checklist and confirm no regressions.
5. Record rotation date, owner, and reason in release notes.
