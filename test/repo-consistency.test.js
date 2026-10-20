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
const ADR_DIR = path.join(REPO, 'docs', 'adr');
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

test('ADR files exist and are numbered sequentially', () => {
  const files = fs.readdirSync(ADR_DIR).filter(f => f.endsWith('.md')).sort();
  assert.ok(files.length >= 1, 'no ADR files found');
  // Strictly sequential, zero-padded, no gaps
  const nums = files.map(f => parseInt(f.split('-')[0], 10));
  for (let i = 0; i < nums.length; i++) {
    assert.equal(nums[i], i + 1, `ADR ${files[i]} should be numbered ${String(i + 1).padStart(4, '0')}`);
  }
});

test('each ADR has Status and Date headers', () => {
  const files = fs.readdirSync(ADR_DIR).filter(f => f.endsWith('.md'));
  for (const file of files) {
    const content = fs.readFileSync(path.join(ADR_DIR, file), 'utf8');
    assert.match(content, /^# ADR \d{4}: .+\n/, `ADR ${file} missing header`);
    assert.match(content, /^\*\*Status:\*\* .+$/m, `ADR ${file} missing Status:`);
    assert.match(content, /^\*\*Date:\*\* .+$/m, `ADR ${file} missing Date:`);
  }
});

test('no ADR references task numbers', () => {
  const files = fs.readdirSync(ADR_DIR).filter(f => f.endsWith('.md'));
  for (const file of files) {
    const content = fs.readFileSync(path.join(ADR_DIR, file), 'utf8');
    const lines = content.split('\n');
    for (const line of lines) {
      // Skip the header line which contains the ADR number itself
      if (line.startsWith('### ADR ') && line.includes(file.replace('.md', ''))) {
        continue;
      }
      assert.ok(!/task\s+\d{4}/i.test(line), `ADR ${file} contains task reference: ${line}`);
      assert.ok(!/ADR:\s+\d{4}/.test(line), `ADR ${file} contains ADR self-reference: ${line}`);
    }
  }
});

test('AGENTS.md relative links resolve to existing files', () => {
  const content = fs.readFileSync(path.join(REPO, 'AGENTS.md'), 'utf8');
  const lines = content.split('\n');
  const linkRe = /\[([^\]]*)\]\(([^)]+)\)/g;
  const missing = [];
  lines.forEach((line, i) => {
    let m;
    linkRe.lastIndex = 0;
    while ((m = linkRe.exec(line)) !== null) {
      const href = m[2].trim();
      if (/^(https?:|mailto:|#)/.test(href)) continue;
      const target = href.split('#')[0];
      if (!target) continue;
      const resolved = path.resolve(REPO, target);
      if (!fs.existsSync(resolved)) {
        missing.push(`AGENTS.md:${i + 1}: ${href}`);
      }
    }
  });
  assert.deepEqual(missing, [], `Broken relative links in AGENTS.md:\n${missing.join('\n')}`);
});