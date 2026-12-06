#!/usr/bin/env node
// PostToolUse hook (#12), matcher: Edit|Write|MultiEdit
// For .ts/.tsx/.js/.mjs/.json/.css files inside the project:
//   prettier --write <file>, then (JS/TS only) eslint --fix <file>.
// Remaining ESLint problems (or a Prettier parse error) are reported back to
// Claude with exit 2 so they get fixed. Uses the project's local binaries
// with the same Node that runs this hook: no npx download, no network.
import { spawnSync } from "node:child_process";
import { existsSync } from "node:fs";
import path from "node:path";
import { projectDir, readHookInput, stripAnsi } from "./lib.mjs";

const FORMAT_EXT = new Set([".ts", ".tsx", ".js", ".mjs", ".json", ".css"]);
const LINT_EXT = new Set([".ts", ".tsx", ".js", ".mjs"]);
const SKIP_DIRS = ["node_modules/", ".next/", "coverage/", ".git/"];

const input = await readHookInput();
const target = input.tool_input?.file_path;
if (typeof target !== "string" || target === "") process.exit(0);

const root = projectDir(input);
const absolute = path.resolve(root, target);
const rel = path.relative(root, absolute).split(path.sep).join("/");
const ext = path.extname(absolute).toLowerCase();

if (rel === "" || rel.startsWith("../") || path.isAbsolute(rel)) process.exit(0);
if (!FORMAT_EXT.has(ext) || SKIP_DIRS.some((dir) => rel.startsWith(dir))) process.exit(0);
if (!existsSync(absolute)) process.exit(0);

function run(binRelPath, args) {
  const bin = path.join(root, binRelPath);
  if (!existsSync(bin)) return { skipped: true, status: 0, output: "" };
  const result = spawnSync(process.execPath, [bin, ...args], {
    cwd: root,
    encoding: "utf8",
    timeout: 50_000,
  });
  const output = stripAnsi(`${result.stdout ?? ""}${result.stderr ?? ""}`).trim();
  return { skipped: false, status: result.status ?? 1, output };
}

const problems = [];

// .prettierignore is honoured, so docs/** and *.md are never touched.
const prettier = run("node_modules/prettier/bin/prettier.cjs", [
  "--write",
  "--log-level",
  "warn",
  rel,
]);
if (prettier.status !== 0) problems.push(`Prettier failed on ${rel}:\n${prettier.output}`);

if (LINT_EXT.has(ext)) {
  const eslint = run("node_modules/eslint/bin/eslint.js", [
    "--fix",
    "--max-warnings=0",
    "--no-warn-ignored",
    rel,
  ]);
  if (eslint.status !== 0)
    problems.push(`ESLint problems remain in ${rel} after --fix:\n${eslint.output}`);
}

if (problems.length > 0) {
  process.stderr.write(
    `format-lint hook:\n${problems.join("\n\n")}\nFix these before continuing.\n`,
  );
  process.exit(2);
}

process.exit(0);
