/*
 * Repo consistency checks that are not about ytt.js.
 *
 * The version check exists because the bump is manual: package.json and
 * .claude-plugin/plugin.json each carry a version, and the plugin manifest is
 * what a Claude Code user actually installs. Editing one and forgetting the
 * other ships a stale version to everyone, and nothing else in the repo would
 * notice. `npm run check-version` verifies the pair; this file makes sure that
 * command keeps working and keeps passing.
 *
 * Run with: npm test
 */

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { spawnSync } = require('node:child_process');

const REPO = path.join(__dirname, '..');
const SYNC_SCRIPT = path.join(REPO, 'scripts', 'sync-plugin-version.mjs');
const readJson = (...parts) => JSON.parse(fs.readFileSync(path.join(REPO, ...parts), 'utf8'));

test('package.json and plugin.json agree on the version', () => {
  const pkg = readJson('package.json').version;
  const plugin = readJson('.claude-plugin', 'plugin.json').version;
  assert.equal(
    plugin, pkg,
    `plugin.json says ${plugin}, package.json says ${pkg}. Run: npm run sync-version`,
  );
});

test('npm run check-version passes', () => {
  // Proves the wiring itself, not just the invariant: a renamed script or a
  // broken path would otherwise make the check quietly stop running.
  const r = spawnSync(process.execPath, [SYNC_SCRIPT, '--check'], { encoding: 'utf8' });
  assert.equal(r.status, 0, r.stderr || r.stdout);
});

test('npm run sync-version is wired to the script', () => {
  const { scripts } = readJson('package.json');
  assert.equal(scripts['check-version'], 'node scripts/sync-plugin-version.mjs --check');
  assert.equal(scripts['sync-version'], 'node scripts/sync-plugin-version.mjs');
});