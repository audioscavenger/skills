import { z } from "zod";
import fs from "node:fs";
import path from "node:path";

const args = {
  filePath: z
    .string()
    .describe("Absolute or relative path to the file to write"),
  content: z.string().describe("Full file contents (overwrites existing file)"),
};

function resolve(p, dir) {
  return path.isAbsolute(p) ? p : path.resolve(dir || process.cwd(), p);
}

async function execute(args, context) {
  const dir =
    (context && (context.directory || context.worktree)) || process.cwd();
  const filePath = resolve(args.filePath, dir);

  const parent = path.dirname(filePath);
  if (!fs.existsSync(parent)) fs.mkdirSync(parent, { recursive: true });

  let content = args.content;
  if (fs.existsSync(filePath)) {
    const raw = fs.readFileSync(filePath);
    const hadBom =
      raw.length >= 3 && raw[0] === 0xef && raw[1] === 0xbb && raw[2] === 0xbf;
    const existing = raw.toString("utf8");
    const hadCRLF = existing.includes("\r\n");
    if (hadBom && !content.startsWith("\uFEFF")) content = "\uFEFF" + content;
    if (
      hadCRLF &&
      content.indexOf("\r\n") === -1 &&
      content.indexOf("\n") !== -1
    ) {
      content = content.replace(/\n/g, "\r\n");
    }
  }

  const tmp = filePath + ".write-tmp-" + process.pid;
  fs.writeFileSync(tmp, content, "utf8");
  fs.renameSync(tmp, filePath);

  const lines = content.split(/\r?\n/).length;
  return {
    output:
      "Wrote " +
      filePath +
      " (" +
      Buffer.byteLength(content, "utf8") +
      " bytes, " +
      lines +
      " lines)",
  };
}

export default {
  description:
    "Create a new file or overwrite an existing one with the given content. " +
    "Creates parent directories, writes atomically, preserves BOM and line " +
    "endings of an existing file. Prefer this over `edit` for files under " +
    "~100 lines or for any change where exact-match escaping is a risk.",
  args,
  async execute(a, context) {
    return execute(a, context || {});
  },
};
