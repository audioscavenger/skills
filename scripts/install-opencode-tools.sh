#!/usr/bin/env bash
# Install OpenCode tool overrides (edit, write) globally.
# Copies tools/*.ts from this repo into ~/.config/opencode/tools/.
set -euo pipefail

REPO_ROOT="$(cd "$(dirname "$0")/.." && pwd)"
SRC="$REPO_ROOT/tools"
DST="$HOME/.config/opencode/tools"

if [ ! -d "$SRC" ]; then
  echo "No tools/ directory found at $SRC" >&2
  exit 1
fi

mkdir -p "$DST"
cp "$SRC"/*.ts "$DST"/
echo "Installed OpenCode tool overrides to $DST:"
ls -1 "$DST"/*.ts