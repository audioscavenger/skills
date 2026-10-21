/**
 * Global override of OpenCode's built-in `edit` tool.
 *
 * Drop this file (or copy it) into `~/.config/opencode/tools/edit.ts` (global)
 * or `.opencode/tools/edit.ts` (per project). A custom tool with the same name
 * as a built-in takes precedence, so every agent keeps calling `edit(...)` with
 * the identical argument shape - no skill, no rule to obey, no adoption friction.
 *
 * Why this exists: the built-in edit requires an exact byte match of `oldString`
 * and its error messages are misleading. Combined with JSON transport of the
 * arguments, agents routinely fail on backslash/whitespace/unicode escapes and
 * then spiral through retries. This override keeps the same call signature but:
 *   - tries a literal byte match first (opaque, no silent \uXXXX normalization)
 *   - falls back to escape-normalized matching, applied to BOTH old and new
 *     (the built-in only unescapes oldString, leaving literal \\n in output)
 *   - falls back to line-trimmed / whitespace-normalized matching
 *   - on failure, reports a near-miss diagnosis: over-escaped backslashes,
 *     whitespace/indentation drift, or the closest matching line window with
 *     the first differing line
 *   - supports an escape-proof file/stdin channel via `oldFile`/`newFile`
 *   - writes atomically (temp file + rename), preserving BOM and line endings
 *
 * Args:
 *   filePath   (string, required)  target file
 *   oldString  (string)            text to replace (standard mode)
 *   newString  (string)            replacement text (standard mode)
 *   replaceAll (boolean, optional) replace every occurrence (default false)
 *   oldFile    (string, optional)  path to a file whose contents are the old text
 *   newFile    (string, optional)  path to a file whose contents are the new text
 *
 * When oldFile/newFile are given they take precedence over oldString/newString,
 * letting the caller avoid JSON escaping entirely by writing the texts with the
 * `write` tool first.
 */
import { z } from "zod"
import fs from "node:fs"
import path from "node:path"

const args = {
  filePath: z.string().describe("Absolute or relative path to the file to modify"),
  oldString: z.string().optional().describe("Text to replace (standard mode)"),
  newString: z.string().optional().describe("Replacement text (standard mode)"),
  replaceAll: z.boolean().optional().describe("Replace all occurrences (default false)"),
  oldFile: z.string().optional().describe("Path to a file whose contents are the old text (escape-proof mode)"),
  newFile: z.string().optional().describe("Path to a file whose contents are the new text (escape-proof mode)"),
}

type Args = {
  filePath: string
  oldString?: string
  newString?: string
  replaceAll?: boolean
  oldFile?: string
  newFile?: string
}

function resolve(p: string, dir?: string): string {
  return path.isAbsolute(p) ? p : path.resolve(dir ?? process.cwd(), p)
}

function readText(p: string): string {
  return fs.readFileSync(p, "utf8")
}

function unescape(s: string): string {
  return s
    .replace(/\\n/g, "\n")
    .replace(/\\t/g, "\t")
    .replace(/\\r/g, "\r")
    .replace(/\\"/g, '"')
    .replace(/\\'/g, "'")
    .replace(/\\\\/g, "\\")
}

function countOccurrences(haystack: string, needle: string): number {
  if (needle === "") return 0
  let n = 0
  let i = 0
  while ((i = haystack.indexOf(needle, i)) !== -1) {
    n++
    i += needle.length
  }
  return n
}

function lineTrimmedMatch(content: string, needle: string): { index: number; matched: string } | null {
  const cLines = content.split(/\r?\n/)
  const nLines = needle.split(/\r?\n/)
  if (nLines.length === 0 || nLines.length > cLines.length) return null
  outer: for (let i = 0; i <= cLines.length - nLines.length; i++) {
    for (let j = 0; j < nLines.length; j++) {
      if (cLines[i + j].trim() !== nLines[j].trim()) continue outer
    }
    const slice = cLines.slice(i, i + nLines.length).join("\n")
    const idx = content.indexOf(slice)
    if (idx === -1) return null
    return { index: idx, matched: slice }
  }
  return null
}

function whitespaceNormalized(content: string, needle: string): boolean {
  const norm = (s: string) => s.replace(/[ \t]+/g, " ").replace(/\n{3,}/g, "\n\n").trim()
  return norm(content).includes(norm(needle))
}

function closestWindow(content: string, needle: string): string | null {
  const cLines = content.split(/\r?\n/)
  const nLines = needle.split(/\r?\n/)
  if (nLines.length === 0 || nLines.length > cLines.length) return null
  let best = { score: 0, start: 0 }
  for (let i = 0; i <= cLines.length - nLines.length; i++) {
    let score = 0
    for (let j = 0; j < nLines.length; j++) {
      if (cLines[i + j].trim() === nLines[j].trim()) score++
    }
    if (score > best.score) best = { score, start: i }
  }
  if (best.score < Math.ceil(nLines.length / 2)) return null
  const windowLines = cLines.slice(best.start, best.start + nLines.length)
  let firstDiff = -1
  for (let j = 0; j < nLines.length; j++) {
    if (windowLines[j].trim() !== nLines[j].trim()) {
      firstDiff = j
      break
    }
  }
  const snippet = (s: string) => (s.length > 120 ? s.slice(0, 117) + "..." : s)
  if (firstDiff === -1) {
    return `Closest match: lines ${best.start + 1}-${best.start + nLines.length} (${best.score}/${nLines.length} lines already match). All lines match after trimming - likely whitespace/indentation drift.`
  }
  return `Closest match: lines ${best.start + 1}-${best.start + nLines.length} (${best.score}/${nLines.length} lines already match). First difference at line ${best.start + firstDiff + 1}: file has \`${snippet(windowLines[firstDiff])}\` but your block has \`${snippet(nLines[firstDiff])}\`.`
}

function nearMissDiagnosis(content: string, needle: string): string {
  const dedoubled = needle.replace(/\\\\/g, "\\")
  if (dedoubled !== needle && content.includes(dedoubled)) {
    return "Your block over-escapes backslashes (e.g. \\\\ where the file has \\). Re-send the same edit with single backslashes. Alternatively, write the old/new text to temp files with the `write` tool and pass them via oldFile/newFile."
  }
  const w = closestWindow(content, needle)
  if (w) return w
  return "No close match found. Re-read the file and copy the exact text (including whitespace and line endings) into oldString. If escaping is the blocker, write the old/new text to temp files and pass them via oldFile/newFile."
}

async function execute(args: Args, context: { directory?: string; worktree?: string }): Promise<{ output: string }> {
  const dir = context?.directory ?? context?.worktree ?? process.cwd()
  const filePath = resolve(args.filePath, dir)

  let oldText = args.oldString ?? ""
  let newText = args.newString ?? ""
  if (args.oldFile) oldText = readText(resolve(args.oldFile, dir))
  if (args.newFile) newText = readText(resolve(args.newFile, dir))

  if (args.oldString === undefined && args.oldFile === undefined) {
    throw new Error("oldString or oldFile is required")
  }
  if (oldText === newText) {
    throw new Error("oldString and newString must be different")
  }

  const raw = fs.readFileSync(filePath)
  const bom = raw.length >= 3 && raw[0] === 0xef && raw[1] === 0xbb && raw[2] === 0xbf
  let content = raw.toString("utf8")
  if (bom) content = content.slice(1)
  const hasCRLF = content.includes("\r\n")

  // Normalize CRLF files: agents usually send LF; align endings so literal match works.
  if (hasCRLF) {
    if (!oldText.includes("\r\n") && oldText.includes("\n")) oldText = oldText.replace(/\n/g, "\r\n")
    if (!newText.includes("\r\n") && newText.includes("\n")) newText = newText.replace(/\n/g, "\r\n")
  }

  const replaceAll = args.replaceAll === true

  let strategy = ""
  let next = ""
  let matchNeedle = oldText

  if (content.includes(oldText)) {
    strategy = "literal"
    next = replaceAll ? content.split(oldText).join(newText) : content.replace(oldText, newText)
  } else {
    const oldU = unescape(oldText)
    const newU = unescape(newText)
    if (oldU !== oldText && content.includes(oldU)) {
      strategy = "escape-normalized"
      matchNeedle = oldU
      next = replaceAll ? content.split(oldU).join(newU) : content.replace(oldU, newU)
    } else {
      const lm = lineTrimmedMatch(content, oldText)
      if (lm && lm.index !== -1) {
        strategy = "line-trimmed"
        matchNeedle = lm.matched
        next = content.slice(0, lm.index) + newText + content.slice(lm.index + lm.matched.length)
      }
    }
  }

  if (strategy === "") {
    throw new Error(`Could not find oldString in ${filePath}.\n${nearMissDiagnosis(content, oldText)}`)
  }

  const replaced = replaceAll ? countOccurrences(content, matchNeedle) : 1

  const tmp = filePath + ".edit-tmp-" + process.pid
  const out = (bom ? "\uFEFF" : "") + next
  fs.writeFileSync(tmp, out, "utf8")
  fs.renameSync(tmp, filePath)

  const suffix = strategy === "literal" ? "" : ` [strategy: ${strategy}]`
  return { output: `Edited ${filePath} (${replaced} replacement${replaced === 1 ? "" : "s"})${suffix}` }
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
  async execute(a: Args, context: { directory?: string; worktree?: string }) {
    return execute(a, context ?? {})
  },
}
EOF
echo done