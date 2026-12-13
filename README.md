# CardWise — CS6983 Project 3 Starter Pack

**Purpose:** Planning documents and assignment tracking for one shared repository supporting HW4, HW5, and Project 3.

## IMPORTANT: assignment-source status
The three files in `docs/assignments/` are **working checklists user-supplied complete from the assignment details discussed in chat**, **NOT verbatim Canvas assignment descriptions**. Before relying on them, replace or supplement them with the complete original Canvas text, rubrics, and any screenshots/attachments. Do not represent these reconstructions as the official assignment instructions.

## Quick start
1. Create a private/public GitHub repository according to course rules (e.g. `cardwise`).
2. Copy this pack into the repository.
3. Replace the three assignment working descriptions and rubrics with exact Canvas descriptions; retain the descriptions and rubrics separately if helpful.
4. Confirm partner assignment and project approval with the professor; `Teammate TBD` is not approval for solo work.
5. Open Claude Code in the repository and paste `prompts/01_MASTER_PLAN.md`.
6. Review its rubric matrix and plan before allowing implementation.
7. Use `prompts/02_HW4_EXECUTION.md` for HW4; preserve authentic logs and red/green/refactor Git history.

## Deadlines (as previously shown; verify in Canvas)
- HW4: 2026-11-26 02:59 (course/Canvas time zone)
- HW5: 2026-12-07 02:59
- Project 3: 2026-12-16 02:59

No application code or fabricated evidence is included. The goal is to prevent scope creep and support a genuine, auditable workflow.

## Environment variables
Names only. Values live in `.env` (gitignored) for local development and in Vercel → Settings → Environment Variables for Preview and Production. Never commit values.

| Name | Used for | Local | Vercel Preview | Vercel Production |
|---|---|---|---|---|
| `DATABASE_URL` | Pooled Postgres URL used by the app at runtime | Docker Postgres | Neon preview branch (integration) | Neon `main` (integration) |
| `DATABASE_URL_UNPOOLED` | Direct URL for the Prisma CLI (`migrate deploy`, seed) | optional | Neon (integration) | Neon (integration) |
| `TEST_DATABASE_URL` | Integration tests (local `*_test` DB only) | optional | — | — |
| `AUTH_SECRET` | Auth.js session and state encryption | own value | **same value as Production** | shared with Preview |
| `AUTH_GITHUB_ID`, `AUTH_GITHUB_SECRET` | GitHub OAuth | local OAuth app | deployed OAuth app | deployed OAuth app |
| `AUTH_GOOGLE_ID`, `AUTH_GOOGLE_SECRET` | Google OAuth (one Web client; redirect URIs for localhost and production) | same client | same client (through the redirect proxy) | same client |
| `AUTH_REDIRECT_PROXY_URL` | Lets preview URLs sign in through the production callback | — | `https://cardwise-cs6983-p3.vercel.app/api/auth` | same |

Deploys run `npm run vercel-build` (`prisma migrate deploy && prisma db seed && next build`). Details: [`docs/project3/evidence/deployment.md`](docs/project3/evidence/deployment.md).
