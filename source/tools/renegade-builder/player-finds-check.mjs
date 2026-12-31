// player-finds-check.mjs <design> <built mix>  (31 Dec 2026): what the owner found while playing Keyvalley, looked for in every finished map: ground that is not blended,
// Tiberium that does not hurt, walls that flicker, smoke from nowhere, cannons in a heap or down in the valley, consoles and power-ups that are not in a house
import path from 'node:path'; import { pathToFileURL } from 'node:url';
import { readMix } from './mix-lib.mjs'; import { floorsAt, objectsOf, solidOf } from './faster-map.mjs'; import { loadDesignFile } from './check-object-placement.mjs'; import { heightAt } from './terrain-field.mjs';
import { packageGroundMaterials } from './package-ground-materials.mjs'; import { FUMES } from './effects.mjs'; import { flickers } from './flicker-check.mjs'; import { isReal } from './real-pieces.mjs'; import { listMeshes } from './w3d-move.mjs'; import { gunFaults } from '../map-studio/gun-hills.mjs';
export function judge(d, { ground, tiberium, floors, points }) {
  const bad = [], mixed = ground.filter((m) => m.fades > 1); if (mixed.length) bad.push(mixed.length + ' pieces of ground have more than one fade in one mesh: the game draws hard squares there');
  // green on the ground has to hurt: the middle of every glowing patch lies over ground of the kind Tiberium
  for (const p of tiberium.patches) if (!tiberium.hurts.some((h) => Math.hypot(h[0] - p[0], h[1] - p[1]) < 5)) bad.push('the green ground at ' + p.map(Math.round) + ' hurts nobody');
  for (const m of d.models ?? []) if (FUMES[m.model?.toLowerCase()] && m.at && Number.isFinite(m.z) && m.z < heightAt(d, ...m.at) - 1.5) bad.push(m.model + ' at ' + m.at + ' lies under the ground and its smoke comes up through the grass');
  for (const n of new Set((d.extra_models ?? []).map((m) => m.model).filter(isReal))) { const f = flickers(n).filter((q) => q.size > 0.02); if (f.length) bad.push(n + ' has two pictures in one plane at ' + f[0].at + ': it flickers'); }
  if (d.terrain?.network?.outline) bad.push(...gunFaults(d));
  const inside = [...(d.map_events ?? []).filter((e) => e.kind === 'switch').map((e) => ['the console', e.at, e.z]), ...(d.spawners ?? []).filter((s) => s.indoors).map((s) => ['the ' + s.preset, s.at, s.z - 0.3])];
  for (const [what, at, z] of inside) { if (z === undefined) { if (d.terrain?.network?.outline) bad.push(what + ' at ' + at + ' stands in the open'); continue; } const l = floors(...at); if (!l.some((h) => Math.abs(h - z) < 0.12)) bad.push(what + ' at ' + at + ' has no floor under it'); if (!l.some((h) => h > z + 1.9)) bad.push(what + ' at ' + at + ' has no roof over it'); if (!points(at, z)) bad.push(what + ' at ' + at + ' is not in the map file'); }
  const goods = [-1, 1].map((s) => (d.spawners ?? []).filter((q) => q.indoors && Math.sign(q.at[0]) === s).map((q) => q.preset).sort().join()); if (goods[0] !== goods[1]) bad.push('the houses of one team hold other things than those of the other');
  return { bad, inside: inside.length };
}
// the ground of the finished map: which triangles hurt, and where it glows green
export function tiberiumOf(entries) {
  const b = Buffer.from(entries.find((e) => /^c&c_.*\.w3d$/i.test(e.name)).data), hurts = [], patches = [];
  for (const m of listMeshes(b)) { const glow = /^PW_TIBGLOW/i.test(m.name), own = /^PW_/i.test(m.name) && !glow; if (!glow && !own) continue; let v, t; for (let p = m.ds; p + 8 <= m.de;) { const k = b.readUInt32LE(p), n = b.readUInt32LE(p + 4) & 0x7fffffff; if (k === 2) v = [p + 8, n]; if (k === 0x20) t = [p + 8, n]; p += 8 + n; }
    const at = (i) => [0, 4].map((k) => b.readFloatLE(v[0] + i * 12 + k)); if (glow) { const c = [0, 0], n = v[1] / 12; for (let i = 0; i < n; i++) at(i).forEach((q, k) => { c[k] += q / n; }); patches.push(c); } else for (let o = t[0]; o < t[0] + t[1]; o += 32) if (b.readUInt32LE(o + 12) === 16) hurts.push(at(b.readUInt32LE(o))); }
  return { hurts, patches };
}
if (process.argv[1] && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href) {
  const [name, mix] = process.argv.slice(2); if (!mix) { console.log('usage: node player-finds-check.mjs <design> <built mix>'); process.exit(2); }
  const d = loadDesignFile(name), entries = readMix(mix).entries, g = solidOf(objectsOf(entries).list), ldd = Buffer.from(entries.find((e) => /\.ldd$/i.test(e.name)).data);
  const points = ([x, y], z) => { for (let p = 0; p + 44 <= ldd.length; p++) if (Math.abs(ldd.readFloatLE(p) - x) < 0.02 && ((Math.abs(ldd.readFloatLE(p + 4) - y) < 0.02 && Math.abs(ldd.readFloatLE(p + 8) - z) < 0.6) || (Math.abs(ldd.readFloatLE(p + 16) - y) < 0.02 && Math.abs(ldd.readFloatLE(p + 32) - z) < 0.6))) return true; return false; };
  let ground = []; try { ground = packageGroundMaterials(mix, /^PW_(?!TUFT|TIB)/i); } catch (e) { if (!/no generated ground/.test(e.message)) throw e; }
  const r = judge(d, { ground, tiberium: tiberiumOf(entries), floors: (x, y) => floorsAt(g, x, y).map(([h]) => h), points }); for (const b of r.bad) console.log('FAIL ' + b); console.log(r.bad.length ? r.bad.length + ' of the faults a player found' : 'none of the faults players found: ground blended, Tiberium hurts, guns high and apart, ' + r.inside + ' things in houses'); process.exitCode = r.bad.length ? 1 : 0;
}
