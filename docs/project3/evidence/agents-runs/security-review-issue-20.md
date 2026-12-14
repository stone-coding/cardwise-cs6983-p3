# security-reviewer run: #20 Welcome Bonus Tracker

- **Agent:** `security-reviewer` (`.claude/agents/security-reviewer.md`, read-only: Read, Grep, Glob)
- **Run:** 2026-12-13, by Claude Code (Opus 5.5) on `feat/20-welcome-bonus-tracker` at `02ad80e`, before the hardening commits
- **Input:** the list of changed files on the branch vs `main`. The agent cannot run git, so it read each file in full, plus the auth guards, the money helpers, the wallet actions, the Prisma schema and the migrations.
- **Verdict (agent):** "Approve from a security standpoint." No Critical, High or Medium findings.

The findings below are the agent's report, condensed only by removing absolute paths. Triage is in [`../welcome-bonus-tracker.md`](../welcome-bonus-tracker.md#security-review-triage).

| # | Severity | Category | File:line (at `02ad80e`) | Evidence | Suggested fix |
|---|---|---|---|---|---|
| 1 | Low | A04 | `src/lib/bonus/parse-tracker-input.ts:16-22` | `parseLabel` blocks only `\p{Cc}` and lengths over 60. A user can type a 16-digit card number into the free-text label, and it is stored in `BonusTracker.label` and shown back to them. | Reject labels with a run of 13 to 19 digits (ignoring spaces and dashes) as `INVALID_LABEL`; optionally use Luhn; add unit tests. |
| 2 | Low | A03 | `parse-tracker-input.ts:52-61`, `repository.ts:75` | `cardId` is checked only for being a string, then passed to `cardProduct.findUnique`. It has no length cap, unlike tracker ids (64). A huge string wastes a parameterized lookup. Nothing can be injected. | Cap it (for example 64) and require `^[a-z0-9-]+$` before the DB lookup; otherwise `UNKNOWN_CARD`. |
| 3 | Low | A01 (tests) | `repository.int.test.ts:210-235` | IDOR tests cover USER B against USER A, but no test shows that an ADMIN gets no access to another user's tracker. The code is safe because everything is scoped by `{ id, userId }`. | Add an integration case where an ADMIN updates and deletes another user's tracker and gets `NOT_FOUND`. |
| 4 | Info | A01 (defense in depth) | `src/lib/auth/route-protection.ts:2` | `/bonus` is not in `PROTECTED_PREFIXES`. This is intentional because auth is frozen (#47). `requireUser("/bonus")` is the real check and is tested. | No change; record it as an accepted limitation. |
| 5 | Info | Business logic / DoS | `repository.ts:78-81` | The tracker limit is count-then-insert, so parallel creates can exceed 20. Only the user's own data is affected, and the code comments on it. | Accept and document, or use a Serializable `$transaction`. |
| 6 | Info | XSS / hygiene | `parse-tracker-input.ts:7` | `\p{Cc}` lets bidi overrides such as U+202E through, so a label could display misleadingly. React escapes it, and only the owner sees it. | Optionally reject `\p{Cf}`. |
| 7 | Info | A03 (defense in depth) | `prisma/schema.prisma:123` | `label` is unbounded `text` in the database. The 60-character limit is only in the parser. | Optional follow-up migration (`@db.VarChar` or a CHECK). The schema is out of scope here. |

**Per-category result (agent):** A01 pass (Low/Info only), A03 pass (Low/Info only), A04 pass with one Low, A05 no findings, A06 no findings based on the file list, XSS no findings.

**Not verified (agent):** the agent did not see the actual `git diff` (it relied on the file list), did not run `npm audit` or the tests, and did not see CI, gitleaks results or PR text.
