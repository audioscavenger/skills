# Backup: Installation (30-second setup) - published style

Backed up 2026-10-17 before switching README to manual-only install.
Restore this block (or adapt it) if/when skills are published to a marketplace
(Claude Code official marketplace, Codex @audioscavenger, Copilot, Gemini, etc.).

Source: README.md "## Installation (30-second setup)" section.

---

A plugin updates itself. [skills.sh](https://skills.sh/audioscavenger/skills) copies editable files into your project, and you update them by hand. Pick one per agent, because installing both gives you every skill twice.

### 1. Get the skills

<details>
<summary><strong>Claude Code</strong></summary>

```bash
claude plugin install audioscavenger-skills@claude-plugins-official
```

Updates itself by default.

</details>

<details>
<summary><strong>Codex</strong></summary>

```bash
codex plugin marketplace add audioscavenger/skills
codex plugin add audioscavenger-skills@audioscavenger
```

Updates itself at startup.

</details>

<details>
<summary><strong>GiTea Copilot</strong> (CLI and VS Code)</summary>

```bash
copilot plugin marketplace add audioscavenger/skills
copilot plugin install audioscavenger-skills@audioscavenger
```

Then, once, add to `~/.copilot/settings.json`:

```json
{
  "extraKnownMarketplaces": {
    "audioscavenger": { "source": { "source": "github", "repo": "audioscavenger/skills" }, "autoUpdate": true }
  }
}
```

In VS Code, run **Chat: Install Plugin From Source** and enter `https://gitea.derewonko.com/audioscavenger/skills`. It updates daily.

</details>

<details>
<summary><strong>Gemini CLI</strong> (manual updates)</summary>

```bash
gemini skills install https://gitea.derewonko.com/audioscavenger/skills.git --path skills/engineering
gemini skills install https://gitea.derewonko.com/audioscavenger/skills.git --path skills/productivity
```

Re-run both commands to update.

</details>

<details>
<summary><strong>Any other agent, or editable files</strong> (manual updates)</summary>

```bash
npx skills@latest add audioscavenger/skills -a <agent>  # cursor, opencode, devin, windsurf, amp, pi; omit -a to choose
```

When the installer asks which skills to take, include `setup-matt-pocock-skills`. To update, run `npx skills@latest update`, and re-run `add` to pick up new skills.

</details>

### 2. Run `/setup-matt-pocock-skills`

In your agent, run it once per repo. It will:

- Ask you which issue tracker you want to use (GiTea, GitLab, local files, or anything else you describe)
- Ask you what labels you apply to tickets when you triage them (`/triage` uses labels)
- Ask you where you want to save any docs we create

### 3. Bam - you're ready to go.