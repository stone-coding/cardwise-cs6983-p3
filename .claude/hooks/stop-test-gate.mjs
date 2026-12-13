#!/usr/bin/env node
// Stop hook (#12): run `npm test --silent` before Claude finishes.
// - Tests fail and stop_hook_active is not true -> exit 2 with a failure
//   summary, so Claude keeps working and fixes the tests.
// - stop_hook_active is true (Claude is already continuing because of this
//   hook) -> never block again. This prevents an infinite loop.
// Never commits, stages or modifies files.
import { spawnSync } from "node:child_process";
import { existsSync } from "node:fs";
import path from "node:path";
import { projectDir, readHookInput, stripAnsi } from "./lib.mjs";

const input = await readHookInput();
if (input.stop_hook_active === true) process.exit(0);

const root = projectDir(input);
if (!existsSync(path.join(root, "package.json"))) process.exit(0);

// Prefer the npm that ships with the Node running this hook (nvm-safe), and
// put that Node first on PATH so npm's `#!/usr/bin/env node` resolves to it.
const nodeDir = path.dirname(process.execPath);
const bundledNpm = path.join(nodeDir, "npm");
// On Windows the extensionless `npm` next to node is a POSIX shell script
// (spawn -> ENOENT), and npm.cmd only runs through a shell since Node
// 18.20.2 / 20.12.2 (spawn -> EINVAL). Use the bare name through cmd.exe:
// nodeDir is first on PATH, so it still resolves to the bundled npm. A full
// path would break on "C:\Program Files", because shell: true doesn't quote it.
const isWindows = process.platform === "win32";
const npm = isWindows ? "npm" : existsSync(bundledNpm) ? bundledNpm : "npm";

const result = spawnSync(npm, ["test", "--silent"], {
  cwd: root,
  shell: isWindows,
  encoding: "utf8",
  timeout: 170_000,
  env: { ...process.env, PATH: `${nodeDir}${path.delimiter}${process.env.PATH ?? ""}`, CI: "1" },
});

if (result.status === 0) process.exit(0);

const output = stripAnsi(
  `${result.stdout ?? ""}${result.stderr ?? ""}${result.error ? `\n${result.error.message}` : ""}`,
);
const lines = output.split("\n").filter((line) => line.trim() !== "");
const failing = lines.filter((line) => /FAIL|✗|×|AssertionError|Error:/.test(line)).slice(0, 20);
const tail = lines.slice(-15);

process.stderr.write(
  [
    "Stop blocked by .claude/hooks/stop-test-gate.mjs: `npm test` is failing.",
    "Fix the failing tests (or the code under test) before finishing. Do not delete or skip tests.",
    "",
    "Failures:",
    ...(failing.length > 0 ? failing : ["(no FAIL lines captured)"]),
    "",
    "Summary:",
    ...tail,
  ].join("\n") + "\n",
);
process.exit(2);
