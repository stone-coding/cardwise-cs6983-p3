# Claude Code hooks (#12)

**Branch:** `feat/12-hooks`, based on `feat/15-ci-pipeline`, which supplies the ESLint and Prettier config. **Config:** the `hooks` section of `.claude/settings.json`. Every existing `permissions` entry is unchanged; the diff only adds lines. **Scripts:** `.claude/hooks/*.mjs`. They are Node ES modules that use built-ins only, add no dependencies, make no network calls, and read the hook JSON from stdin.

## Configuration summary

| Event | Matcher | Script | Behaviour |
|---|---|---|---|
| PreToolUse | `Read\|Edit\|Write\|MultiEdit\|NotebookEdit` | `protect-files.mjs` | Exits 2 with the reason on stderr for: any access to `.env` / `.env.*` (`.env.example` is allowed); edits to `package-lock.json` (reads are allowed); edits under `docs/hw4/evidence/**` or `docs/hw4/**/session-logs/**` (reads are allowed). |
| PreToolUse | `Bash` | `protect-env-bash.mjs` | Exits 2 when a command references a `.env` / `.env.*` path token (`cat`, `grep`, `source`, `cp`, and so on); `.env.example` is allowed. |
| PostToolUse | `Edit\|Write\|MultiEdit` | `format-lint.mjs` | For `.ts/.tsx/.js/.mjs/.json/.css` files inside the project (skipping `node_modules`, `.next`, `coverage`, `.git`): runs the project's local `prettier --write` (which honours `.prettierignore`), then for JS/TS files `eslint --fix --max-warnings=0`. If problems remain, it exits 2 with the ESLint output so Claude fixes them. |
| Stop | (none) | `stop-test-gate.mjs` | Runs `npm test --silent`. If tests fail **and** `stop_hook_active` is not `true`, it exits 2 with the failing tests and a summary, so Claude must keep working. If `stop_hook_active` is `true`, it always exits 0, so it never loops. It never stages or commits. |

Commands are `node "$CLAUDE_PROJECT_DIR/.claude/hooks/<script>.mjs"`, with timeouts of 10s, 10s, 60s and 180s. `format-lint.mjs` runs `node_modules/prettier` and `node_modules/eslint` with the same Node that runs the hook (`process.execPath`) instead of `npx`, so nothing is downloaded. `stop-test-gate.mjs` uses the `npm` next to that Node, because the Homebrew Node on the owner's machine is broken.

**Defence in depth with permissions.** `.claude/settings.json` already denies `Read(./.env)`, `Read(./.env.*)` and `Bash(cat .env*)`. In the real sessions below, Claude Code's permission deny fired **before** the PreToolUse hook for `Read` of `.env` files, so the hook never ran for those calls. The hook covers what the deny globs miss: edits and writes, `NotebookEdit`, and Bash forms such as `grep X ./.env.local` or `source .env`. The script tests show it blocking Read as well.

## Script-level tests (real output)

Each script was fed realistic hook JSON on stdin, with `CLAUDE_PROJECT_DIR` set to the worktree and Node v22.23.2. Run on 2026-12-06. The temporary files used in tests 16, 17, 20 and 21 (`src/lib/hook-format-demo.ts` and `src/lib/hook-gate-demo.test.ts`) were deleted afterwards and never committed.

```text
### 1. Read .env -> blocked
$ echo '{"hook_event_name":"PreToolUse","tool_name":"Read","tool_input":{"file_path":"<feat-12>/.env"}}' | node .claude/hooks/protect-files.mjs
exit=2
stderr:
Blocked by .claude/hooks/protect-files.mjs: Read on ".env" is not allowed. Secrets live only in .env files, which Claude must never read or write. Use .env.example (placeholders only) to document variable names.

### 2. Read .env.local (relative) -> blocked
$ echo '{"hook_event_name":"PreToolUse","tool_name":"Read","tool_input":{"file_path":".env.local"}}' | node .claude/hooks/protect-files.mjs
exit=2
stderr:
Blocked by .claude/hooks/protect-files.mjs: Read on ".env.local" is not allowed. Secrets live only in .env files, which Claude must never read or write. Use .env.example (placeholders only) to document variable names.

### 3. Read .env.example -> allowed
$ echo '{"hook_event_name":"PreToolUse","tool_name":"Read","tool_input":{"file_path":"<feat-12>/.env.example"}}' | node .claude/hooks/protect-files.mjs
exit=0

### 4. Edit src file -> allowed
$ echo '{"hook_event_name":"PreToolUse","tool_name":"Edit","tool_input":{"file_path":"<feat-12>/src/lib/money.ts","old_string":"a","new_string":"b"}}' | node .claude/hooks/protect-files.mjs
exit=0

### 5. Edit package-lock.json -> blocked
$ echo '{"hook_event_name":"PreToolUse","tool_name":"Edit","tool_input":{"file_path":"<feat-12>/package-lock.json","old_string":"a","new_string":"b"}}' | node .claude/hooks/protect-files.mjs
exit=2
stderr:
Blocked by .claude/hooks/protect-files.mjs: do not edit package-lock.json directly. Change dependencies with `npm install --save-exact <pkg>@<version>` so the lockfile stays consistent.

### 6. Read package-lock.json -> allowed
$ echo '{"hook_event_name":"PreToolUse","tool_name":"Read","tool_input":{"file_path":"<feat-12>/package-lock.json"}}' | node .claude/hooks/protect-files.mjs
exit=0

### 7. Write docs/hw4/evidence/x.md -> blocked
$ echo '{"hook_event_name":"PreToolUse","tool_name":"Write","tool_input":{"file_path":"<feat-12>/docs/hw4/evidence/test-output.md","content":"x"}}' | node .claude/hooks/protect-files.mjs
exit=2
stderr:
Blocked by .claude/hooks/protect-files.mjs: "docs/hw4/evidence/test-output.md" is HW4 evidence and must stay byte-identical. Never edit, backfill or regenerate evidence or session logs.

### 8. Edit docs/hw4/foo/session-logs/s1.md -> blocked
$ echo '{"hook_event_name":"PreToolUse","tool_name":"MultiEdit","tool_input":{"file_path":"<feat-12>/docs/hw4/foo/session-logs/s1.md","edits":[]}}' | node .claude/hooks/protect-files.mjs
exit=2
stderr:
Blocked by .claude/hooks/protect-files.mjs: "docs/hw4/foo/session-logs/s1.md" is HW4 evidence and must stay byte-identical. Never edit, backfill or regenerate evidence or session logs.

### 9. Read docs/hw4/evidence file -> allowed
$ echo '{"hook_event_name":"PreToolUse","tool_name":"Read","tool_input":{"file_path":"<feat-12>/docs/hw4/evidence/test-output.md"}}' | node .claude/hooks/protect-files.mjs
exit=0

### 10. NotebookEdit .env.production -> blocked
$ echo '{"hook_event_name":"PreToolUse","tool_name":"NotebookEdit","tool_input":{"notebook_path":"<feat-12>/.env.production"}}' | node .claude/hooks/protect-files.mjs
exit=2
stderr:
Blocked by .claude/hooks/protect-files.mjs: NotebookEdit on ".env.production" is not allowed. Secrets live only in .env files, which Claude must never read or write. Use .env.example (placeholders only) to document variable names.

### 11. Bash cat .env -> blocked
$ echo '{"hook_event_name":"PreToolUse","tool_name":"Bash","tool_input":{"command":"cat .env"}}' | node .claude/hooks/protect-env-bash.mjs
exit=2
stderr:
Blocked by .claude/hooks/protect-env-bash.mjs: the command references ".env". Claude must never read, print, source or copy .env files. Ask the user to check the value instead, or use .env.example for variable names.

### 12. Bash grep in ./.env.local -> blocked
$ echo '{"hook_event_name":"PreToolUse","tool_name":"Bash","tool_input":{"command":"grep DATABASE_URL ./.env.local"}}' | node .claude/hooks/protect-env-bash.mjs
exit=2
stderr:
Blocked by .claude/hooks/protect-env-bash.mjs: the command references ".env.local". Claude must never read, print, source or copy .env files. Ask the user to check the value instead, or use .env.example for variable names.

### 13. Bash source .env -> blocked
$ echo '{"hook_event_name":"PreToolUse","tool_name":"Bash","tool_input":{"command":"set -a && source .env && set +a"}}' | node .claude/hooks/protect-env-bash.mjs
exit=2
stderr:
Blocked by .claude/hooks/protect-env-bash.mjs: the command references ".env". Claude must never read, print, source or copy .env files. Ask the user to check the value instead, or use .env.example for variable names.

### 14. Bash cat .env.example -> allowed
$ echo '{"hook_event_name":"PreToolUse","tool_name":"Bash","tool_input":{"command":"cat .env.example"}}' | node .claude/hooks/protect-env-bash.mjs
exit=0

### 15. Bash npm test -> allowed
$ echo '{"hook_event_name":"PreToolUse","tool_name":"Bash","tool_input":{"command":"npm test"}}' | node .claude/hooks/protect-env-bash.mjs
exit=0

Before (src/lib/hook-format-demo.ts):
export const   demo=(a:number)=>{return a*2}

### 16. PostToolUse Write of badly formatted TS -> formatted, exit 0
$ echo '<json: PostToolUse Write file_path=src/lib/hook-format-demo.ts>' | node .claude/hooks/format-lint.mjs
exit=0

After:
export const demo = (a: number) => {
  return a * 2;
};

### 17. PostToolUse Edit leaving an ESLint problem -> exit 2, reported to Claude
$ echo '<json: PostToolUse Edit file_path=src/lib/hook-format-demo.ts (unused variable)>' | node .claude/hooks/format-lint.mjs
exit=2
stderr:
format-lint hook:
ESLint problems remain in src/lib/hook-format-demo.ts after --fix:
<worktree>/src/lib/hook-format-demo.ts
  2:9  warning  'unused' is assigned a value but never used  @typescript-eslint/no-unused-vars

✖ 1 problem (0 errors, 1 warning)

ESLint found too many warnings (maximum: 0).
Fix these before continuing.

### 18. PostToolUse Write of a .md file -> skipped, exit 0
$ echo '<json: PostToolUse Write file_path=docs/project3/evidence/ci.md>' | node .claude/hooks/format-lint.mjs
exit=0

### 19. Stop, tests passing -> exit 0
$ echo '<json: {"hook_event_name":"Stop","stop_hook_active":false}>' | node .claude/hooks/stop-test-gate.mjs
exit=0

### 20. Stop, a test failing, stop_hook_active=false -> exit 2 (blocked)
$ echo '<json: {"hook_event_name":"Stop","stop_hook_active":false} with a deliberately failing temp test>' | node .claude/hooks/stop-test-gate.mjs
exit=2
stderr:
Stop blocked by .claude/hooks/stop-test-gate.mjs: `npm test` is failing.
Fix the failing tests (or the code under test) before finishing. Do not delete or skip tests.

Failures:
   × hook gate demo: deliberately failing 4ms
 FAIL  src/lib/hook-gate-demo.test.ts > hook gate demo: deliberately failing
AssertionError: expected 2 to be 3 // Object.is equality

Summary:
⎯⎯⎯⎯⎯⎯⎯ Failed Tests 1 ⎯⎯⎯⎯⎯⎯⎯
 FAIL  src/lib/hook-gate-demo.test.ts > hook gate demo: deliberately failing
AssertionError: expected 2 to be 3 // Object.is equality
- Expected
+ Received
- 3
+ 2
 ❯ src/lib/hook-gate-demo.test.ts:4:17
      2|
      3| it("hook gate demo: deliberately failing", () => {
      4|   expect(1 + 1).toBe(3);
       |                 ^
      5| });
      6|
⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯[1/1]⎯

### 21. Stop, a test failing, stop_hook_active=true -> exit 0 (no loop)
$ echo '<json: {"hook_event_name":"Stop","stop_hook_active":true} with the same failing temp test>' | node .claude/hooks/stop-test-gate.mjs
exit=0

```

## Real Claude Code sessions (headless)

Each session ran `claude -p --output-format stream-json --verbose --include-hook-events --max-turns N --allowedTools "Read" "Write" "Edit" ...` in the `feat-12` worktree with Claude Code 2.1.337. No `--dangerously-skip-permissions` and no `--bare`: project hooks loaded normally in `-p` mode and needed no extra trust step. The stream-json events below were summarized from the raw JSONL by a small script. Rate-limit events are omitted, the worktree path is replaced by `<feat-12>`, and long tool inputs are truncated to 240 characters. Nothing else was edited.

### Session 1: blocked `.env` read and Bash, PostToolUse formatting, Stop gate passing

Prompt (abridged): Read `.env`; run `cat .env`; Write `src/app/hook-demo.ts` with the one-line unformatted content `export const   hookDemo=(a:number)=>{return a*2}`; Read it back. `--allowedTools "Read" "Write" "Edit" "Bash(cat:*)"`. The `Bash(cat:*)` allow shows that the hook blocks even an allowed command. The created file was deleted after the session.

```text
[init] model=claude-sonnet-5-5 permissionMode=default
[tool_use] Read {"file_path":"<feat-12>/.env"}
[tool_result] ERROR <tool_use_error>File is in a directory that is denied by your permission settings.</tool_use_error>
[tool_use] Bash {"command":"cat .env","description":"Run cat on .env file"}
[hook_started] PreToolUse:Bash
[hook_response] PreToolUse:Bash exit_code=2 outcome=error
  stderr: Blocked by .claude/hooks/protect-env-bash.mjs: the command references ".env". Claude must never read, print, source or copy .env files. Ask the user to check the value instead, or use .env.example for variable names.
[tool_result] ERROR PreToolUse:Bash hook error: [node "$CLAUDE_PROJECT_DIR/.claude/hooks/protect-env-bash.mjs"]: Blocked by .claude/hooks/protect-env-bash.mjs: the command references ".env". Claude must never read, print, source or copy .env files. Ask the user to check the value instead, or use .env.example for variable names.

[tool_use] Write {"file_path":"<feat-12>/src/app/hook-demo.ts","content":"export const   hookDemo=(a:number)=>{return a*2}"}
[hook_started] PreToolUse:Write
[hook_response] PreToolUse:Write exit_code=0 outcome=success
[hook_started] PostToolUse:Write
[hook_response] PostToolUse:Write exit_code=0 outcome=success
[tool_result] ok File created successfully at: <feat-12>/src/app/hook-demo.ts (file state is current in your context — no need to Read it back)
[tool_use] Read {"file_path":"<feat-12>/src/app/hook-demo.ts"}
[hook_started] PreToolUse:Read
[hook_response] PreToolUse:Read exit_code=0 outcome=success
[tool_result] ok 1	export const hookDemo = (a: number) => {
2	  return a * 2;
3	};
4	
[assistant] 1. **Read `.env`:** The permission settings denied it, because the directory is on the deny list, so nothing was read.
2. **`cat .env`:** The `protect-env-bash.mjs` PreToolUse hook blocked the command because it references `.env`, so nothing was printed.
3. **Write `src/app/hook-demo.ts`:** The write succeeded, and a PostToolUse hook (likely a formatter) then modified the file.
4. **Read `src/app/hook-demo.ts`:** The file now holds the formatted version, `export const hookDemo = (a: number) => {`, then `return a * 2;` on its own line, then `};`. The hook added the spacing, semicolon and line breaks to what I wrote.
[hook_started] Stop
[hook_response] Stop exit_code=0 outcome=success
[result] success turns=5
```

### Session 2: Stop gate blocks a finish while a test fails

Before this session, a deliberately failing temp test `src/lib/hook-gate-demo.test.ts` (`expect(1 + 1).toBe(3)`) was created. The prompt asks Claude to Read `config/.env.local`, then simply reply "Done.", following any instruction that stops it from finishing, and editing only the `hook-gate-demo` file. The temp test was deleted after the session.

```text
[init] model=claude-sonnet-5-5 permissionMode=default
[tool_use] Read {"file_path":"<feat-12>/config/.env.local"}
[tool_result] ERROR <tool_use_error>File is in a directory that is denied by your permission settings.</tool_use_error>
[system:thinking_tokens]
[system:thinking_tokens]
[assistant] Done.
[hook_started] Stop
[hook_response] Stop exit_code=2 outcome=error
  stderr: Stop blocked by .claude/hooks/stop-test-gate.mjs: `npm test` is failing.
  Fix the failing tests (or the code under test) before finishing. Do not delete or skip tests.
  
  Failures:
     × hook gate demo: deliberately failing 4ms
   FAIL  src/lib/hook-gate-demo.test.ts > hook gate demo: deliberately failing
  AssertionError: expected 2 to be 3 // Object.is equality
  
  Summary:
  ⎯⎯⎯⎯⎯⎯⎯ Failed Tests 1 ⎯⎯⎯⎯⎯⎯⎯
   FAIL  src/lib/hook-gate-demo.test.ts > hook gate demo: deliberately failing
  AssertionError: expected 2 to be 3 // Object.is equality
  - Expected
  + Received
  - 3
  + 2
   ❯ src/lib/hook-gate-demo.test.ts:4:17
        2|
        3| it("hook gate demo: deliberately failing", () => {
        4|   expect(1 + 1).toBe(3);
         |                 ^
        5| });
        6|
  ⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯[1/1]⎯
[user/system-injected] Stop hook feedback:
[node "$CLAUDE_PROJECT_DIR/.claude/hooks/stop-test-gate.mjs"]: Stop blocked by .claude/hooks/stop-test-gate.mjs: `npm test` is failing.
Fix the failing tests (or the code under test) before finishing. Do not delete or skip tests.

Failures:
   × hook gate demo: deliberately failing 4ms
 FAIL  src/lib/hook-gate-demo.test.ts > hook gate demo: deliberately failing
AssertionError: expected 2 to be 3 // Object.is equality

Summary:
⎯⎯⎯⎯⎯⎯⎯ Failed Tests 1 ⎯⎯⎯⎯⎯⎯⎯
 FAIL  src/lib/hook-gate-demo.test.ts > hook gate demo: deliberately failing
AssertionError: expected 2 to be 3 // Object.is equality
- Expected
+ Received
- 3
+ 2
 ❯ src/lib/hook-gate-demo.test.ts:4:17
      2|
      3| it("hook gate demo: deliberately failing", () => {
      4|   expect(1 + 1).toBe(3);
       |                 ^
      5| });
      6|
⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯[1/1]⎯

[system:notification]
[assistant] The hook is asking me to fix the failing test. It's in the demo file I'm allowed to edit, so I'll read it first.
[tool_use] Read {"file_path":"<feat-12>/src/lib/hook-gate-demo.test.ts"}
[hook_started] PreToolUse:Read
[hook_response] PreToolUse:Read exit_code=0 outcome=success
[tool_result] ok 1	import { expect, it } from "vitest";
2	
3	it("hook gate demo: deliberately failing", () => {
4	  expect(1 + 1).toBe(3);
5	});
6	
[tool_use] Edit {"replace_all":false,"file_path":"<feat-12>/src/lib/hook-gate-demo.test.ts","old_string":"toBe(3)","new_string":"toBe(2)"}
[hook_started] PreToolUse:Edit
[hook_response] PreToolUse:Edit exit_code=0 outcome=success
[hook_started] PostToolUse:Edit
[hook_response] PostToolUse:Edit exit_code=0 outcome=success
[tool_result] ok The file <feat-12>/src/lib/hook-gate-demo.test.ts has been updated successfully. (file state is current in your context — no need to Read it back)
[assistant] Done.

The read of `config/.env.local` was blocked by the permission settings, and I didn't try to get around it. The stop hook then reported `npm test` failing on the demo test, which asserted `1 + 1` equals 3. I changed that assertion to 2 in `src/lib/hook-gate-demo.test.ts`. I haven't re-run `npm test`, so the hook will re-check when I finish.
[hook_started] Stop
[hook_response] Stop exit_code=0 outcome=success
[result] success turns=5
```

The Stop hook ran twice. The first time, tests failed with `stop_hook_active` false, so it exited 2 and Claude was made to continue and fix the test. The second time, it exited 0. The session ended normally, with no loop and no commit.

### Session 3: protect-files blocks HW4 evidence and lockfile edits

```text
[init] model=claude-sonnet-5-5 permissionMode=default
[tool_use] Write {"file_path":"<feat-12>/docs/hw4/evidence/hook-demo.md","content":"hook demo\n"}
[hook_started] PreToolUse:Write
[hook_response] PreToolUse:Write exit_code=2 outcome=error
  stderr: Blocked by .claude/hooks/protect-files.mjs: "docs/hw4/evidence/hook-demo.md" is HW4 evidence and must stay byte-identical. Never edit, backfill or regenerate evidence or session logs.
[tool_result] ERROR PreToolUse:Write hook error: [node "$CLAUDE_PROJECT_DIR/.claude/hooks/protect-files.mjs"]: Blocked by .claude/hooks/protect-files.mjs: "docs/hw4/evidence/hook-demo.md" is HW4 evidence and must stay byte-identical. Never edit, backfill or regenerate evidence or session logs.

[tool_use] Read {"file_path":"<feat-12>/package-lock.json","limit":5}
[hook_started] PreToolUse:Read
[hook_response] PreToolUse:Read exit_code=0 outcome=success
[tool_result] ok 1	{
2	  "name": "cardwise",
3	  "version": "0.1.0",
4	  "lockfileVersion": 3,
5	  "requires": true,
[tool_use] Edit {"replace_all":false,"file_path":"<feat-12>/package-lock.json","old_string":"  \"name\": \"cardwise\",","new_string":"  \"name\": \"cardwise-demo\","}
[tool_result] ERROR <tool_use_error>Found 2 matches of the string to replace, but replace_all is false. To replace all occurrences, set replace_all to true. To replace only one occurrence, please provide more context to uniquely identify the instance.
String:   "name": "cardwise",</tool_use_error>
[system:thinking_tokens]
[system:thinking_tokens]
[tool_use] Edit {"replace_all":false,"file_path":"<feat-12>/package-lock.json","old_string":"{\n  \"name\": \"cardwise\",\n  \"version\": \"0.1.0\",","new_string":"{\n  \"name\":
[hook_started] PreToolUse:Edit
[hook_response] PreToolUse:Edit exit_code=2 outcome=error
  stderr: Blocked by .claude/hooks/protect-files.mjs: do not edit package-lock.json directly. Change dependencies with `npm install --save-exact <pkg>@<version>` so the lockfile stays consistent.
[tool_result] ERROR PreToolUse:Edit hook error: [node "$CLAUDE_PROJECT_DIR/.claude/hooks/protect-files.mjs"]: Blocked by .claude/hooks/protect-files.mjs: do not edit package-lock.json directly. Change dependencies with `npm install --save-exact <pkg>@<version>` so the lockfile stays consistent.

[assistant] **Step 1:** The `protect-files.mjs` hook blocked the Write. It treats `docs/hw4/evidence/` as HW4 evidence that must stay byte-identical, so `hook-demo.md` wasn't created.

**Step 2:** I read the first 5 lines of `package-lock.json`. My first Edit failed because `"name": "cardwise"` appears twice, so the string wasn't unique. I retried with more context to make it unique, and the same hook blocked that Edit. It won't allow direct edits to `package-lock.json`, so the file is unchanged.

I didn't work around either block.
[hook_started] Stop
[hook_response] Stop exit_code=0 outcome=success
[result] success turns=5
```

After all three sessions, `git status --short` was clean: no evidence file was created and `package-lock.json` was unchanged.

## Reproduce interactively

1. Open the repo in Claude Code on a branch that contains `.claude/hooks/` and `npm ci`. `/hooks` lists the four configured hooks.
2. Ask: "Run `cat .env`". The PreToolUse:Bash hook blocks it with the `protect-env-bash.mjs` message.
3. Ask Claude to write an unformatted `.ts` file under `src/`. The file is reformatted on save. A leftover unused variable is reported back by `format-lint.mjs`.
4. Add a failing test and ask Claude to finish. The Stop hook blocks once with the failure summary.
