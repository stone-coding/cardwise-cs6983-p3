# CI pipeline (#15)

**Workflow:** `.github/workflows/ci.yml` · **Branch:** `feat/15-ci-pipeline`

## Stages

Each stage is its own job, so each one shows as its own status check. Job names are stable and can be made required checks.

| Job (check name) | Command | Purpose |
|---|---|---|
| `lint` | `npm run lint` → `eslint . --max-warnings=0 && prettier --check .` | ESLint 9 flat config (`eslint-config-next` core-web-vitals + typescript). Warnings fail the job. Prettier format check. |
| `typecheck` | `npm run typecheck` → `tsc --noEmit` | Strict TypeScript over the whole repo |
| `test` | `npm run test:coverage` → `vitest run --coverage` | Unit tests with v8 coverage. The `coverage/` directory is uploaded as the artifact **`coverage`**. No threshold yet (#23 owns the 70% gate). |
| `audit` | `npm audit --audit-level=high` | Fails on high or critical advisories |

Workflow settings:
- Triggers: `pull_request` (any base branch) and `push` to `main`.
- `permissions: contents: read` at the top level. No job needs more. `actions/checkout` runs with `persist-credentials: false`.
- `concurrency: ci-${{ github.workflow }}-${{ github.ref }}` with `cancel-in-progress: true`.
- Node `22.23.2` via `actions/setup-node` with `cache: npm`. Install with `npm ci`.
- Every action is pinned to a full commit SHA. SHAs were resolved read-only with `gh api repos/<owner>/<action>/commits/<tag> --jq .sha`:

| Action | Tag | SHA |
|---|---|---|
| actions/checkout | v7.0.1 | `3d3c42e5aac5ba805825da76410c181273ba90b1` |
| actions/setup-node | v7.2.0 | `8fccf151e3ba8038c300f83b40c8fd1e94f9c5ce` |
| actions/upload-artifact | v7.0.2 | `cf430e030ddbb5b0abf93d22962f4752f3646cd9` |

We use v7 rather than v4 because v4 of these actions runs on the deprecated `node20` action runtime, while v7 uses `node24`.

## Tooling (exact pins)

`eslint@9.39.5`, `eslint-config-next@16.4.6`, `prettier@3.10.2`, `@vitest/coverage-v8@5.1.1` (same version as `vitest`). ESLint 10 was avoided because it breaks `eslint-plugin-react`. npm prints a deprecation notice for `eslint@9.39.5` ("no longer supported"). We accept that until the plugins support ESLint 10. `eslint-config-prettier` was **not** added: the Next configs have no stylistic rules that conflict with Prettier, and `eslint .` reports 0 problems.

Prettier: `.prettierrc.json` uses `printWidth` 100 to match the existing code, and JSON files keep 80. `.prettierignore` excludes `docs/**`, `*.md`, `.claude/skills/**`, `package-lock.json`, `.next`, `coverage`, and `next-env.d.ts`, so evidence files stay byte-identical. The one-time reformat is its own commit, `style: apply prettier formatting (#15)`.

## Local run (real output)

Captured 2026-12-06T17:14:45Z (coverage, typecheck, audit) and 2026-12-06T17:16:20Z (lint, after the `--max-warnings=0` commit) on `feat/15-ci-pipeline`, Node v22.23.2, npm 10.9.8. ANSI colour codes were stripped.

### `npm run lint`
```text

> cardwise@0.1.0 lint
> eslint . --max-warnings=0 && prettier --check .

Checking formatting...
All matched files use Prettier code style!
exit=0
```

### `npm run typecheck`
```text

> cardwise@0.1.0 typecheck
> tsc --noEmit

exit=0
```

### `npm run test:coverage`
```text

> cardwise@0.1.0 test:coverage
> vitest run --coverage


 RUN  v5.1.1 <worktree>
      Coverage enabled with v8


 Test Files  3 passed (3)
      Tests  94 passed (94)
   Start at  09:14:48
   Duration  173ms (worker 29%, import 29%, tests 23%, transform 19%)

 % Coverage report from v8
-------------------|---------|----------|---------|---------|-------------------
File               | % Stmts | % Branch | % Funcs | % Lines | Uncovered Line #s 
-------------------|---------|----------|---------|---------|-------------------
All files          |   70.52 |    81.25 |   46.66 |      68 |                   
 app               |       0 |        0 |       0 |       0 |                   
  layout.tsx       |       0 |      100 |       0 |       0 | 5-11              
  page.tsx         |       0 |      100 |       0 |       0 | 4                 
  ...optimizer.tsx |       0 |        0 |       0 |       0 | 1-149             
 lib/cpp           |     100 |    96.29 |     100 |     100 |                   
  calculate-cpp.ts |     100 |    96.29 |     100 |     100 | 23                
-------------------|---------|----------|---------|---------|-------------------

=============================== Coverage summary ===============================
Statements   : 70.52% ( 67/95 )
Branches     : 81.25% ( 52/64 )
Functions    : 46.66% ( 14/30 )
Lines        : 68% ( 51/75 )
================================================================================
exit=0
```

Trimmed: a Vite `configLoader` deprecation notice about `vitest.config.ts` being ESM in a CommonJS package. It also appears with plain `npm test` and does not affect results. The text reporter hides files at 100%. Per `coverage/coverage-summary.json`, every file under `src/lib/**` has 100% line coverage, and the `src/app/*.tsx` UI files have 0% until Playwright/component tests land.

### `npm audit --audit-level=high`
```text
found 0 vulnerabilities
exit=0
```

## Failing-run demo (blocked PR)

Branch `demo/15-ci-failure` (worktree `cardwise_2-wt/demo-15`) is based on `feat/15-ci-pipeline` and adds one commit, `44e5a92`. That commit adds `src/lib/ci-failure-demo.ts` with an unused variable. **It must never be merged.** Local output on that branch:

```text

> cardwise@0.1.0 lint
> eslint . --max-warnings=0 && prettier --check .


<demo-15 worktree>/src/lib/ci-failure-demo.ts
  4:9  warning  'unusedValue' is assigned a value but never used  @typescript-eslint/no-unused-vars

✖ 1 problem (0 errors, 1 warning)

ESLint found too many warnings (maximum: 0).
exit=1
```

`typecheck` and `test` (94/94) still pass on the demo branch, so only the `lint` check should go red.

## CI run links

> **Pending, to be filled in by the lead after pushing.** Nothing has been pushed from this worktree.
> - Green run (`feat/15-ci-pipeline` PR): _link TBD_
> - Red run (`demo/15-ci-failure` PR, `lint` job failing, merge blocked once the checks are required): _link TBD_
