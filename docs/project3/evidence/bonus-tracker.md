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

## Security review 2: input hardening
Branch `feat/20-tracker-input-hardening` ports the security-review hardening from #70 (the parallel `/bonus` implementation) into `/tracker`. It closes items 3 and 6 of the first review above, which had been justified rather than fixed.

| Cycle | RED | GREEN | REFACTOR | Output |
|---|---|---|---|---|
| 5. Port of #70: card-number-like labels, control and bidi characters, card id format before the DB lookup | `486987c` | `8851ce0` | skipped (14 lines, mirrors #70) | `bonus-tracker/12–13-*.txt` |
| 6. Review 2 fixes: Luhn across any separator after NFKC, `\p{Cf}` and U+2028/2029, label message | `705fffd` | `705d01f` | skipped (no cleanup worth a commit) | `bonus-tracker/14–15-*.txt` |

`2d1b7a6` merges `fix/integration-setup-windows` (spawn `npx` through a shell on Windows) so the integration suite runs locally. It is the same change #70 carries and is not part of the hardening.

The RED logs (`12-…`, `14-…`) print the rejected labels. Their invisible characters are written as `\uXXXX` escapes, and each file's header records the count and the SHA-256 of the raw output. Every commit's staged diff passed a byte-level scan for literal control, format, bidi, zero-width, line-separator and no-break-space characters.

- Raw report: [`bonus-tracker/security-review-2.md`](bonus-tracker/security-review-2.md). The `security-reviewer` sub-agent ran on 2026-12-14 against the diff at `8851ce0`. No High findings; one Medium (finding 1).

| # | Severity | Finding | Resolution |
|---|---|---|---|
| 1 | Medium | Card-number check bypassed by other separators (`.`, `/`, double space, ` - `, NBSP, ZWJ, zero-width spaces) and full-width digits | **Fixed** in `705d01f`. The label is NFKC-normalised and split at letters. Any contiguous sequence of digit groups that joins to 13–19 digits and passes Luhn is rejected, whatever the separators. RED tests cover each bypass, plus a card number followed by an expiry date or an extra group. **Residual risk, accepted:** deliberate obfuscation can still get through, e.g. a card number glued to an extra digit with no separator, letters inserted between groups, or non-ASCII digit scripts that NFKC doesn't map. The rule targets accidental entry; no text filter stops a user determined to type their own card number into their own private label. |
| 2 | Low | Other invisible format characters and U+2028/2029 allowed | **Fixed** in `705d01f`. All `\p{Cf}` except U+200D (needed for emoji sequences) and U+2028/2029 are rejected, replacing the narrower bidi list. Emoji variation selectors are `Mn`, not `Cf`, and stay valid (tested). U+200D is allowed anywhere, not only between emoji. A ZWJ between digits is still caught by the card-number check. |
| 3 | Low | Label length and character rules not enforced by the DB | **Justified.** All writes go through `parseTrackerInput` in the server action, and React escapes output. A `CHECK` constraint needs a human-written migration, which is outside this time-boxed change. Rows created before this branch are not re-validated. |
| 4 | Info | Misleading `INVALID_LABEL` message | **Fixed** in `705d01f`: "Enter a name of 1–60 characters, without card numbers or hidden characters." |
| 5 | Info | Tracker card id pattern looser than the catalog's `KEBAB_ID` | **Justified.** The pattern only bounds input before the query; the catalog lookup stays the allowlist. Sharing one pattern can follow if the catalog validator is touched again. |
| 6 | Info | Date ranges rejected as card numbers | **Fixed by Luhn** in `705d01f`. `2026-12-01-2027-03-01` is accepted (tested). A date range whose digits happen to pass Luhn is still rejected (about 1 in 5 generated date ranges, 1 in 10 for a single 13–19 digit run); the message tells the user why. |
| 7 | Info | `shell: true` on Windows in the integration setup | **Justified.** Test-only code with fixed arguments; `DATABASE_URL` goes through `env` after `assertSafeTestDatabaseUrl`. Planting `npx.cmd` in the repo root already requires write access to the repo. The fix lives in its own branch, `fix/integration-setup-windows`. |

Output after the fixes: `bonus-tracker/15-green-luhn-format.txt` (tracker 85/85, unit 644/644). Integration (103/103) was last run locally at `8851ce0`; cycle 6 changes no repository code, and CI runs the suite on the PR.

## Checks (local, 2026-12-13)
`npm test`, `npm run test:integration`, `npm run typecheck`, `npm run lint` and `npm run build` all pass. `/tracker` builds as a dynamic route. The manual browser check and the CI run are still to be recorded on the PR.
