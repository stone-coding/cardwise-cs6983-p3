# security-reviewer run on the #5 diff (2026-12-13, in-session sub-agent, feat/5-card-comparison worktree)

Invocation: the `security-reviewer` sub-agent (`.claude/agents/security-reviewer.md`, read-only: Read, Grep, Glob), launched from the Claude Code session working on #5. It was given the changed-file list from `git diff --stat main...HEAD` at `036ddb8` and could Read the whole checkout. The writing session did not give it any conclusions about the code.

Report as returned:

## Security review: branch feat/5-card-comparison (issue #5, main...HEAD) (13 files reviewed)

The diff is read-only and loads only the shared catalog. `requireUser("/compare")` runs before any data access. Every user input (the `cards` query parameter) is checked on the server against the catalog. Nothing renders outside React's escaping. I found no Critical, High or secret issues, only one test gap and one hardening note.

### Findings
| # | Severity | Category | File:line | Evidence | Fix |
|---|----------|----------|-----------|----------|-----|
| 1 | Medium | A01 (missing test) | src/app/compare/page.tsx:12 | `await requireUser("/compare");` is the only thing stopping anonymous access, because `/compare` is not in `PROTECTED_PREFIXES` (src/lib/auth/route-protection.ts:2). No automated test checks that an anonymous request is redirected and the catalog is not loaded. The only plan for it is the "Signed out, `/compare` redirects…" step in the manual checklist (docs/project3/evidence/card-comparison.md:126), and the doc records no result for that step. CLAUDE.md asks for denial tests on every protected resource. | Add a unit test using the project's `vi.mock` pattern. Mock `@/lib/auth/guards` so `requireUser` throws (as `redirect` does), then assert that `getCatalogCards` was never called and that `requireUser` was called with `"/compare"`. At minimum, record the manual signed-out check with its result before the PR. Cross-user and USER-on-admin tests don't apply: the catalog is shared and read-only here. |
| 2 | Info | A01 (defense in depth) | src/lib/auth/route-protection.ts:2 (unchanged) | `PROTECTED_PREFIXES = ["/wallet", "/optimizer", "/admin"]` leaves out `/compare`, so the proxy's optimistic redirect never fires for it. This has no security impact because the server-side guard is what authorizes. | No change in this PR, since auth is frozen (#47). If the team wants the two to match, open an owner-approved issue to add `/compare`. |

### Per-category result
- **A01 Access control / IDOR:** Findings #1 and #2 only.
  - `requireUser("/compare")` (page.tsx:12) is awaited before the `Promise.all` that reads `searchParams` and `getCatalogCards()` (line 13). Data is never loaded before authorization.
  - The guard (src/lib/auth/guards.ts:24-28) reads the role from the database through `authorize()`, redirects anonymous users, and calls `connection()`, so the page is never prerendered. The build output shows `ƒ /compare` (dynamic), in docs/project3/evidence/card-comparison/10-page-build.txt:27.
  - No per-user data, IDs from the URL, server actions, route handlers or writes appear in the diff. `getCatalogCards()` (src/lib/catalog/repository.ts:6-21) is a findMany with no filter, which is correct for the shared catalog.
  - The dashboard link (src/app/page.tsx:23-31) is a static `href`.
- **A03 Injection / validation:** No findings.
  - `parseCardIds` (src/lib/comparison/parse-card-ids.ts:10-19) trims values, drops empty ones and caps the list at 4, so an oversized array is bounded.
  - `compareCards` (src/lib/comparison/compare.ts:75-88) checks, in order, the count (2-3), duplicates, and an exact, case-sensitive match against a `Map` built from the database catalog.
  - The tests cover unknown, empty-string and wrong-case IDs, an empty catalog, duplicates, too many cards and 1,000 IDs (compare.test.ts:114-135, parse-card-ids.test.ts:38-41).
  - The diff has no amount inputs, no raw SQL, no `eval`, `new Function` or `child_process`, and no redirect, header or file path built from user input. The GET form's `action` is the constant `"/compare"`.
- **A04 Sensitive data (PAN/CVV/bank/SSN):** No findings. Only card-product IDs are handled. A Grep for `cardNumber|cvv|cvc|ssn|routing|accountNumber` and 13-19 digit literals found nothing real; the only hits were false positives inside `className`. The code has no logging.
- **A05 Misconfiguration / secrets / workflow permissions:** No findings.
  - I Grepped docs/project3/evidence/card-comparison.md and all ten `card-comparison/*.txt` captures (and confirmed the Grep reached all ten). I searched for `postgres(ql)://`, `AUTH_SECRET`, `NEXTAUTH_SECRET`, `ghp_`, `github_pat_`, `sk-`, `-----BEGIN`, `Bearer `, `api_key`, `DATABASE_URL`, `GITHUB_PAT`, `password`, user-home paths and email addresses. Nothing matched.
  - The diff contains no workflow, `.env*`, `next.config.ts` or `NEXT_PUBLIC_*` changes.
- **A06 Dependencies pinned & audited:** Nothing to assess. `package.json` and `package-lock.json` are not in the changed-file list, and the evidence doc states no new dependencies (decision 5).
- **XSS:** No findings.
  - Catalog strings that an admin can edit (`name`, `welcomeBonus`, `benefits`, `asOfDate`) and the reflected `selectedIds` (used only as `defaultValue` on `<select>`) all go through React's escaping (card-comparison.tsx:65-73, 107, 112-113, 157-159).
  - A Grep of src/app/compare and src/lib/comparison found no `dangerouslySetInnerHTML`, `innerHTML`, `outerHTML` or `javascript:`.
- **Other:**
  - The error boundary (src/app/compare/error.tsx) shows a generic message and never renders `error.message` or `digest`, so nothing leaks (A09).
  - The user-facing error text comes from a fixed `ERROR_MESSAGES` map.
  - Not security: docs/project3/evidence/card-comparison.md:3 still says "plan only. No code written yet". Update it before the PR.

### Not verified
- I did not run `npm audit --audit-level=high` (this agent is read-only), and I can't see the CI audit result.
- I can't see gitleaks results, from pre-commit or CI. My secrets check was a Grep of the listed changed files only, not a full history scan.
- I didn't run the git diff myself, so the changed-file list is yours. I relied on it to confirm that `package.json`, workflows, `.gitignore`, `.env.example` and `next.config.ts` are untouched.
- The doc records no result for the signed-out redirect step of the manual check (finding #1).
- I didn't re-read `authorize.ts` or `src/proxy.ts`. They are frozen and outside the diff. I relied on `guards.ts` and the earlier #4 review for their behaviour.

### Verdict
Approve from a security standpoint. Before merge, add the anonymous-denial test for `/compare` (finding #1), or record the manual signed-out check with its result.
