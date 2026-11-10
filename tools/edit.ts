import { z } from "zod";
import fs from "node:fs";
import path from "node:path";

const args = {
  filePath: z
    .string()
    .describe("Absolute or relative path to the file to modify"),
  oldString: z.string().optional().describe("Text to replace (standard mode)"),
  newString: z.string().optional().describe("Replacement text (standard mode)"),
  replaceAll: z
    .boolean()
    .optional()
    .describe("Replace all occurrences (default false)"),
  oldFile: z
    .string()
    .optional()
    .describe(
      "Path to a file whose contents are the old text (escape-proof mode)"
    ),
  newFile: z
    .string()
    .optional()
    .describe(
      "Path to a file whose contents are the new text (escape-proof mode)"
    ),
};

function resolve(p, dir) {
  return path.isAbsolute(p) ? p : path.resolve(dir || process.cwd(), p);
}

function readText(p) {
  return fs.readFileSync(p, "utf8");
}

function unescape(s) {
  return s
    .replace(/\\n/g, "\n")
    .replace(/\\t/g, "\t")
    .replace(/\\r/g, "\r")
    .replace(/\\"/g, '"')
    .replace(/\\'/g, "'")
    .replace(/\\\\/g, "\\");
}

function countOccurrences(haystack, needle) {
  if (needle === "") return 0;
  let n = 0;
  let i = 0;
  while ((i = haystack.indexOf(needle, i)) !== -1) {
    n++;
    i += needle.length;
  }
  return n;
}

function lineTrimmedMatch(content, needle) {
  const cLines = content.split(/\r?\n/);
  const nLines = needle.split(/\r?\n/);
  if (nLines.length === 0 || nLines.length > cLines.length) return null;
  outer: for (let i = 0; i <= cLines.length - nLines.length; i++) {
    for (let j = 0; j < nLines.length; j++) {
      if (cLines[i + j].trim() !== nLines[j].trim()) continue outer;
    }
    const slice = cLines.slice(i, i + nLines.length).join("\n");
    const idx = content.indexOf(slice);
    if (idx === -1) return null;
    return { index: idx, matched: slice };
  }
  return null;
}

function whitespaceNormalized(content, needle) {
  const norm = (s) =>
    s
      .replace(/[ \t]+/g, " ")
      .replace(/\n{3,}/g, "\n\n")
      .trim();
  return norm(content).includes(norm(needle));
}

function closestWindow(content, needle) {
  const cLines = content.split(/\r?\n/);
  const nLines = needle.split(/\r?\n/);
  if (nLines.length === 0 || nLines.length > cLines.length) return null;
  let best = { score: 0, start: 0 };
  for (let i = 0; i <= cLines.length - nLines.length; i++) {
    let score = 0;
    for (let j = 0; j < nLines.length; j++) {
      if (cLines[i + j].trim() === nLines[j].trim()) score++;
    }
    if (score > best.score) best = { score, start: i };
  }
  if (best.score < Math.ceil(nLines.length / 2)) return null;
  const windowLines = cLines.slice(best.start, best.start + nLines.length);
  let firstDiff = -1;
  for (let j = 0; j < nLines.length; j++) {
    if (windowLines[j].trim() !== nLines[j].trim()) {
      firstDiff = j;
      break;
    }
  }
  const snippet = (s) => (s.length > 120 ? s.slice(0, 117) + "..." : s);
  if (firstDiff === -1) {
    return (
      "Closest match: lines " +
      (best.start + 1) +
      "-" +
      (best.start + nLines.length) +
      " (" +
      best.score +
      "/" +
      nLines.length +
      " lines already match). All lines match after trimming - likely whitespace/indentation drift."
    );
  }
  return (
    "Closest match: lines " +
    (best.start + 1) +
    "-" +
    (best.start + nLines.length) +
    " (" +
    best.score +
    "/" +
    nLines.length +
    " lines already match). First difference at line " +
    (best.start + firstDiff + 1) +
    ": file has `" +
    snippet(windowLines[firstDiff]) +
    "` but your block has `" +
    snippet(nLines[firstDiff]) +
    "`."
  );
}

function nearMissDiagnosis(content, needle) {
  const dedoubled = needle.replace(/\\\\/g, "\\");
  if (dedoubled !== needle && content.includes(dedoubled)) {
    return "Your block over-escapes backslashes (e.g. \\\\ where the file has \\). Re-send the same edit with single backslashes. Alternatively, write the old/new text to temp files with the `write` tool and pass them via oldFile/newFile.";
  }
  const w = closestWindow(content, needle);
  if (w) return w;
  return "No close match found. Re-read the file and copy the exact text (including whitespace and line endings) into oldString. If escaping is the blocker, write the old/new text to temp files and pass them via oldFile/newFile.";
}

async function execute(args, context) {
  const dir =
    (context && (context.directory || context.worktree)) || process.cwd();
  const filePath = resolve(args.filePath, dir);

  let oldText = args.oldString || "";
  let newText = args.newString || "";
  if (args.oldFile) oldText = readText(resolve(args.oldFile, dir));
  if (args.newFile) newText = readText(resolve(args.newFile, dir));

  if (args.oldString === undefined && args.oldFile === undefined) {
    throw new Error("oldString or oldFile is required");
  }
  if (oldText === newText) {
    throw new Error("oldString and newString must be different");
  }

  const raw = fs.readFileSync(filePath);
  const bom =
    raw.length >= 3 && raw[0] === 0xef && raw[1] === 0xbb && raw[2] === 0xbf;
  let content = raw.toString("utf8");
  if (bom) content = content.slice(1);
  const hasCRLF = content.includes("\r\n");

  if (hasCRLF) {
    if (oldText.indexOf("\r\n") === -1 && oldText.indexOf("\n") !== -1)
      oldText = oldText.replace(/\n/g, "\r\n");
    if (newText.indexOf("\r\n") === -1 && newText.indexOf("\n") !== -1)
      newText = newText.replace(/\n/g, "\r\n");
  }

  const replaceAll = args.replaceAll === true;

  let strategy = "";
  let next = "";
  let matchNeedle = oldText;

  if (content.indexOf(oldText) !== -1) {
    strategy = "literal";
    next = replaceAll
      ? content.split(oldText).join(newText)
      : content.replace(oldText, newText);
  } else {
    const oldU = unescape(oldText);
    const newU = unescape(newText);
    if (oldU !== oldText && content.indexOf(oldU) !== -1) {
      strategy = "escape-normalized";
      matchNeedle = oldU;
      next = replaceAll
        ? content.split(oldU).join(newU)
        : content.replace(oldU, newU);
    } else {
      const lm = lineTrimmedMatch(content, oldText);
      if (lm && lm.index !== -1) {
        strategy = "line-trimmed";
        matchNeedle = lm.matched;
        next =
          content.slice(0, lm.index) +
          newText +
          content.slice(lm.index + lm.matched.length);
      }
    }
  }

  if (strategy === "") {
    throw new Error(
      "Could not find oldString in " +
        filePath +
        ".\n" +
        nearMissDiagnosis(content, oldText)
    );
  }

  const replaced = replaceAll ? countOccurrences(content, matchNeedle) : 1;

  const tmp = filePath + ".edit-tmp-" + process.pid;
  const out = (bom ? "\uFEFF" : "") + next;
  fs.writeFileSync(tmp, out, "utf8");
  fs.renameSync(tmp, filePath);

  const suffix = strategy === "literal" ? "" : " [strategy: " + strategy + "]";
  return {
    output:
      "Edited " +
      filePath +
      " (" +
      replaced +
      " replacement" +
      (replaced === 1 ? "" : "s") +
      ")" +
      suffix,
  };
}

export default {
  description:
    "Modify an existing file using string replacement. Tries a literal match first, " +
    "then escape-normalized (applied to both old and new) and line-trimmed fallbacks, " +
    "and reports a near-miss diagnosis on failure (over-escaped backslashes, " +
    "whitespace/indentation drift, closest matching lines). Supports an " +
    "escape-proof mode via oldFile/newFile: write the old/new text to temp files " +
    "with `write`, then pass their paths. Prefer rewriting whole files under " +
    "~100 lines with `write`.",
  args,
  async execute(a, context) {
    return execute(a, context || {});
  },
};
