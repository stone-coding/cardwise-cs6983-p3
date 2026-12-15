# Welcome Bonus Tracker: Module 4 (#20)

Status: **implemented on `feat/20-welcome-bonus-tracker`; draft PR #70.** The manual UI check passed on 2026-12-14 (see [Manual UI check](#manual-ui-check-2026-12-14)). Partner review, CI on the latest push and the Vercel preview are still pending.

## Decisions (owner, 2026-12-13)
1. The "due soon" window is **14 days**. A deadline of today is `due_soon`, not overdue.
2. `complete` wins over `overdue`. Spent ≥ target is complete even after the deadline.
3. "Today" is the **server's UTC date** (`todayUtc()`). This is documented in the UI and under Known limitations.
4. `spent` is updated by entering a **new total**, not by adding an increment.
5. Create rejects a deadline in the past. The latest deadline allowed is **today + 2 years**.
6. `label` is required and at most 60 characters. The card is optional and may be any catalog card. A user can have at most **20 trackers**.
7. The route is `/bonus`. The auth module (`route-protection.ts`, `src/proxy.ts`) is **not changed** (auth is frozen, #47). `requireUser("/bonus")` and `authorizeRequest("USER")` are the gates (A01).
8. **No migration.** `BonusTracker` and its CHECK constraints (target > 0, spent ≥ 0) already exist from #2. Upper limits are enforced in code, and the missing database limits are listed as a known limitation.
9. Don't wait for #54/#55. Only helpers on `main` are used: `parseAmount`, `toCents`, `toNonNegativeCents` and `formatCents`.

## Design

### Dates: `src/lib/bonus/dates.ts`
Dates are `YYYY-MM-DD` strings, and all math is in UTC.
- `parseIsoDate(value: unknown): string | null` accepts only `^\d{4}-\d{2}-\d{2}$` (after trim) that is also a real calendar date.
- `daysBetween(from, to)` returns whole days, negative when `to` is earlier.
- `todayUtc(now = new Date())`.
- `addYearsUtc(date, n)` turns Feb 29 into Feb 28 in a year with no leap day.

### Pure progress: `src/lib/bonus/progress.ts`
`bonusProgress({ targetSpendCents, spentCents, deadline, today })` returns `{ ok: true, progress }` or `{ ok: false, error }`.
- `percent = min(100, floor(spent × 100 / target))`, in integer math.
- `remainingCents = max(0, target − spent)`.
- `days = daysBetween(today, deadline)`, so `daysRemaining = max(0, days)` and `daysOverdue = max(0, −days)`.
- **Status:** `complete` (spent ≥ target), then `overdue` (days < 0), then `due_soon` (days ≤ 14), then `on_track`.
- **Errors:** `INVALID_TARGET`, `INVALID_SPENT`, `INVALID_DEADLINE`, `INVALID_TODAY`.

### Parser: `src/lib/bonus/parse-tracker-input.ts` (server only, fixed error order)
`parseTrackerInput(raw, today)` and `parseSpentInput(raw)`.

**Decision (owner, 2026-12-13):** on create, a blank `spent` means $0. On update, `parseSpentInput` **rejects** a blank value with `INVALID_SPENT`, so a forgotten field never silently resets the running total to $0.

| Field | Rule | Error |
|---|---|---|
| `label` | string, trimmed, 1–60 code points, no control characters | `INVALID_LABEL` |
| `targetSpend` | `parseAmount` → `toCents`, in (0, $1,000,000] | `INVALID_TARGET` |
| `spent` | empty means 0, else `parseAmount` → `toNonNegativeCents`, in [0, $1,000,000]; may exceed the target | `INVALID_SPENT` |
| `deadline` | `parseIsoDate`; must be ≥ today and ≤ today + 2 years | `INVALID_DEADLINE` / `DEADLINE_IN_PAST` / `DEADLINE_TOO_FAR` |
| `cardId` | missing or empty means `null`; a non-string is an error; the catalog check is in the repository | `UNKNOWN_CARD` |

### Repository: `src/lib/bonus/repository.ts`
`userId` is always the signed-in user's id. A blank or unknown id gives `INVALID_USER`, and nothing is written.
- `listTrackers(db, userId)` returns trackers with the card name, sorted by deadline, then label, then id.
- `createTracker(db, userId, input)` returns `UNKNOWN_CARD` for a card not in the DB catalog and `LIMIT_REACHED` when the user already has 20 trackers.
- `updateTrackerSpent(db, userId, trackerId, spentCents)` and `deleteTracker(db, userId, trackerId)` scope the write with `where: { id, userId }`. A count of 0 gives `NOT_FOUND`.
- "Another user's tracker" and "no such tracker" give the same answer (IDOR, A01), so nobody can probe for other users' tracker ids.
- Update changes only `spent` (decision 4). Label, target and deadline are fixed after create.

### Server actions: `src/app/bonus/actions.ts`
- `createTrackerAction`, `updateSpentAction` and `deleteTrackerAction` call `authorizeRequest("USER")` first. The user id comes only from the session.
- Types are checked before the database is touched.
- Create parses with `todayUtc()`.
- `revalidatePath("/bonus")` runs only on success.

### Page: `src/app/bonus/`
- `page.tsx` calls `requireUser("/bonus")` first, then `listTrackers`, then `bonusProgress` for each row with `todayUtc()`. It passes plain data to the `bonus-tracker.tsx` client island.
- The island has a create form with labelled inputs (deadline `min` and `max` are hints only, because the server re-validates), and per-tracker cards with a progress bar, the remaining spend, a status badge and days left or overdue.
- It also has an update-spent form, a delete button, an empty state, error messages with `role="alert"`, and a caveat about estimates and UTC.
- `loading.tsx` and `error.tsx` copy `/wallet`, and the dashboard gets a link.
- Card numbers and bank data are never collected (A04). React escaping only (XSS).

## Local integration database
`npm run test:integration` does not load `.env`. `vitest.integration.config.ts` uses `TEST_DATABASE_URL` from the environment, and otherwise falls back to `localhost:5433`. The local Postgres runs on 5432, with `TEST_DATABASE_URL` set in `.env`, so local runs use:

```bash
TEST_DATABASE_URL="postgresql://cardwise:cardwise@localhost:5432/cardwise_test" npm run test:integration
```

These are the documented local-only credentials (the same as the Docker setup in CLAUDE.md). The owner confirmed they match `.env`, which Claude never reads. The PreToolUse hook `.claude/hooks/protect-env-bash.mjs` blocks any command that mentions `.env`, so `node --env-file=.env` was correctly refused. The `_test` database-name guard in `src/test/integration-global-setup.ts` still applies.

The first baseline run failed with `spawnSync npx ENOENT`. The global setup started `npx` without a shell, and on Windows `npx` is `npx.cmd`. This was fixed on its own branch, `fix/integration-setup-windows` (`0ef54f1`, the same pattern as #53), and merged into this branch locally (`5a3f49f`) without waiting for its PR. Baseline after the fix: 70/70 in 4 files ([`00-integration-baseline.txt`](welcome-bonus-tracker/00-integration-baseline.txt)).

## Local lint on Windows
This worktree has `core.autocrlf=true`, so the working-tree files have CRLF line endings, while the committed blobs are LF. Because of that, `npm run lint` (`prettier --check`) reports all 77 files on this machine, even unchanged ones. Locally, the gate is `npx eslint --max-warnings=0 .` plus `npx prettier --check --end-of-line auto .`. CI checks out LF and runs `npm run lint` unchanged.

## TDD cycles
Before each RED commit, the failing output is captured to `welcome-bonus-tracker/NN-*.txt`. A REFACTOR commit is made only when there is real cleanup.

| Cycle | RED | GREEN | REFACTOR |
|---|---|---|---|
| 1a dates | `107ebf9` ([01](welcome-bonus-tracker/01-red-dates.txt)) | `5a0e8df` ([02](welcome-bonus-tracker/02-green-dates.txt)) | `7a93e1d` ([03](welcome-bonus-tracker/03-refactor-dates.txt)) |
| 1b `bonusProgress` | `5ff06fa` ([04](welcome-bonus-tracker/04-red-progress.txt)) | `53e5023` ([05](welcome-bonus-tracker/05-green-progress.txt)) | `d39185e` ([06](welcome-bonus-tracker/06-refactor-progress.txt)) |
| 2 parser | `8792ef4` ([07](welcome-bonus-tracker/07-red-parser.txt)) | `20be5b3` ([08](welcome-bonus-tracker/08-green-parser.txt)) | `d0b3c23` ([09](welcome-bonus-tracker/09-refactor-parser.txt)) |
| 3 repository (integration) | `4645e38` ([10](welcome-bonus-tracker/10-red-repository.txt)) | `1fd31b4` ([11](welcome-bonus-tracker/11-green-repository.txt)) | `5da1c8e` ([12](welcome-bonus-tracker/12-refactor-repository.txt)) |
| 4 server actions | `b50889a` ([13](welcome-bonus-tracker/13-red-actions.txt)) | `723837c` ([14](welcome-bonus-tracker/14-green-actions.txt)) | `268e240` ([15](welcome-bonus-tracker/15-refactor-actions.txt)) |
| 5 page | `7258f57` ([16](welcome-bonus-tracker/16-red-page.txt)) | `2919eff` ([17](welcome-bonus-tracker/17-green-page.txt)) | `fbd7cc5` ([18](welcome-bonus-tracker/18-refactor-page.txt)) |

Every RED commit failed because its module did not exist yet (`Cannot find package '@/lib/bonus/…'`). No test file changed in any REFACTOR commit.

**Also on this branch:**
- `02ad80e`: `loading.tsx`, `error.tsx` and the dashboard link. `npm run build` passes, and `/bonus` is dynamic ([19](welcome-bonus-tracker/19-build.txt)).
- `5a3f49f`: a merge of `fix/integration-setup-windows` (`0ef54f1`).

**During GREEN in cycle 5,** the page first failed 4 of 6 tests: it imported `MAX_TRACKERS_PER_USER` from the repository module, which the page test mocks completely. The fix moved the limit to the I/O-free `src/lib/bonus/limits.ts`, and the page test was not changed. The REFACTOR commit then moved all the limits there.

**Counts after the six cycles:** unit 397/397 (194 new bonus tests in 5 files; the baseline was 203), integration 95/95 (25 new), typecheck clean, ESLint clean.

**Counts after the security cycle (below):** unit 415/415, integration 96/96.

**1a dates.**
- `parseIsoDate`: valid dates are accepted. `2026-02-30`, `2026-13-01`, `2026-1-5`, `12/31/2026`, `""`, arrays and non-strings are rejected. `2028-02-29` is accepted and `2027-02-29` is rejected. Whitespace is trimmed.
- `daysBetween`: across month and year boundaries, negative values, and 0 for the same day.
- `todayUtc` at `23:30Z` and at `00:30Z`.
- `addYearsUtc` for a normal date and for Feb 29.

**1b `bonusProgress`.** Today is fixed at `2026-12-13`, and every value is an exact integer.

| Case | Expected |
|---|---|
| target 50000, spent 0, deadline +60 days | 0%, remaining 50000, `on_track`, 60 days |
| spent 25000 | 50% |
| spent 299999 of 300000 | 99% (rounded down) |
| spent = target | 100%, remaining 0, `complete` |
| spent 80000 of 50000 | 100% (never 160), remaining 0 (never negative) |
| deadline +15 / +14 / today | `on_track` / `due_soon` / `due_soon` with 0 days |
| deadline yesterday, not complete | `overdue`, daysRemaining 0, daysOverdue 1 |
| deadline passed, spent ≥ target | `complete` |
| target 0, −1, 1.5, NaN, Infinity | `INVALID_TARGET` |
| spent −1, 1.5, NaN | `INVALID_SPENT` |
| deadline `2026-02-30` or `""`; today `bad` | `INVALID_DEADLINE` / `INVALID_TODAY` |

**2 parser.**
- Exact cents: `"3000.50"` gives 300050, and spent `""` gives 0.
- Target rejects: `0`, `-5`, `abc`, `1e3`, `0x10`, `10.001`, `1000000.01`, `[]`.
- Spent rejects: `-1`, `x`. Spent greater than the target is accepted.
- Label rejects: `""`, `"   "`, 61 characters, a control character, a non-string. 60 characters is accepted, and emoji are counted as code points.
- Deadline: yesterday gives `DEADLINE_IN_PAST`, today is accepted, today + 2 years is accepted, and one day later gives `DEADLINE_TOO_FAR`.
- A non-string `cardId` is rejected, and an empty `cardId` gives `null`.
- Error order is fixed.
- `parseSpentInput` gets the same spent cases.

**3 repository (real Postgres, `repository.int.test.ts`).**
- Create persists, checked through a second Prisma client. The card name is resolved.
- An unknown card gives `UNKNOWN_CARD` and writes nothing.
- The 21st create gives `LIMIT_REACHED`.
- Sorting is checked.
- Update and delete persist.
- **IDOR:** Bob's list excludes Alice's tracker. Bob's update and delete on Alice's id give `NOT_FOUND`, and Alice's row is unchanged.
- A blank or ghost user gives `INVALID_USER` from every function, and nothing is written.

**4 actions (`vi.mock`).**
- Unauthenticated gives `INVALID_USER` and the repository is not called.
- The session user id is used.
- Bad fields and non-string ids are rejected before the repository.
- There is no revalidate on an error. There is a revalidate on success.
- A past deadline is rejected under a fixed clock.

**5 page.**
- An anonymous redirect happens before `listTrackers` is called.
- `requireUser("/bonus")` is called before the repository.
- The rows carry `bonusProgress` output for the fixed UTC today.
- Then the UI island, loading and error files, and the dashboard link (verified by `npm run build` plus a manual check).

## Security review triage
The `security-reviewer` agent ran on the branch at `02ad80e`. Report: [`agents-runs/security-review-issue-20.md`](agents-runs/security-review-issue-20.md). It found no Critical, High or Medium issues, and its verdict was "approve".

| # | Severity | Finding | Triage |
|---|---|---|---|
| 1 | Low | A free-text label could store a card number (A04) | **Fixed.** A label containing 13–19 digits in a row (single spaces or dashes allowed) gives `INVALID_LABEL`. There is no Luhn check, so it rejects more rather than less. Ordinary numbers such as "Spend 4000 by 2027-03-13" still pass. |
| 2 | Low | `cardId` had no length cap before the DB lookup (A03) | **Fixed.** `cardId` must match `^[a-z0-9-]{1,64}$` in the parser, before any lookup. The DB catalog allowlist still applies afterwards. |
| 3 | Low | No test that an ADMIN can't touch another user's tracker | **Fixed (test only).** The new integration test passed straight away, because the code was already scoped by `{ id, userId }`. It now pins that behaviour. |
| 4 | Info | `/bonus` is not in the proxy's `PROTECTED_PREFIXES` | **Accepted.** Auth is frozen (#47, owner decision 7). `requireUser("/bonus")` runs before any data loads and is tested. The proxy is only an optimistic redirect. |
| 5 | Info | Count-then-insert race on the 20-tracker limit | **Accepted** (owner decision 8, no migration). It only lets a user exceed their own cap. Listed under Known limitations. |
| 6 | Info | Bidi override characters in labels | **Fixed.** U+202A–U+202E and U+2066–U+2069 give `INVALID_LABEL`. Not all `\p{Cf}`: that would also reject U+200D, which emoji sequences need, so a test keeps a ZWJ emoji label valid. |
| 7 | Info | `label` is unbounded `text` in the database | **Accepted** (owner decision 8, no migration). Listed under Known limitations. |

**Security cycle commits:**
- RED: `236060c` ([20](welcome-bonus-tracker/20-red-security.txt)). 13 parser cases failed. The ADMIN test passed, as noted above.
- Test-encoding fix: `61ca448`. The RED test strings had been written with literal invisible characters (U+202E, U+2066, U+2069, U+200D), because Claude's tool input turns `\u` escapes into characters. They are now written as escapes, with the same runtime values. No literal bidi or ZWJ bytes remain in `src/lib/bonus` or `src/app/bonus` (checked with a byte-level grep).
- GREEN: `75da105` ([21](welcome-bonus-tracker/21-green-security.txt)). Unit 415/415, integration 96/96.

## Manual UI check (2026-12-14)
Togzhan ran this on the local dev server (`npm run dev`, `http://localhost:3000/bonus`) with a real sign-in, and reports that **every check passed**. The checklist is the one planned in PR #70.

| Check | Result | Evidence |
|---|---|---|
| Create trackers | Pass | Screenshot 1: three trackers, Test A, B and C |
| Status badges at about +30 days, +10 days and today | Pass | Screenshot 1: Test A `On track` (2027-01-15, 31 days left), Test B `Due soon` (2026-12-25, 10 days left), Test C due 2026-12-15, "due today" |
| Update spent above the target | Pass | Screenshot 1: Test C "$5,000.00 of $3,000.00 (100%) · $0.00 to go", badge `Complete`, full bar |
| Delete a tracker | Pass | Owner-reported (not in a screenshot) |
| `/bonus` signed out redirects to `/signin?callbackUrl=%2Fbonus` | Pass | Owner-reported (not in a screenshot) |
| 375px width | Pass | Screenshot 2: Chrome DevTools device mode at 375 × 667. Single column, no horizontal scroll, labelled "New total spent (USD)" input |

Screenshots:
- [`welcome-bonus-tracker-1.PNG`](welcome-bonus-tracker/welcome-bonus-tracker-1.PNG): desktop width, three trackers with the Complete, Due soon and On track badges.
- [`welcome-bonus-tracker-2.PNG`](welcome-bonus-tracker/welcome-bonus-tracker-2.PNG): the same page at 375px in DevTools device mode.

**UTC "today" seen in practice.** The check ran on the evening of 2026-12-14 (local time), when the server's UTC date was already 2026-12-15. So Test C's 2026-12-15 deadline shows "due today", and the other day counts are counted from 12-15. This is decision 3 and the "Today is the UTC date" limitation below, not a bug.

## Known limitations
- `/bonus` is not in the proxy's optimistic cookie redirect (`PROTECTED_PREFIXES`), because auth is frozen (#47). `requireUser` is the real gate. This should be picked up if a new auth issue is approved.
- There are no database CHECK constraints for the upper limits (cents ≤ 100,000,000), the label length, or the 20-tracker limit (decision 8). Two simultaneous creates can exceed 20 trackers, because the limit is a count followed by an insert.
- "Today" is the UTC date, so for US users the day rolls over in the evening.
- Update changes only `spent`.
- There are no notifications or bank feeds (out of scope).
- Progress is based only on the spend the user enters manually. Issuer terms decide eligibility.
