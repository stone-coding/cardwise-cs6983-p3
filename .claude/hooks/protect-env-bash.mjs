#!/usr/bin/env node
// PreToolUse hook (#12), matcher: Bash
// Blocks shell commands that reference a .env / .env.* file (cat, less, grep,
// source, cp, ...). .env.example is allowed. Exit 2 + stderr reason.
import { block, readHookInput } from "./lib.mjs";

const input = await readHookInput();
const command = input.tool_input?.command;
if (typeof command !== "string") process.exit(0);

// A path token whose last segment is .env or .env.<suffix>, e.g. `.env`, `./.env.local`,
// `"app/.env.production"`, `<.env`. Word chars before the dot (e.g. `foo.env`) do not match.
const ENV_FILE = /(?:^|[\s'"`=<>|;&(/])\.env(\.[\w.-]+)?(?=$|[\s'"`|;&)<>])/g;

for (const match of command.matchAll(ENV_FILE)) {
  const suffix = match[1] ?? "";
  if (suffix === ".example") continue;
  block(
    `Blocked by .claude/hooks/protect-env-bash.mjs: the command references ".env${suffix}". ` +
      "Claude must never read, print, source or copy .env files. Ask the user to check the value instead, " +
      "or use .env.example for variable names.",
  );
}

process.exit(0);
