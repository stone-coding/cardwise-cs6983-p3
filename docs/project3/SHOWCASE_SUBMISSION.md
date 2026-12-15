# Showcase and final submission kit

This file prepares the professor's final-submission items. **Every field marked HUMAN is filled in and submitted by a person.** Nothing here counts as submitted until the form's confirmation screen is captured.

Deadline: **2026-12-16 02:59** (Canvas). Internal target: **2026-12-15 12:00**.

## 1. Values for the showcase Google Form

| Form field | Value | Status |
|---|---|---|
| Project name | CardWise | ready |
| One-line description | Credit-card rewards optimizer: pick the best card for a purchase, compare cards, value travel points, track welcome bonuses and check whether an annual fee pays off. No bank connection. | ready (edit if the form has a character limit) |
| Longer description | CardWise is a full-stack Next.js app for people who hold several credit cards. It ranks the cards in your wallet for a purchase, compares 2–3 cards side by side, computes cents-per-point for travel redemptions, tracks welcome-bonus spending against a deadline, and estimates whether an annual fee pays for itself. It stores only card *products*, never card numbers, and every figure is labelled as an estimate. Built by a pair with Claude Code using strict TDD, writer/reviewer PRs with C.L.E.A.R. reviews, and an 8-stage CI/CD pipeline. | ready |
| Team members | Haomiao Shi, Togzhan Usseiin | ready |
| GitHub repository (public) | https://github.com/stone-coding/cardwise-cs6983-p3 | public: yes (checked 2026-12-13) |
| Production URL | https://cardwise-cs6983-p3.vercel.app | live |
| Thumbnail URL (public image) | `https://raw.githubusercontent.com/stone-coding/cardwise-cs6983-p3/main/docs/project3/showcase/thumbnail.png` (1280×720 Rewards Optimizer screenshot, captured 2026-12-13 from a production build with Playwright; verified public 2026-12-15: image/png, 1280×720) | ready |
| Video URL (5–10 min) | https://youtu.be/L_BieSJiRL4 | uploaded; public link verified 2026-12-15 |
| 3-minute showcase video URL (if the form asks) | https://www.youtube.com/watch?v=U8ZElJjD12s | uploaded; public link verified 2026-12-15 |
| Blog post URL | https://medium.com/@stone.haomiao.shi/building-cardwise-with-claude-code-from-ai-assisted-development-to-production-7df089e93776 | published by Haomiao 2026-12-14 (author: Haomiao only; see #29) |
| Slides URL (Google Slides) | https://docs.google.com/presentation/d/12DSgZgMo_1pr6igWEMTiYRuxgIyF1X4Q6tYCd-iD9gE/edit?usp=sharing | anyone with the link can view (checked 2026-12-15) |

## 2. Google Slides content

Apply the professor's required template; the outline below supplies the content. If the template prescribes its own slide list, follow the template and map this content onto it. **The template itself is not in this repository**, so a person must open it and copy it.

1. **Title:** CardWise, the team, the course, and the production URL.
2. **Problem:** juggling several cards' categories, fees and bonuses, with no bank linking wanted.
3. **Users and roles:** USER (wallet, modules) and ADMIN (catalog).
4. **Product tour:** one screenshot per module: Optimizer, Comparison, CPP, Bonus Tracker, Annual Fee, Admin.
5. **Architecture:** the Mermaid diagram from `README.md` (export it as an image).
6. **Data and security:** product IDs only (no PAN or CVV), server-side authorization, IDOR tests, CHECK constraints, gitleaks and npm audit.
7. **Claude Code workflow:** `CLAUDE.md` with `@imports`, skills v1 → v2, hooks, sub-agents, MCP, worktrees.
8. **Testing:** RED → GREEN → REFACTOR examples, unit, integration and E2E counts, and the coverage % from CI.
9. **CI/CD:** the 8 stages, with a screenshot of one all-green run.
10. **Pair process:** sprints, standups, C.L.E.A.R. reviews and AI disclosure, with real counts.
11. **Lessons learned:** HUMAN, from each partner's own reflection.
12. **Links:** repo, production, video, blog.

## 3. Student information and personal homepage checklist (HUMAN, each partner)

- [ ] Full name and NEU email as Canvas expects them
- [ ] Personal homepage / portfolio URL, if the form asks: it is public, loads in a signed-out browser, and links to the project
- [ ] Profile photo or headshot, if requested (each partner's own choice)
- [ ] LinkedIn / GitHub profile URLs, if requested
- [ ] Each partner's 500-word reflection, written individually (#30)

## 4. Before submitting the form

- [ ] Production URL loads signed out (home, `/signin`, `/privacy`, `/terms`), and sign-in works for both roles
- [ ] Repository is public and the README renders, including the Mermaid diagram, on GitHub
- [ ] The thumbnail URL opens as an image in a signed-out browser
- [ ] The video and blog links open in a signed-out browser
- [ ] One CI run on `main` shows all stages green (link recorded in `EVIDENCE_INDEX.md`)
- [ ] No secrets in the repo, video or slides

## 5. Submission (HUMAN)

- [ ] Submit the showcase Google Form. Screenshot the confirmation page and save it under `docs/project3/showcase/`.
- [ ] Submit on Canvas (repo URL, production URL, video, blog, reflections as required)

## 6. After submission

- [ ] The project appears on the class showcase page with the correct name, thumbnail and links
- [ ] Every link on the class page works signed out
- [ ] If anything is wrong, resubmit or contact the instructor before the deadline

## 7. Rubric-to-evidence mapping

The live mapping is [`RUBRIC_TRACKER.md`](RUBRIC_TRACKER.md), with each row's evidence in [`EVIDENCE_INDEX.md`](EVIDENCE_INDEX.md). Before submitting, check that every row is VERIFIED or explicitly marked REQUIRES HUMAN ACTION, with no stale "pending" text. The final status of each row is recorded at submission time, not in advance.
