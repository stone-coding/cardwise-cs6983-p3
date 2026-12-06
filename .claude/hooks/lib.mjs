// Shared helpers for CardWise Claude Code hooks (#12).
// No dependencies, no network. Node built-ins only.
import path from "node:path";

/** Read the hook's JSON payload from stdin. Returns {} on empty/invalid input. */
export async function readHookInput() {
  const chunks = [];
  for await (const chunk of process.stdin) chunks.push(chunk);
  const raw = Buffer.concat(chunks).toString("utf8").trim();
  if (!raw) return {};
  try {
    return JSON.parse(raw);
  } catch {
    return {};
  }
}

/** Project root: $CLAUDE_PROJECT_DIR, else the session cwd, else process cwd. */
export function projectDir(input) {
  return path.resolve(process.env.CLAUDE_PROJECT_DIR || input.cwd || process.cwd());
}

/** Block the tool call / stop: message goes to stderr, exit code 2 feeds it back to Claude. */
export function block(message) {
  process.stderr.write(`${message}\n`);
  process.exit(2);
}

/** True for `.env` and `.env.<anything>` except the tracked placeholder `.env.example`. */
export function isSecretEnvName(basename) {
  if (basename === ".env.example") return false;
  return basename === ".env" || basename.startsWith(".env.");
}

/** Strip ANSI colour codes from tool output. */
export function stripAnsi(text) {
  return text.replace(/\x1b\[[0-9;]*m/g, "");
}
