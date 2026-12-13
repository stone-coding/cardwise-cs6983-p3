The security-reviewer sub-agent is now reviewing the branch diff against `origin/main`. It's reading the tracker actions, repository, validator, page and client component, plus the guards, schema and migration they depend on. I'll send you its numbered findings when it finishes. It can't edit files.

The security-reviewer found no High or Critical issues and approved the branch from a security standpoint. It reviewed the tracker source files, plus the guards, schema and migration they depend on. It is read-only, so it ran no tests or `npm audit`, and I didn't edit any files.

## Findings

1. **Medium (A03)**, `src/lib/tracker/repository.ts:84-88`: the 20-tracker limit can be exceeded under concurrent requests. The `count` and the `create` are separate statements with no transaction. A burst of parallel creates can all pass the count check. The impact is only extra rows for that user. **Fix:** wrap the count and create in `db.$transaction` at Serializable isolation, or take a per-user advisory lock with a tagged-template `$queryRaw`.

2. **Low (A03)**, `src/lib/tracker/repository.ts:109-111` and `src/app/tracker/actions.ts:68-70`: the upper bound on money values is enforced only in application code. The DB CHECK constraints cover `> 0` and `>= 0` but have no maximum. The values still fit the `Int` column. **Fix (optional):** add `CHECK (... <= 100000000)` in a new migration.

3. **Low (A03)**, `src/lib/tracker/tracker.ts:92` and `prisma/schema.prisma:123`: the 60-character label limit exists only in the validator. The column is unbounded, and control or bidi characters are not rejected. React escapes the label, so this is not XSS, but bidi characters could spoof how it displays. **Fix (optional):** reject control and bidi characters, and add `CHECK (char_length("label") <= 60)`.

4. **Low (A03)**, `src/app/tracker/actions.ts:53-55` and `src/lib/tracker/repository.ts:77`: the card id is checked by a DB lookup, not an in-code allowlist. That is acceptable and Prisma parameterizes it. It doesn't check whether a card is retired. **Fix:** none needed now. Filter on an "active" flag if the catalog gains one.

5. **Low (A01 test gap)**, `src/app/tracker/actions.test.ts:49-81` and `src/app/tracker/page.test.ts`: anonymous denial is tested for all three actions and the page. Cross-user IDOR denial is tested only at repository level, in `tracker-repository.int.test.ts:118-168`. It isn't tested through the action, and there's no cross-user test for the page. The code scopes by `userId` correctly in both layers. **Fix:** add an integration test that calls the action with a second user's session, or note the split in the evidence doc.

6. **Low (A04)**, `src/app/tracker/tracker-manager.tsx:167`: the label is free text, so a user could type a card number into it. There is no PAN or CVV field. **Fix (optional):** add hint text such as "Don't enter card numbers".

7. **Info (A09/A05)**, `src/app/tracker/actions.ts:54-56, 72, 84` and `repository.ts:117`: the repository calls have no try/catch. A concurrent delete makes `findFirstOrThrow` throw after `updateMany` succeeds, so the user sees the generic `error.tsx` page, not `NOT_FOUND`. No internal error text leaks. **Fix (optional):** use `findFirst` and map null to `NOT_FOUND`, or return directly from the `updateMany` result.

8. **Info (A01)**, `src/app/tracker/page.tsx:9`: `/tracker` relies only on `requireUser("/tracker")`, as `CLAUDE.md` intends. The reviewer did not open `src/proxy.ts`, so it did not confirm the matcher.

## What passed

- **A01:** all three actions call `authorizeRequest("USER")` before any data access, and the page calls `requireUser`. The user id comes only from the session. Every repository read and write filters by `{ id, userId }`, so a foreign tracker id returns `NOT_FOUND`.
- **A03:** amounts use the strict `parseAmount` regex and then `toCents` or `toNonNegativeCents`. The deadline is checked as a real calendar date, and file uploads are rejected. There is no raw SQL, and the DB has CHECK constraints for positive target and non-negative spent.
- **A04:** no PAN, CVV, bank or SSN fields exist.
- **XSS:** there is no `dangerouslySetInnerHTML`. The label is rendered through React escaping. The progress bar width is a server-computed integer from 0 to 100.
- **Secrets:** a grep of the evidence files found no secrets.

## Not verified by the reviewer

- It did not run `npm audit`, the integration tests, or CI.
- It did not read `src/proxy.ts`, `package.json`, the workflows, or `tracker.test.ts`.

Only finding 1 seems worth fixing before the PR. The rest are optional hardening. `CLAUDE.md` requires the findings to be triaged in the feature's evidence doc.
