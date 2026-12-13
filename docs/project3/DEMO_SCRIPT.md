# CardWise demo scripts

Two scripts:
- **A:** the required 5–10 minute video, which covers the app and the Claude Code workflow (`docs/assignments/PROJECT3.md`, deliverable 5).
- **B:** a separate 3-minute narrated showcase cut.

Both partners appear and narrate in A (#30 acceptance criteria). **The narration is spoken by the partners in their own words.** The lines below are speaking points, not a script to read word for word.

## Before recording (both versions)

- [ ] Record the **production** URL (https://cardwise-cs6983-p3.vercel.app), not localhost, except for the Claude Code terminal segments.
- [ ] Use a demo browser profile with no personal bookmarks, autofill or extensions visible.
- [ ] Sign in with an account whose email may appear on screen, or blur the header email in editing. #30 security notes: blur tokens and emails.
- [ ] Prepare a second account with the `ADMIN` role for the admin segment. Never show a session cookie, `.env`, the Vercel env settings page or OAuth secrets.
- [ ] Prepare the demo data: 2–3 wallet cards (for example Dining Plus, Grocery Saver, Flat Two) and one welcome-bonus tracker partly complete.
- [ ] Open these tabs in advance: GitHub Actions (a green run on `main`), one merged TDD PR, `docs/project3/EVIDENCE_INDEX.md`, and the terminal in the repo.
- [ ] Use 1080p, hide notifications, and zoom the browser to 110–125% so text is readable.

## A. Full demo (target 8 minutes; must be 5–10)

| # | Time | Segment | Who | Show on screen | Speaking points |
|---|---|---|---|---|---|
| 1 | 0:00–0:40 | Problem and product | Partner 1 | Home page / dashboard | People with several cards don't know which card to use, whether a fee is worth it, or how close they are to a bonus. CardWise never connects to a bank and stores only card *products*. |
| 2 | 0:40–1:20 | Sign-in and roles | Partner 1 | `/signin` → Google or GitHub → dashboard | OAuth via Auth.js, and roles read from the database. A new account is a USER. |
| 3 | 1:20–2:10 | Wallet + Rewards Optimizer | Partner 1 | `/wallet`: add a card. `/optimizer`: $85.50 dining → best card, ranking table, tie handling. Then an invalid amount → error | Integer cents, deterministic ranking, and every figure is an *estimate*. |
| 4 | 2:10–2:50 | Card Comparison + CPP | Partner 2 | `/compare` with 2–3 cards ("Not listed", best per row). `/cpp` with a redemption and a baseline | Pure functions with server-side validation. |
| 5 | 2:50–3:40 | Welcome Bonus Tracker | Partner 1 | `/tracker`: create one, update spend past the target → 100% cap, "remaining" never negative, status and days left | Per-user data with ownership checks (IDOR tests). |
| 6 | 3:40–4:20 | Annual Fee Analyzer | Partner 1 | `/annual-fee`: spend per category + benefits actually used → net value, neutral wording | Only user-entered benefits count, and nothing is phrased as advice. |
| 7 | 4:20–4:50 | Admin role | Partner 2 | Admin account → `/admin`: edit or archive a card. Then a USER account → `/admin` → 403 | Admin checks run on the server, with audit fields. |
| 8 | 4:50–6:00 | Claude Code workflow | Both | `CLAUDE.md` (`@imports`); `/add-feature` and `/review-pr` skills; a hook firing (Stop test gate or `.env` block); a `security-reviewer` output on a PR; `.mcp.json` (GitHub + Playwright MCP); the worktree screenshot | How each feature went Explore → Plan → TDD → PR, and where the AI helped or was corrected. |
| 9 | 6:00–7:00 | TDD + CI/CD | Partner 1 | `git log` of a RED → GREEN → REFACTOR sequence; a green Actions run (lint, typecheck, unit + coverage, integration, E2E, audit, gitleaks, AI review); Vercel preview + production | 8-stage pipeline, ≥70% coverage gate, security gates. |
| 10 | 7:00–7:40 | Writer/reviewer + C.L.E.A.R. | Partner 2 | A PR with a C.L.E.A.R. review and the AI disclosure section | What the human reviewer caught. |
| 11 | 7:40–8:00 | Wrap-up | Both | README + production URL | What you'd build next, and the links. |

Only show segments that are merged and working on production at recording time. If a module isn't merged yet, drop its segment rather than demo a branch. Keep the video within 5–10 minutes.

## B. 3-minute showcase cut

| Time | Segment | Show | Speaking points |
|---|---|---|---|
| 0:00–0:20 | Hook | Dashboard | "Which card should I use?" One app, no bank connection. |
| 0:20–1:20 | Core flows | Optimizer result → comparison → bonus tracker progress → annual-fee net value | Four quick wins, all clearly labelled as estimates. |
| 1:20–1:45 | Roles and safety | Admin catalog vs USER 403; no card numbers ever | Server-side authorization. |
| 1:45–2:40 | How it was built | Fast montage: `CLAUDE.md`, a skill, a hook firing, a C.L.E.A.R. review, a green 8-stage pipeline | Claude Code as a disciplined teammate: TDD, reviews, gates. |
| 2:40–3:00 | Close | Production URL + repo + blog | Call to action. |

## After recording

- [ ] Check the length: A is 5–10 minutes, B is about 3 minutes.
- [ ] Review every frame for emails, tokens or URLs with secrets, and blur them.
- [ ] Upload, set visibility to "unlisted" or "public" as the course requires, and test the link in a signed-out browser.
- [ ] Record the URLs in [`SHOWCASE_SUBMISSION.md`](SHOWCASE_SUBMISSION.md) and in [`FINAL_SUBMISSION_CHECKLIST.md`](FINAL_SUBMISSION_CHECKLIST.md).
