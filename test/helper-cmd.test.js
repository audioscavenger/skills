"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const { spawnSync } = require("node:child_process");
const os = require("node:os");

if (process.platform !== "win32") {
  test("helper-cmd integration test skipped on non-win32 platform", () => {
    assert.ok(true);
  });
} else {
  const REPO = path.join(__dirname, "..");

  function runHelper(sandbox, answers) {
    // A piped stdin loses lines between prompts on cmd.exe, so the answers go
    // through a file and a redirect, which the menu scripts read reliably.
    const answersFile = path.join(sandbox, "answers.txt");
    fs.writeFileSync(answersFile, answers);

    return spawnSync("cmd.exe", ["/c", "helper.cmd < answers.txt"], {
      cwd: sandbox,
      encoding: "utf8",
    });
  }

  function runGit(repoDir, args) {
    return spawnSync(
      "git",
      [
        "-C",
        repoDir,
        "-c",
        "user.email=test@example.com",
        "-c",
        "user.name=Test User",
        ...args,
      ],
      {
        encoding: "utf8",
      }
    );
  }

  test("helper-cmd integration test runs against sandbox", () => {
    const pid = process.pid;
    const sandbox = path.join(os.tmpdir(), `helper-cmd-test-${pid}`);

    fs.rmSync(sandbox, { recursive: true, force: true });
    fs.mkdirSync(sandbox, { recursive: true });

    try {
      const copyDirNames = ["lib", "scripts", "skills"];

      for (const name of copyDirNames) {
        fs.cpSync(path.join(REPO, name), path.join(sandbox, name), {
          recursive: true,
        });
      }

      fs.copyFileSync(
        path.join(REPO, "helper.cmd"),
        path.join(sandbox, "helper.cmd")
      );

      const destDir = path.join(sandbox, "dest");
      const cursorPluginsDir = path.join(sandbox, "cursor-plugins-repo");
      fs.mkdirSync(cursorPluginsDir, { recursive: true });
      const pstackAgentsDir = path.join(cursorPluginsDir, "pstack", "agents");
      fs.mkdirSync(pstackAgentsDir, { recursive: true });
      fs.writeFileSync(path.join(pstackAgentsDir, "dummy1.json"), "{}");
      fs.writeFileSync(path.join(pstackAgentsDir, "dummy2.json"), "{}");

      const customContent = [
        "@echo off",
        `set "SKILLS_DEST=${destDir}"`,
        `set "REPO_ROOTS=${sandbox}"`,
        `set "CURSOR_PLUGINS=${cursorPluginsDir}"`,
        'set "SKILLS_MATTPOCOCK="',
        'set "SKIP_REPOS=cursor-plugins,skills-mattpocock"',
        "",
      ].join("\r\n");

      fs.writeFileSync(path.join(sandbox, "helper_custom.cmd"), customContent);

      const testRepo = path.join(sandbox, "repo");
      fs.mkdirSync(testRepo, { recursive: true });
      runGit(testRepo, ["init", "-b", "main"]);
      runGit(testRepo, ["config", "commit.gpgsign", "false"]);

      const legacySkillsDir = path.join(testRepo, ".agents", "skills");
      fs.mkdirSync(path.join(legacySkillsDir, "ecs-craft"), {
        recursive: true,
      });
      fs.writeFileSync(
        path.join(legacySkillsDir, "ecs-craft", "SKILL.md"),
        "# ecs-craft"
      );

      fs.mkdirSync(path.join(legacySkillsDir, "cursor-plugins"), {
        recursive: true,
      });
      fs.writeFileSync(
        path.join(legacySkillsDir, "cursor-plugins", "x"),
        "legacy"
      );
      fs.mkdirSync(path.join(legacySkillsDir, "php-craft"), {
        recursive: true,
      });
      fs.writeFileSync(
        path.join(legacySkillsDir, "php-craft", "SKILL.md"),
        "# php-craft"
      );

      fs.writeFileSync(
        path.join(testRepo, ".gitmodules"),
        '[submodule ".agents/skills/cursor-plugins"]\n\tpath = .agents/skills/cursor-plugins\n\turl = https://example.com/cursor-plugins.git\n'
      );
      fs.writeFileSync(path.join(testRepo, "README.md"), "# Test Repo");

      runGit(testRepo, ["add", "."]);
      runGit(testRepo, ["commit", "-m", "Initial commit"]);

      fs.mkdirSync(destDir, { recursive: true });
      const skillName = "ecs-craft";
      const skillSrc = path.join(sandbox, "skills", skillName);
      const skillLink = path.join(destDir, skillName);
      const mklinkRes = spawnSync(
        "cmd.exe",
        ["/c", "mklink", "/D", skillLink, skillSrc],
        { encoding: "utf8" }
      );
      assert.equal(
        mklinkRes.status,
        0,
        `mklink failed: ${mklinkRes.stderr || mklinkRes.stdout}`
      );

      const answers = "1\r\n1\r\n0\r\n2\r\n1\r\n0\r\n";
      const runRes = runHelper(sandbox, answers);
      assert.equal(
        runRes.status,
        0,
        `helper.cmd failed: ${runRes.stderr || runRes.stdout}`
      );

      const statLink = fs.lstatSync(skillLink);
      assert.ok(
        statLink.isSymbolicLink() || statLink.isDirectory(),
        "destination link should exist"
      );

      // 2) assert the destination link's target resolves into skills/
      const linkTarget = fs.readlinkSync(skillLink);
      assert.ok(
        linkTarget.includes("skills") ||
          path.resolve(destDir, linkTarget).includes("skills"),
        "destination link target resolves into skills/"
      );

      // 3) assert the installer table prints 'yes' for the linked skill
      assert.match(
        runRes.stdout,
        /ecs-craft\s+yes/,
        "installer table prints 'yes' for installed skill"
      );

      // 4) assert that wiring a repo on a non-default feature branch is refused and unchanged
      runGit(testRepo, ["checkout", "-b", "feature/test-branch"]);
      const runResFeature = runHelper(sandbox, "2\r\n1\r\n0\r\n");
      assert.match(
        runResFeature.stdout,
        /Refused/,
        "wiring on non-default feature branch is refused"
      );
      const branchRes = runGit(testRepo, ["rev-parse", "--abbrev-ref", "HEAD"]);
      assert.equal(
        branchRes.stdout.trim(),
        "feature/test-branch",
        "repo branch is unchanged"
      );
      runGit(testRepo, ["checkout", "main"]);

      const agentsMdPath = path.join(testRepo, "AGENTS.md");
      assert.ok(fs.existsSync(agentsMdPath), "AGENTS.md should exist");
      const agentsMdContent = fs.readFileSync(agentsMdPath, "utf8");
      assert.match(
        agentsMdContent,
        /## Engineering Principles/,
        "AGENTS.md should have Engineering Principles section"
      );

      const engPrinPath = path.join(
        testRepo,
        "docs",
        "engineering-principles.md"
      );
      assert.ok(
        fs.existsSync(engPrinPath),
        "engineering-principles.md should exist"
      );
      const engPrinContent = fs.readFileSync(engPrinPath, "utf8");
      assert.equal(
        engPrinContent.includes("@SKILLS_DEST@"),
        false,
        "no @SKILLS_DEST@ left in engineering-principles.md"
      );

      const targetAgentsDir = path.join(testRepo, ".agents", "agents");
      assert.ok(
        fs.existsSync(path.join(targetAgentsDir, "dummy1.json")),
        "dummy1.json should exist in .agents/agents"
      );
      assert.ok(
        fs.existsSync(path.join(targetAgentsDir, "dummy2.json")),
        "dummy2.json should exist in .agents/agents"
      );

      assert.equal(
        fs.existsSync(path.join(legacySkillsDir, "ecs-craft")),
        false,
        "ecs-craft should be removed"
      );
      assert.equal(
        fs.existsSync(path.join(legacySkillsDir, "cursor-plugins")),
        false,
        "cursor-plugins should be removed"
      );
      assert.equal(
        fs.existsSync(path.join(legacySkillsDir, "php-craft")),
        true,
        "a skill not installed in the destination must stay"
      );

      assert.equal(
        fs.existsSync(path.join(testRepo, ".gitmodules")),
        false,
        ".gitmodules should be gone"
      );

      const logRes = runGit(testRepo, ["rev-list", "--count", "HEAD"]);
      assert.equal(
        logRes.stdout.trim(),
        "2",
        "repo should have exactly two commits"
      );

      const statusRes = runGit(testRepo, ["status", "--porcelain"]);
      assert.equal(statusRes.stdout.trim(), "", "repo tree should be clean");

      const runRes2 = runHelper(sandbox, "2\r\n1\r\n0\r\n");
      assert.equal(runRes2.status, 0);
      const logRes2 = runGit(testRepo, ["rev-list", "--count", "HEAD"]);
      assert.equal(
        logRes2.stdout.trim(),
        "2",
        "repo should still have two commits on second run"
      );
      const statusRes2 = runGit(testRepo, ["status", "--porcelain"]);
      assert.equal(
        statusRes2.stdout.trim(),
        "",
        "repo tree should remain clean on second run"
      );
      assert.ok(
        runRes2.stdout.includes("Nothing stageable") ||
          runRes2.stdout.includes("nothing to commit") ||
          runRes2.stdout.includes("Commit: Skipped"),
        "should report nothing to commit"
      );
    } finally {
      fs.rmSync(sandbox, { recursive: true, force: true });
    }
  });
}
