# Welcome Bonus Tracker evidence (#20)

## TDD commits (merge without squashing)
| Cycle | RED | GREEN | REFACTOR | Output |
|---|---|---|---|---|
| 1. Pure logic (`src/lib/tracker/tracker.ts`): progress capped at 100%, remaining never negative, status, validation | `42d3964` | `275f32c` | `fca6baf` | `bonus-tracker/01–03-*.txt` |
| 2. User-scoped repository (`src/lib/tracker/repository.ts`): IDOR denial, catalog allowlist, per-user limit | `9b9a014` | `fcd77ff` | (cycle 4) | `04–05-*.txt` |
| 3. Server actions (`src/app/tracker/actions.ts`): `authorizeRequest("USER")`, session-only owner, server validation | `2794c34` | `5bc442f` | (cycle 4) | `06–07-*.txt` |
| 4. `/tracker` page: guard before data, progress for today, dashboard link | `5ebed3a` | `69f31ef` | `23aca37` | `08–10-*.txt` |

The GREEN commit `fcd77ff` also widened the type annotation on the RED test's helper parameter. It changed no assertion, and the commit message says so.

## Acceptance criteria → tests
- **Progress never above 100%; remaining spend never negative:** `tracker.test.ts`, including overspend.
- **Remaining days, due soon, overdue, and complete wins over overdue:** `tracker.test.ts`.
- **Persistence per user, survives a new session:** `tracker-repository.int.test.ts`, "readable from a new client".
- **A user can't view or edit another user's trackers:** `tracker-repository.int.test.ts` covers update and delete returning NOT_FOUND and leaving the tracker unchanged; `listTrackers` returns only the owner's trackers. `actions.test.ts` checks that a client-sent `userId` is ignored. `page.test.ts` checks that it reads only the session user's trackers.
- **Invalid input is rejected server-side:** `tracker.test.ts`, `actions.test.ts` (including uploaded files), and the DB CHECK constraint test.

## Security review
- Raw report: [`bonus-tracker/security-review.md`](bonus-tracker/security-review.md). Run headless with the `security-reviewer` sub-agent on 2026-12-13. No High or Medium issues except finding 1.

| # | Finding | Resolution |
|---|---|---|
| 1 | Per-user limit could be raced (count then create) | **Fixed.** The create now runs in a transaction that locks the owner's `User` row (`SELECT … FOR UPDATE`, a parameterized tagged template). Regression test: "never exceeds the per-user limit when creates race". The race did **not** reproduce locally before the fix (the test also passed then), so this is hardening, not a demonstrated bug. |
| 2 | No DB maximum on money columns | Justified. The app enforces ≤ $1,000,000 server-side, values fit `Int`, and the DB already rejects ≤ 0 or < 0. |
| 3 | Label length and bidi characters | Justified. The validator caps it at 60 characters, and React escaping prevents XSS. Bidi spoofing has low impact on a user's own private labels. |
| 4 | Card checked by DB lookup | No change needed. Archived-card filtering arrives with #22. |
| 5 | IDOR tested at the repository level only | Justified. Actions take the owner only from the session (tested), and the repository scoping is tested against the real DB. E2E (#24) covers the full flow. |
| 6 | Free-text label could hold a PAN | Justified. The label field has no PAN semantics, and the page caveat says CardWise never asks for card or bank data. |
| 7 | `findFirstOrThrow` after a concurrent delete | **Fixed.** It now uses `findFirst` and returns NOT_FOUND. |
| 8 | `/tracker` relies on `requireUser` | As designed. Auth and proxy are frozen (#47). `page.test.ts` proves the guard runs first. |

Output after the fixes: `bonus-tracker/11-security-fixes.txt`.

## Checks (local, 2026-12-13)
`npm test`, `npm run test:integration`, `npm run typecheck`, `npm run lint` and `npm run build` all pass. `/tracker` builds as a dynamic route. The manual browser check and the CI run are still to be recorded on the PR.
