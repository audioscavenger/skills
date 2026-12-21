---
title: Helper menus answer to one keypress
---

## App

### New

- **Helper:** menu choices now take a single keypress with no Enter, with one shared `:ReadKey` in `lib/helper/common.cmd` answering keypresses on a console and one line when input is redirected.
- **Helper:** the yt-transcript preset reads the saved config before prompting, marks the current profile and whisper path in green, and reuses them on Enter.

### Improvements

- **Helper:** syncing a collection prints one line: `success: N updates.` with the commits pulled, or `Already up to date.`
- **Helper:** fatal errors from all helper scripts print through one colored `:Error` in `lib/helper/common.cmd`, and every helper script loads its colors even when run on its own.

### Misc

- **Docs:** msdos-craft now states the default batch block indentation is 2 spaces.
