#!/usr/bin/env bash
set -euo pipefail

# NOTE: This is a dev-only script, intended for use by maintainers of this repo.
# It is not a supported installer. Modifications to it, or requests for
# modifications, will not be approved.
#
# Links all skills in the repository into the local skill directories used by
# each agent harness:
#   - ~/.claude/skills: Claude Code
#   - ~/.agents/skills: Codex and other Agent Skills-compatible harnesses
# Each entry is a symlink into this repo, so a `git pull` is all that's needed
# to keep installed skills up to date.

case "$(uname -s)" in
  MINGW*|MSYS*|CYGWIN*)
    echo "helper.sh cannot create symlinks on Windows: Git Bash's ln copies and busybox ln cannot read /e/ paths." >&2
    echo "Run helper.cmd and choose 1 to link skills." >&2
    exit 1
    ;;
esac

REPO="$(cd "$(dirname "$0")" && pwd)"
DESTS=("$HOME/.claude/skills" "$HOME/.agents/skills")

# Git Bash's builtin `ln` silently materialises copies instead of symlinks on
# Windows even with Developer Mode on. Prefer busybox's `ln`, which creates real
# symlinks, when it is available.
if command -v busybox >/dev/null 2>&1; then
  LN=(busybox ln)
else
  LN=(ln)
fi

# Collect the repo's skills once, link into every destination.
names=()
srcs=()
while IFS= read -r -d '' skill_md; do
  src="$(dirname "$skill_md")"
  names+=("$(basename "$src")")
  srcs+=("$src")
done < <(find "$REPO/skills" -name SKILL.md -not -path '*/node_modules/*' -print0)

for DEST in "${DESTS[@]}"; do
  # If $DEST is a symlink that resolves into this repo, we'd end up writing the
  # per-skill symlinks back into the repo's own skills/ tree. Detect and bail
  # out instead of polluting the working copy.
  if [ -L "$DEST" ]; then
    resolved="$(readlink -f "$DEST")"
    case "$resolved" in
      "$REPO"|"$REPO"/*)
        echo "error: $DEST is a symlink into this repo ($resolved)." >&2
        echo "Remove it (rm \"$DEST\") and re-run; the script will recreate it as a real dir." >&2
        exit 1
        ;;
    esac
  fi

  mkdir -p "$DEST"

  for i in "${!names[@]}"; do
    name="${names[$i]}"
    src="${srcs[$i]}"
    target="$DEST/$name"

    # If you ever put a real directory in ~/.claude/skills/ or ~/.agents/skills/ 
    # whose name matches a skill in this repo, running the below will delete it
    if [ -e "$target" ] && [ ! -L "$target" ]; then
      rm -rf "$target"
    fi

    "${LN[@]}" -sfn "$src" "$target"
    echo "linked $name -> $src ($DEST)"
  done
done
