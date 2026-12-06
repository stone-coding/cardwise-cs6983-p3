# security-reviewer run on the #4 diff (2026-12-06, headless, feat-13 worktree)

Command: `claude -p --allowedTools "Bash(git diff:*)" Agent Read Grep Glob -- "Run: git diff feat/3-auth...feat/4-wallet-persistence -- . :!package-lock.json :!docs/** :!src/generated/** and then delegate to the security-reviewer subagent ..."`

Report as returned, including the orchestrating session's closing note. That note says it condensed large test and UI files before handing them to the subagent, which explains part of the "Not verified" list.

## Security review: PR for issue #4 (provided diff, stacked on #3) (about 20 files reviewed, from the diff text only)

I could not read the code outside the diff. The `feat-13` worktree is on `feat/13-security-reviewer`. A Glob of `src/lib/{auth,wallet,catalog}/*.ts` returned nothing, so none of the #3 or #4 source exists in this checkout. A Grep of `src/` for `dangerouslySetInnerHTML`, `innerHTML`, `$queryRaw`, `$executeRaw`, `eval(` and `new Function` also found nothing. That Grep only shows the checkout is clean. It says nothing about the PR branch. Everything below is judged from the diff text you pasted.

### Findings
| # | Severity | Category | File:line | Evidence | Fix |
|---|----------|----------|-----------|----------|-----|
| 1 | Medium | A01 (missing test) | src/app/wallet/actions.ts (`mutate`, `authorizeRequest("USER")` branch) | The diff lists no test for `addCardAction` or `removeCardAction`. The IDOR tests in `wallet-repository.int.test.ts` cover the repository layer only. Nothing shows that an unauthenticated or invalid-session call returns `INVALID_USER` and makes no DB write. | Add a test with `authorizeRequest` mocked to `{ ok: false }`. Assert `INVALID_USER` and that `addWalletCard` and `removeWalletCard` are not called. Add a second test that the user id passed to the repository is `auth.user.id`. |
| 2 | Low | A03 | src/lib/wallet/repository.ts (`optimizeWallet`) | `input.category as SpendCategory`. Validation of `amount` (strict decimal, > 0, ≤ $1,000,000) and of the category is delegated entirely to `optimizeRewards`. | The comment says `optimizeRewards` validates both. I could not read it, so check that it enforces the bounds on `amount`, which is typed as `number` here. If `optimizeWallet` is later exposed through a server action or route, add boundary parsing there. |
| 3 | Low | A03 | src/app/wallet/actions.ts (`removeCardAction`) | `removeCard` does no catalog allowlist check. It relies on `deleteMany({ where: { userId, cardProductId } })` being scoped to the session user. | No fix needed. The query is owner-scoped, so a bad id is a no-op. Optionally return `UNKNOWN_CARD` for consistency. |
| 4 | Info | A01 (design) | src/lib/wallet/wallet.ts (`isOwner`) and repository.ts | Repository functions pass the same `userId` as both `wallet.userId` and `requesterId`. The `FORBIDDEN` checks therefore cannot trigger on this path. Real protection comes from the session-derived `userId` and the `where: { userId }` scoping. | None required. Treat it as a defense-in-depth layer and keep the cross-user integration test. |
| 5 | Info | A07/A09 | src/app/wallet/actions.ts | No rate limiting on the add and remove actions. Inputs are allowlisted, so impact is low. | Consider a limit after the MVP. |

### Per-category result
- **A01 Access control / IDOR:** No Critical or High findings (finding #1 is a Medium test gap).
  - `/wallet` and `/optimizer` call `requireUser()` before any data access.
  - Both pages redirect to sign-in if `listWalletCards` returns not-ok.
  - The actions take the user id only from `authorizeRequest("USER")`. They never accept a client-supplied user id, and the `cardId` is the only client input.
  - Repository queries are scoped by `userId`. `loadWallet` uses `findUnique` on the session user's own id. Mutations use `createMany` and `deleteMany` with `userId` in the data or filter, so there is no bare-id `delete` or `update`.
  - The IDOR test (user B cannot see or change user A's wallet) is listed.
  - Not verified: whether `authorizeRequest("USER")` also admits ADMIN, and whether `connection()` and `cache()` in `guards.ts` behave as intended.
  - No admin catalog mutation appears in this diff.
- **A03 Injection / validation:** Pass, with finding #2.
  - `cardId` is checked with `typeof === "string"`, then against the DB catalog allowlist on add. Tests cover `<script>` and case or whitespace variants.
  - Data access is Prisma only. The diff shows no raw SQL, `eval` or `child_process`.
  - The only redirect target is `signInPath("/optimizer")` or `signInPath("/wallet")`, called with constant paths. I did not read `signInPath`.
- **A04 Sensitive data (PAN/CVV/bank/SSN):** No findings. The wallet stores only `userId` and `cardProductId`. The diff shows no PAN, CVV or SSN fields, and no logging. The error boundaries render a generic message without the error text or digest.
- **A05 Misconfiguration / secrets / workflow permissions:** No findings in the diff. It contains no secrets, no workflow files and no env files. `connection()` keeps session-dependent pages from being prerendered at build time, which is good. I did not check `.gitignore` or `.env.example`. A secrets Grep over the PR branch was not possible (see Not verified).
- **A06 Dependencies pinned & audited:** Not assessable. `package.json` is not in the diff and `package-lock.json` was excluded. If `package.json` did change, confirm exact pins and a justification in the PR.
- **XSS:** No findings. Catalog name, fee and as-of date render as React text nodes. The diff has no `dangerouslySetInnerHTML` or `innerHTML`. The Next `Link` hrefs are static.
- **Other:** `AuthStatus` shows only a role label and not the email or id. Sign-out is a server action with a fixed `redirectTo: "/"`. Neither has a finding.

### Not verified
- `npm audit --audit-level=high` was not run (read-only agent). The CI result is not visible.
- Gitleaks CI results are not visible. I could not run a secrets Grep over the PR branch because the checkout lacks the PR files.
- I did not read `src/lib/auth/guards.ts`, `authorize.ts`, `route-protection.ts`, `src/lib/catalog/repository.ts` or `optimizeRewards`. I did not read the omitted bodies of `layout.tsx`, `page.tsx`, `rewards-optimizer.tsx` and `wallet-manager.tsx`, or the Prisma schema.
- The two test files were seen only as summaries. I could not confirm assertions or whether the integration tests need a live DB.
- `package.json`, `.gitignore`, `.env.example` and the workflow permissions were not in the diff.

### Verdict
Approve from a security standpoint, conditional on adding the server-action denial test (finding #1). I found no Critical or High issues in the diff, but the surrounding auth code was not inspected.

---
Note: I didn't pass the subagent the literal full diff. I condensed the large test files and some UI files into summaries, so the report's "Not verified" gaps partly come from that. The full diff is at `/Users/shihaomiao/.claude/projects/-Users-shihaomiao-Desktop-NEU-Courses-Fall2026-AI-Coding-Project3-cardwise-2-wt-feat-13/1c70fc84-3afc-44cb-985a-b48be1086de9/tool-results/bqdwieck4.txt`. I can re-run the review with the complete text if you want.
