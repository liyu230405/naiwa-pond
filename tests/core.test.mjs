import { test } from 'node:test';
import assert from 'node:assert/strict';
import { runInNewContext } from 'node:vm';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import {
  mkdirSync,
  mkdtempSync,
  readFileSync,
  writeFileSync,
  existsSync,
  rmSync,
  symlinkSync,
} from 'node:fs';
import { build, assertPetId, loadArt, writeBuild, defaultPet, sha256 } from '../tools/build.mjs';
import { emotionLibrary } from '../src/emotions.js';
import { release, officialHash, adapt } from '../tools/adapter.mjs';
import { selectedFrom, manage } from '../tools/pond.mjs';

function fixture(t) {
  const dir = mkdtempSync(join(tmpdir(), 'pond-test-'));
  t.after(() => rmSync(dir, { force: true, recursive: true }));
  mkdirSync(join(dir, 'scripts'));
  writeFileSync(join(dir, 'VERSION'), release + '\n');
  return { dir, script: join(dir, 'scripts/injector.mjs') };
}
test('every emotion and reunion fits the six-column atlas', () => {
  const { storyIDs, STORY_N, moods, moodSteps, returning } = emotionLibrary();
  const { storyMap, head } = loadArt();
  assert.equal(STORY_N, 9);
  assert.deepEqual(Object.keys(storyMap), storyIDs);
  for (const key of storyIDs) {
    const row = storyMap[key];
    assert.equal(row.length, 6);
    assert.ok(row[moods[key][1]]);
    for (const [x, y, left, w, h] of row) {
      assert.ok(
        x >= 0 && x < 192 && y >= 0 && y < 208 && left > 0 && left + w < 192 && y + h < 208,
      );
    }
    for (const [c, ms] of moodSteps[key]) {
      assert.ok(row[c]);
      assert.ok(ms >= 80);
    }
  }
  for (const route of Object.values(returning))
    for (const [k, i, ms] of route) {
      assert.ok(storyMap[k][i]);
      assert.ok(ms > 0);
    }
  assert.equal(Object.keys(head).length, 74);
});
test('the desktop bundle refuses main chat, external pages and preview fixtures', () => {
  const { bundle } = build();
  for (const [protocol, search] of [
    ['app:', '?initialRoute=/conversation'],
    ['https:', '?initialRoute=/avatar-overlay'],
    ['file:', '?initialRoute=/avatar-overlay'],
  ]) {
    const location = { protocol, search, pathname: '/index.html' };
    assert.equal(runInNewContext(bundle, { location, URLSearchParams }), 'not-pet');
  }
  assert.doesNotMatch(bundle, /\b(?:fetch|XMLHttpRequest|WebSocket|sendBeacon|eval)\s*\(/);
});
test('build is deterministic, private configuration is not needed', (t) => {
  const { dir } = fixture(t),
    output = join(dir, 'offline');
  const before = writeBuild(output);
  assert.equal(writeBuild(output), before);
  const html = readFileSync(join(output, 'naiwa-pond-preview.html'), 'utf8');
  assert.match(html, /connect-src 'none'/);
  assert.doesNotMatch(html, /\/\* @(mount|moods) \*\/|file:\/\/\/|data-codex-pet-id="pet_/);
  assert.match(html, /data-naiwa-fixture/);
  assert.match(html, /data:image\/webp;base64,/);
  assert.notEqual(build('custom:another').revision, before);
});
test('only an explicit, bounded pet key can be bound', () => {
  assert.equal(assertPetId(defaultPet), defaultPet);
  const probe = 'pet_' + 'b'.repeat(32);
  assert.equal(
    selectedFrom("[desktop]\r\nselected-avatar-id = '" + probe + "' # example\r\n"),
    probe,
  );
  for (const x of [
    'codex',
    'custom:',
    'custom:../test',
    'pet_1234',
    'custom:a b',
    'custom:\nignored',
    'pet_' + 'b'.repeat(101),
  ])
    assert.throws(() => assertPetId(x));
  for (const x of [
    '[other]\nselected-avatar-id="custom:naifrog"',
    '[desktop]\nselected-avatar-id="default"',
    '[desktop]\nselected-avatar-id="custom:a"\nselected-avatar-id="custom:b"',
  ])
    assert.throws(() => selectedFrom(x));
});
test('a different version, a modified script and a symlink all fail closed', (t) => {
  const { dir, script } = fixture(t);
  writeFileSync(script, 'untouched');
  assert.throws(() => manage(dir, 'install', { apply: true }), /Unrecognized/);
  assert.equal(readFileSync(script, 'utf8'), 'untouched');
  writeFileSync(join(dir, 'VERSION'), '0.0.0');
  assert.throws(() => manage(dir, 'install', { apply: true }), /supports only/);
  writeFileSync(join(dir, 'VERSION'), release);
  rmSync(script);
  symlinkSync(join(dir, 'VERSION'), script);
  assert.throws(() => manage(dir, 'install', { apply: true }), /ordinary/);
  assert.equal(readFileSync(join(dir, 'VERSION'), 'utf8'), release);
  assert.equal(existsSync(join(dir, 'naiwa-pond-backup')), false);
});
test('the patcher rejects partial matches', () => {
  assert.throws(() => adapt('async function runWatch(options) {', defaultPet), /original/);
});
test(
  'optional upstream round trip runs only on a temporary copy',
  { skip: !process.env.POND_STOCK_FILE },
  (t) => {
    const { dir, script } = fixture(t);
    const stock = readFileSync(process.env.POND_STOCK_FILE, 'utf8');
    assert.equal(sha256(stock), officialHash);
    writeFileSync(script, stock);
    assert.match(manage(dir, 'install'), /Would install/);
    assert.equal(existsSync(join(dir, 'naiwa-pond-backup')), false);
    assert.equal(readFileSync(script, 'utf8'), stock);
    assert.match(manage(dir, 'install', { apply: true }), /Installed/);
    const enhanced = readFileSync(script, 'utf8');
    assert.equal(enhanced, adapt(stock, defaultPet).text);
    assert.ok(enhanced.includes('cleanupExcludedSurface(session)'));
    assert.ok(enhanced.includes('pet controls ready'));
    assert.equal(manage(dir, 'install', { apply: true }), 'Already installed.');
    assert.match(manage(dir, 'status'), /installed/);
    writeFileSync(script, enhanced + '// external change');
    assert.throws(() => manage(dir, 'restore', { apply: true }), /Refusing/);
    writeFileSync(script, enhanced);
    assert.match(manage(dir, 'restore', { apply: true }), /Restored/);
    assert.equal(readFileSync(script, 'utf8'), stock);
    assert.equal(manage(dir, 'restore', { apply: true }), 'Already original.');
  },
);
