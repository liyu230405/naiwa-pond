/** Assemble deterministic, dependency-free sources. This command has no host access. */
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { dirname, join, resolve } from 'node:path';
import { createHash } from 'node:crypto';
import { Script } from 'node:vm';
import { mountPond } from '../src/pond.js';
import { emotionLibrary } from '../src/emotions.js';
import { playRound } from '../src/games.js';

export const root = dirname(dirname(fileURLToPath(import.meta.url)));
const bytes = (name) => readFileSync(join(root, name));
const source = (name) => bytes(name).toString('utf8');
export const sha256 = (data) => createHash('sha256').update(data).digest('hex');
export const defaultPet = 'custom:naifrog';

export function assertPetId(value) {
  if (
    typeof value !== 'string' ||
    !/^(?:custom:[a-zA-Z0-9][a-zA-Z0-9_-]{0,75}|pet_[a-zA-Z0-9_-]{6,100})$/.test(value)
  ) {
    throw Error(
      'Choose a custom pet in Codex first. Expected a local custom: ID or a cloud pet ID.',
    );
  }
  return value;
}
export function loadArt() {
  const image = bytes('art/moods.webp');
  const header = image.subarray(0, 16).toString('latin1');
  if (
    !header.startsWith('RIFF') ||
    !header.endsWith('WEBPVP8X') ||
    (image[20] & 16) === 0 ||
    image.readUIntLE(24, 3) + 1 !== 1152 ||
    image.readUIntLE(27, 3) + 1 !== 1872
  )
    throw Error('Unexpected art/moods.webp dimensions or format.');
  const vectors = source('art/icons.svg').match(/<defs>([\s\S]+?)<\/defs>/)?.[1];
  if (!vectors || /<(?:script|image|foreignObject)|\bon\w+\s*=|\bhref\s*=|url\s*\(/i.test(vectors))
    throw Error('The icon set must be self-contained.');
  const storyMap = JSON.parse(source('art/mood-anchors.json'));
  const { storyIDs } = emotionLibrary();
  if (storyIDs.some((id) => storyMap[id]?.length !== 6)) throw Error('A pose anchor is missing.');
  return {
    iconSource: vectors,
    storyMap,
    head: JSON.parse(source('art/base-anchors.json')),
    common: source('src/common.css'),
    directCss: source('src/direct.css'),
    boardCss: source('src/board.css'),
    storyTexture: 'data:image/webp;base64,' + image.toString('base64'),
  };
}
export function build(petId = defaultPet, { preview = false } = {}) {
  const options = { ...loadArt(), petId: assertPetId(petId) };
  const functions = [mountPond, playRound, emotionLibrary].map((f) => f.toString());
  const revision = 'pond-' + sha256(JSON.stringify([options, functions, preview])).slice(0, 14);
  const config = JSON.stringify({ ...options, revision }).replaceAll('<', '\\u003c');
  const [mount, round, library] = functions;
  const bundle =
    '(' +
    mount +
    ')(' +
    config +
    ', (' +
    round +
    '), (' +
    library +
    ')(), ' +
    (preview ? 'true' : 'false') +
    ')';
  new Script(bundle, { filename: 'naiwa-pond.js' });
  return { revision, bundle };
}
export function previewHtml() {
  const { bundle } = build(defaultPet, { preview: true });
  const html = source('examples/preview.html');
  if (!html.includes('/* @mount */') || /<\/script/i.test(bundle))
    throw Error('Preview marker or content is invalid');
  return html
    .replace('/* @moods */', () => loadArt().storyTexture)
    .replace('/* @mount */', () => bundle);
}
export function writeBuild(target = join(root, 'dist')) {
  mkdirSync(target, { recursive: true });
  const { revision, bundle } = build();
  writeFileSync(join(target, 'naiwa-pond.js'), bundle + ';\n');
  writeFileSync(join(target, 'naiwa-pond-preview.html'), previewHtml());
  return revision;
}
if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  console.log(writeBuild(), '→ dist/naiwa-pond.js + dist/naiwa-pond-preview.html');
}
