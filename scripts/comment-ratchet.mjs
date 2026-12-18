#!/usr/bin/env node
/**
  Comment ratchet gate: fail when narrating comments grow in scripts/ and test/

  Protected (never counted):
  - the first block comment at the top of a file, before any code;
  - a standalone line or block comment whose end line sits directly above a
    declaration (function, class, const/let/var, export) with no blank line
    between the comment end and the declaration start.

  Counted (ratcheted): every other standalone comment line. A block comment
  counts every line it spans, blank lines inside it included. Trailing
  comments on code lines are ignored.

  Counts are parsed with a real parser (espree, @typescript-eslint/parser for
  TS), same lazy loading pattern as scripts/fix-comments.mjs. Declaration
  lines come from walking the AST, never from regexes over raw text.

  Per-directory totals live in scripts/comment-baseline.json. The ratchet
  fails when a scanned directory total exceeds its baseline.

  Usage: node scripts/comment-ratchet.mjs [--check] [--write-baseline] [files...]
    (no args)        print per-directory totals vs baseline, OK or FAIL
    --check          exit 1 if any scanned directory total is above baseline
    --write-baseline rewrite the baseline JSON from current counts
    [files...]       scan explicit files instead of scripts/ and test/
*/

import fs from "node:fs";
import path from "node:path";
import * as espree from "espree";

// Lazily load the TypeScript parser, same pattern as scripts/fix-comments.mjs.
let tsParser = null;

try {
  const mod = await import("@typescript-eslint/parser");
  tsParser = mod.parse ? mod : mod.default;
} catch {
  /*
    TS files will fail to parse if the parser is missing.
    Optional: install @typescript-eslint/parser to enable TS/TSX.
  */
}

const root = path.resolve(import.meta.dirname, "..");
const baselineFile = path.join(root, "scripts", "comment-baseline.json");
const SCAN_DIRS = ["scripts", "test"];
const SKIP_DIRS = new Set(["node_modules"]);
const FILE_RE = /\.[cm]?[jt]sx?$/;
const BASELINE_VERSION = 1;

// AST node types whose loc.start.line begins a declaration.
const DECL_TYPES = new Set([
  "FunctionDeclaration",
  "ClassDeclaration",
  "VariableDeclaration",
  "ExportNamedDeclaration",
  "ExportDefaultDeclaration",
]);

// Node keys that never hold child nodes we care about.
const SKIP_KEYS = new Set(["loc", "range", "comments", "tokens", "parent"]);

// Collect the line numbers where declarations start by walking the AST.
function collectDeclLines(node, out) {
  if (!node || typeof node !== "object") return;

  if (Array.isArray(node)) {
    for (const item of node) collectDeclLines(item, out);

    return;
  }

  if (typeof node.type !== "string") return;

  if (DECL_TYPES.has(node.type)) out.add(node.loc.start.line);

  for (const key of Object.keys(node)) {
    if (SKIP_KEYS.has(key)) continue;
    collectDeclLines(node[key], out);
  }
}

// Parse a file's text into comments, tokens and declaration start lines.
function analyze(file, text) {
  const opts = { comment: true, tokens: true, range: true, loc: true };
  let ast;

  if (/\.[cm]?tsx?$/.test(file)) {
    if (!tsParser) {
      throw new Error("@typescript-eslint/parser is not installed");
    }

    ast = tsParser.parse(text, { ...opts, jsx: file.endsWith("x") });
  } else {
    const base = {
      ...opts,
      ecmaVersion: "latest",
      ecmaFeatures: { jsx: true },
    };

    const sourceType = file.endsWith(".cjs") ? "commonjs" : "module";

    try {
      ast = espree.parse(text, { ...base, sourceType });
    } catch (err) {
      if (sourceType !== "commonjs") throw err;
      // A .js file may hold ESM or plain script syntax; retry as script.
      ast = espree.parse(text, { ...base, sourceType: "script" });
    }
  }

  const declLines = new Set();
  collectDeclLines(ast, declLines);

  return {
    comments: ast.comments ?? [],
    tokens: ast.tokens ?? [],
    declLines,
  };
}

// Count ratcheted comment lines in one file's text.
function countInText(file, text) {
  const { comments, tokens, declLines } = analyze(file, text);
  const lines = text.split(/\r?\n/);
  let counted = 0;
  let seenBlock = false;

  comments.forEach((c, idx) => {
    // A shebang is tooling, never narrating prose.
    if (c.type === "Hashbang") return;

    const startLine = c.loc.start.line;
    const endLine = c.loc.end.line;
    const before = lines[startLine - 1].slice(0, c.loc.start.column);
    const after = lines[endLine - 1].slice(c.loc.end.column);
    const standalone = !/\S/.test(before) && !/\S/.test(after);

    // Trailing comments on code lines are not counted at all.
    if (!standalone) return;

    // First block comment at the top of the file, before any code.
    const isTopBlock = c.type === "Block" && !seenBlock;

    if (isTopBlock) {
      seenBlock = true;

      const commentBefore = comments
        .slice(0, idx)
        .every((x) => x.type === "Hashbang");

      const codeBefore = tokens.length > 0 && tokens[0].range[0] < c.range[0];

      if (commentBefore && !codeBefore) return;
    }

    // Directly above a declaration, no blank line between end and declaration.
    if (declLines.has(endLine + 1)) return;

    counted += c.type === "Block" ? endLine - startLine + 1 : 1;
  });

  return counted;
}

// Recursively list code files under a directory, skipping node_modules.
function listFiles(dir, out) {
  if (!fs.existsSync(dir)) return;

  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);

    if (entry.isDirectory()) {
      if (!SKIP_DIRS.has(entry.name)) listFiles(full, out);
    } else if (FILE_RE.test(entry.name)) {
      out.push(full);
    }
  }
}

// Directory key for an explicit file path; files outside the repo group
// under "other" and are reported but never ratchet-checked.
function keyForFile(file) {
  const rel = path.relative(root, path.resolve(file)).split(path.sep);

  if (rel.length < 2 || rel[0] === "..") return "other";

  return rel[0];
}

// Load the baseline JSON, or null if it is missing or unreadable.
function readBaseline() {
  try {
    const data = JSON.parse(fs.readFileSync(baselineFile, "utf8"));

    return data && typeof data.dirs === "object" ? data : null;
  } catch {
    return null;
  }
}

function main() {
  const args = process.argv.slice(2);
  const check = args.includes("--check");
  const write = args.includes("--write-baseline");
  const explicit = args.filter((a) => !a.startsWith("--"));

  const totals = {};
  let parseError = false;

  if (explicit.length > 0) {
    for (const file of explicit) {
      const key = keyForFile(file);

      try {
        const text = fs.readFileSync(file, "utf8");
        totals[key] = (totals[key] ?? 0) + countInText(file, text);
      } catch (err) {
        console.error(`error: ${file}: ${err.message}`);
        parseError = true;
      }
    }
  } else {
    for (const dir of SCAN_DIRS) {
      const abs = path.join(root, dir);
      const files = [];
      listFiles(abs, files);
      let dirTotal = 0;

      for (const file of files) {
        try {
          const text = fs.readFileSync(file, "utf8");
          dirTotal += countInText(file, text);
        } catch (err) {
          console.error(`error: ${path.relative(root, file)}: ${err.message}`);
          parseError = true;
        }
      }

      totals[dir] = dirTotal;
    }
  }

  if (parseError) process.exit(2);

  if (write) {
    const data = { version: BASELINE_VERSION, dirs: {} };

    for (const dir of SCAN_DIRS) data.dirs[dir] = totals[dir] ?? 0;
    fs.writeFileSync(baselineFile, JSON.stringify(data, null, 2) + "\n");
    console.log(`baseline written: ${path.relative(root, baselineFile)}`);
    console.log(JSON.stringify(data.dirs));

    return;
  }

  const baseline = readBaseline();
  const baseDirs = baseline?.dirs ?? {};
  let failed = false;

  for (const dir of Object.keys(totals)) {
    const current = totals[dir];
    const limit = dir === "other" ? current : (baseDirs[dir] ?? 0);
    const over = current > limit;

    if (over) failed = true;
    const status = over ? "FAIL" : "OK";
    console.log(`${dir}: ${current} counted, baseline ${limit} -> ${status}`);
  }

  if (!baseline) {
    console.log("baseline missing: run --write-baseline");

    if (check) process.exit(1);
  }

  if (check && failed) process.exit(1);
}

main();
