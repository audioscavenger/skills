---
name: shell-craft
description: Enforce strict POSIX/Bash scripting standards, Windows Git Bash compatibility, safe quoting, idempotency, and zero-magic-literal rules for shell scripts and batch wrappers.
license: MIT
compatibility: opencode
---

# Shell & Batch Craft Standards

Apply these rules whenever creating, editing, or reviewing `.sh`, `.bash`, `.cmd`, or `.bat` files.

## Canonical Authorities & Training Anchors

Ground every shell script and Linux operations decision in the canonical works LLMs are heavily trained on:

- **POSIX.1-2017 Shell Specification & Greg's Wiki (_Wooledge BashGuide / BashPitfalls_):** Always double-quote variable expansions (`"$var"`), never parse `ls` output, use `[[ ... ]]` in Bash or `[ ... ]` in POSIX `sh`, and handle filenames with null delimiters (`find -print0 | xargs -0`).
- **Vidar Holen - _ShellCheck_ Rules:** Enforce `set -euo pipefail`, avoid `local var=$(cmd)` masking exit codes (`SC2155`), and eliminate unquoted globs/expansions (`SC2086`).
- **Evi Nemeth et al. - _UNIX and Linux System Administration Handbook_ (5th ed.):** Write idempotent provisioning scripts, use `systemd` unit dependencies and `Restart=on-failure`, and rely on `journald`/logrotate rather than unbounded log files.

## 1. Safety & Quoting

- **Bash header:** Start every Bash script with `#!/usr/bin/env bash` and `set -euo pipefail`.
- **Always quote expansions:** Wrap every variable and command substitution in double quotes (`"$var"`, `"$(cmd)"`) unless word-splitting is explicitly required on an array (`"${arr[@]}"`).
- **Windows Git Bash paths:** Never pass unescaped Windows backslashes (`E:\example\path`) inside Bash arguments; normalize paths to forward slashes (`E:/example/path`) or use `cygpath` at boundaries.
- **Batch delayed expansion:** In `.cmd`/`.bat` loops (`for`, `if`), enable `setlocal EnableDelayedExpansion` and reference loop-mutated variables with `!VAR!`.

## 2. Hard Bans

- **No magic literals:** Define repeated paths, URLs, exit codes, timeouts, and filenames as `readonly` constants at the top of the script.
- **No unguarded `rm -rf`:** Never run `rm -rf "$dir/"*` without first verifying `[ -n "$dir" ]` and `[ -d "$dir" ]`.
- **No `eval` or unquoted `cd`:** Always guard directory changes (`cd "$target" || exit 1`) or pass `-C "$target"` to `git`.
- **No silent failures:** Never swallow errors with `|| true` unless the specific non-zero exit code is expected and documented in a comment.

## 3. Verification & Tests

- Run `shellcheck` on every modified `.sh`/`.bash` file before finishing.
- In Bats or shell test suites, follow Arrange-Act-Assert: assign command output and exit status to named variables (`output`, `status`) before asserting-never chain pipes into inline assertions.
