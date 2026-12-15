// Black-box tests for the PreToolUse Bash hook protect-git-options.mjs (#9).
// Each case feeds hook JSON on stdin, as Claude Code does, and checks the exit code:
// 2 = blocked (reason on stderr), 0 = allowed.
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";

const HOOK = fileURLToPath(new URL("./protect-git-options.mjs", import.meta.url));

function runHook(stdin) {
  const result = spawnSync(process.execPath, [HOOK], { input: stdin, encoding: "utf8" });
  return { code: result.status, stderr: result.stderr };
}

function runBash(command) {
  return runHook(
    JSON.stringify({ hook_event_name: "PreToolUse", tool_name: "Bash", tool_input: { command } }),
  );
}

describe("protect-git-options hook: blocks", () => {
  it.each([
    ["git show --stat HEAD --output=x.txt", "--output"],
    ["git log -1 --output x.txt", "--output"],
    ["git show --outp=x.txt", "--outp"],
    ["git show --outpu=x.txt HEAD", "--outpu"],
    ["git show --ext-diff HEAD", "--ext-diff"],
    ["git diff --ext HEAD", "--ext"],
    ["git log -p --textconv", "--textconv"],
    ["git show --textc HEAD", "--textc"],
    ["git -c core.pager=x log", "-c"],
    ["git -C . -c a=b show", "-c"],
    ["git --git-dir=.git -c a=b show", "-c"],
    ["git --config-env=core.pager=X show", "--config-env"],
    ["git --config-env core.pager=X show", "--config-env"],
    ["git status && git show --output=f", "--output"],
    ["git status; git log --output=f", "--output"],
    ['sh -c "git show --output=f"', "--output"],
    ["git.exe show --output=f", "--output"],
    ["/usr/bin/git show --output=f", "--output"],
    ["env git show --ext-diff", "--ext-diff"],
    ["echo $(git log --output=f)", "--output"],
    ["bash -c 'git show --output=f'", "--output"],
    ['git commit -m "$(git log --output=f)"', "--output"],
    ["echo `git show --ext-diff`", "--ext-diff"],
    ['eval "git show --output=f"', "--output"],
    // Shell syntax that bash rewrites before git sees it (security review of 5b76182..e18e56a).
    ["git show HEAD $'--output=x'", "$'...'"],
    ['git show HEAD $"--output=x"', '$"..."'],
    ["git show HEAD {--output=x,HEAD}", "{a,b}"],
    ["git show HEAD {'--output=x',HEAD}", "{a,b}"],
    ["git show --out\\\nput=x HEAD", "--output"],
    ['git show "--out\\\nput=x" HEAD', "--output"],
    ["git diff --no-index a b", "--no-index"],
  ])("%s", (command, option) => {
    const { code, stderr } = runBash(command);
    expect(code).toBe(2);
    expect(stderr).toContain("protect-git-options.mjs");
    expect(stderr).toContain(`"${option}"`);
  });

  it("blocks deeply nested command substitutions", () => {
    const { code, stderr } = runBash(`git show ${"$(".repeat(50)}`);
    expect(code).toBe(2);
    expect(stderr).toContain("protect-git-options.mjs");
  });
});

describe("protect-git-options hook: fails closed on bad input", () => {
  it.each([
    ["empty stdin", ""],
    ["invalid JSON", "{not json"],
    ["an empty object", "{}"],
    [
      "a Bash payload with no command",
      JSON.stringify({ hook_event_name: "PreToolUse", tool_name: "Bash", tool_input: {} }),
    ],
    [
      "a Bash payload with a non-string command",
      JSON.stringify({
        hook_event_name: "PreToolUse",
        tool_name: "Bash",
        tool_input: { command: 1 },
      }),
    ],
  ])("blocks %s", (_label, stdin) => {
    const { code, stderr } = runHook(stdin);
    expect(code).toBe(2);
    expect(stderr).toContain("protect-git-options.mjs");
  });
});

describe("protect-git-options hook: allows", () => {
  it.each([
    "git show --stat abc123",
    "git log --oneline -5",
    "git diff --no-ext-diff",
    "git diff --no-textconv",
    "git diff --text",
    "git switch -c feat/1-x",
    "git diff -c HEAD~1",
    "git grep -c foo",
    "git -C some/dir status",
    "npm run x -- --output=y",
    "echo --output=y",
    "npx vitest run -t output",
    "echo hi",
    // Option text inside a quoted argument is data, not an option.
    'git commit -m "feat: block git show --output=x and git -c"',
    "git commit -m 'mentions --ext-diff and --textconv'",
    // After `--`, arguments are pathspecs, not options.
    "git grep -n -- --output src",
    // Braces without a comma are reflog/stash syntax, not brace expansion.
    "git show HEAD@{1}",
    "git stash show stash@{0}",
    // Inside double quotes, $' and {a,b} are plain text.
    'git commit -m "costs $\'5 and {a,b}"',
    // --no-index is matched exactly, so this diff option still works.
    "git diff --no-indent-heuristic",
  ])("%s", (command) => {
    expect(runBash(command).code).toBe(0);
  });
});
