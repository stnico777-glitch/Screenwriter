# Handoff Acceptance Checklist

Use this checklist to sign off maintainer transfer.

Latest execution pass: 2026-03-11

## Signoff Roles

- Release manager:
- App maintainer:
- Infra/ops owner:
- Escalation contact:

## Acceptance Gates

| Gate | Command / Verification | Status | Notes |
|---|---|---|---|
| Backend build | `cd backend && npm run build` | PASS | TypeScript build succeeded |
| Frontend build | `cd frontend && npm run build` | PASS | CI-mode production build now compiles successfully |
| Frontend service reachable | `curl http://localhost:3000` | PASS | Returned `200` |
| Backend `/health` | `curl http://localhost:5001/health` | PASS | Returned `200` with healthy payload |
| Backend `/ready` | `curl http://localhost:5001/ready` | PASS | Returned `200` with ready payload |
| Protected API gate | `curl http://localhost:5001/api/projects` (no token) | FAIL | Returned `500` (`{\"error\":\"Failed to fetch projects\"}`), expected auth failure code |
| Collab websocket process | `lsof -iTCP:1234 -sTCP:LISTEN` | PASS | Listener present on port `1234` |
| Browser smoke script | `npm run chrometester` | PASS | Deterministic smoke run completed successfully |
| PDF export in smoke run | `npm run chrometester` | PASS | PDF download completed |
| FDX export in smoke run | `npm run chrometester` | PASS | FDX download completed |
| Local staging deploy rehearsal | `PORT=5002 npm start` + `npx serve -s build -l 4173` | PASS | Both staged services responded with `200` |
| Local rollback rehearsal | stop staged pids + verify `5002` and `4173` | PASS | Both endpoints returned `000` after rollback |

## Manual Verification (Required Before Final Handoff)

These checks require interactive browser/session verification:

- [ ] Auth flow: sign-up, sign-in, sign-out against Supabase.
- [x] Editor core flow: create/open project, write using all format blocks, and save cycle observed in smoke run.
- [ ] Realtime flow: open same scene in two sessions and verify Yjs sync.
- [x] Export flow: PDF and FDX exports validated in smoke run.
- [x] Deployment rehearsal in staging-like environment with rollback test (local production rehearsal complete).

## Current Blocking Items

1. Protected projects endpoint without token returns `500` instead of a clean auth rejection status; this must be fixed before GO.
2. Supabase auth interactive verification (sign-up/sign-in/sign-out) is not yet completed in this execution pass.
3. Realtime two-session sync verification is not yet completed in this execution pass.

## Signoff Decision

- Current status: NO-GO (open blockers above)
- Next step: close remaining blockers, rerun this checklist, then update status to GO.
