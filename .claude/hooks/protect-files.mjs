#!/usr/bin/env node
// PreToolUse hook (#12), matcher: Read|Edit|Write|MultiEdit|NotebookEdit
// Blocks (exit 2 + stderr reason):
//   - any access to .env / .env.* (except .env.example)
//   - direct edits to package-lock.json (use npm install --save-exact instead)
//   - edits to HW4 evidence: docs/hw4/evidence/** and docs/hw4/**/session-logs/**
import path from "node:path";
import { block, isSecretEnvName, projectDir, readHookInput } from "./lib.mjs";

const EDIT_TOOLS = new Set(["Edit", "Write", "MultiEdit", "NotebookEdit"]);

const input = await readHookInput();
const toolName = input.tool_name ?? "";
const toolInput = input.tool_input ?? {};
const target = toolInput.file_path ?? toolInput.notebook_path ?? toolInput.path;

if (typeof target !== "string" || target === "") process.exit(0);

const root = projectDir(input);
const absolute = path.resolve(root, target);
const rel = path.relative(root, absolute).split(path.sep).join("/");
const insideProject = rel !== "" && !rel.startsWith("../") && !path.isAbsolute(rel);
const base = path.basename(absolute);

if (isSecretEnvName(base)) {
  block(
    `Blocked by .claude/hooks/protect-files.mjs: ${toolName} on "${base}" is not allowed. ` +
      "Secrets live only in .env files, which Claude must never read or write. " +
      "Use .env.example (placeholders only) to document variable names.",
  );
}

if (EDIT_TOOLS.has(toolName)) {
  if (base === "package-lock.json") {
    block(
      "Blocked by .claude/hooks/protect-files.mjs: do not edit package-lock.json directly. " +
        "Change dependencies with `npm install --save-exact <pkg>@<version>` so the lockfile stays consistent.",
    );
  }
  if (
    insideProject &&
    (rel.startsWith("docs/hw4/evidence/") || /^docs\/hw4\/(.+\/)?session-logs\//.test(rel))
  ) {
    block(
      `Blocked by .claude/hooks/protect-files.mjs: "${rel}" is HW4 evidence and must stay byte-identical. ` +
        "Never edit, backfill or regenerate evidence or session logs.",
    );
  }
}

process.exit(0);
