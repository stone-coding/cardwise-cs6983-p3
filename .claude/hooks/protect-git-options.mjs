#!/usr/bin/env node
// PreToolUse hook (#9), matcher: Bash
// Blocks git options that write files or run programs, because the project
// settings.json allows Bash(git show:*) / Bash(git log:*) with no prompt and a
// prefix pattern cannot reject options that come later in the command:
//   --output (and abbreviations), --ext-diff, --textconv anywhere after `git`
//   (up to `--`); -c / --config-env only before the subcommand, so
//   `git switch -c` still works.
// The command is tokenized like a shell: a quoted argument (e.g. a commit
// message) is one word, but $(...), backticks, `sh -c '<cmd>'` and `eval` are
// checked as commands of their own. Exit 2 + stderr reason.
import { block, readHookInput } from "./lib.mjs";

const input = await readHookInput();
const command = input.tool_input?.command;
if (typeof command !== "string") process.exit(0);

// Global git options whose value can be the next argument (`git -C dir status`).
const GLOBAL_WITH_VALUE = new Set([
  "-C",
  "--git-dir",
  "--work-tree",
  "--namespace",
  "--super-prefix",
]);
const SHELLS = new Set(["sh", "bash", "zsh", "dash", "ksh", "sh.exe", "bash.exe"]);
const SEPARATORS = ";&|\n()";

function basename(token) {
  return token.split(/[\\/]/).pop().toLowerCase();
}

/** Index of the `)` that closes a `$(` whose content starts at `start`. */
function closingParen(src, start) {
  let depth = 1;
  for (let k = start; k < src.length; k++) {
    if (src[k] === "(") depth++;
    if (src[k] === ")" && --depth === 0) return k;
  }
  return src.length;
}

/**
 * Split a command line into simple commands (arrays of words), shell style.
 * Command substitutions are parsed recursively and appended to `out`.
 */
function parse(src, out = []) {
  let words = [];
  let word = null;
  const append = (text) => (word = (word ?? "") + text);
  const endWord = () => {
    if (word !== null) words.push(word);
    word = null;
  };
  const endCommand = () => {
    endWord();
    if (words.length) out.push(words);
    words = [];
  };
  // Parses $(...) or `...` at i; returns the index after it.
  const substitution = (i) => {
    if (src[i] === "`") {
      let j = src.indexOf("`", i + 1);
      if (j === -1) j = src.length;
      parse(src.slice(i + 1, j), out);
      return j + 1;
    }
    const end = closingParen(src, i + 2);
    parse(src.slice(i + 2, end), out);
    return end + 1;
  };

  let i = 0;
  while (i < src.length) {
    const c = src[i];
    if (c === "'") {
      let j = src.indexOf("'", i + 1);
      if (j === -1) j = src.length;
      append(src.slice(i + 1, j));
      i = j + 1;
    } else if (c === '"') {
      let text = "";
      i++;
      while (i < src.length && src[i] !== '"') {
        if (src[i] === "\\" && i + 1 < src.length) {
          text += src[i + 1];
          i += 2;
        } else if (src[i] === "`" || src.startsWith("$(", i)) {
          i = substitution(i);
          text += "$SUBST";
        } else {
          text += src[i++];
        }
      }
      append(text);
      i++;
    } else if (c === "\\" && i + 1 < src.length) {
      append(src[i + 1]);
      i += 2;
    } else if (c === "`" || src.startsWith("$(", i)) {
      i = substitution(i);
      append("$SUBST");
    } else if (SEPARATORS.includes(c)) {
      endCommand();
      i++;
    } else if (/\s/.test(c)) {
      endWord();
      i++;
    } else {
      append(c);
      i++;
    }
  }
  endCommand();
  return out;
}

/** Add the commands hidden in `sh -c '<cmd>'` and `eval <words>`. */
function expandNested(commands) {
  const all = [];
  const queue = [...commands];
  while (queue.length) {
    const words = queue.shift();
    all.push(words);
    for (let k = 0; k < words.length; k++) {
      const base = basename(words[k]);
      if (SHELLS.has(base) && /^-\w*c$/.test(words[k + 1] ?? "") && words[k + 2] !== undefined) {
        queue.push(...parse(words[k + 2]));
      } else if (base === "eval") {
        queue.push(...parse(words.slice(k + 1).join(" ")));
      }
    }
  }
  return all;
}

/** git accepts unique prefixes of long options, so match from a minimum length up. */
function isPrefixOf(full, minLength, name) {
  return name.length >= minLength && full.startsWith(name);
}

/** The dangerous option this word uses, or null. */
function dangerousOption(word) {
  const name = word.split("=")[0];
  if (isPrefixOf("--output", "--outp".length, name)) return name;
  if (isPrefixOf("--ext-diff", "--ext".length, name)) return name;
  if (isPrefixOf("--textconv", "--textc".length, name)) return name;
  return null;
}

/** Check the arguments after a `git` word; returns the offending option or null. */
function checkGitArgs(args) {
  let inGlobal = true;
  for (let i = 0; i < args.length; i++) {
    const word = args[i];
    if (word === "--") return null; // the rest are pathspecs
    if (inGlobal) {
      if (word.startsWith("-c")) return "-c";
      if (word.split("=")[0] === "--config-env") return "--config-env";
      if (GLOBAL_WITH_VALUE.has(word)) {
        i++;
        continue;
      }
      if (!word.startsWith("-")) inGlobal = false;
    }
    const bad = dangerousOption(word);
    if (bad) return bad;
  }
  return null;
}

for (const words of expandNested(parse(command))) {
  const gitIndex = words.findIndex((word) => ["git", "git.exe"].includes(basename(word)));
  if (gitIndex === -1) continue;
  const bad = checkGitArgs(words.slice(gitIndex + 1));
  if (bad) {
    block(
      `Blocked by .claude/hooks/protect-git-options.mjs: the git command uses "${bad}". ` +
        "--output writes a file, --ext-diff/--textconv run external programs, and a global -c/--config-env " +
        "can set config that runs programs. Run the command without that option, or ask the user to run it.",
    );
  }
}

process.exit(0);
