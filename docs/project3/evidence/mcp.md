# MCP setup and usage (#10)

| Server | Lead | Status |
|---|---|---|
| GitHub MCP (official remote server) | Haomiao | Configured in `.mcp.json` (`351ce95`); connected and used, see below |
| Playwright MCP | Togzhan | Not started; add it with `--scope project` so it lands in the same `.mcp.json` |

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
