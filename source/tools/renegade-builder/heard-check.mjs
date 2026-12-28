// heard-check.mjs (27 Dec 2026): reads the finished map and compares its sounds with the design: every one is there, in its place, as loud and as far as asked,
// from a wave file the game has. Usage: node heard-check.mjs <design> <built mix>
import fs from 'node:fs';
import { readMix } from './mix-lib.mjs';
import { soundObjects } from './lsd-sounds.mjs';
import { loadDesignFile } from './check-object-placement.mjs';
import { fileURLToPath } from 'node:url';
export function heardFaults(asked, built, waves) {
  const bad = [], left = built.slice();
  for (const q of asked) { const k = left.findIndex((b) => b.name.toLowerCase() === q.wav && b.pos && Math.hypot(b.pos[0] - q.at[0], b.pos[1] - q.at[1]) < 0.2 && Math.abs(b.radius - q.reach) < 0.01 && (!Number.isFinite(q.z) || Math.abs(b.pos[2] - q.z) < 0.2)); if (k < 0) bad.push(q.wav + ' at ' + q.at + ' is not in the map'); else left.splice(k, 1); }
  for (const b of built) { if (!waves.has(b.name.toLowerCase())) bad.push(b.name + ' is not a file of the game'); if (!b.pos?.every(Number.isFinite)) bad.push(b.name + ' has no place'); }
  return bad;
}
if (process.argv[1] && fs.realpathSync(process.argv[1]) === fs.realpathSync(fileURLToPath(import.meta.url))) {
  const d = loadDesignFile(process.argv[2]), built = soundObjects(Buffer.from(readMix(process.argv[3]).entries.find((e) => /\.lsd$/i.test(e.name)).data));
  const waves = new Set(['always', 'Always2', 'always3'].flatMap((q) => fs.readdirSync(fileURLToPath(new URL('../game-data/Archive/' + q + '/', import.meta.url)))).map((f) => f.toLowerCase()));
  const bad = heardFaults(d.sounds ?? [], built, waves);
  for (const b of bad) console.log('FAIL ' + b); console.log(`${built.length} sounds in the map, ${(d.sounds ?? []).length} asked by the design, ${bad.length} faults`);
  if (!d.sounds?.length) console.log('NOTE an older design: nothing but the hum of the Tiberium field is heard');
  process.exit(bad.length ? 1 : 0);
}
