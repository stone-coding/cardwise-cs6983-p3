# security-reviewer run — #27 UI polish (branch `feat/27-ui-polish`)

Run on 2026-12-15 with the read-only `security-reviewer` sub-agent (`.claude/agents/security-reviewer.md`) in the writer's Claude Code session (Opus 5.5). It was given the list of changed files. It has no git access, so it read files as they are now. The main session then ran the git and audit checks it could not (see the triage in [`../ui-polish.md` §6](../ui-polish.md#6-security-review)).

Report, verbatim:

---

## Security review: branch feat/27-ui-polish vs main (about 30 files reviewed)

I found nothing of Critical, High or Medium severity. There are three Low/Info hygiene items below.

I could not run git, so I could not see the actual diff. Instead I read each listed file as it is now. Where I say something is "unchanged", I mean the current content shows no sign of a UI-polish change, not that I compared it with `main`.

### Findings
| # | Severity | Category | File:line | Evidence | Fix |
|---|----------|----------|-----------|----------|-----|
| 1 | Info | A05 / hygiene | docs/project3/evidence/ui-polish/ui-polish-1.PNG, ui-polish-2.PNG, lighthouse-1.PNG, lighthouse-2.PNG (untracked) | The screenshots include the whole browser window. The tab strip shows personal and workspace tab titles (an email inbox, a GitHub org's issues page, a Slack workspace, other sites) and a profile avatar. There are no secrets, tokens, emails, session cookies or DB URLs. | Crop each image to the page viewport, or retake it in a clean browser profile, before you commit. |
| 2 | Low | Other (availability / error handling) | src/app/layout.tsx:16 | The root layout now calls `getOptionalUser()`, which queries the DB (`authorize()` → `db.user.findUnique`) for every signed-in request. A segment's `error.tsx`, including the new root one, does not catch errors thrown by the root layout, and there is no `src/app/global-error.tsx`. A DB outage would fall through to Next's built-in global error page. In production that page is generic, so nothing leaks. | Optional: add a minimal `global-error.tsx` with the same no-details text as `error.tsx`, or accept the risk and say so in the PR. |
| 3 | Info | A03 | src/app/annual-fee/annual-fee-analyzer.tsx:58,65 | The form has `noValidate`, but the `<select>` still has `required`, so browser validation does nothing here. This is harmless because the server is the real check. | Optional cleanup: remove `required`, or keep it for its semantic and accessibility value. Either is fine. |

### Per-category result
- **A01 Access control / IDOR: No findings.**
  - The Admin nav link is display-only. The role comes from the DB through `getOptionalUser()` → `authorize()`, never from the client.
  - `/admin` still runs `requireAdmin("/admin")`, then the repository checks the role again and calls `forbidden()`.
  - `src/app/admin/loading.tsx` is gone.
  - E2E checks for a real HTTP 403 for a non-admin, and that non-admins see no Admin link.
  - Every protected page still calls its guard; only `metadata` exports were added.
  - `/annual-fee` runs `requireUser` before it reads the query or the catalog, and a test checks that order.
  - The Admin link only reveals the `/admin` path, which is already public knowledge. Nothing new leaks.
  - No new server actions or route handlers were added.
- **A03 Injection / validation: No findings (see #3).**
  - `noValidate` does not weaken server validation, because the server never relied on the browser.
  - `parseAnnualFeeQuery` rejects arrays and applies the strict decimal pattern (no sign, exponent or hex), the $1,000,000 cap, the non-negative check, and the catalog allowlist.
  - There is no raw SQL in the changed app code.
  - `isActive` only compares strings, so no user input reaches a redirect, header or file path.
- **A04 Sensitive data (PAN/CVV/bank/SSN): No findings.** The only matches are the existing disclaimer text. No new fields collect payment data.
- **A05 Misconfiguration / secrets / workflow permissions: No findings in the diff (see #1).**
  - The only secret-pattern hits are env-var names, placeholders, already-redacted demo text, and the local-only dev DB default (not in this diff).
  - No workflow, `NEXT_PUBLIC_*` or `next.config` changes.
- **A06 Dependencies pinned & audited: No findings.** No new runtime dependencies; `react/no-danger` comes from the existing `eslint-config-next`. I could not confirm that `package-lock.json` is unchanged, because I cannot diff it.
- **XSS: No findings.**
  - There is no `dangerouslySetInnerHTML`, `innerHTML`/`outerHTML` or `javascript:` URL in `src`, and `react/no-danger: error` now enforces this.
  - The root `error.tsx` renders neither `error.message` nor `digest`.
  - The 403 and 404 pages contain only static text.
- **Other:** the new 403/404/error pages disclose nothing. The frozen auth files I read show no UI-polish edit. Non-security note: `lighthouse-2.PNG` shows the Lighthouse report URL as `/cpp` while the page on screen is `/compare`; check that the evidence caption matches.

### Not verified
- I could not run git, so I could not confirm that the frozen auth files are byte-identical to `main` or that `package-lock.json` and `.gitignore` are unchanged.
- I did not run `npm audit`, gitleaks, CI or the E2E tests.

### Verdict
Approve from a security standpoint. Before committing the screenshots, deal with Info #1 (crop out the browser tab strip). #2 and #3 are optional.

---

_Condensed for length only in the per-category section; findings, severities and verdict are unchanged._
