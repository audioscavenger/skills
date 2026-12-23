# The canonical install block

One install story, one wording. `README.md` and every skill page must say **this** and nothing else. Change it here first, then propagate. Sections follow the README install order: the Windows Helper clone route first, the marketplace and other agent routes second.

## Status (1.5.0)

The repo is public on Gitea and mirror-synced to GitHub (live since
2026-12-23; Gitea stays the anchor, and the release flow publishes matched
releases on both). The routes the README lists are the ones verified against
the public Gitea repo today: the Windows clone-and-run-the-Helper route, the
Claude Code own-marketplace command, the Codex git-URL marketplace form,
VS Code install-from-source, and the Gemini CLI command.

Every route that depends on another host (the Claude Code official
marketplace, the Codex owner/repo marketplace, the Copilot owner/repo route,
skills.sh) is **deferred** until that route is registered and verified. They
stay in this file so a future session restores them instead of rederiving
them.

## Windows: clone and run the Helper

This is the route the README lists first. See [Install](../README.md#install) in the README for the first-launch wizard and the full Helper menu.

`helper.cmd` is the Windows entry point. It links skills to one destination folder, manages the two external collections and wires a repository.

<canonical-block name="windows-helper">

```bat
git clone https://gitea.derewonko.com/audioscavenger/skills.git
cd skills
helper.cmd
```

Menu choice 2 installs the plugin skills from `skills\` into `SKILLS_DEST`: one link per skill. Menu choice 1 links both external collections, pstack and skills-mattpocock, into the same folder. The first run asks four questions and writes the answers to `helper_custom.cmd`.

</canonical-block>

## Marketplace and other agent hosts

These routes install the plugin bundle of 12 skills; the marketplace routes update themselves. Lead with the routes that update themselves. Fall back to skills.sh, labelled "manual updates", only for agents that have no such install. Call a route managed only if it updates without the user running a command. Put any one-time opt-in beside its install command. Never promise "instant".

Claude Code installs from its official marketplace, `claude-plugins-official`. Every other managed route installs from this repo's own marketplace, `.claude-plugin/marketplace.json` and `plugin.json`. Those routes reinstall only when the `version` in `plugin.json` changes, which is bumped by hand: `package.json` holds the real version and `npm run sync-version` copies it across.

| Agent         | Route                            | Updates itself?                                                  |
| ------------- | -------------------------------- | ---------------------------------------------------------------- |
| Claude Code   | `@claude-plugins-official`       | Yes, by default                                                  |
| Codex         | `@audioscavenger` marketplace    | Yes, at startup, by default                                      |
| Copilot CLI   | `@audioscavenger` marketplace    | Yes, after a one-time `autoUpdate: true`                         |
| VS Code       | Chat: Install Plugin From Source | Yes, daily, by default                                           |
| Gemini CLI    | `gemini skills install` (copies) | No. A Gemini extension would need a flat `skills/<name>/` layout |
| Everyone else | skills.sh                        | No. Run `npx skills update`, and re-run `add` for new skills     |

Sources (2026-10-08): Codex `core-plugins/src/manager.rs`; Copilot [cli-config-dir-reference](https://docs.github.com/en/copilot/reference/copilot-cli-reference/cli-config-dir-reference); VS Code `pluginAutoUpdate.ts`; Gemini `skillLoader.ts`.

Nobody has run Auggie, Droid, Qwen or Goose against this repo, so they stay on skills.sh until someone does.

## Claude Code

> **Deferred at 1.5.0:** the official listing is not registered, and the route depends on another host. Prerequisite: registering and verifying this route.

<canonical-block name="claude-code">

```bash
claude plugin install audioscavenger-skills@claude-plugins-official
```

Updates itself by default.

</canonical-block>

This is the route the README lists; it is verified against the public Gitea repo:

<canonical-block name="claude-code-own-marketplace">

```
/plugin install audioscavenger-skills --marketplace https://gitea.derewonko.com/audioscavenger/skills.git
```

Works in one step on Claude Code 2.1.275 or later. Reinstalls only when the `version` in `plugin.json` changes.

</canonical-block>

## Codex

> **Deferred at 1.5.0, this owner/repo form:** it depends on a GitHub host. Prerequisite: registering and verifying this route. The README lists the same pair with the marketplace source as a git URL (the form Codex documents for any HTTP(S) git host): `codex plugin marketplace add https://gitea.derewonko.com/audioscavenger/skills.git` then `codex plugin add audioscavenger-skills@audioscavenger`.

<canonical-block name="codex">

```bash
codex plugin marketplace add audioscavenger/skills
codex plugin add audioscavenger-skills@audioscavenger
```

Updates itself at startup.

</canonical-block>

## GitHub Copilot (CLI and VS Code)

> **Deferred at 1.5.0, the owner/repo marketplace route:** it depends on a GitHub host. Prerequisite: registering and verifying this route. **Not deferred:** the VS Code install-from-source line below (the Gitea URL); the README lists it as the VS Code route.

Use the marketplace, not `copilot plugin install audioscavenger/skills`. Copilot has deprecated direct repo installs, and they can't auto-update. The `extraKnownMarketplaces` entry follows the documented schema, but nobody has run it yet.

<canonical-block name="copilot">

```bash
copilot plugin marketplace add audioscavenger/skills
copilot plugin install audioscavenger-skills@audioscavenger
```

Then, once, add to `~/.copilot/settings.json`:

```json
{
  "extraKnownMarketplaces": {
    "audioscavenger": {
      "source": { "source": "github", "repo": "audioscavenger/skills" },
      "autoUpdate": true
    }
  }
}
```

In VS Code, run **Chat: Install Plugin From Source** and enter `https://gitea.derewonko.com/audioscavenger/skills.git`. It updates daily.

</canonical-block>

## Gemini CLI

This is the route the README lists; it is verified against the public Gitea repo.

Gemini doesn't read `.claude-plugin`, and `--path` takes one bucket. Pointing it at `skills/` gives exactly the shipped set.

<canonical-block name="gemini">

```bash
gemini skills install https://gitea.derewonko.com/audioscavenger/skills.git --path skills/
```

Re-run the command to update.

</canonical-block>

## Every other agent, or editable files (skills.sh)

> **Deferred at 1.5.0:** skills.sh cannot pull from this Gitea repo (no listing exists), so the README does not list it. Prerequisite: registering and verifying this route. Until then, the universal fallback is the Windows Helper clone route.

`-a` preselects the agent. Each agent in the comment was run on 2026-10-07. Prefer skills.sh to an agent's own repo installer, such as `amp skill add` or `pi install git:...`.

<canonical-block name="other-agents">

```bash
npx skills@latest add audioscavenger/skills -a <agent>  # cursor, opencode, devin, windsurf, amp, pi; omit -a to choose
```

When the installer asks which skills to take, include `setup-skills`. To update, run `npx skills@latest update`, and re-run `add` to pick up new skills.

</canonical-block>

Use the single-skill form wherever one skill is named on its own. Skill pages don't use this block, because ai-hero renders the install widget above the page body. See [writing-docs.md](./writing-docs.md).

<canonical-block name="skills-sh-one-skill">

```bash
npx skills@latest add audioscavenger/skills --skill=<name>
```

```bash
npx skills@latest update <name>
```

</canonical-block>

`skills@latest` is the pinned spelling everywhere.

## The two routes are exclusive

The plugin is a managed, read-only bundle you subscribe to. skills.sh writes files you own and edit. Installing both leaves the user with every skill twice: always say "pick one".
