/**
 * Global override of OpenCode's built-in `write` tool.
 *
 * Same name as the built-in, so it takes precedence globally. Identical
 * argument shape (filePath, content), so agents keep calling it unchanged.
 *
 * Hardening over the built-in:
 *   - creates parent directories if missing
 *   - atomic write (temp file + rename), never a partial file
 *   - preserves an existing file's BOM and line endings when the new content
 *     does not specify them (avoids silently flipping CRLF to LF)
 *   - UTF-8, no silent unicode normalization
 *
 * Args:
 *   filePath (string, required) target file
 *   content  (string, required) full file contents
 */
import { z } from "zod"
import fs from "node:fs"
import path from "node:path"

const args = {
  filePath: z.string().describe("Absolute or relative path to the file to write"),
  content: z.string().describe("Full file contents (overwrites existing file)"),
}

type Args = { filePath: string; content: string }

function resolve(p: string, dir?: string): string {
  return path.isAbsolute(p) ? p : path.resolve(dir ?? process.cwd(), p)
}

async function execute(args: Args, context: { directory?: string; worktree?: string }): Promise<{ output: string }> {
  const dir = context?.directory ?? context?.worktree ?? process.cwd()
  const filePath = resolve(args.filePath, dir)

  const parent = path.dirname(filePath)
  if (!fs.existsSync(parent)) fs.mkdirSync(parent, { recursive: true })

  let content = args.content
  if (fs.existsSync(filePath)) {
    const raw = fs.readFileSync(filePath)
    const hadBom = raw.length >= 3 && raw[0] === 0xef && raw[1] === 0xbb && raw[2] === 0xbf
    const existing = raw.toString("utf8")
    const hadCRLF = existing.includes("\r\n")
    // Preserve BOM if the new content lacks one but the file had one.
    if (hadBom && !content.startsWith("\uFEFF")) content = "\uFEFF" + content
    // Preserve CRLF if the existing file used it and the new content is LF-only.
    if (hadCRLF && !content.includes("\r\n") && content.includes("\n")) {
      content = content.replace(/\n/g, "\r\n")
    }
  }

  const tmp = filePath + ".write-tmp-" + process.pid
  fs.writeFileSync(tmp, content, "utf8")
  fs.renameSync(tmp, filePath)

  const lines = content.split(/\r?\n/).length
  return { output: `Wrote ${filePath} (${Buffer.byteLength(content, "utf8")} bytes, ${lines} lines)` }
}

export default {
  description:
    "Create a new file or overwrite an existing one with the given content. " +
    "Creates parent directories, writes atomically, preserves BOM and line " +
    "endings of an existing file. Prefer this over `edit` for files under " +
    "~100 lines or for any change where exact-match escaping is a risk.",
  args,
  async execute(a: Args, context: { directory?: string; worktree?: string }) {
    return execute(a, context ?? {})
  },
}
EOF
echo done