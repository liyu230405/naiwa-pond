/**
 * An optional source adapter for a single, pinned release of Dream Skin.
 * It only runs after Dream Skin identifies the pet view and cleans theme CSS.
 * This module has no network, process-control or credential-handling code.
 * See CREDITS.md and licenses/Dream-Skin-MIT.txt for the host's license.
 */
import { build, sha256 } from './build.mjs';
export const release = '1.5.26';
export const officialHash = '9ada47071cbedf367a11f4a159aac6b448b715f8f5ceaab20fec63cd6981aea1';
export const header = '// Naiwa Pond · local renderer adapter';

/** Mirrors the renderer lease. Never writes anything from the view to disk. */
async function refreshPond(session, enabled, version, localPayload) {
  if (!enabled) return;
  const existing = await session.evaluate("window[Symbol.for('naiwa.pond.renderer.v1')]?.build");
  if (existing === version) {
    await session.evaluate("window[Symbol.for('naiwa.pond.renderer.v1')]?.report()");
    return;
  }
  const result = await session.evaluate(localPayload);
  if (result === 'mounted' || result === 'emotions-ready')
    console.log('[naiwa-pond] pet controls ready');
}

function once(text, oldText, newText) {
  const p = text.indexOf(oldText);
  if (p < 0 || text.lastIndexOf(oldText) !== p)
    throw Error('Unexpected host layout. The adapter cannot be applied.');
  return text.slice(0, p) + newText + text.slice(p + oldText.length);
}
export function adapt(stock, petId) {
  if (sha256(stock) !== officialHash)
    throw Error('Expected the original macOS Dream Skin 1.5.26 script.');
  const { revision, bundle } = build(petId);
  const hook = [
    header,
    'const pondRevision=' + JSON.stringify(revision) + ';',
    'const pondPayload=' + JSON.stringify(bundle) + ';',
    refreshPond.toString(),
    '',
  ].join('\n');
  const watch = 'async function runWatch(options) {';
  let text = once(stock, watch, hook + watch + '\n  const pondChecks = new Map();');
  const active = '      const activeIds = new Set(targets.map((target) => target.id));';
  text = once(
    text,
    active,
    active +
      '\n      for(const id of pondChecks.keys()) if (!activeIds.has(id)) pondChecks.delete(id);',
  );
  const skip = '        if (sessions.has(target.id)) continue;';
  text = once(
    text,
    skip,
    skip +
      '\n        if(!controlOnly && !activeOperation && Date.now() < (pondChecks.get(target.id) || 0)) continue;',
  );
  const connect =
    '          session = await connectTarget(target, options.port);\n          record = {';
  const fast = [
    '          session = await connectTarget(target, options.port);',
    '          const u = new URL(target.url);',
    "          const view = u.searchParams.get('initialRoute') || '';",
    "          if (u.protocol==='app:' && (view==='/avatar-overlay' || view.startsWith('/avatar-overlay/') || u.pathname.endsWith('/avatar-overlay-composition-surface.html'))) {",
    '            const checked = await probeSession(session);',
    '            if (checked?.excludedPetSurface) {',
    '              if (!pondChecks.has(target.id) && !await cleanupExcludedSurface(session)) throw Error("Pet surface cleanup failed");',
    "              await refreshPond(session, !controlOnly && activeOperation?.status!=='pausing' && !stopping, pondRevision, pondPayload);",
    '              pondChecks.set(target.id, Date.now()+4800);',
    '              session.close();',
    '              continue;',
    '            }',
    '          }',
    '          record = {',
  ].join('\n');
  text = once(text, connect, fast);
  const close =
    '            session.close();\n            sessions.delete(target.id);\n            if (!probe?.excludedPetSurface && !rejected.has(target.id)) {';
  text = once(
    text,
    close,
    [
      '            if (probe?.excludedPetSurface) {',
      '              await refreshPond(session, !controlOnly && !pausing && !stopping, pondRevision, pondPayload);',
      '              pondChecks.set(target.id, Date.now()+4800);',
      '            }',
      close,
    ].join('\n'),
  );
  return { text, revision };
}
