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
// Shell syntax the hook can't predict ($'...', $"...", brace groups {a,b}) is
// blocked in git arguments, and the hook fails closed: bad input or any error
// blocks the command instead of letting it run.
import { block, readHookInput } from "./lib.mjs";

const HOOK = ".claude/hooks/protect-git-options.mjs";
// Marks a word that uses shell syntax the hook can't check: \0<reason>\0.
const UNSAFE = /\u0000([^\u0000]*)\u0000/;
const UNSAFE_ALL = /\u0000[^\u0000]*\u0000/g;
// Brace expansion needs an unquoted `{`, a comma and `}` (HEAD@{1} is not one).
const BRACE_GROUP = /\{[^{}]*,[^{}]*\}/;
// Deeper $(...) nesting than this is treated as an attack, not a command.
const MAX_DEPTH = 20;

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
function parse(src, out = [], depth = 0) {
  if (depth > MAX_DEPTH) throw new Error("command substitutions are nested too deeply");
  let words = [];
  let word = null;
  let bare = ""; // the unquoted characters of the current word
  const append = (text) => (word = (word ?? "") + text);
  const markUnsafe = (reason) => append(`\u0000${reason}\u0000`);
  const endWord = () => {
    if (word !== null) {
      if (BRACE_GROUP.test(bare)) markUnsafe("{a,b}");
      words.push(word);
    }
    word = null;
    bare = "";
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
      parse(src.slice(i + 1, j), out, depth + 1);
      return j + 1;
    }
    const end = closingParen(src, i + 2);
    parse(src.slice(i + 2, end), out, depth + 1);
    return end + 1;
  };

  let i = 0;
  while (i < src.length) {
    const c = src[i];
    if (c === "\\" && src[i + 1] === "\n") {
      // Line continuation: bash removes both characters.
      i += 2;
    } else if (c === "$" && (src[i + 1] === "'" || src[i + 1] === '"')) {
      // ANSI-C ($'...') or locale ($"...") quoting: the result can't be predicted.
      markUnsafe(src[i + 1] === "'" ? "$'...'" : '$"..."');
      i++;
    } else if (c === "'") {
      let j = src.indexOf("'", i + 1);
      if (j === -1) j = src.length;
      append(src.slice(i + 1, j));
      i = j + 1;
    } else if (c === '"') {
      let text = "";
      i++;
      while (i < src.length && src[i] !== '"') {
        if (src[i] === "\\" && src[i + 1] === "\n") {
          i += 2; // line continuation, removed inside double quotes too
        } else if (src[i] === "\\" && i + 1 < src.length) {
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
      bare += c;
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
  // git diff matches --no-index exactly, so --no-indent-heuristic stays allowed.
  if (name === "--no-index") return name;
  return null;
}

/** Check the arguments after a `git` word; returns the offending option or null. */
function checkGitArgs(args) {
  let inGlobal = true;
  for (let i = 0; i < args.length; i++) {
    const word = args[i];
    if (word === "--") return null; // the rest are pathspecs
    const unsafe = word.match(UNSAFE);
    if (unsafe) return unsafe[1];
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

/** The first dangerous option or construct in any git command in `command`, or null. */
function findDangerous(command) {
  for (const words of expandNested(parse(command))) {
    const gitIndex = words.findIndex((word) =>
      ["git", "git.exe"].includes(basename(word.replace(UNSAFE_ALL, ""))),
    );
    if (gitIndex === -1) continue;
    const bad = checkGitArgs(words.slice(gitIndex + 1));
    if (bad) return bad;
  }
  return null;
}

let bad = null;
try {
  const input = await readHookInput();
  const command = input.tool_input?.command;
  // lib.mjs turns empty or invalid JSON into {}; treat that as bad input too.
  if (input.tool_name !== "Bash" || typeof command !== "string") {
    block(
      `Blocked by ${HOOK}: could not read a Bash command from the hook input, so the call is blocked to be safe.`,
    );
  }
  bad = findDangerous(command);
} catch (error) {
  block(
    `Blocked by ${HOOK}: the hook could not check this command (${error?.message ?? error}), so it is blocked to be safe.`,
  );
}

if (bad) {
  block(
    `Blocked by ${HOOK}: the git command uses "${bad}". ` +
      "--output writes a file, --ext-diff/--textconv run external programs, a global -c/--config-env " +
      "can set config that runs programs, and --no-index diffs any file on disk. $'...', $\"...\" and {a,b} " +
      "are blocked because the hook can't tell what bash turns them into. " +
      "Run the command without that option, or ask the user to run it.",
  );
}

process.exit(0);
