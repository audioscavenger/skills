#!/usr/bin/env node
/* arch-lint.js - Architectural lint checks for the repo */

const fs = require("fs");
const path = require("path");

const ROOT = path.resolve(__dirname, "..");

const SRC_DIRS = ["skills", "scripts", "test", "."].map((d) =>
  path.join(ROOT, d)
);

// Config: allowed entry points that may read process.env
const ALLOWED_PROCESS_ENV_FILES = [
  "helper.sh", // bash script, not JS
];

// Files to check
function getJsFiles() {
  const files = [];

  for (const dir of SRC_DIRS) {
    if (!fs.existsSync(dir)) continue;
    walk(dir, files);
  }

  return [...new Set(files)]; // Dedupe: "test" and "." overlap, so walk(".") re-descends into test/, and each file would be linted twice without this.
}

// Dedupe: "test" and "." overlap, so walk(".") re-descends into test/, and each file would be linted twice.
function walk(dir, files) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);

    if (entry.isDirectory()) {
      if (!["node_modules", ".git", "changelog", "docs"].includes(entry.name)) {
        walk(full, files);
      }
    } else if (
      entry.name.endsWith(".js") ||
      entry.name.endsWith(".cjs") ||
      entry.name.endsWith(".mjs")
    ) {
      files.push(full);
    }
  }
}

// Check 1: No process.env reads outside allowed files
function checkProcessEnv(file, content) {
  const rel = path.relative(ROOT, file).replace(/\\/g, "/");
  const allowed = ALLOWED_PROCESS_ENV_FILES.some((a) => rel.endsWith(a));
  // Allow CLI entry points (files with shebang) to read process.env for platform detection
  const isCliEntry = content.startsWith("#!");
  // Allow test files to read process.env for sandbox setup
  const isTestFile = rel.startsWith("test/");

  if (allowed || isCliEntry || isTestFile) return [];

  const violations = [];
  const lines = content.split("\n");

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    // Match process.env.XXX but not in comments
    const codePart = line.split("//")[0];

    if (codePart && /process\.env\b/.test(codePart)) {
      violations.push({
        file: rel,
        line: i + 1,
        message: `Reads process.env (forbidden by ADR 0001): ${line.trim()}`,
      });
    }
  }

  return violations;
}

// Check 2: No empty catch blocks
function checkEmptyCatch(file, content) {
  const rel = path.relative(ROOT, file).replace(/\\/g, "/");

  if (!rel.startsWith("skills/yt-transcript/")) return [];
  const violations = [];
  const lines = content.split("\n");

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];

    // Match catch {} or catch (e) {} with only whitespace/comment inside
    if (/catch\s*\([^)]*\)\s*\{\s*(\/\*.*\*\/)?\s*\}/.test(line)) {
      violations.push({
        file: rel,
        line: i + 1,
        message: `Empty catch block: ${line.trim()}`,
      });
    }

    // Multi-line empty catch: catch (e) { /* ignore */ }
    if (/catch\s*\([^)]*\)\s*\{/.test(line)) {
      // Look ahead for the closing brace
      let depth = 1;
      let j = i + 1;
      let hasContent = false;

      while (j < lines.length && depth > 0) {
        const l = lines[j];
        const codePart = l.split("//")[0];

        if (
          codePart &&
          codePart.trim() &&
          !/^\s*(\/\*.*\*\/)?\s*$/.test(codePart)
        ) {
          hasContent = true;
        }

        depth += (l.match(/\{/g) || []).length;
        depth -= (l.match(/\}/g) || []).length;
        j++;
      }

      if (!hasContent) {
        violations.push({
          file: rel,
          line: i + 1,
          message: `Empty catch block (multi-line): ${line.trim()}`,
        });
      }
    }
  }

  return violations;
}

// Check 3: New modules must have 'use strict'
function checkStrictMode(file, content) {
  const rel = path.relative(ROOT, file).replace(/\\/g, "/");

  if (!rel.startsWith("skills/yt-transcript/")) return [];
  const violations = [];
  const lines = content.split("\n");

  // Skip files that are obviously not new modules (config, test helpers)
  if (rel.includes("test/") || rel.endsWith(".config.js")) return violations;

  // Check if first non-comment/blank line is 'use strict' (allow shebang on line 0)
  let startIdx = 0;

  if (lines[0] && lines[0].startsWith("#!")) startIdx = 1;
  let firstCodeLine = -1;

  for (let i = startIdx; i < Math.min(20, lines.length); i++) {
    const line = lines[i].trim();

    if (
      line &&
      !line.startsWith("//") &&
      !line.startsWith("/*") &&
      !line.startsWith("*")
    ) {
      firstCodeLine = i;
      break;
    }
  }

  if (
    firstCodeLine >= 0 &&
    !lines[firstCodeLine].includes("'use strict'") &&
    !lines[firstCodeLine].includes('"use strict"')
  ) {
    violations.push({
      file: rel,
      line: firstCodeLine + 1,
      message: `Missing 'use strict' at top of module`,
    });
  }

  return violations;
}

// Check 4: No inline require() in functions
function checkInlineRequire(file, content) {
  const rel = path.relative(ROOT, file).replace(/\\/g, "/");

  if (!rel.startsWith("skills/yt-transcript/")) return [];
  const violations = [];
  const lines = content.split("\n");
  let inFunction = false;
  let braceDepth = 0;

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    const codePart = line.split("//")[0] || "";

    // Track function entry/exit
    if (
      /(function\s+\w+|const\s+\w+\s*=\s*\(|=>\s*\{|async\s+function)/.test(
        codePart
      )
    ) {
      inFunction = true;
    }

    // Count braces to track scope
    const openBraces = (codePart.match(/\{/g) || []).length;
    const closeBraces = (codePart.match(/\}/g) || []).length;
    braceDepth += openBraces - closeBraces;

    if (inFunction && braceDepth === 0) {
      inFunction = false;
    }

    // Check for require() calls inside functions (not at top level)
    if (inFunction && /require\s*\(/.test(codePart)) {
      // Allow require in test files for mocking
      if (!rel.includes("test/")) {
        violations.push({
          file: rel,
          line: i + 1,
          message: `Inline require() inside function: ${line.trim()}`,
        });
      }
    }
  }

  return violations;
}

/* Check 5: no chained calls inside assert.* (node-commonjs-craft §3).
   Line heuristic: flag only when the first non-space token after assert.<method>(
   starts a call expression on the same line. A call that begins on the next line
   is not flagged. Member access without a call (assert.ok(obj.prop)) is not a hit. */
function checkChainedAssert(file, content) {
  const rel = path.relative(ROOT, file).replace(/\\/g, "/");

  if (!rel.startsWith("test/")) return [];

  const violations = [];
  const lines = content.split("\n");
  const assertOpen = /\bassert\.[A-Za-z_$][\w$]*\s*\(/g;
  const callArg = /^\s*[A-Za-z_$][\w$]*(\s*\.\s*[A-Za-z_$][\w$]*)*\s*\(/;

  for (let i = 0; i < lines.length; i++) {
    const codePart = lines[i].split("//")[0];

    if (!codePart) continue;

    assertOpen.lastIndex = 0;
    let match;

    while ((match = assertOpen.exec(codePart)) !== null) {
      const after = codePart.slice(match.index + match[0].length);

      if (callArg.test(after)) {
        violations.push({
          file: rel,
          line: i + 1,
          message: `Chained call inside assert.* (assign result to a named variable first): ${lines[i].trim()}`,
        });
        break;
      }
    }
  }

  return violations;
}

// Check 6: Duplicate constants (simple heuristic for array literals) - SKIP: too noisy
function checkDuplicateConstants(_allFiles) {
  return [];
}

// Main
function main() {
  const files = getJsFiles();
  let allViolations = [];
  const fileContents = [];

  for (const file of files) {
    const content = fs.readFileSync(file, "utf8");
    fileContents.push({ file, content });

    allViolations.push(...checkProcessEnv(file, content));
    allViolations.push(...checkEmptyCatch(file, content));
    allViolations.push(...checkStrictMode(file, content));
    allViolations.push(...checkInlineRequire(file, content));
    allViolations.push(...checkChainedAssert(file, content));
  }

  allViolations.push(...checkDuplicateConstants(fileContents));

  if (allViolations.length > 0) {
    console.error("ARCHITECTURAL LINT VIOLATIONS:");

    for (const v of allViolations) {
      console.error(`  ${v.file}:${v.line} - ${v.message}`);
    }

    process.exit(1);
  } else {
    console.log("Architectural lint: OK");
  }
}

main();
