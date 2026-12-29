// check-spawns.mjs <design> <finished map.mix> <spawns.json> (28 Dec 2026, the owner: "spawn points in buildings are always working").
// The check before this one only looked for open ground under a spawn point, found none (they are indoors) and passed all the same. Now each one:
//   stored   it is in the level file of the finished map, at its place
//   floor    there is a floor under its feet, not deeper than a small step
//   room     nobody comes to life inside a wall or a crate, and there is room for the head
//   homes    every building people can be in has at least three, for both teams; those of the airstrip are in its control tower, never on the runway
//   node check-spawns.mjs <design> <mix> <spawns.json>        exit 0 pass, 1 problems
import { missingFrom } from './small-base.mjs';
import fs from 'node:fs';
import { pathToFileURL } from 'node:url';
import { readMix } from './mix-lib.mjs';
import { levelData } from './map-miner.mjs';

export const BODY = 0.3, DROP = 1.6, HEAD = 0.8, EACH = 3;   // metres; HEAD is above the point itself, which hangs about a metre over the floor
const HOMES = [['GDI', -1, /^GDI_(Power|Barracks|Refinery|War|Weapons|Advanced)/], ['Nod', 1, /^(Nod_(Power|Refinery|Airstrip|Obelisk)|Hand_)/]];
const flat = (p, [ax, ay], [bx, by]) => { const l = (bx - ax) ** 2 + (by - ay) ** 2, t = l ? Math.max(0, Math.min(1, ((p[0] - ax) * (bx - ax) + (p[1] - ay) * (by - ay)) / l)) : 0; return Math.hypot(p[0] - ax - (bx - ax) * t, p[1] - ay - (by - ay) * t); };
const zAt = ([a, b, c], x, y) => { const d = (b[1] - c[1]) * (a[0] - c[0]) + (c[0] - b[0]) * (a[1] - c[1]); if (Math.abs(d) < 1e-9) return null; const l = ((b[1] - c[1]) * (x - c[0]) + (c[0] - b[0]) * (y - c[1])) / d, m = ((c[1] - a[1]) * (x - c[0]) + (a[0] - c[0]) * (y - c[1])) / d; return l < -1e-6 || m < -1e-6 || l + m > 1 + 1e-6 ? null : l * a[2] + m * b[2] + (1 - l - m) * c[2]; };
// where a triangle passes through one height: a line seen from above
const cut = (t, z) => { const out = []; for (let i = 0; i < 3; i++) { const p = t[i], q = t[(i + 1) % 3]; if ((p[2] > z) !== (q[2] > z)) { const k = (z - p[2]) / (q[2] - p[2]); out.push([p[0] + (q[0] - p[0]) * k, p[1] + (q[1] - p[1]) * k]); } } return out.length === 2 ? out : null; };
export function standing([x, y, z], tris) {
  const over = tris.map((t) => zAt(t, x, y)).filter((v) => v !== null), under = over.filter((v) => v <= z + 0.2);
  if (!under.length) return 'has no floor under it';
  const floor = Math.max(...under); if (z - floor > DROP) return 'hangs ' + (z - floor).toFixed(1) + ' m over the floor';
  if (over.some((v) => v > z + 0.2 && v < z + HEAD)) return 'has no room for the head';
  for (const h of [0.7, 1.2]) for (const t of tris) { const line = cut(t, floor + h); if (line && flat([x, y], ...line) < BODY) return 'stands inside something solid'; }
  return null;
}
const inLevel = (b, [x, y, z]) => { const f = Buffer.alloc(4); f.writeFloatLE(x); for (let i = b.indexOf(f); i >= 0; i = b.indexOf(f, i + 1)) if (i + 36 <= b.length && Math.abs(b.readFloatLE(i + 16) - y) < 0.01 && Math.abs(b.readFloatLE(i + 32) - z) < 0.01) return true; return false; };
// 28 Dec, the owner: "should be in the control tower not on the airstrip". The tower stands beside the runway; on the runway itself the plane drops the vehicles
export const homesOf = (d) => HOMES.flatMap(([team, side, re]) => (d.terrain.flat ?? []).filter((f) => re.test(f.key) && !missingFrom(d).includes(f.key)).map((f) => ({ team, side, key: f.key, min: /Airstrip/.test(f.key) ? [f.min[0], f.max[1] + 3] : f.min, max: /Airstrip/.test(f.key) ? [f.max[0], f.max[1] + 20] : f.max, ...(/Airstrip/.test(f.key) && { runway: [f.min, f.max] }) })));
export function strayStarts(starts, homes) {
  return starts.flatMap((s) => (s.spawnPoints?.length ? s.spawnPoints : [s.at]).flatMap((p) => { const [x, y] = Array.isArray(p) ? p : p.at ?? s.at, team = /^GDI/.test(s.preset) ? 'GDI' : 'Nod'; return homes.some((h) => h.team === team && x > h.min[0] - 3 && x < h.max[0] + 3 && y > h.min[1] - 3 && y < h.max[1] + 3) ? [] : [team + ' can start at ' + [x, y].map((v) => v.toFixed(1)).join(', ') + ', outside the buildings of its base']; }));
}
export function spawnFaults(spawns, { homes, tris, level }) {
  const out = [], count = new Map(homes.map((h) => [h, 0]));
  for (const s of spawns) {
    const [x, y] = s.pos, name = 'spawn point at ' + s.pos.map((v) => v.toFixed(1)).join(', '), near = tris.filter((t) => Math.min(t[0][0], t[1][0], t[2][0]) < x + 1 && Math.max(t[0][0], t[1][0], t[2][0]) > x - 1 && Math.min(t[0][1], t[1][1], t[2][1]) < y + 1 && Math.max(t[0][1], t[1][1], t[2][1]) > y - 1), bad = standing(s.pos, near);
    const strip = homes.find((h) => h.runway && x > h.runway[0][0] && x < h.runway[1][0] && y > h.runway[0][1] && y < h.runway[1][1]); if (strip) { out.push(name + ' is on the runway, not in the control tower'); continue; }
    if (level && !inLevel(level, s.pos)) out.push(name + ' is not in the level file'); else if (bad) out.push(name + ' ' + bad);
    else { const h = homes.find((q) => q.side === Math.sign(x) && x > q.min[0] - 3 && x < q.max[0] + 3 && y > q.min[1] - 3 && y < q.max[1] + 3); if (h) count.set(h, count.get(h) + 1); else out.push(name + ' is in no base building'); }
  }
  for (const [team] of HOMES) if (!homes.some((h) => h.team === team)) out.push(team + ' has no building to come to life in');
  for (const [h, n] of count) if (n < EACH && !/Advanced|Obelisk/.test(h.key)) out.push('only ' + n + ' good spawn points in the ' + h.key.replaceAll('_', ' ') + ', at least ' + EACH + ' wanted');
  return { faults: out, count: [...count].map(([h, n]) => h.key + ' ' + n) };
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const [design, mix, file] = process.argv.slice(2); if (!file) { console.error('usage: node check-spawns.mjs <design> <mix> <spawns.json>'); process.exit(8); }
  const { sceneOf } = await import('./look.mjs'), { d, all } = sceneOf(design, mix), spawns = JSON.parse(fs.readFileSync(file, 'utf8'));
  const tris = all.flatMap((m) => m.t.map((t) => t.map((i) => m.v[i]))), level = Buffer.from(readMix(mix).entries.find((e) => /\.ldd$/i.test(e.name)).data);
  const { faults, count } = spawnFaults(spawns, { homes: homesOf(d), tris, level });
  // 28 Dec (the owner: "all spawns always go into the base buildings", "nowhere else"): every start point of the finished map, not only the ones written in spawns.json
  const lvl = await levelData(readMix(mix).entries), starts = lvl.dynamic.flatMap((q) => q.spawners ?? []).filter((s) => /^(GDI|Nod) Spawner$/.test(s.preset)); faults.push(...strayStarts(starts, homesOf(d)));
  for (const f of faults) console.log('BAD  ' + f); console.log((faults.length ? faults.length + ' spawn problems' : 'SPAWNS good: ' + spawns.length + ' points, each in the level, on a floor, with room to stand; ' + starts.length + ' start points in all, every one in a building of its own base') + '. ' + count.join(', ')); process.exit(faults.length ? 1 : 0);
}
