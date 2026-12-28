import { KIT_ROOT } from './kit-root.mjs';
// sign-off.mjs (7 Dec 2026): lock a preset the owner has approved in game. The lock records the preset, the exact building files it packs and
// where it lands on the reference map. If any of those change, the check fails and apply-preset refuses the preset.
// Usage: node sign-off.mjs <preset> "<what was approved>"     node sign-off.mjs --check     (only on the owner's word)
import fs from 'node:fs';
import { createHash } from 'node:crypto';
import { listPresets, applyPresets, lockDir, presetHash } from './apply-preset.mjs';
import { loadMissionModels } from './mission-models.mjs';
import { loadDesignFile } from './check-object-placement.mjs';

const REFERENCE = 'mb-round-snow-single-1-1';
const sha = (x) => createHash('sha256').update(x).digest('hex').slice(0, 16);
const read = () => JSON.parse(fs.readFileSync(new URL('designs/' + REFERENCE + '.design.json', import.meta.url), 'utf8').replace(/^\uFEFF/, ''));

export function snapshot(id) {
  const preset = listPresets().find((p) => p.id === id);
  if (!preset) throw new Error('unknown preset ' + id);
  const base = read(), { design } = applyPresets(base, loadDesignFile(REFERENCE), [{ preset: id, side: 'east' }], { ignoreLocks: true });
  const added = { lakes: design.terrain.lakes ?? [], buildings: design.extra_models ?? [], props: design.models.filter((m) => !base.models.some((o) => JSON.stringify(o) === JSON.stringify(m))) };
  const files = loadMissionModels(added.buildings, (KIT_ROOT + '/tools/game-data')).files.map((f) => [f.name, sha(f.data)]).sort();
  return { preset: presetHash(preset), placement: sha(JSON.stringify(added)), files: sha(JSON.stringify(files)) };
}

export function signOff(id, note) {
  fs.mkdirSync(lockDir, { recursive: true });
  const lock = { id, note, date: new Date().toISOString().slice(0, 10), reference: REFERENCE, ...snapshot(id) };
  fs.writeFileSync(new URL(id + '.json', lockDir), JSON.stringify(lock, null, 2) + '\n');
  return lock;
}

export function checkLocks() {
  const names = fs.existsSync(lockDir) ? fs.readdirSync(lockDir).filter((f) => f.endsWith('.json')) : [];
  return names.map((f) => {
    const lock = JSON.parse(fs.readFileSync(new URL(f, lockDir), 'utf8')), now = snapshot(lock.id);
    return { id: lock.id, changed: ['preset', 'placement', 'files'].filter((k) => lock[k] !== now[k]) };
  });
}

if (process.argv[1] && /sign-off\.mjs$/.test(process.argv[1])) {
  const [a, note] = process.argv.slice(2);
  if (a === '--check') {
    const r = checkLocks(); console.log(r.length ? '' : 'nothing signed off yet');
    for (const x of r) console.log(x.changed.length ? `CHANGED ${x.id}: ${x.changed.join(', ')}` : `LOCKED OK ${x.id}`);
    process.exit(r.some((x) => x.changed.length) ? 1 : 0);
  }
  if (!a || !note) { console.log('USAGE: node sign-off.mjs <preset> "<what was approved>" | --check'); process.exit(2); }
  console.log('signed off ' + JSON.stringify(signOff(a, note)));
}
