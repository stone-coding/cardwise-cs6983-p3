# MCP setup and usage (#10)

| Server | Lead | Status |
|---|---|---|
| GitHub MCP (official remote server) | Haomiao | Configured in `.mcp.json` (`351ce95`); connected and used, see below |
| Playwright MCP (`@playwright/mcp@0.0.86`, local stdio) | Togzhan | Configured in the same `.mcp.json`; used for one exploratory check of the HW4 unauthenticated optimizer page at `/` (`7127727`), not `main`'s signed-in `/optimizer`. Not E2E coverage (#24). See [Playwright MCP](#playwright-mcp--reproduce-the-setup) |

## GitHub MCP — reproduce the setup

**What it is.** GitHub's official remote MCP server at `https://api.githubcopilot.com/mcp/` (HTTP transport). Claude Code calls GitHub (issues, PRs, reviews, comments) as MCP tools named `mcp__github__*`.

**1. Create a token (each partner creates their own).**
- Use a fine-grained personal access token from https://github.com/settings/personal-access-tokens/new.
- Repository access: only `stone-coding/cardwise-cs6983-p3`.
- Permissions:
  - Issues: read/write
  - Pull requests: read/write
  - Contents: read
  - Metadata: read (added automatically)
- Use a short expiry.

**2. Export it before starting Claude Code.** It is never written to a file in the repo:
```bash
read -s GITHUB_PAT && export GITHUB_PAT   # paste; not echoed, not in shell history
claude                                     # or: claude --continue
```

**3. Approve the project server.** Claude Code asks to approve servers from `.mcp.json` the first time. If it does not ask, run `/mcp`.

The configuration is already committed. It was created once with:
```bash
claude mcp add --transport http --scope project github https://api.githubcopilot.com/mcp/ \
  --header 'Authorization: Bearer ${GITHUB_PAT}'
```
The single quotes keep `${GITHUB_PAT}` literal, so `.mcp.json` stores the variable reference and Claude Code expands it at runtime:
```json
{ "mcpServers": { "github": { "type": "http", "url": "https://api.githubcopilot.com/mcp/",
  "headers": { "Authorization": "Bearer ${GITHUB_PAT}" } } } }
```

**4. Verify.**
- `claude mcp get github` should show `Status: ✔ Connected`. Before approval it shows `⏸ Pending approval (run claude to approve)`; both states were observed on 2026-12-02.
- In a session, `/mcp` lists `github` as connected and the `mcp__github__*` tools become available.

## Troubleshooting
- **`Pending approval`:** start `claude` in the repo and approve the server, or enable it in `/mcp`.
- **Server fails to authenticate:** `GITHUB_PAT` must be exported in the same shell *before* `claude` starts. Restart Claude Code after setting it.
- **403 on write actions:** the token lacks Issues/PR write permission, or it is not scoped to this repository.
- **Never** paste the token into `.mcp.json`, `.claude/settings*.json`, commit messages, or PR text. Gitleaks (#16) will scan for it.

## Usage in the real workflow (Haomiao)

| When (UTC) | Task | MCP tool calls |
|---|---|---|
| 2026-12-02 17:34 | `/add-feature 4`: intake for the wallet-service slice | `get_me`; `issue_read` (`get`, `get_comments`) on #4 |
| 2026-12-02 17:43 | `/add-feature 21`: intake for the Annual Fee Analyzer slice | `issue_read` (`get`, `get_comments`) on #21 |

The issue's acceptance criteria, dependencies (#2, #3, #4), and proposed owner came straight from these calls and determined the slice scope of each run (see [`skills.md`](skills.md)).

`/add-feature` v2 makes GitHub MCP the default issue-intake path, with `gh` only as a fallback. Write actions (comments, labels, closing) always need the user's approval first.

## Playwright MCP — reproduce the setup

**What it is.** Microsoft's Playwright MCP server (`@playwright/mcp`) runs locally over stdio. It lets Claude Code open a real browser, read the page's accessibility tree, type into fields, click, and save screenshots. Its tools are named `mcp__playwright__browser_*`.

**Why CardWise uses it.** It gives quick, interactive checks that a feature really works in the browser: does it render, does a realistic flow give the right numbers, does invalid input show a clear error. Those checks become screenshot evidence. It complements the Playwright E2E test suite (#24) and does not replace it: E2E tests are committed and run in CI, while MCP checks are exploratory and run by a person in a session.

**Prerequisites.**
- Node.js 20 or later, because `@playwright/mcp@0.0.86` declares `engines.node >= 20` (the repo uses Node 22 via `nvm use 22`). `npx` must be on the `PATH`.
- On first use, `npx` downloads the server package. If the server reports that no browser is installed, run `npx playwright install chromium` once.
- No token or account is needed.

**1. Add the server (already done; shown for reproducibility).** It was added with project scope, so it lands next to `github` in the committed `.mcp.json`:
```bash
claude mcp add --scope project playwright -- npx -y @playwright/mcp@0.0.86 --isolated
```
The resulting entry:
```json
"playwright": { "type": "stdio", "command": "npx", "args": ["-y", "@playwright/mcp@0.0.86", "--isolated"], "env": {} }
```
The version is pinned exactly, following the repo rule for dependencies, so every partner runs the same server. To upgrade, change the version in `.mcp.json` in a PR. `--isolated` was added after the first check (PR #52 review): it keeps the browser profile in memory, so cookies and logins are never saved to disk.

**Windows variant.** If Claude Code on Windows can't start `npx` directly (the server shows `failed` in `/mcp`), wrap it in `cmd /c`:
```bash
claude mcp add --scope local playwright -- cmd /c npx -y @playwright/mcp@0.0.86 --isolated
```
Use `--scope local` (or `user`) for this variant, **not** `--scope project`: `cmd` does not exist on macOS/Linux, so committing it would break the shared `.mcp.json` for the partner. A local-scope entry with the same name takes precedence over the project one on that machine only. On Togzhan's Windows 10 machine, the plain `npx` entry connected without the wrapper.

**2. Approve and verify.**
- Start `claude` in the repo and approve the `playwright` project server when asked. Otherwise, enable it in `/mcp`.
- `/mcp` should list `playwright` as connected. If it shows as failed, use **Reconnect** in `/mcp` (this was used once on 2026-12-06, and the output was `Reconnected to playwright.`).
- `claude mcp get playwright` from a shell shows the same status.

**3. Run the app it will test.**
```bash
nvm use 22
npm install
npm run dev      # http://localhost:3000
```
Then ask Claude to drive a specific local URL, for example *"Use the Playwright MCP to open http://localhost:3000 and check the optimizer with a valid and an invalid amount."*

## Playwright MCP usage — Rewards Optimizer check (Togzhan)

**When:** 2026-12-07 03:47 UTC (2026-12-06 local). **Target:** `http://localhost:3000/` on the dev server.

**Build checked.** Branch `feat/9-review-pr-skill` at `7127727`, based on `a9bb43b`. At that commit, the only page was the HW4 client-side Rewards Optimizer at `/`, which needs no login. The CPP calculator (#6) existed only as a pure function in `src/lib/cpp/`, with no page yet, so it could not be checked in a browser. On current `main`, the optimizer has moved to `/optimizer` behind sign-in (#3, #4). This run therefore covers the optimizer UI and validation messages as they were at that commit, not the authenticated flow.

**Flow and results.** These MCP tools were used: `browser_navigate`, `browser_snapshot`, `browser_type`, `browser_click`, `browser_take_screenshot`, and `browser_console_messages`.

| # | Step | Expected | Observed | Screenshot |
|---|---|---|---|---|
| 1 | Open `/` | Form with an amount field, a category select, 3 wallet checkboxes, and the estimate caveat | Rendered as expected. All controls have accessible labels. | [`01-optimizer-initial.png`](mcp/01-optimizer-initial.png) |
| 2 | Amount `85.50`, category Dining, all 3 cards checked, then **Find best card** | Dining Plus at 4% = $3.42; Flat Two and Grocery Saver at 2% = $1.71 each, tie broken by name | "**Use Dining Plus**: estimated $3.42 in rewards." Table: Dining Plus 4% $3.42, Flat Two 2% $1.71, Grocery Saver 2% $1.71. Matches. | [`02-optimizer-valid-result.png`](mcp/02-optimizer-valid-result.png) |
| 3 | Amount `-50`, then **Find best card** | Rejected, with no results | No table. A red `role="alert"` box shows: "Enter an amount between $0.01 and $1,000,000 (up to 2 decimal places)." No new console errors. | [`03-optimizer-invalid-negative.png`](mcp/03-optimizer-invalid-negative.png) |

**Findings** (no code was changed during the check):
1. **Accessibility:** for invalid input, the amount field itself is not marked invalid. The error appears only in a separate alert, and neither the accessibility snapshot nor the screenshot showed the input as invalid (for example `aria-invalid="true"`, linked to the message with `aria-describedby`). Screen-reader users hear the alert but don't learn which field caused it. This check did not confirm whether the current `/optimizer` page has the same gap.
2. **Minor:** every page load logged a 404 for `/favicon.ico` in the console. It doesn't affect function.
3. **Observation, not a bug:** the two cards tied at $1.71 were not flagged as tied. By design, the tie flag applies only to cards tied for the top reward.

Not covered in this run: very large amounts, non-numeric text, and phone-width layout.

## Playwright MCP — security notes
- **Targets must be limited to `http://localhost:3000` and the team's Vercel preview/production URLs.** No external sites. This is a team rule, not something the configuration enforces. The browser runs with the user's local network access, so don't point it at untrusted pages: page content is untrusted input to the model.
- **`--allowed-origins` is not a security boundary.** Version 0.0.86 has the option, but the upstream README says it does not act as a security boundary. We don't rely on it, so it is not in `.mcp.json`. The rule above is what applies.
- **Prompt injection across servers.** When the Playwright and GitHub MCP servers are in the same session, text on a page could try to steer the model into GitHub actions. This is limited because `.claude/settings.json` pre-approves no `mcp__` tools, so every GitHub write still asks for approval. Read each one before approving it.
- **Accepted risk: `npx -y` runs outside `npm audit`.** `npx -y` downloads the server and its dependencies at run time, outside `package.json`, the lockfile and `npm audit`. The exact version pin keeps this reproducible. The team accepts this risk for a dev-only tool that is never deployed.
- **Isolated browser profile.** The server runs with `--isolated`, so the browser profile lives in memory only. Cookies, logins and site storage are discarded when the session ends and are never written to disk.
- **No credentials in `.mcp.json`.** The Playwright entry has an empty `env`. The GitHub entry references `${GITHUB_PAT}` only.
- **No real accounts or secrets in automated sessions.** Don't have the MCP browser sign in with a personal Google or GitHub account, and don't type tokens into it. Page snapshots and console logs are saved under `.playwright-mcp/`, which is gitignored and may contain page content.
- **Screenshots are reviewed before commit.** The three screenshots above contain only fictional card names and test amounts.
