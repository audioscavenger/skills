# .github/workflows engineering rules

Gitea Actions workflow files (`.github/workflows/*.yml`) must use the public
Gitea instance URL (`https://gitea.derewonko.com`) for every network call,
because the runner's internal address (`http://server:3000`) does not resolve
inside job containers.

- See `.agents/repo-rules.md` ("Workflows" section) for the full rule.
- See `docker/README.md` for the new `gitea/runner` / `gitea-runner` migration.
- See `.github/workflows/release.yml` for the preflight step and git rewrite.
