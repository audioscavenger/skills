# audioscavenger-skills

## Unreleased

- Initial private repo: cleaned upstream skills repo down to yt-transcript (beta) plus bucket layout and plugin infra.
- Dropped upstream ADR 0001; kept plugin infra (Claude plugin, changesets, workflows) for future publishing.
- Rebranded plugin.json / marketplace.json / package.json to audioscavenger.
- Patched scripts/link-skills.sh to prefer busybox ln on Windows.
- Replaced LICENSE copyright holder with Eric Derewonko.
- Ran /setup-matt-pocock-skills: added `## Agent skills` block to CLAUDE.md; wrote docs/agents/issue-tracker.md (local markdown under .scratch/) and docs/agents/domain.md (single-context); confirmed docs/agents/triage-labels.md already carries the five default labels unchanged.
- Added `issue-tracker-gitea.md` to `setup-matt-pocock-skills` (Gitea issue tracker via the `tea` CLI) and listed Gitea as an issue-tracker option in its SKILL.md, ahead of a PR to mattpocock/skills.
- Switched this repo's issue tracker from local markdown to Gitea (tea CLI); rewrote docs/agents/issue-tracker.md and updated the CLAUDE.md Agent skills block.
- Moved `setup-matt-pocock-skills` from `skills/in-progress/` to `skills/engineering/`; added it to plugin.json skills array, top-level README.md, and wrote docs/engineering/setup-matt-pocock-skills.md.
- README.md notes this repo temporarily hosts a modified `setup-matt-pocock-skills` (Gitea/`tea` support) pending acceptance at mattpocock/skills#1300; to be removed and replaced by the upstream skill once merged.
- Added the one-step Claude Code own-marketplace install (`/plugin install audioscavenger-skills --marketplace https://gitea.derewonko.com/audioscavenger/skills.git`) to install-block.md (canonical) and README.md; retest queued in task 0002.
- Finished task 0001: dropped Matt's skill reference from plugin.json (ships exactly one skill, yt-transcript); rewrote README.md to remove Matt's storyline and focus on the existing plugin (yt-transcript) and manual install instructions.