# security-reviewer run on the #6 diff (2026-12-13, Claude Code sub-agent, feat-6-cpp-ui worktree)

Invoked from the #6 Claude Code session as the `security-reviewer` sub-agent (`.claude/agents/security-reviewer.md`, read-only: Read, Grep, Glob). It was given the full `git diff main...feat/6-cpp-ui` at head `ee14ee4`, saved to a file because the agent has no shell, plus the repository root so it could read the surrounding code. The prompt listed the changed files and three facts to verify rather than assume: auth is frozen, `/cpp` stores nothing, and `calculateCpp` is outside the diff. Triage is in [`../cpp-calculator.md`](../cpp-calculator.md#security-reviewer-run-and-triage).

Report as returned:

## Security review: branch `feat/6-cpp-ui` (head ee14ee4), issue #6 (9 source files reviewed, plus 4 evidence docs)

### Findings
| # | Severity | Category | File:line | Evidence | Fix |
|---|----------|----------|-----------|----------|-----|
| 1 | Medium | A01 (test gap) | C:/dev/cardwise-6ui/src/app/cpp/page.tsx:10 | `await requireUser("/cpp");` is correct and runs before any other work. But no automated test shows that `/cpp` refuses anonymous users. The only `requireUser` tests are generic and use `/wallet` (C:/dev/cardwise-6ui/src/lib/auth/guards.test.ts:56). `/cpp` is also outside the proxy matcher (C:/dev/cardwise-6ui/src/proxy.ts:14) and `PROTECTED_PREFIXES` (C:/dev/cardwise-6ui/src/lib/auth/route-protection.ts:2), so the page guard is the only gate. That gate is checked by hand only (evidence doc, "Manual verification checklist"). | Add a unit test that mocks `@/lib/auth/guards` and `next/navigation`. It should assert that `CppPage` calls `requireUser("/cpp")` and that the redirect throws before anything renders. If you won't add it, justify the gap in the PR and in `cpp-calculator.md` (for example, "manual until Playwright #24"). Cross-user and non-admin tests don't apply because `/cpp` reads no per-user data and has no admin action. |
| 2 | Info | A01 (defense in depth) | C:/dev/cardwise-6ui/src/proxy.ts:14 | `matcher: ["/wallet/:path*", "/optimizer/:path*", "/admin/:path*"]` does not include `/cpp`. | No change needed now. The proxy is only an optimistic redirect and auth is frozen (#47), so this is not a vulnerability. When auth is next unfrozen under an approved issue, consider adding `/cpp` so the protected-route list stays consistent. |
| 3 | Info | A04 | C:/dev/cardwise-6ui/src/lib/cpp/parse-cpp-input.test.ts:576 | The test fixture `{ ...VALID, admin: "true", cardNumber: "4111" }` uses a 4-digit placeholder, and the test checks that unknown parameters are ignored. | No action needed. Nothing is collected or stored, and the value is not a PAN. You could rename the key to something neutral (for example `extra`) so PAN-name scans don't flag it. |

### Per-category result
- **A01 Access control / IDOR:** Findings #1 and #2. I checked the following:
  - `page.tsx:10` calls `requireUser` before reading `searchParams`.
  - `requireUser` calls `authorizeRequest("USER")`, which reads the role from the DB through `authorize()` and redirects anonymous users to the constant path `signInPath("/cpp")` (guards.ts:24-28).
  - The page makes no DB queries, has no server actions or route handlers, and loads no per-user data. There is nothing an IDOR could reach.
  - The dashboard link (`src/app/page.tsx:23-31`) is navigation only.
- **A03 Injection / validation:** No findings. Validation runs on the server, in the server component, not in a client island:
  - Cash and fees use `parseAmount` and `parseDecimal2`, which apply `^\d+(\.\d{1,2})?$` after trimming. Exponents, hex and signs are rejected.
  - Points must match `^\d+$` (ASCII digits only, no `u` flag).
  - Repeated parameters (arrays) are rejected.
  - Bounds are then enforced in `calculateCpp`:
    - cash in (0, $1M] and fees in [0, $1M], through `toCents` and `toNonNegativeCents` in money.ts
    - points must be an integer in [1, 10M]. A very long digit string becomes a huge number or `Infinity`, and `Number.isInteger` rejects it (calculate-cpp.ts:8).
    - fees must be less than cash
    - baseline must be finite and in [0.01, 100]
  - Money is converted to integer cents and the verdict compares integer hundredths.
  - There is no raw SQL, `eval`, `child_process`, redirect, header or file path that takes user input. The form action is the fixed string `/cpp`.
  - The `parseAmount` refactor keeps the same regex and behaviour (diff lines 724-737).
- **A04 Sensitive data (PAN/CVV/bank/SSN):** No findings (one Info, #3). The form has only cash price, fees, points and baseline, all with `autoComplete="off"`. The page stores and logs nothing. No `cvv`, `ssn`, `routing` or `accountNumber` fields appear in the diff, and there are no 13-19 digit literals.
- **A05 Misconfiguration / secrets / workflow permissions:** No findings. The diff touches no workflow, `.mcp.json`, `next.config.ts`, `.env.example` or `NEXT_PUBLIC_*` variable. A secret-pattern grep of the new evidence doc found nothing, and I read every changed source file and evidence text file in full: none contains a secret.
- **A06 Dependencies pinned & audited:** No findings. `package.json` and `package-lock.json` are not in the diff, and no dependencies were added.
- **XSS:** No findings. Echoed query values reach the form only as strings, through `defaultValue`, which React escapes (page.tsx:14-19, cpp-calculator.tsx:287). Error and verdict text come from fixed `Record<CppError | CppVerdict, string>` maps. Numbers are rendered with `toFixed` or `formatCents`. There is no `dangerouslySetInnerHTML` or `innerHTML` (grep of `src/`).
- **Other:** No findings. `error.tsx` never shows `error.message` or `digest`, so nothing leaks to the user. Inputs being visible in the URL and browser history is acceptable, because they contain no personal or card data (evidence doc, A04 note).

### Not verified
- I did not run `npm audit --audit-level=high`, the tests, the build or a type check (this agent is read-only). I also could not see CI results for gitleaks, audit, lint or tests.
- I did not check the runtime behaviour of the signed-out redirect to `/signin?callbackUrl=%2Fcpp`. It is listed in the manual checklist, but I saw no captured evidence for it in the diff.
- I did not check git tracking status for `.env*` or `.gitignore` contents. Neither file is in the diff.
- The diff contains no PR description, so I could not check the PR text for secrets or for the AI disclosure.

### Verdict
Approve from a security standpoint. Before merge, address finding #1 (add a `/cpp` anonymous-denial test or justify the gap in the PR and in `cpp-calculator.md`). #2 and #3 are informational.
