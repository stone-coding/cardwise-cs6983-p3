# Travel Points / CPP Calculator: Module 3 (#6)

Status: **page built and manually verified (2026-12-14); PR #54 awaiting partner review.** Commit hashes and run captures get filled in as each step really happens.

## Already done: pure `calculateCpp` (PR #32, HW4)
`src/lib/cpp/calculate-cpp.ts` and `types.ts`. It takes **numbers** and returns `{ ok: true, netCashCents, cpp, verdict? }` or `{ ok: false, error: CppError }`. CPP = (cash − fees) / points × 100, computed in integer cents and rounded to 2 decimals. The verdict compares integer hundredths, so no floats are compared. Bounds: cash in (0, $1,000,000], fees in [0, $1,000,000], points a whole number in [1, 10,000,000], fees < cash, baseline in [0.01, 100]. The TDD history and session logs are in `docs/hw4/` (issue #6 annotations).

| Cycle | RED | GREEN | REFACTOR |
|---|---|---|---|
| 1 formula and rounding | `5807a3b` | `c7f9a97` | — |
| 2 validation | `03ee9e4` | `0eebb0d` | `496e341` (money helpers moved to `src/lib/money.ts`) |
| 3 baseline verdict | `5bd659f` | `6ee27fa` | `e5bf4c3` |

## Decisions (owner, 2026-12-12)
1. `/cpp` is behind `requireUser("/cpp")`. **`route-protection.ts` and `src/proxy.ts` are not changed** (auth is frozen, #47). The proxy is only an optimistic cookie check, and `requireUser()` is the real authorization check (A01). It redirects signed-out users to `/signin?callbackUrl=%2Fcpp`.
2. **Validation runs on the server.** `/cpp` uses a plain `GET` form, like `/compare` (#5). The server page reads `searchParams`, runs `parseCppInput` and then `calculateCpp`, and renders the result or the error. There is no client island and no server action.
3. Points are **digits only** (no commas, decimals, signs or exponents). The placeholder says so.
4. The UI is checked manually. No new dependencies (no Testing Library, no Playwright until #24).

## Design
### `parseCppInput` (new, TDD)
`src/lib/cpp/parse-cpp-input.ts`:
`parseCppInput(query: CppQuery): { ok: true; input: CppInput } | { ok: false; error: CppError }`,
where `CppQuery` holds the four optional fields as `string | string[]`, so Next's `searchParams` passes in directly.

- It checks **shape only**. Bounds stay in `calculateCpp`, so they are never duplicated. For example, `"0"` points parses to `0`, and then `calculateCpp` returns `INVALID_POINTS`.
- It reuses the existing `CppError` codes, so the page has one error-to-message map.
- **A repeated parameter** (an array) is invalid for that field. Extra parameters are ignored.
- **Fixed error order**, the same as `calculateCpp`: cash, then fees, then points, then baseline.

| Field | Accepted (trimmed) | Empty or missing | Error |
|---|---|---|---|
| `cashPrice` | `parseAmount` (`^\d+(\.\d{1,2})?$`) | error | `INVALID_CASH_PRICE` |
| `taxesFees` | `parseAmount` | `0` | `INVALID_FEES` |
| `pointsRequired` | `^\d+$` | error | `INVALID_POINTS` |
| `baselineCpp` | `^\d+(\.\d{1,2})?$` | omitted (no verdict) | `INVALID_BASELINE` |

Rejected for each field: letters, `1e3`, `0x10`, `-5`, `+5`, `.5`, `5.`, too many decimals, and arrays. For points, also `30,000` and `30000.5`. `parseAmount` (`src/lib/rewards/parse-amount.ts`) is reused for the dollar fields, so the strict decimal rule is never copied (A03).

### Page (after the TDD cycle, verified manually per decision 4)
- `src/app/cpp/page.tsx`: an async server component. It calls `requireUser("/cpp")` and awaits `searchParams`.
  - If none of the four keys is present, it shows the form only (the empty state, with no error).
  - Otherwise it runs `parseCppInput`, then `calculateCpp`, and passes the result down.
- `src/app/cpp/cpp-calculator.tsx`: a presentational **server** component (no `"use client"`).
  - A `<form method="get" action="/cpp">` with four labelled inputs (`inputMode="decimal"` or `"numeric"`). Points has the placeholder "e.g. 30000 (digits only, no commas)", and the baseline is marked "(optional)".
  - Submitted values are echoed back through `defaultValue`, but only when they are strings. React escapes them (XSS).
  - An error is shown with `role="alert"` through `ERROR_MESSAGES: Record<CppError, string>`.
  - The result shows "Estimated **X.XX¢** per point" and the net cash value (`formatCents(netCashCents)`). When a baseline is given, it also shows a verdict through `VERDICT_TEXT: Record<CppVerdict, string>` (points better, cash better, or equal to your X.XX¢ baseline).
  - An **Assumptions** box is always visible next to the result. It covers the formula, that taxes and fees are cash you pay either way, 2-decimal rounding, that the baseline is your own valuation, and that this is an estimate and not financial advice.
- `src/app/cpp/loading.tsx` and `error.tsx` copy the `/optimizer` pattern. The error text doesn't mention the wallet.
- `src/app/page.tsx`: adds a "Travel Points Calculator" dashboard link.
- **A04:** the query string holds only prices, fees and point counts. It has no personal or card data, so values showing up in the URL and history is acceptable.

## TDD cycle: `parseCppInput`
Before the RED commit, the failing output is captured to `cpp-calculator/NN-*.txt`, along with the reason it fails. A REFACTOR commit is made only when there is real cleanup. No empty refactor commits.

**RED** `test(cpp): parse CPP query strings into CppInput (RED)`. It fails because `@/lib/cpp/parse-cpp-input` does not exist.

| Case | Expected |
|---|---|
| valid, all four fields | numbers, e.g. `{ cashPrice: 500, taxesFees: 50, pointsRequired: 30000, baselineCpp: 1.5 }` |
| whitespace around values | trimmed and accepted |
| fees empty or missing | `taxesFees: 0` |
| baseline empty or missing | `baselineCpp` omitted |
| `"0"` points or `"0"` cash | passed through (bounds are `calculateCpp`'s job) |
| invalid cash (each rejected shape, empty, missing, array) | `INVALID_CASH_PRICE` |
| invalid fees (each rejected shape, array) | `INVALID_FEES` |
| invalid points (each rejected shape, `30,000`, `30000.5`, empty, missing, array) | `INVALID_POINTS` |
| invalid baseline (each rejected shape, `1.234`, array) | `INVALID_BASELINE` |
| several invalid fields | the first in the order cash → fees → points → baseline |
| extra parameters | ignored |

**GREEN** `feat(cpp): parse CPP query strings into CppInput (GREEN)`.
**REFACTOR, if warranted** `refactor(cpp): …`. The tests don't change.

## Manual verification checklist (page)
**Done locally on 2026-12-14 by Togzhan Usseiin.** The check ran against `npm run dev` with a local Postgres database and the tester's own GitHub OAuth app (real sign-in), not on a Vercel preview. Every case below matched what was expected.

- Signed out, `/cpp` redirects to `/signin?callbackUrl=%2Fcpp`. This is done by `requireUser`, not the proxy.
- `/cpp` with no query shows the form only, with no error.
- $500 cash, $50 fees and 30000 points show 1.50¢ and $450.00 net. With a 1.5 baseline, the verdict is equal; with 1.2, points are better; with 2, cash is better.
- Each error message appears: blank cash, `abc`, fees ≥ cash, `30,000` points, `0` points, and a hand-edited repeated `cashPrice` parameter in the URL.
- After submitting, the entered values stay in the form, and the URL can be shared.
- Keyboard only: Tab through the inputs and submit. Focus is visible.
- At 375px wide, the page doesn't scroll sideways.
- `npm run build` passes.

### Results (2026-12-14, local)
All cases passed, as reported by the tester. Screenshots:

| Screenshot | What it shows |
|---|---|
| [cpp-calculator-1.PNG](cpp-calculator/cpp-calculator-1.PNG) | `cashPrice=abc`: the cash field is highlighted and the error says "Enter a cash price between $0.01 and $1,000,000 (up to 2 decimal places)." The other entered values stay in the form, and the Assumptions box is visible |
| [cpp-calculator-2.PNG](cpp-calculator/cpp-calculator-2.PNG) | $500 cash, $50 fees, 30000 points, 1.2 baseline: "Estimated **1.50¢** per point", $450.00 covered by points, and the verdict "Points are the better deal". The query is in the URL, so the result can be shared, and the Assumptions box sits next to the result |
| [cpp-calculator-3.PNG](cpp-calculator/cpp-calculator-3.PNG) | The same query in the DevTools responsive view at 400 × 650 while signed in: the form fits the width with no sideways scroll |

## Security-reviewer run and triage
Full report: [agents-runs/security-review-issue-6.md](agents-runs/security-review-issue-6.md) (run on head `ee14ee4`). The verdict was "approve from a security standpoint", with finding #1 to address before merge.

| # | Finding | Triage |
|---|---|---|
| 1 | No automated test shows that `/cpp` refuses anonymous users. The page guard is the only gate because `/cpp` is outside the proxy matcher | **Fixed in `a1b7ddd`:** `src/app/cpp/page.test.ts` mocks `requireUser`. It asserts that an anonymous request rejects with the redirect before the query is parsed, and that a signed-in request calls `requireUser("/cpp")` before `parseCppInput`. The guard already existed, so the test was written after the code. To show the test really guards it, `requireUser` was removed temporarily: both tests failed ([04-guard-mutation.txt](cpp-calculator/04-guard-mutation.txt)). With the guard restored and `page.tsx` identical to `ee14ee4`, they pass ([05-guard-test.txt](cpp-calculator/05-guard-test.txt)), for 273 unit tests in total |
| 2 | The proxy matcher doesn't include `/cpp` | **Accepted, deferred.** It is defense in depth only, and auth is frozen (#47, owner decision 1 above). Add `/cpp` to the matcher if auth is unfrozen under an approved issue |
| 3 | A `cardNumber: "4111"` key in a test fixture could trip PAN-name scans | **Accepted, no change.** The key is there on purpose: the test shows that a card-number-like parameter is ignored and never reaches `CppInput` (A04). `"4111"` is 4 digits, not a PAN, and gitleaks passes |

## Wrap-up
- Manual checklist: done locally on 2026-12-14 (see [Results](#results-2026-12-14-local)).
- Update `EVIDENCE_INDEX.md` when the PR merges.

## TDD commits
| Step | Commit | Output |
|---|---|---|
| Plan | `d75ee9a` | this document |
| RED `parseCppInput` | `f2aafff` | [01-red.txt](cpp-calculator/01-red.txt) (module missing) |
| GREEN `parseCppInput` | `ef5dd2c` | [02-green.txt](cpp-calculator/02-green.txt): 68 new tests, 271 unit total |
| REFACTOR `parseDecimal2` | `bfedb10` | [03-refactor.txt](cpp-calculator/03-refactor.txt): `parse-amount` + `cpp` suites, 141 passing; 271 unit total |
| Page `/cpp` | `ee14ee4` | `npm test` 271 passing, `npm run typecheck` clean, `npm run build` passes (`/cpp` is a dynamic route). `route-protection.ts` and `proxy.ts` unchanged. Manual check passed locally on 2026-12-14 ([results](#results-2026-12-14-local)) |
| Test: `/cpp` denial (review #1) | `a1b7ddd` | [04-guard-mutation.txt](cpp-calculator/04-guard-mutation.txt) (guard removed: 2 failing), [05-guard-test.txt](cpp-calculator/05-guard-test.txt) (restored: 2 passing); 273 unit total |

### REFACTOR: this touches `src/lib/rewards` (owner-approved, 2026-12-13)
GREEN parsed the CPP baseline with `parseAmount`, but the baseline is a cents-per-point value, not a dollar amount. The REFACTOR moves the shared shape check into a neutrally named `parseDecimal2` in `src/lib/rewards/parse-amount.ts` (a Rewards Optimizer file). `parseAmount` now delegates to it, and `parseCppInput` uses `parseDecimal2` for the baseline only.
- **`parseAmount`'s behaviour is unchanged.** It has the same signature, the same regex and trimming, and the same return values. The Rewards Optimizer island (`src/app/rewards-optimizer.tsx`) still imports `parseAmount` and isn't edited.
- **No test file is changed.** `src/lib/rewards/parse-amount.test.ts`, `parse-cpp-input.test.ts` and `calculate-cpp.test.ts` are byte-identical to GREEN (checked with `git diff --quiet`). The existing `parseAmount` tests cover `parseDecimal2` through the delegation.
- `parseDecimal2` stays in `parse-amount.ts` rather than a new file. That way it's covered by the existing co-located tests without adding new tests in a REFACTOR step.
