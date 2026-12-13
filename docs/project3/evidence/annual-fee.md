# Annual Fee Analyzer evidence (#21)

## TDD commits (merge without squashing)
| Cycle | RED | GREEN | REFACTOR | Output |
|---|---|---|---|---|
| 1. Pure net value (`src/lib/annual-fee/annual-fee.ts`): rewards + used benefits − fee, in cents; neutral comparison wording | `6c881ed` (2026-12-02) | `85b1905` | `9b86e2f` | (in the commit messages; no captured files) |
| 2. Query parsing and DB catalog analysis (`parse-annual-fee-query.ts`, `analyze-catalog-card.ts`) | `568705f` | `344dab5` | `04af574` | `annual-fee/04–06-*.txt` |
| 3. `/annual-fee` page: guard before reading input, empty, error and result states | `60eb33c` | `067e24d` | (none needed) | `07–08-*.txt` |

## Acceptance criteria → tests
- **Net value = estimated annual rewards + only the benefits the user values and uses − annual fee:** `annual-fee.test.ts` checks exact cent values. `analyze-catalog-card.test.ts` checks a catalog card end to end (net 11500 cents in the page test).
- **Invalid input is rejected server-side:** `parse-annual-fee-query.test.ts` covers negative, exponent and over-cap amounts, repeated parameters, and a blank or unknown card. The page test covers INVALID_SPEND and UNKNOWN_CARD.
- **Signed-in users only:** `page.test.ts` checks that `requireUser("/annual-fee")` runs before `searchParams` or the catalog is read.
- **Estimate caveat shown:** in the analyzer component (and covered by the E2E smoke test in #24).

## Security review
- Raw report: [`annual-fee/security-review.md`](annual-fee/security-review.md). Run headless with the `security-reviewer` sub-agent on 2026-12-13. It found **no High or Medium issues** and recommends approval.

| # | Finding | Resolution |
|---|---|---|
| 2 | Only a unit test covers anonymous denial | Planned for E2E (#24): a signed-out GET redirects to sign-in. |
| 7 | GET form puts the spend estimates in the URL | Justified. These are not credentials, and the GET form keeps results shareable and back-button safe. No server logging of query strings is added. |
| 8 | $1,000,000 cap applies per field | Justified, and documented as per field. Integer cents stay far below `Number.MAX_SAFE_INTEGER`. |
| 9 | Optimizer helpers newly exported | `optimizer.test.ts` is unchanged and passes. |
| others | Info only | No change needed. |

## Checks (local, 2026-12-13)
`npm test` (270 tests), `npm run typecheck`, `npm run lint` and `npm run build` all pass. `/annual-fee` builds as a dynamic route. The manual browser check and the CI run are still to be recorded on the PR.
