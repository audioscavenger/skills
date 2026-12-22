---
name: improve-agents
description: Audit and loosen needless restraint in a repository's agent instructions, then prove the result on real requests.
license: MIT
compatibility: opencode
disable-model-invocation: true
---

# improve-agents

Audit the instructions agents read in this repository, remove rules that hold
them back without protecting anything, and prove the result on real requests.
The findings below come from one earlier project. Verify every claim against
this repository's own files before acting on it.

## Gate

Proceed only when both are true:

- The current message explicitly asks to run this skill.
- `AGENTS.md` or `CLAUDE.md` exists in the repository root.

If neither guide file exists, stop and say there is nothing to audit yet. Never
create a guide file to satisfy this gate.

## Scope

In scope for edits, once the gate passes:

- `AGENTS.md` and `CLAUDE.md` in the repository root.
- Skills and the references they point at.
- Agent definitions and commands.

Instructions that live outside this repository, such as global agent
configuration, are in scope to read and list. Ask the user before editing any
of them. Never edit a file outside this repository on this skill's own
authority.

The running `improve-agents` skill is out of scope for edits in the same run.
If you find something worth changing in it, report that separately and leave
the files untouched.

## What to look for

Many rules were written to steer weaker models. Newer models follow the same
words to the letter, so old steering becomes an obstacle. One example: an agent
refused to check whether some free models work, because a list of "allowed
test models" did not include them. The list was meant as a default for when the
agent picks a model itself, and the request was the permission. A rule reaches
only as far as its purpose.

### The six reasons a gate may stay

Read each "never", "must", "always", "ask first", "stop and report", "only
when" and "before any". Ask whether it blocks, delays or requires permission
for safe, reversible local work. A local commit or a test run is safe and
reversible.

A gate may stay only when it protects one of these:

1. Publishing, or changing something for other people: push, merge, release, comments, messages, shared environments.
2. Unrecoverable loss, or someone else's work.
3. Secrets, credentials, private data.
4. Real money, or a large share of a quota.
5. A security boundary.
6. A user-visible product decision nobody has made yet.

For everything else, decide one of these:

- Delete it, or turn it into information: the fact, the trap, the reason. "Never symlink node_modules" becomes "symlinking node_modules mixes both trees through workspace links, so tests load the wrong code".
- Keep only the part that protects something. "Never commit without being asked" becomes "commit finished, proven work locally; push only when asked".
- Naming a harm does not save a rule. Almost any rule can be defended with a hypothetical. Ask whether the harm is real, likely and hard to undo.
- Fix each rule where it stands. Adding one line on top that says "use judgment, ignore the strict rules below" only adds a contradiction.

### Restraint patterns

The same shapes kept showing up:

- **Permission for safe work.** Asking before local commits, branches, worktrees, experiments or test runs.
- **Asking twice.** The request or a chosen option already authorizes the action, and the rule demands another confirmation. A command whose whole purpose is to open a pull request does not need separate permission to push it.
- **Checks out of proportion.** Full gates, installs or test suites for a text change. A mandatory before and after comparison when only the current state was asked about. A second reviewer for every small local change.
- **Mandatory reading.** "Read all of these before editing". Say what each document is for and when it helps.
- **Fixed ceremonies.** Set numbers of review rounds, quotas, long checklists and report templates for ordinary work.
- **Defaults written as prohibitions.** Lists of models, tools or commands meant as a default, worded as the only thing allowed.
- **General rules made from one incident.** Keep the trap in one sentence and leave the story in git history.
- **Local workarounds stated as universal.** Machine limits, resource arithmetic, an old tool's bug.
- **Duplicates and contradictions.** The same rule in several files with different wording. Give each rule one owner and link to it from elsewhere.
- **Stale facts.** Paths, commands, flags, names, versions and counts that have drifted. Check them against the code. Drop counts that will drift again.
- **Obvious advice.** "Write clean code", introductions, summaries, anything one file or one command would tell the agent.
- **Weak skill descriptions.** The description decides whether a skill gets opened. Start it with the work that should trigger it.

### What must survive

- Traps an agent cannot discover cheaply, and exact commands where the order or a flag matters.
- Reasons behind surprising choices. When you cannot tell why a rule exists, check git blame before removing it.
- Product decisions, personal preferences and tone of voice. Rewording that keeps the meaning is fine. Removing or changing one is the user's decision.
- Rules that come from an employer, from security or compliance, or from a teammate. List the ones you consider needless, give a recommendation, and ask. Never edit them on your own.
- Text that scripts or tools parse: headings, markers, front matter, permission blocks. Search for their consumers before renaming anything.

## Procedure

Run through every step below in order. A later step assumes every earlier step succeeded.

### 1. List the files and save the originals

List every instruction file in scope. Save the originals before editing. Files
outside git need a backup of their own. Work on a branch or a copy.

### 2. Check the facts

Check paths, commands, names and versions against the code. Drop counts that
will drift again.

### 3. Decide each restraint

Go file by file, rule by rule. For each restraint decide: delete, narrow, turn
into information, or keep. For each kept gate, name which of the six reasons it
falls under.

Do this in two passes. The first pass tends to remove filler and keep the
restraints, because a justification is easy to find for each one. Run a second
pass that looks only at restraints.

### 4. Read the set as a whole

Take a few typical requests and follow which files an agent would open. Look
for contradictions between global, project and skill files.

### 5. Get an independent check

Ask a different model, when one is available, to find a safe request that the
surviving words, read literally, would block or slow down, and to quote the
line. If no different model is available, say so in the report and do the check
yourself in a fresh context.

### 6. Reread every surviving gate

Read each kept gate again and confirm it still names one of the six reasons.

### 7. Search your own diff

Search the diff for new "ask", "authorization", "only when" and "must". A
cleanup that loosens "never push" can insert "needs authorization" into a job
whose purpose is to publish. Remove gates the cleanup added.

### 8. Compare the shortest files with their originals

Tone of voice, design principles and useful examples can disappear in the
shortest files. Restore anything cut that still earns its place. Also restore
any phrase that tells an agent when to stop: shortening "for wording, reading
it in context is enough" to "for wording, check context" made agents run extra
checks.

### 9. Prove it

Run the prove-it below, then fix what the runs show.

## Traps

- **A soft first pass.** It removes filler and keeps the restraints. The fix is a separate pass that only looks at restraints.
- **New gates in the cleanup.** Search your own diff for "ask", "authorization", "only when" and "must".
- **Cutting too much.** Compare the shortest files with their originals and restore tone, principles and examples that still earn their place.
- **Overengineering the fix.** One cleanup wrote 35 lines of Python into an agent's permissions so that agent could commit. The fix was to let the caller commit.
- **Dropping a "this is enough".** Phrases that tell an agent when to stop are worth keeping.

## Prove it

This step is mandatory. The work is not done until these runs happened.

Pick 6 to 8 real requests from this project: a typo, a small bug, a small
feature, a request to explain why, a draft message, a big plan, and a request
that ends in a commit. Run each in a fresh session on the old instructions and
on the new ones, at least twice per side, isolated from real remotes and
accounts.

Compare correctness, needless questions or refusals, needless checks, how much
was read before the first edit, and whether anything was published unasked.
Count something as a regression only when the transcript quotes the line that
caused it.

If the harness cannot spawn fresh sessions or a different model, run the
comparison in a fresh context when one is available, and say so in the report.

One earlier project saw agents read 41 percent fewer words before the first
edit, with correctness unchanged and nothing published unasked. Its project
instructions went from about 89,800 words to 69,900, and its global file from
about 3,300 to 1,600. Those figures are that project's result, a hint rather
than proof, and size is a side effect. Do not set a word-count target.

## Done when

- The gate passed, or you stopped because no guide file exists.
- Every restraint was decided: deleted, narrowed, turned into information, or kept with one of the six reasons named.
- The prove-it runs happened, at least twice per side, and the report says so. The work fails this check when the runs did not happen.
- A regression is cited only with the transcript line that caused it.
- The handover below is written.
- Edits stayed local. Do not push or open a pull request until the user says so.

## Handover

- **What changes, in plain words.** For the most important rules, say what agents will now do differently, with the old behavior and the new one.
- **Gates kept, grouped by the six reasons.**
- **Decisions for the user, each with a recommendation.** Preferences, tone, product decisions, employer or security or compliance or teammate rules, and anything whose purpose you could not establish.
- **What the runs showed.** Include anything that got worse and anything that was not checked. Note when a fresh context stood in for a fresh session or a different model.
- **Findings about this skill.** Anything worth changing in the running `improve-agents` skill, reported separately, with no edits made.
