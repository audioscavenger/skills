# Official runner image (recommended)

Since PR [gitea/runner-images#45](https://gitea.com/gitea/runner-images/pulls/45), the official
`gitea/runner-images` Docker images ship both **`gt`** (Gitea CLI) and **`yq`** out of the box.
You no longer need a custom job image - just use the upstream image directly.

## Quick setup

1. **Compose sample** - see the "Compose sample" section below (unchanged).
2. **Delete previous runners** - Delete old runners as needed if you upgrade to the official image:
   ![delete-runners](delete-runners.png)

3. **Obtain new runner token** - Obtain a runner token as needed, and update your `.env` file for Gitea compose, adding `GITEA_RUNNER_REGISTRATION_TOKEN=runner_token` from the token obtained from Gitea UI in the administrative section:
   ![create-runner-token](create-runner-token.png)

4. **Job image label** - point `GITEA_RUNNER_LABELS` at the official runner image
   that matches your needs. Sample `.env` file:

   ```bash
   GITEA_RUNNER_REGISTRATION_TOKEN=runner_token

   # Default image (recommended for most workflows)
   GITEA_RUNNER_LABELS=ubuntu-latest:docker://gitea/runner-images:ubuntu-latest

   # Or slim / full variants
   #GITEA_RUNNER_LABELS=ubuntu-latest:docker://gitea/runner-images:ubuntu-latest-slim
   #GITEA_RUNNER_LABELS=ubuntu-latest:docker://gitea/runner-images:ubuntu-latest-full

   # Or custom-build variant:
   #GITEA_RUNNER_LABELS=ubuntu-latest:docker://gitea.derewonko.com/audioscavenger/runner-tea:latest
   ```

Replace `audioscavenger` and `gitea.derewonko.com` by your username and Gitea domain.

Both `gt` and `yq` will be available on `PATH` inside every job container, so
your workflows (`triage-label.yml`, `release.yml`, etc.) drop their `apt-get`
/ `curl` download steps entirely.

---

# OPTIONAL: Custom runner image: `audioscavenger/runner-gt`

> **Keep this section for reference.** The `docker/runner-gt/` folder remains
> in the repo so you can rebuild a custom image if you ever need a non-standard
> `gt` / `yq` version, extra tools, or a stripped-down base.
>
> Deprecated for this repo: its Actions workflows were deleted on 2026-12-18,
> so the image is no longer used by `skills` CI.

The official `gitea/runner-images` flavours did not ship the `gt` CLI, so
workflows that needed it (this repo's `triage-label.yml` and `release.yml`)
had to `apt-get` and download `gt` on every run. That was slow and fragile.

This directory builds a job image that starts from the official **default**
image (which already has git, curl, node, bash, git-lfs, ssh) and bakes in
`gt` and `yq`. After switching the runner label to it, both workflows drop
their install/download steps.

## Image

- Registry: `gitea.derewonko.com/audioscavenger/runner-gt`
- Tags: `latest` only (use `latest` so `gt` tracks upstream releases)
- Base: `gitea/runner-images:ubuntu-latest` (catthehacker/ubuntu:act-24.04)
- Adds: `gt` and `yq` v4.53.6 at `/usr/local/bin/` (both on PATH)

## Migrate the runner daemon from `act_runner` to `gitea-runner`

`act_runner` has been renamed to **Gitea Runner**. The daemon image is now
`gitea/runner` and the binary is `gitea-runner`. See
[the release announcement](https://blog.gitea.com/release-of-runner-1.0.0/)
for full details.

If you already run `act_runner` on your Gitea remote server, follow these steps
before restarting:

1. **Delete the old runner in the Gitea UI first.** Log in as admin and go to
   **Site Administration → Runners**. Find your existing runner (typically
   `docker-runner`) and delete it. This prevents name conflicts when the new
   runner attaches with the same name.
2. On the server, delete leftover state and old images/containers:
   ```bash
   rm -rf ./act_runner
   docker image rm -f gitea.derewonko.com/audioscavenger/runner-tea:0.16.0 \
     gitea.derewonko.com/audioscavenger/runner-tea:latest \
     gitea/act_runner:latest gitea/gitea:latest \
     gitea/runner-images:ubuntu-latest-slim 2>/dev/null || true
   docker container rm -f act_runner gitea-runner 2>/dev/null || true
   ```
3. Stop and remove the old compose services:
   ```bash
   docker compose stop
   docker compose rm -f act_runner
   ```
4. Pull the new image:
   ```bash
   docker compose pull
   ```
5. Start the new runner (force recreate to pick up new image/label):
   ```bash
   docker compose up -d --force-recreate
   ```
   Starting the compose will create and attach the new runner automatically.

## Build and push the custom job image

Run this on the remote Gitea server in the directory where `runner-gt/` was copied (e.g., `/docker/gitea/` or the compose root). The `runner-gt` folder must be present at `./runner-gt` (copy only that folder from the repo; no README needed on the remote):

```bash
cd /docker/gitea   # or wherever the compose and `./runner-gt` folder live

docker login gitea.derewonko.com   # username + access token (package:write scope)

docker build --platform linux/amd64 \
  -t gitea.derewonko.com/audioscavenger/runner-gt:latest \
  ./runner-gt

docker push gitea.derewonko.com/audioscavenger/runner-gt:latest
```

For multi-arch (amd64 + arm64) use buildx:

```bash
docker buildx build --platform linux/amd64,linux/arm64 \
  -t gitea.derewonko.com/audioscavenger/runner-gt:latest \
  --push ./runner-gt
```

## Compose sample (`docker-compose.yml` on the remote server)

Add or update the `runner` service in your Gitea compose file:

```yaml
services:
  runner:
    image: gitea/runner:latest
    container_name: gitea-runner
    restart: unless-stopped
    env_file: # cannot be used in conjunction with docker-compose --env-file
      - .env.${HOSTNAME}
    environment:
      - GITEA_RUNNER_NAME=docker-runner
      - GITEA_INSTANCE_URL=http://server:3000
      - GITEA_RUNNER_REGISTRATION_TOKEN=${GITEA_RUNNER_REGISTRATION_TOKEN}
      - GITEA_RUNNER_LABELS=${GITEA_RUNNER_LABELS} # ubuntu-latest:docker://gitea.derewonko.com/audioscavenger/runner-gt:latest
    volumes:
      - /var/run/docker.sock:/var/run/docker.sock
      - ./act_runner:/data
    networks:
      - backend
    depends_on:
      - server
```

`GITEA_RUNNER_REGISTRATION_TOKEN` stays the same. Only the image name and
container name change (`gitea/act_runner` → `gitea/runner`,
`act_runner` → `gitea-runner`). Update any systemd service files, Kubernetes
manifests, and monitoring references that still name `act_runner`.

## Bumping gt

Since `GT_VERSION=main`, rebuild and push a new `:latest` tag whenever you
want to pick up a new `gt` release:

1. Rebuild and push the `:latest` tag:
   ```bash
   docker build -t gitea.derewonko.com/audioscavenger/runner-gt:latest ./runner-gt
   docker push gitea.derewonko.com/audioscavenger/runner-gt:latest
   ```
2. If you reuse `:latest`, set `force_pull: true` or prune the cached image
   on the runner so the new layer is pulled.

## Verifying

After the switch, a run of `triage-label.yml` or `release.yml` should show
no `apt-get`, no `curl` download of `gt`, and `gt --version` resolving on
PATH.
