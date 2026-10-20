# Custom runner image: `audioscavenger/runner-tea`

The official `gitea/runner-images` flavours do not ship the `tea` CLI, so
workflows that need it (this repo's `triage-label.yml` and `release.yml`)
had to `apt-get` and download `tea` on every run. That is slow and fragile.

This directory builds a job image that starts from the official **default**
image (which already has git, curl, node, bash, git-lfs, ssh) and bakes in
`tea`. After switching the runner label to it, both workflows drop their
install/download steps.

## Image

- Registry: `gitea.derewonko.com/audioscavenger/runner-tea`
- Tags: `0.16.0` (pinned tea version) and `latest`
- Base: `gitea/runner-images:ubuntu-latest` (catthehacker/ubuntu:act-24.04)
- Adds: `tea` v0.16.0 and `yq` v4.53.6 at `/usr/local/bin/` (both on PATH)

## Build and push (run on the host that has Docker)

```bash
cd /path/to/skills   # or wherever this repo is cloned on the host

docker login gitea.derewonko.com   # username + access token (package:write scope)

docker build --platform linux/amd64 \
  -t gitea.derewonko.com/audioscavenger/runner-tea:0.16.0 \
  -t gitea.derewonko.com/audioscavenger/runner-tea:latest \
  docker/runner-tea

docker push gitea.derewonko.com/audioscavenger/runner-tea:0.16.0
docker push gitea.derewonko.com/audioscavenger/runner-tea:latest
```

For multi-arch (amd64 + arm64) use buildx:

```bash
docker buildx build --platform linux/amd64,linux/arm64 \
  -t gitea.derewonko.com/audioscavenger/runner-tea:0.16.0 \
  -t gitea.derewonko.com/audioscavenger/runner-tea:latest \
  --push docker/runner-tea
```

## Switch the runner to the new image

Update the runner's `GITEA_RUNNER_LABELS` (env var or `config.yaml`):

```
GITEA_RUNNER_LABELS=ubuntu-latest:docker://gitea.derewonko.com/audioscavenger/runner-tea:latest
```

```yaml
# config.yaml
runner:
  labels:
    - "ubuntu-latest:docker://gitea.derewonko.com/audioscavenger/runner-tea:latest"
container:
  force_pull: true   # only needed while reusing :latest and re-pushing
```

Then recreate/restart the runner container. Drop the old `ubuntu-latest-slim`
label so jobs cannot accidentally land on the tool-less image.

## Bumping tea

1. Edit `ARG TEA_VERSION` in `docker/runner-tea/Dockerfile`.
2. Rebuild and push a new version tag (and `latest`).
3. If you reuse `:latest`, set `force_pull: true` or prune the cached image
   on the runner so the new layer is pulled.

## Verifying

After the switch, a run of `triage-label.yml` or `release.yml` should show
no `apt-get`, no `curl` download of `tea`, and `tea --version` resolving on
PATH.