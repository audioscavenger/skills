One skill per directory under `skills/`, each with a `SKILL.md` and an
`agents/openai.yaml`. Run `scripts/link-skills.sh` after adding, renaming, or
removing a skill: it links everything into `~/.claude/skills` and
`~/.agents/skills`, so installed skills follow a `git pull`.

Repo engineering rules are in [.agents/repo-rules.md](.agents/repo-rules.md).
Read it before adding, promoting, or removing a skill.

- Adding or promoting a skill is two edits: `plugin.json`'s `skills` array, and
  one linked line in `README.md`. See repo-rules for the rest.
- Invocation (user-invoked vs model-invoked) and the `openai.yaml` fields that
  pair with it: [.agents/invocation.md](.agents/invocation.md).
- Long-form docs for a shipped skill, with the template and section order:
  [.agents/writing-docs.md](.agents/writing-docs.md).
- Install commands for other agents: [.agents/install-block.md](.agents/install-block.md).

`package.json` holds the version; run `npm run sync-version` after changing it.
`npm test` covers the yt-transcript config layer and the version sync.

No em dashes in any prose in this repo. Machine-wide file, encoding, and
line-ending rules live in the global `~/.config/opencode/AGENTS.md`.

Add a `CHANGELOG.md` entry for any change here, agent-made ones included, and
write it in the format already in the file: Call the Skill tool with
"changelog" for the rules.

Domain vocabulary is [GLOSSARY.md](GLOSSARY.md) with decisions in
[.agents/tasks/adr/](.agents/tasks/adr/).
Issue tracker and triage: [.agents/issue-tracker.md](.agents/issue-tracker.md)
and [.agents/triage-labels.md](.agents/triage-labels.md).
- Tasks and decision records live under `.agents/tasks/`, numbered and shared
  across `todo/`, `done/` and `adr/`. See
  `.agents/tasks/README.md` for the counter and the naming convention.