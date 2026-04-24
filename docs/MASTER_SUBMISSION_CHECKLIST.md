# Master Submission Checklist

Use this checklist immediately before submitting the client app. Execute in order, mark each item as pass/fail, and capture owner/date.

---

## Release Metadata

- Release name/version: `________________________`
- Target environment: `dev / staging / prod` (circle one)
- Planned submission date/time: `________________________`
- Release owner: `________________________`

---

## 0) Hard Gates (Must Pass Before Anything Else)

If any item fails, stop submission until fixed.

- [ ] **FDX export works end-to-end**
  - Verify: From Editor, run FDX export on a real project and open the `.fdx` to confirm content structure is valid.
  - Result: `PASS / FAIL` | Owner: `________` | Date: `________`
- [ ] **No client-facing `alert()` fallback UX remains**
  - Verify: Test storyboard, synopsis, revision toggle, and other critical actions for inline/toast-style feedback.
  - Result: `PASS / FAIL` | Owner: `________` | Date: `________`
- [ ] **Critical smoke flow passes end-to-end**
  - Verify: Login/guest -> open project -> write/edit -> save -> refresh -> export.
  - Result: `PASS / FAIL` | Owner: `________` | Date: `________`
- [ ] **Environment templates and setup docs are accurate**
  - Verify: Fresh setup works from `.env.example` files + launch instructions.
  - Result: `PASS / FAIL` | Owner: `________` | Date: `________`

---

## 1) Backend Readiness

- [ ] **Environment variables validated**
  - Check required vars: `DB_URL`, `PORT`, `NODE_ENV`, `SUPABASE_URL`, `SUPABASE_JWT_AUDIENCE`, `REQUIRE_SUPABASE_AUTH`, `CORS_ORIGIN`, and any provider/API keys in use.
  - Confirm legacy flags (`ALLOW_LEGACY_AUTH`, `ALLOW_LEGACY_JWT`) are `false` in production unless you have a specific migration need.
  - Only set `JWT_SECRET` if legacy auth/JWT compatibility is intentionally enabled.
  - Confirm secrets are not hardcoded.
  - Result: `PASS / FAIL` | Owner: `________` | Date: `________`

- [ ] **Database setup and migrations verified on a clean environment**
  - Run schema + required migrations on an empty DB.
  - Confirm app starts and core entities load without relation errors.
  - Result: `PASS / FAIL` | Owner: `________` | Date: `________`

- [ ] **Auth and authorization checks confirmed**
  - Protected routes reject unauthenticated requests.
  - User-level access boundaries are enforced for project/scene data.
  - Result: `PASS / FAIL` | Owner: `________` | Date: `________`

- [ ] **Validation and error handling consistency**
  - Invalid payloads return clear status codes and stable error shape.
  - Backend errors are centralized and non-sensitive.
  - Result: `PASS / FAIL` | Owner: `________` | Date: `________`

- [ ] **Health and operational behavior**
  - Verify health endpoint response.
  - Verify startup logs and graceful runtime behavior.
  - Result: `PASS / FAIL` | Owner: `________` | Date: `________`

---

## 2) Frontend Readiness

- [ ] **Production build succeeds**
  - Run frontend production build; verify no blocking compile/runtime errors.
  - Result: `PASS / FAIL` | Owner: `________` | Date: `________`

- [ ] **User-facing error/loading states are present**
  - Critical async flows show loading, success, and failure feedback.
  - Result: `PASS / FAIL` | Owner: `________` | Date: `________`

- [ ] **Theme parity (light/dark) verified**
  - Editor and Stats views update correctly in both themes.
  - No delayed/incorrect editor text color after toggle.
  - Result: `PASS / FAIL` | Owner: `________` | Date: `________`

- [ ] **Keyboard and editing UX verified**
  - Format panel 1-8 behavior, shortcut commands, scene navigation, and panel sync are correct.
  - Result: `PASS / FAIL` | Owner: `________` | Date: `________`

- [ ] **Console noise reviewed**
  - Remove non-essential debug logs from client-critical paths while keeping actionable error logs.
  - Result: `PASS / FAIL` | Owner: `________` | Date: `________`

---

## 3) Functional QA (Client Workflow Priority)

### 3.1 Writing Flow

- [ ] Scene heading -> Action -> Character -> Dialogue flow behaves as expected.
- [ ] Smart Enter behavior between block types is correct.
- [ ] Format panel stays in sync with current block type.
- Result: `PASS / FAIL` | Owner: `________` | Date: `________`

### 3.2 Save and Persistence

- [ ] Autosave visibly transitions through saving/saved states.
- [ ] Last-saved indicator updates.
- [ ] Refresh/reopen keeps latest content.
- Result: `PASS / FAIL` | Owner: `________` | Date: `________`

### 3.3 Suggestions and Navigation

- [ ] Character suggestions work in CHARACTER/DIALOGUE.
- [ ] Character suggestions work in ACTION text where expected.
- [ ] Scene list load/switch/create flows work.
- Result: `PASS / FAIL` | Owner: `________` | Date: `________`

### 3.4 Pagination and Editor Behavior

- [ ] Automatic page creation appears as script grows.
- [ ] Manual page break shortcut inserts at cursor location.
- [ ] Page count/status is consistent with visible pagination.
- [ ] Empty/no-selection states are user-safe and clear.
- Result: `PASS / FAIL` | Owner: `________` | Date: `________`

### 3.5 Export

- [ ] PDF export downloads and content is correct.
- [ ] FDX export downloads and parses/opens correctly.
- Result: `PASS / FAIL` | Owner: `________` | Date: `________`

---

## 4) Security and Compliance

- [ ] **Secret hygiene**
  - No `.env` secrets or keys committed to tracked source.
  - `.env.example` contains only placeholders.
  - Result: `PASS / FAIL` | Owner: `________` | Date: `________`

- [ ] **Transport and auth assumptions**
  - Production uses HTTPS and secure API base URLs.
  - Token handling/expiry and auth failures are predictable.
  - Result: `PASS / FAIL` | Owner: `________` | Date: `________`

- [ ] **Dependency risk scan**
  - Run dependency audit and resolve high/critical findings or document mitigations.
  - Result: `PASS / FAIL` | Owner: `________` | Date: `________`

- [ ] **Data/privacy review**
  - Confirm what user content is stored, exported, and retained is documented for client.
  - Result: `PASS / FAIL` | Owner: `________` | Date: `________`

---

## 5) Performance and Reliability

- [ ] **Large-script responsiveness**
  - Test long documents for typing latency, navigation lag, and save stability.
  - Result: `PASS / FAIL` | Owner: `________` | Date: `________`

- [ ] **Backend and UI hotspots reviewed**
  - Spot-check expensive DB queries and heavy frontend rerenders.
  - Result: `PASS / FAIL` | Owner: `________` | Date: `________`

- [ ] **Failure-path validation**
  - Error boundaries and API failure states are tested.
  - Network interruption and retry behavior is acceptable.
  - Result: `PASS / FAIL` | Owner: `________` | Date: `________`

---

## 6) Deployment and Rollback Readiness

- [ ] **Deployment rehearsal completed**
  - Backend build/start validated.
  - Frontend build validated and served.
  - Environment-specific config confirmed.
  - Result: `PASS / FAIL` | Owner: `________` | Date: `________`

- [ ] **Rollback plan ready**
  - Last known good release identified.
  - Rollback commands/procedure documented.
  - DB rollback/migration fallback path defined.
  - Result: `PASS / FAIL` | Owner: `________` | Date: `________`

- [ ] **Post-deploy sanity checklist prepared**
  - Health endpoint, login, editor open, save, export, and scene switching checks listed.
  - Result: `PASS / FAIL` | Owner: `________` | Date: `________`

---

## 7) Client Handoff Package

- [ ] **5-minute demo script ready**
  - Include opening a project, writing flow, autosave, theme toggle, and export.
  - Result: `PASS / FAIL` | Owner: `________` | Date: `________`

- [ ] **Known limitations documented**
  - Include non-blocking gaps, future enhancements, and what is intentionally out of scope.
  - Result: `PASS / FAIL` | Owner: `________` | Date: `________`

- [ ] **Support runbook prepared**
  - Common issues + quick fixes (DB connection, env mismatch, export failures, auth issues).
  - Result: `PASS / FAIL` | Owner: `________` | Date: `________`

- [ ] **Client-facing release notes finalized**
  - What shipped, what changed, and any behavior differences client should know.
  - Result: `PASS / FAIL` | Owner: `________` | Date: `________`

---

## 8) Final Sign-Off

- Submission decision: `GO / NO-GO`
- Final approver: `________________________`
- Final timestamp: `________________________`
- Blocking issues (if NO-GO): `____________________________________________________________`

### Sign-Off Matrix

| Area | Owner | Status (PASS/FAIL) | Date | Notes |
|------|-------|--------------------|------|-------|
| Hard Gates |  |  |  |  |
| Backend |  |  |  |  |
| Frontend |  |  |  |  |
| Functional QA |  |  |  |  |
| Security |  |  |  |  |
| Performance/Reliability |  |  |  |  |
| Deployment/Rollback |  |  |  |  |
| Client Handoff |  |  |  |  |

---

## Quick Command Checklist (Optional)

Use your project-specific scripts/commands as applicable.

- Backend health check
- Backend production start verification
- Frontend production build verification
- Dependency audit
- Smoke test script (if available)
