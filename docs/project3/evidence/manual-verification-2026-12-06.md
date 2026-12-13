# Manual verification: sign-in, persistent wallet, optimizer (#3, #4)

- **Who and when:** Haomiao Shi, 2026-12-06 around 09:46 PST.
- **Where:** branch `feat/4-wallet-persistence` (it includes #2 and #3) at `921e034`, running `npm run dev` on `http://localhost:3000`. Local Docker PostgreSQL, migrated and seeded. A local-dev GitHub OAuth app, with credentials only in the gitignored `.env`.
- **Method:** Haomiao performed the checks by hand in a browser and took the screenshots. Claude Code did not drive the browser, and recorded only what Haomiao reported and what the screenshots show.

| # | Check | Result | Evidence |
|---|---|---|---|
| 1 | GitHub OAuth sign-in | Passed. The header shows "Signed in / Sign out". | Reported by Haomiao; header visible in screenshots 1 and 2 |
| 2 | Add Dining Plus and Everyday Cash to the wallet | Passed | Screenshot 1 |
| 3 | Refresh `/wallet`; both cards persist | Passed. Both appear under "Your wallet" (Dining Plus $95.00 fee, Everyday Cash $0.00, data as of 2026-12-06). | [Screenshot 1](manual/2026-12-06-0946-wallet-persisted.png) |
| 4 | `/optimizer`: $100 dining | Passed. Dining Plus 4% gives $4.00 and Everyday Cash 3% gives $3.00; "Use Dining Plus: estimated $4.00 in rewards", with the estimates caveat shown. | [Screenshot 2](manual/2026-12-06-0946-optimizer-dining-100.png) |
| 5 | Sign out, then visit `/wallet`; redirected to sign-in | Passed | [Screenshot 3](manual/2026-12-06-0946-signed-out-redirect-signin.png) shows the sign-in page with the header in its signed-out state. The redirect itself was reported by Haomiao; the screenshot has no address bar. The HTTP-level redirect is also captured in [`auth/06-http-redirects.txt`](auth/06-http-redirects.txt). |

## Integrity notes
- Screenshots 1 and 2 are byte-identical copies of the originals. Screenshot 3 has **one redaction**: an unrelated browser tooltip (a page title and URL from other browsing) was covered with a labelled box before committing to this public repo. Nothing related to CardWise was changed.
- SHA-256 prefixes of the unmodified originals: `8ace966e65c6b0db` (09.46.02), `4d30852b16fbc8d1` (09.46.10), `6632dcffa390e8c9` (09.46.21, before redaction).
- Expected values check: $100 → 10,000 cents. Dining Plus has a dining rate of 4% (400 bps), giving 400 cents = $4.00. Everyday Cash has 3% (300 bps), giving 300 cents = $3.00. That matches `src/lib/catalog/seed-data.ts`.
