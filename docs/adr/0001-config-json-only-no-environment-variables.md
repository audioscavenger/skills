# ADR 0001: Settings live in config.json only; there are no environment variables

**Status:** Accepted
**Date:** 2026-10-19

## Context

`yt-transcript` needs a storage directory, a browser profile, and a default
subtitle language. Most tools in this ecosystem read `YTT_STORAGE_DIR`-style
environment variables. The skill has never been published, so there is no
installed base to stay compatible with.

## Decision

Every setting resolves as command line > `~/.config/yt-transcript/config.json`

> built-in default, and nothing else is consulted. There are no environment
> variables and no `.env` support. Do not add them, and do not read them.

## Consequences

A user who sets `YTT_STORAGE_DIR` gets no effect at all, silently. That is
the intended trade: one documented place to look, rather than three. The
config file is created with the defaults on the first run, including the
resolved storage path rather than a null, so it describes itself; it is
rewritten on every run, preserving keys the tool does not own so that hand
edits survive.

## Considered options

- **Environment variables.** The conventional choice for a CLI, and the right
  one in CI. Rejected because it gave one setting two homes and made the
  precedence chain longer than the tool needed. Removing them later would have
  been a breaking change for anyone already exporting `YTT_STORAGE_DIR`.
- **Read-only config.** Write the file once on first run and never touch it
  again. Rejected because a hand-mangled file then has no way to repair itself,
  and a defaults-on-first-run file is only useful while it stays true to the
  defaults.
