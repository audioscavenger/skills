# ADR 0006: Migrate runner daemon and custom job image

**Status:** Superseded by user decision on 2026-12-18. The workflows were deleted. Release prep runs locally and the maintainer publishes via Gitea MCP `release_write`.
**Date:** 2026-10-31

## Context

Two separate things changed at once, causing confusion:

1. **Runner daemon** (the agent that registers jobs): renamed from `act_runner` to
   **Gitea Runner** (`gitea/runner`, binary `gitea-runner`). This is the service
   running on the Gitea host via docker-compose.

2. **Runner images** (the job containers that execute workflow steps):
   `gitea/runner-images:ubuntu-latest` was **not** renamed or deprecated. It
   remains the official base image. Ubuntu 26.04 images now include `tea` by
   default, but **not `gt`** (see gitea/runner-images#40).

Our workflows need `gt` (the modern Gitea CLI, successor to `tea`) and `yq`. The
official base image lacks both. We therefore maintain a custom image that bakes
in `gt` (from `dl.gitea.com/gitea-cli/`) and `yq`.

## Decision

**Keep the custom job image** (`audioscavenger/runner-gt`) built from
`docker/runner-gt/Dockerfile`. It uses `gitea/runner-images:ubuntu-latest` as
base and adds `gt` (tracking `latest`) and `yq` v4.53.6.

**Runner daemon** on the remote server moves from `gitea/act_runner` to
`gitea/runner:latest` (container `gitea-runner`). The compose file is updated
with the migration steps in `docker/README.md`:

- Admin UI: delete existing runner (`Site Administration → Runners`)
- Remove leftover state: `rm -rf ./act_runner`
- Compose stop → rm → pull → up

**Labels** stay `ubuntu-latest:docker://gitea.derewonko.com/audioscavenger/runner-gt:latest`
so workflows land on our custom image with `gt`/`yq` on PATH.

## Consequences

- `docker/runner-gt/Dockerfile` has `ARG GT_VERSION=latest` (no version pin).
- Rebuild with `docker build -t ...:latest docker/runner-gt && docker push ...:latest`
  whenever a new `gt` release is desired.
- The compose migration is documented in `docker/README.md` with exact commands.
- The runner daemon name `gitea-runner` matches the new binary name.
