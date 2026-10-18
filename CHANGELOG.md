# audioscavenger-skills

## Unreleased

- Initial private repo: cleaned upstream skills repo down to yt-transcript (beta) plus bucket layout and plugin infra.
- Dropped upstream ADR 0001; kept plugin infra (Claude plugin, changesets, workflows) for future publishing.
- Rebranded plugin.json / marketplace.json / package.json to audioscavenger.
- Patched scripts/link-skills.sh to prefer busybox ln on Windows.
- Replaced LICENSE copyright holder with Eric Derewonko.