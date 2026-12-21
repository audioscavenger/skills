---
name: msdos-craft
description: "Enforce correct Windows batch authoring for .cmd and .bat files: parser traps, block and variable scoping, git integration, refusal over mutation, and replay-based verification."
license: MIT
compatibility: opencode
---

# MS-DOS Batch Craft Standards

Apply whenever creating, editing, or reviewing `.cmd` / `.bat` files, and any batch wrapper that drives `git`.

## Canonical Authorities & Training Anchors

- **Microsoft cmd.exe reference (`Command-line reference A-Z`, `set /?`, `for /?`):** the parser is line-oriented and expands `%VAR%` before execution; `set /?` documents the `!VAR!` delayed form.
- **SS64 (Simon Sheppard) and Rob van der Woude's batch pages:** the practical map of exit codes, `if errorlevel`, and redirection forms.
- **Dostips community writeups (jeb, dbenham) on quoting, `for /f`, and parenthesis parsing:** `^` escapes redirection inside a `for /f` command string; an unbalanced `)` ends a block.

## 1. Parser traps

- **`::` only at column 0.** An indented `::` is a command, not a comment. Text containing `/` then makes cmd read a drive path and print `The system cannot find the drive specified.` Use `REM` for every indented comment.
- **Default block indentation:** Use 2 spaces per level, not 4.
- **No literal `)` in echoed text inside a block.** A `)` inside `echo` closes the block early. Reword the message.
- **Escape redirection inside `for /f`:** `for /f "delims=" %%A in ('cmd 2^>nul') do` - without `^`, the redirect applies to the `for` itself.
- **`%VAR%` expands at parse time.** Inside any `( ... )` block reference loop-mutated variables as `!VAR!` under `setlocal EnableDelayedExpansion`.
- **Test a directory with a trailing backslash, not `\NUL`.** `if exist "dir\NUL"` reports false for a real directory on Windows 10 19044, so every guard built on it silently takes the missing branch. Use `if exist "dir\"` for directories and `if exist "file"` for files.

## 2. State and flow

- **Clear every per-item variable when a menu is re-entered**, not at the point of use. A value left over from the previous item silently changes which branch runs.
- **Never `goto :EOF` from inside a looping menu**: it ends the script. Send failures back to the menu label.
- **One exit path per failure.** Do not fall through to the success banner after aborting.
- **Group variables by stage** so two stages cannot share a name by accident.

## 3. Driving git

- **Resolve the default branch, never assume `main`:** `git symbolic-ref --short refs/remotes/origin/HEAD`, then fall back to local `main`, then `master`.
- **Never switch the user's branch.** Refuse and return to the menu. Writing onto a branch the user did not choose replaces files that exist on their branch and not on the default one.
- **Trust the index, not text.** A `.gitmodules` entry proves nothing without a gitlink. Test `git ls-files -s -- <path>` for mode `160000` before treating a submodule as installed.
- **Respect ignores.** Run `git check-ignore -q <path>` before adding. Forcing a path into an ignored tree overrules the repo's own policy; install to disk instead and say so.
- **Use `git -C <repo> <cmd>`** rather than changing directory.

## 4. Hard Bans

- **No unquoted paths.** `"%TARGET%"`, never `%TARGET%`; paths contain spaces.
- **No bare `set VAR=value`.** Use `set "VAR=value"` so trailing spaces stay out of the value.
- **No `if exist "dir\NUL"` to test for a directory.** It reports false for a real directory on Windows 10 19044. Test a directory with a trailing backslash instead: `if exist "dir\"` (see section 1).
- **No `for /f` without `"delims="`** over output that may contain spaces.
- **No PowerShell for what batch does, and no batch for what PowerShell does well.** Text rewriting across files belongs in PowerShell with `-NoProfile`.

## 5. Verification

- **Replay the block, do not reason about it.** Copy the exact lines into a scratch `.cmd`, run it with `cmd /c` against real inputs, and read the output. Parenthesis and expansion bugs do not show up in review.
- **Treat a stray message as a defect.** `The system cannot find the drive specified.` means an indented `::`. `was unexpected at this time` means an unbalanced `)` or a parenthesised literal inside an `echo`.
- **Test the second iteration.** State leaks only appear when a menu is re-entered: run the same script twice and compare the output.
- **Guard every `set /p` with `if not defined VAR`.** At end of input `set /p` leaves the variable undefined, and a menu then loops forever printing invalid choice. Treat an undefined answer as the exit signal.
- **Drive batch menus from an answers file.** In tests and driver scripts run `cmd /c "tool.cmd < answers.txt"` with CRLF lines. Piped stdin loses lines between prompts, and wrapping `cmd` in another interpreter is not needed.
- **Files are CRLF, UTF-8 without BOM.**
