#!/usr/bin/env node
/** Offline installer. The default is a read-only description of the installed version. */
import {
  readFileSync,
  writeFileSync,
  lstatSync,
  existsSync,
  mkdirSync,
  renameSync,
  unlinkSync,
  closeSync,
  openSync,
  fsyncSync,
  fchmodSync,
  rmdirSync,
} from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { homedir } from 'node:os';
import { pathToFileURL } from 'node:url';
import { randomUUID } from 'node:crypto';
import { sha256, defaultPet, assertPetId } from './build.mjs';
import { adapt, officialHash, release } from './adapter.mjs';

function realFile(path, dir = false) {
  const st = lstatSync(path);
  if (st.isSymbolicLink() || (dir ? !st.isDirectory() : !st.isFile()))
    throw Error('Expected an ordinary local ' + (dir ? 'directory.' : 'file.'));
  if (process.getuid && st.uid !== process.getuid())
    throw Error('Expected files owned by the current user.');
  if (!dir && (st.size > 3000000 || st.nlink !== 1))
    throw Error('Unexpected local file size or link count.');
  return st;
}
function atomic(path, content, mode = 0o600) {
  const temp = join(dirname(path), '.naiwa-' + randomUUID());
  let fd = null;
  try {
    fd = openSync(temp, 'wx', 0o600);
    writeFileSync(fd, content);
    fchmodSync(fd, mode);
    fsyncSync(fd);
    closeSync(fd);
    fd = null;
    renameSync(temp, path);
  } finally {
    if (fd !== null) closeSync(fd);
    if (existsSync(temp)) unlinkSync(temp);
  }
}
function readFile(path) {
  realFile(path);
  return readFileSync(path, 'utf8');
}
export function selectedFrom(text) {
  let desktop = false,
    selected;
  for (const raw of text.split(/\r?\n/)) {
    const line = raw.trim();
    if (line.startsWith('[')) {
      desktop = /^\[desktop\]\s*(?:#.*)?$/.test(line);
      continue;
    }
    if (!desktop || !line.startsWith('selected-avatar-id')) continue;
    const match = /^selected-avatar-id\s*=\s*(['"])([a-zA-Z0-9_:.-]+)\1\s*(?:#.*)?$/.exec(line);
    if (!match || selected)
      throw Error('Ambiguous selected pet. Use a simple selected-avatar-id in [desktop].');
    selected = match[2];
  }
  if (!selected) throw Error('No desktop pet is selected.');
  return assertPetId(selected);
}
export function manage(root, command, { petId = defaultPet, apply = false } = {}) {
  if (!['status', 'install', 'restore'].includes(command))
    throw Error('Expected status, install or restore.');
  if (!existsSync(root))
    throw Error('Dream Skin is not installed at the expected location. See README.md.');
  const dir = join(root, 'scripts'),
    state = join(root, 'naiwa-pond-backup'),
    target = join(dir, 'injector.mjs');
  const receipt = join(state, 'receipt.json'),
    original = join(state, 'original.mjs');
  realFile(root, true);
  realFile(dir, true);
  if (readFile(join(root, 'VERSION')).trim() !== release)
    throw Error('This release supports only Dream Skin ' + release + '. No changes made.');
  const info = realFile(target);
  const current = readFile(target),
    digest = sha256(current);
  const stock = digest === officialHash;
  let recorded = null;
  if (existsSync(state)) {
    realFile(state, true);
    if (existsSync(receipt)) {
      recorded = JSON.parse(readFile(receipt));
      if (
        !/^[a-f0-9]{64}$/.test(recorded.installed) ||
        recorded.stock !== officialHash ||
        sha256(readFile(original)) !== officialHash
      )
        throw Error('Local backup did not pass verification. No changes made.');
    } else if (existsSync(original) && sha256(readFile(original)) !== officialHash)
      throw Error('Backup is not the original file.');
  }
  if (!stock && digest !== recorded?.installed)
    throw Error('Unrecognized or edited host. Refusing to overwrite it.');
  if (command === 'status')
    return stock ? 'Original Dream Skin ' + release : 'Naiwa Pond installed · ' + recorded.version;
  if (command === 'restore' && stock) return 'Already original.';
  const base = stock ? current : readFile(original);
  const next = command === 'install' ? adapt(base, petId) : { text: base, revision: 'original' };
  if (sha256(next.text) === digest)
    return command === 'install' ? 'Already installed.' : 'Already original.';
  if (!apply) return 'Checked. Would ' + command + ' the local overlay. Append --apply to write.';
  const check = () => {
    if (sha256(readFile(target)) !== digest)
      throw Error('Host changed during the operation. Aborting.');
  };
  check();
  if (!existsSync(state)) mkdirSync(state, { mode: 0o700 });
  realFile(state, true);
  const lock = join(state, 'busy');
  mkdirSync(lock, { mode: 0o700 });
  try {
    check();
    if (command === 'install') {
      if (!existsSync(original)) atomic(original, base);
      if (sha256(readFile(original)) !== officialHash) throw Error('Backup verification failed.');
      const oldReceipt = existsSync(receipt) ? readFile(receipt) : null;
      const r = { stock: officialHash, installed: sha256(next.text), version: next.revision };
      atomic(receipt, JSON.stringify(r) + '\n');
      try {
        check();
        atomic(target, next.text, info.mode & 0o777);
      } catch (e) {
        if (oldReceipt !== null) atomic(receipt, oldReceipt);
        else unlinkSync(receipt);
        throw e;
      }
    } else {
      check();
      atomic(target, next.text, info.mode & 0o777);
    }
    if (sha256(readFile(target)) !== sha256(next.text))
      throw Error('Unexpected write result. Preserve the backup.');
  } finally {
    rmdirSync(lock);
  }
  return (
    (command === 'install' ? 'Installed.' : 'Restored.') +
    ' Reopen Dream Skin and apply the theme in a fresh session.'
  );
}
export function main(argv) {
  const [command = 'status', ...flags] = argv;
  if (command === '--help' || command === 'help') {
    console.log('node tools/pond.mjs status | install [--current] [--apply] | restore [--apply]');
    return;
  }
  if (process.platform !== 'darwin')
    throw Error(
      'The desktop adapter is for macOS. Run node tools/build.mjs to try the local preview.',
    );
  if (
    flags.some((f) => !['--current', '--apply'].includes(f)) ||
    new Set(flags).size !== flags.length ||
    (flags.includes('--current') && command !== 'install') ||
    (command === 'status' && flags.length)
  )
    throw Error('Unknown options. See --help.');
  const codex = join(homedir(), '.codex');
  realFile(codex, true);
  const petId = flags.includes('--current')
    ? selectedFrom(readFile(join(codex, 'config.toml')))
    : defaultPet;
  console.log(
    manage(join(codex, 'codex-dream-skin-studio'), command, {
      petId,
      apply: flags.includes('--apply'),
    }),
  );
}
if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  try {
    main(process.argv.slice(2));
  } catch (e) {
    console.error(e.message);
    process.exitCode = 1;
  }
}
