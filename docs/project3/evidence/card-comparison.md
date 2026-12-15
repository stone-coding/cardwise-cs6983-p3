# Card Comparison: Module 2 (#5)

Status (2026-12-14): the pure module (cycles 1–4) and the `/compare` page are implemented, the security review is done and triaged, and the human manual verification passed locally (see [Manual verification results](#manual-verification-results-2026-12-14)). Draft PR #55 is open.

## Decisions (owner, 2026-12-12)
1. A category the card does not list shows the card's `other` rate, labelled "(base)". "Not listed" is only for a `null` welcome bonus and empty `benefits`.
2. The welcome bonus and benefits rows have no "best".
3. When every card is equal on a row, all of them are best (same as a tie).
4. `/compare` is behind `requireUser()`.
5. The UI is checked manually. No new dependencies (no Testing Library, no Playwright until #24).
6. Sprint `PLANNING.md` is out of scope for this issue.

## Design
- **Pure module** `src/lib/comparison/compare.ts` (types in `src/lib/comparison/types.ts`, tests in `compare.test.ts`):
  `compareCards(ids: readonly string[], catalog: CatalogCard[]): ComparisonResult`. It has no I/O and does no money formatting.
- **Result object:**
  `{ ok: false, error: "TOO_FEW_CARDS" | "TOO_MANY_CARDS" | "DUPLICATE_CARD" | "UNKNOWN_CARD" }` or
  `{ ok: true, cards: CatalogCard[], rows: ComparisonRow[] }`. `cards` keep the user's chosen column order.
- **Row:** `{ key, cells: { cardId, value }[], bestCardIds: string[] }`. A `value` of `null` means *Not listed*, and the UI renders that text.
  - `annualFee`: value is cents (`0` is a real $0, not missing).
  - `rate:<category>` for each of `SPEND_CATEGORIES`: value is `{ percent, isBase }`. `isBase` is true when the card does not list the category. The `other` row is never `isBase`.
  - `welcomeBonus`: value is a string or `null`.
  - `benefits`: value is a non-empty `string[]` or `null`.
- **Validation order is fixed:** first the count (2–3), then duplicates, then the catalog allowlist (exact, case-sensitive match).
- **Best value:** the lowest fee and the highest rate win. Ties and all-equal rows report every card. `bestCardIds` is sorted by card name ascending, like the optimizer, so it never depends on input order. Base ("(base)") rates compete as real rates, because the card really earns them. Text rows always have `bestCardIds: []`.
- **Reuse:** the rate lookup uses `rateFor()` from `src/lib/rewards/optimizer.ts`, and fees are formatted with `formatCents()` (`src/app/format.ts`). Card data is never copied.
- **Query parsing** `parseCardIds(param: string | string[] | undefined): string[]` (`src/lib/comparison/parse-card-ids.ts`). It trims values, drops empty values (the optional third select), and keeps at most 4 ids, which is enough for `compareCards` to return `TOO_MANY_CARDS` without handling a huge array.

### Test fixture
The tests use their own `CatalogCard[]` fixture, copied from the seed values. That way the tests don't depend on future admin edits.

| id | fee (cents) | dining | groceries | travel | other | welcome bonus | benefits |
|---|---|---|---|---|---|---|---|
| `cw-dining-plus` | 9500 | 4 | — (1 base) | — (1 base) | 1 | string | 1 item |
| `cw-grocery-saver` | 0 | 2 | 3 | — (1 base) | 1 | string | `[]` |
| `cw-flat-two` | 0 | — (2 base) | — (2 base) | — (2 base) | 2 | `null` | `[]` |
| `cw-travel-elite` | 39500 | 3 | — (1 base) | 5 | 1 | string | 3 items |

## TDD cycles
Each step is its own commit. Before each RED commit, the failing output is captured to `card-comparison/NN-*.txt`, along with the reason it fails. `npm run lint`, `npm run typecheck` and `npm test` run before every commit. A REFACTOR commit is made only when there is real cleanup, and there is at least one (DoD §2). No empty refactor commits.

### Cycle 1: AC1 validation
**RED** `test(comparison): validate 2–3 distinct catalog card ids (RED)`. It fails because `@/lib/comparison/compare` does not exist.

| Case | Input | Expected |
|---|---|---|
| two cards | `[dp, gs]` | ok; `cards` ids `[dp, gs]` (input order) |
| three cards | `[dp, gs, f2]` | ok; 3 cards in input order |
| none | `[]` | `TOO_FEW_CARDS` |
| one | `[dp]` | `TOO_FEW_CARDS` |
| four | `[dp, gs, f2, te]` | `TOO_MANY_CARDS` |
| count before duplicates | `[dp, dp, dp, dp]` | `TOO_MANY_CARDS` |
| duplicate pair | `[dp, dp]` | `DUPLICATE_CARD` |
| duplicate in three | `[dp, gs, dp]` | `DUPLICATE_CARD` |
| duplicate before unknown | `[dp, dp, "nope"]` | `DUPLICATE_CARD` |
| unknown id | `[dp, "not-a-card"]` | `UNKNOWN_CARD` |
| empty-string id | `[dp, ""]` | `UNKNOWN_CARD` |
| allowlist is case-sensitive | `["CW-DINING-PLUS", gs]` | `UNKNOWN_CARD` |
| empty catalog | `[dp, gs]`, catalog `[]` | `UNKNOWN_CARD` |

**GREEN** `feat(comparison): validate card selection (GREEN)`: validates and returns `{ ok: true, cards, rows: [] }`.

### Cycle 2: AC2 rows and missing data (decision 1)
**RED** `test(comparison): build attribute rows with Not listed and base rates (RED)`. It fails because `rows` is empty.

| Case | Expected |
|---|---|
| row order | `annualFee`, `rate:dining`, `rate:groceries`, `rate:travel`, `rate:other`, `welcomeBonus`, `benefits` |
| cells follow column order | `[gs, dp]` → every row's cells are `gs` then `dp` |
| exact fee cents | `[dp, gs, te]` → 9500, 0, 39500 |
| $0 fee is listed | `gs` fee is `0`, not `null` |
| explicit rate | `gs` groceries → `{ percent: 3, isBase: false }` |
| fallback rate | `f2` dining → `{ percent: 2, isBase: true }`; `dp` travel → `{ percent: 1, isBase: true }` |
| `other` row is never base | `f2` other → `{ percent: 2, isBase: false }` |
| null welcome bonus | `f2` → `null` (Not listed) |
| welcome bonus text | `dp` → its exact string |
| empty benefits | `gs` and `f2` → `null` (Not listed) |
| benefits list | `te` → its 3 items in catalog order |

**GREEN** `feat(comparison): build comparison rows (GREEN)`.
**REFACTOR, if warranted** `refactor(comparison): …`, e.g. a table-driven row builder. The tests don't change.

### Cycle 3: AC3 best value, deterministic (decisions 2 and 3)
**RED** `test(comparison): best value per row with ties (RED)`. It fails because `bestCardIds` is empty for every row.

| Case | Input | Expected `bestCardIds` |
|---|---|---|
| lowest fee wins | `[dp, te, gs]` | annualFee → `[gs]` |
| fee tie | `[gs, f2]` | annualFee → `[f2, gs]` (sorted by name) |
| highest rate wins | `[dp, gs, te]` | dining → `[dp]`; travel → `[te]` |
| base rate competes | `[gs, f2]` | dining 2 vs 2 (base) → `[f2, gs]`; travel 1 (base) vs 2 (base) → `[f2]` |
| all equal | `[dp, gs]` | other → `[dp, gs]` (decision 3) |
| no best on text rows | any | welcomeBonus and benefits → `[]` |
| order-independent | every permutation of `[dp, gs, te]` (`it.each`) | identical `bestCardIds` on every row |

**GREEN** `feat(comparison): mark best value per row (GREEN)`.
**REFACTOR** `refactor(comparison): …`: extract a `bestBy(cells, better)` helper, confirm `rateFor` is reused, and tighten the types. The tests don't change.

### Cycle 4: query parsing (A03)
**RED** `test(comparison): parse card ids from the query string (RED)`.

| Input | Output |
|---|---|
| `undefined` | `[]` |
| `"dp"` | `["dp"]` |
| `["dp", "gs", ""]` (optional select left empty) | `["dp", "gs"]` |
| `[" dp ", "gs"]` | `["dp", "gs"]` |
| 1,000 ids | 4 ids (so `compareCards` → `TOO_MANY_CARDS`) |

**GREEN** `feat(comparison): parse card ids from search params (GREEN)`.

## Page (after cycle 4, verified manually per decision 5)
`feat(comparison): add /compare page`

- `src/app/compare/page.tsx`: an async server component. It calls `requireUser("/compare")`, loads `getCatalogCards()`, awaits `searchParams`, then runs `parseCardIds` and `compareCards`. If there is no `cards` param, it shows the picker only (empty state, no error).
- `src/app/compare/card-comparison.tsx`: a presentational **server** component with no `"use client"` and no client island. A plain `GET` form submits the selection. That gives native keyboard support, a URL you can share, and validation that always runs on the server.
  - Three labelled `<select name="cards">` controls: "First card", "Second card" and "Third card (optional)" with a "None" option. Each lists the catalog ids and names.
  - An error is shown with `role="alert"` through `ERROR_MESSAGES: Record<ComparisonError, string>`.
  - The table has a `<caption>`, `<th scope="col">` card names with their as-of date, and `<th scope="row">` attribute labels. "Not listed" and "(base)" are shown as text. The best cell shows a visible "Best" label as well as colour. The table sits in an `overflow-x-auto` wrapper so the page itself never scrolls sideways at 375px.
  - It includes the estimates disclaimer ("illustrative, simplified, not financial advice").
- `src/app/compare/loading.tsx` and `error.tsx` copy the `/optimizer` pattern.
- `src/app/page.tsx`: adds a "Card Comparison" dashboard link.
- **Not changed (auth is frozen, #47):** `PROTECTED_PREFIXES` and the `src/proxy.ts` matcher. They are only optimistic cookie checks. `requireUser()` on the page is the real authorization check (A01). Adding `/compare` to the proxy needs an owner-approved issue.

### Manual verification checklist
- Signed out, `/compare` redirects to `/signin?callbackUrl=%2Fcompare`.
- Two cards and three cards render, and the fee, rate and best labels match the cycle 3 cases.
- Each error message: one card, a duplicate, a hand-edited unknown id in the URL, and 4 `cards` params.
- Flat Two shows "Not listed" for the welcome bonus and benefits, and "2% (base)" for dining.
- Keyboard only: Tab through the selects and submit. Focus is visible.
- At 375px wide: the page doesn't scroll sideways, and the table scrolls inside its wrapper.
- `npm run build` passes.

**Results:**
- `npm run build`: passed at `036ddb8`, and `/compare` is a dynamic (ƒ) route ([`card-comparison/10-page-build.txt`](card-comparison/10-page-build.txt)).
- Signed-out denial: covered by unit tests (`d427e5b`, below). The real redirect in a browser is still part of the manual check.
- Manual check: see the next section.

### Manual verification results (2026-12-14)
Run by Togzhan Usseiin on a local dev server (`npm run dev`, `http://localhost:3000`), against local Docker Postgres with the seeded catalog, signed in through the author's own GitHub OAuth app. It was **not** run on a Vercel preview. The author reports that **every item in the checklist above passed**.

Screenshots:

| Screenshot | What it shows |
|---|---|
| [`card-comparison-1.PNG`](card-comparison/card-comparison-1.PNG) | Three cards (`?cards=cw-dining-plus&cards=cw-flat-one-five&cards=cw-grocery-max`): per-card "Data as of 2026-12-06", a "Best" badge on the lowest fee ($0.00) and on the highest rate in each row, "(base)" on unlisted categories, a "Not listed" benefits cell, and no Best on the welcome bonus or benefits rows. |
| [`card-comparison-2.PNG`](card-comparison/card-comparison-2.PNG) | Duplicate selection (`?cards=cw-dining-plus&cards=cw-dining-plus&cards=cw-grocery-max`): the `DUPLICATE_CARD` alert "Choose different cards: the same card was selected more than once." and no table, plus the estimates disclaimer. |
| [`card-comparison-3.PNG`](card-comparison/card-comparison-3.PNG) | Mobile emulation in Chrome DevTools (iPhone preset, 393 × 852) while signed in: the selects stack in one column and the table is clipped inside its scroll region, with no sideways page scroll. |

The other checklist items (signed-out redirect, the one-card, unknown-id and four-card messages, keyboard-only use, and 375px) passed by the author's report. There are no separate screenshots of them.

### As built (`036ddb8`)
- `src/app/compare/page.tsx`: calls `requireUser("/compare")` first, then reads `searchParams` and `getCatalogCards()`. Then `parseCardIds` → `compareCards`. With no `cards` param, it shows the picker only.
- `src/app/compare/card-comparison.tsx`: a server component (no `"use client"`).
  - A GET form to `/compare` with three labelled selects. The third is optional ("None").
  - Errors are shown with `role="alert"` from `ERROR_MESSAGES`.
  - The table has a `<caption>`, `<th scope="col">` and `<th scope="row">`, a visible "Best" badge, "(base)", "Not listed", and per-card "Data as of".
  - The scroll wrapper is `role="region"`, labelled by the caption, with `tabIndex={0}` so keyboard users can scroll it at 375px.
  - It has an empty state for an empty catalog, and a disclaimer.
- `loading.tsx`, `error.tsx` (a generic message that never shows `error.message`), and a dashboard link in `src/app/page.tsx`.
- `CATEGORY_LABELS` is a small local copy. The one in `rewards-optimizer.tsx` lives in a `"use client"` module, so a server component can't import its value. Moving it into `src/lib/` is a possible follow-up.
- `route-protection.ts` and `proxy.ts` are untouched.

## Security review (DoD §3)
Full report: [`agents-runs/security-review-issue-5.md`](agents-runs/security-review-issue-5.md). It found no Critical or High issues and nothing secret. The verdict was "approve, conditional on an anonymous-denial test or a recorded manual check" for finding #1, and that test has been added.

| # | Finding | Triage |
|---|---|---|
| 1 | Medium, A01: no automated test that anonymous `/compare` access is denied before the catalog loads | **Fixed** in `d427e5b`: `src/app/compare/page.test.ts` (7 tests). They check that a rejected `requireUser` stops the page and `getCatalogCards` is never called, that `requireUser("/compare")` runs before the catalog loads, and that `?cards=` is checked on the server (unknown, duplicate, single card). These test existing behaviour, so they passed at once. A mutation check with the guard removed made both access tests fail ([`11-mutation-no-guard.txt`](card-comparison/11-mutation-no-guard.txt)). Restored: 7/7 ([`12-page-tests.txt`](card-comparison/12-page-tests.txt)). |
| 2 | Info, A01 defense in depth: `/compare` is not in the proxy's `PROTECTED_PREFIXES` | **Accepted, deferred.** Owner decision: auth is frozen (#47). `requireUser()` is the real check and is now covered by tests (finding #1). Changing the proxy needs a new owner-approved issue. |
| — | Not security: the status line said "plan only" | **Fixed** in this doc update. |

The reviewer couldn't verify two things: `npm audit` (no dependency changes in this diff; CI runs the audit) and gitleaks (it passed on every pre-commit here; CI runs it again on the PR).

## Wrap-up
- Capture runs in `card-comparison/01-red.txt` and the following files.
- Run the `security-reviewer` agent on the diff, save the report to `agents-runs/security-review-issue-5.md`, and triage it in this doc.
- Update `EVIDENCE_INDEX.md` and open the PR from the template, listing the RED/GREEN/REFACTOR hashes.

## TDD commits
| Step | Commit | Output |
|---|---|---|
| Plan | `c23359c` | this document |
| Cycle 1 RED | `3b8d32d` | [`card-comparison/01-red.txt`](card-comparison/01-red.txt): the suite fails because `@/lib/comparison/compare` does not exist |
| Cycle 1 GREEN | `95096a0` | [`card-comparison/02-green.txt`](card-comparison/02-green.txt): 14/14 comparison tests; full unit suite 217/217 |
| Cycle 2 RED | `0166ad1` | [`card-comparison/03-red-rows.txt`](card-comparison/03-red-rows.txt): 9 new tests fail because `rows` is undefined; 14 pass |
| Cycle 2 GREEN | `c9da95f` | [`card-comparison/04-green-rows.txt`](card-comparison/04-green-rows.txt): 23/23; unit 226/226 |
| Cycle 3 RED | `2b6c5a1` | [`card-comparison/05-red-best.txt`](card-comparison/05-red-best.txt): 12 new tests fail because `bestCardIds` is undefined; 23 pass |
| Cycle 3 GREEN | `694bb66` | [`card-comparison/06-green-best.txt`](card-comparison/06-green-best.txt): 35/35; unit 238/238 |
| Cycle 3 REFACTOR | `fbe60c0` | [`card-comparison/07-refactor.txt`](card-comparison/07-refactor.txt): 35/35, unit 238/238, no test files changed since `694bb66` |
| Cycle 4 RED | `f7d06f9` | [`card-comparison/08-red-parse.txt`](card-comparison/08-red-parse.txt): the suite fails because `@/lib/comparison/parse-card-ids` does not exist |
| Cycle 4 GREEN | `6efe789` | [`card-comparison/09-green-parse.txt`](card-comparison/09-green-parse.txt): 7/7; unit 245/245 |

| Plan hashes | `9a31496` | records cycles 2–4 in this table |
| Page | `036ddb8` | [`card-comparison/10-page-build.txt`](card-comparison/10-page-build.txt): `npm run build` passes; unit 245/245 |
| Review fix #1 | `d427e5b` | [`11-mutation-no-guard.txt`](card-comparison/11-mutation-no-guard.txt), [`12-page-tests.txt`](card-comparison/12-page-tests.txt): page tests 7/7; unit 252/252 |

No REFACTOR commits after cycles 1, 2 and 4: there was nothing worth cleaning up, and the plan rules out empty refactor commits.

Deviation from the plan: in cycle 3 RED, the determinism tests first compared each order against a result computed by `compareCards` itself, so they passed while `bestCardIds` was still `undefined`. Before the RED commit they were changed to compare against an explicit expected table, so all 6 failed for the right reason.
