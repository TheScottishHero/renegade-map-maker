import { KIT_ROOT } from './kit-root.mjs';
// map-dynamics.mjs - gameplay structure of the stock maps (22 Nov): fairness (symmetry), how bases are entered and defended.
// Uses the feature dataset's stacked-surface grid (feature-dataset.mjs, 8 m cells, every surface at each point) and the stock building records.
//  symmetry     - best of point / mirror-x / mirror-y mapping GDI buildings onto Nod ones; top-height match under that transform
//  drivable     - surfaces you can stand on (>= 2 m headroom), stepping <= 3.5 m per 8 m cell (about 23 deg) to a neighbour surface
//  entrances    - a ring just outside each base: ring cells the enemy can drive to from its own base, grouped into openings (width, % defended)
//  defence      - Obelisk eye 25 m / AGT 15 m above ground, range RANGE m; line of sight passes through open air (gaps > 3 m between
//                 stacked surfaces, or above the top), blocked by solid ground; the defence's own shell (first 12 m) is ignored
//  attack spots - enemy-reachable cells 40-110 m from an own building that the defence does NOT see (out of range or hidden)
//  high ground  - enemy-reachable cells within 120 m of the base, 8+ m above the base ground
// Tunnels: tunnel groups within 150 m of a base (tunnels.json).   Output: features/dynamics.json, dynamics.md.  Usage: node map-dynamics.mjs [--range 90]
import { readFileSync, writeFileSync } from 'node:fs';
const D = (KIT_ROOT + '/tools/game-data/catalog/features/');
const ri = process.argv.indexOf('--range'), RANGE = ri > 0 ? +process.argv[ri + 1] : 90;
const MAPS = ['Under', 'Canyon', 'City', 'Complex', 'Field', 'Hourglass', 'Islands', 'Mesa', 'Volcano', 'Walls'];
const tunnels = JSON.parse(readFileSync(D + 'tunnels.json', 'utf8'));
const res = [];
for (const map of MAPS) {
  const d = JSON.parse(readFileSync(D + map + '.json', 'utf8')); const { step, origin, rows, layers } = d.grid; const H = rows.length, W = rows[0].length;
  const cell = (x, y) => [Math.round((x - origin[0]) / step), Math.round((y - origin[1]) / step)];
  const inG = (i, j) => j >= 0 && j < H && i >= 0 && i < W;
  const L = (i, j) => (inG(i, j) ? layers[j][i] : []);
  const stand = (i, j) => { const l = L(i, j); return l.map((z, k) => ({ z, k })).filter(({ z, k }) => k === l.length - 1 || l[k + 1] - z >= 2); };
  const P = (i, j) => [origin[0] + i * step, origin[1] + j * step];
  const team = (t) => (/^GDI/.test(t) ? 'GDI' : /^Nod|Hand_of_Nod/.test(t) ? 'Nod' : null);
  const B = d.buildings.filter((b) => team(b.type)); const side = { GDI: B.filter((b) => team(b.type) === 'GDI'), Nod: B.filter((b) => team(b.type) === 'Nod') };
  const med = (a) => { const s = a.filter((v) => v !== null && v !== undefined).sort((x, y) => x - y); return s.length ? s[Math.floor(s.length / 2)] : 0; };
  const centre = (l) => [l.reduce((s, b) => s + b.pos[0], 0) / l.length, l.reduce((s, b) => s + b.pos[1], 0) / l.length];
  const cG = centre(side.GDI), cN = centre(side.Nod), mid = [(cG[0] + cN[0]) / 2, (cG[1] + cN[1]) / 2];
  const T = { point: (p) => [2 * mid[0] - p[0], 2 * mid[1] - p[1]], mirror_x: (p) => [2 * mid[0] - p[0], p[1]], mirror_y: (p) => [p[0], 2 * mid[1] - p[1]] };
  const sym = Object.entries(T).map(([k, f]) => { const err = side.GDI.map((g) => Math.min(...side.Nod.map((n) => Math.hypot(f(g.pos)[0] - n.pos[0], f(g.pos)[1] - n.pos[1])))); let hd = 0, hn = 0;
    for (let j = 0; j < H; j += 2) for (let i = 0; i < W; i += 2) { const a = rows[j][i]; if (a === null) continue; const c2 = cell(...f(P(i, j))); if (!inG(...c2) || rows[c2[1]][c2[0]] === null) continue; hd += Math.abs(a - rows[c2[1]][c2[0]]); hn++; }
    return { type: k, building_err_m: +(err.reduce((a, b) => a + b, 0) / err.length).toFixed(1), height_diff_m: +(hd / Math.max(hn, 1)).toFixed(1) }; }).sort((a, b) => a.building_err_m - b.building_err_m);
  // layered drivable flood fill: node = (i, j, surface z)
  const flood = (seeds) => { const seen = new Map(), q = []; const key = (i, j, z) => i + ',' + j + ',' + z;
    for (const s of seeds) { const k = key(...s); if (!seen.has(k)) { seen.set(k, s); q.push(s); } }
    while (q.length) { const [i, j, z] = q.pop(); for (const [di, dj] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) for (const { z: z2 } of stand(i + di, j + dj)) { if (Math.abs(z2 - z) > 3.5) continue; const k = key(i + di, j + dj, z2); if (seen.has(k)) continue; seen.set(k, [i + di, j + dj, z2]); q.push([i + di, j + dj, z2]); } }
    const byCell = new Map(); for (const [i, j, z] of seen.values()) { const c = i + ',' + j; (byCell.get(c) || byCell.set(c, []).get(c)).push(z); } return byCell; };
  const openAt = (x, y, z) => { const l = L(...cell(x, y)); if (!l.length || z > l[l.length - 1]) return true; for (let k = 0; k + 1 < l.length; k++) if (z >= l[k] && z <= l[k + 1] && l[k + 1] - l[k] > 3) return true; return false; };
  const los = (from, fz, to, tz) => { const n = Math.ceil(Math.hypot(to[0] - from[0], to[1] - from[1]) / (step / 2)); for (let k = 1; k < n; k++) { const t = k / n, x = from[0] + (to[0] - from[0]) * t, y = from[1] + (to[1] - from[1]) * t; if (Math.hypot(x - from[0], y - from[1]) < 12) continue; if (!openAt(x, y, fz + (tz - fz) * t)) return false; } return true; };
  const out = { map, size: d.extent.size_m, base_to_base_m: +Math.hypot(cG[0] - cN[0], cG[1] - cN[1]).toFixed(0), symmetry: sym[0], teams: {} };
  for (const [tn, list] of Object.entries(side)) {
    const own = tn === 'GDI' ? cG : cN, eList = tn === 'GDI' ? side.Nod : side.GDI, enemy = tn === 'GDI' ? cN : cG;
    // base ground = most common standable level (2 m bins) within 50 m of the base centre - building 'ground' values are roofs
    const baseLevel = (c) => { const bins = {}; const c0 = cell(...c); for (let dj = -6; dj <= 6; dj++) for (let di = -6; di <= 6; di++) for (const { z } of stand(c0[0] + di, c0[1] + dj)) { const b = Math.round(z / 2) * 2; bins[b] = (bins[b] || 0) + 1; } const best = Object.entries(bins).sort((a, b) => b[1] - a[1])[0]; return best ? +best[0] : 0; };
    const ownGround = baseLevel(own), eGround = baseLevel(enemy);
    const seeds = []; { const c0 = cell(...enemy); for (let dj = -6; dj <= 6; dj++) for (let di = -6; di <= 6; di++) for (const { z } of stand(c0[0] + di, c0[1] + dj)) if (Math.abs(z - eGround) <= 4) seeds.push([c0[0] + di, c0[1] + dj, z]); }
    const reach = flood(seeds); const reachZ = (i, j) => reach.get(i + ',' + j);
    const defs = list.filter((b) => /Obelisk|Guard_Tower/.test(b.type)).map((b) => ({ p: [b.pos[0], b.pos[1]], z: ownGround + (/Obelisk/.test(b.type) ? 25 : 15) }));
    const seen = (p, z) => defs.some((df) => Math.hypot(p[0] - df.p[0], p[1] - df.p[1]) <= RANGE && los(df.p, df.z, p, z + 2));
    const R = Math.max(...list.map((b) => Math.hypot(b.pos[0] - own[0], b.pos[1] - own[1]))) + 30;
    const ring = []; for (let a = 0; a < 360; a += 2) { const p = [own[0] + R * Math.cos(a * Math.PI / 180), own[1] + R * Math.sin(a * Math.PI / 180)], zs = reachZ(...cell(...p)); ring.push({ a, ok: !!zs, seen: zs ? seen(p, Math.min(...zs)) : false }); }
    const n0 = ring.findIndex((r) => !r.ok), arcs = []; let cur = null;
    if (n0 < 0) arcs.push({ n: ring.length, seen: ring.filter((r) => r.seen).length, centre: 0 });
    else for (let k = 0; k <= ring.length; k++) { const r = ring[(n0 + k) % ring.length]; if (r.ok) { if (!cur) cur = { n: 0, seen: 0, a0: r.a }; cur.n++; if (r.seen) cur.seen++; } else if (cur) { arcs.push({ ...cur, centre: (cur.a0 + cur.n) % 360 }); cur = null; } }
    const ents = arcs.map((x) => ({ width_m: +(x.n * 2 * Math.PI / 180 * R).toFixed(0), centre_deg: x.centre, defended_pct: Math.round(100 * x.seen / x.n) })).filter((x) => x.width_m >= 8);
    const ringOk = ring.filter((r) => r.ok);
    let att = 0, hid = 0, high = 0;
    for (const [c, zs] of reach) { const [i, j] = c.split(',').map(Number), p = P(i, j), z = Math.min(...zs); const dmin = Math.min(...list.map((b) => Math.hypot(p[0] - b.pos[0], p[1] - b.pos[1])));
      if (dmin >= 40 && dmin <= 110) { att++; if (!seen(p, z)) hid++; }
      if (Math.hypot(p[0] - own[0], p[1] - own[1]) < 120 && Math.max(...zs) - ownGround >= 8) high++; }
    out.teams[tn] = { ground_z: ownGround, defences: defs.length, ring_r: +R.toFixed(0), vehicle_entrances: ents.length, entrances: ents, ring_open_pct: Math.round(100 * ringOk.length / ring.length), ring_defended_pct: ringOk.length ? Math.round(100 * ringOk.filter((r) => r.seen).length / ringOk.length) : 0,
      attack_cells: att, hidden_attack_cells: hid, hidden_pct: att ? Math.round(100 * hid / att) : 0, enemy_high_ground_cells: high, tunnels_near: tunnels.filter((t) => t.map === map && Math.hypot(t.centre[0] - own[0], t.centre[1] - own[1]) < 150).length };
  }
  res.push(out);
}
const Lr = ['# Map dynamics: how stock bases are entered and defended', '', `Defence range ${RANGE} m (assumed; Obelisk eye 25 m, AGT 15 m). Stacked-surface grid, 8 m cells: driving steps <= 3.5 m between standable surfaces; sight passes through open air. Openings narrower than 8 m are ignored. Attack cells: enemy-reachable, 40-110 m from an own building.`, '',
  '| map | size | base to base (m) | symmetry: type (building err m / height diff m) | team | tank entrances: width m / % seen by defence | ring open / defended | hidden attack cells | enemy high ground cells | tunnels near |', '|---|---|---|---|---|---|---|---|---|---|'];
for (const r of res) for (const tn of ['GDI', 'Nod']) { const t = r.teams[tn]; Lr.push(`| ${tn === 'GDI' ? r.map : ''} | ${tn === 'GDI' ? r.size.join('x') : ''} | ${tn === 'GDI' ? r.base_to_base_m : ''} | ${tn === 'GDI' ? `${r.symmetry.type} (${r.symmetry.building_err_m} / ${r.symmetry.height_diff_m})` : ''} | ${tn} | ${t.vehicle_entrances}: ${t.entrances.map((e) => e.width_m + '/' + e.defended_pct + '%').join(', ')} | ${t.ring_open_pct}% / ${t.ring_defended_pct}% | ${t.hidden_attack_cells} of ${t.attack_cells} (${t.hidden_pct}%) | ${t.enemy_high_ground_cells} | ${t.tunnels_near} |`); }
writeFileSync(D + 'dynamics.json', JSON.stringify(res, null, 1)); writeFileSync(D + 'dynamics.md', Lr.join('\n'));
console.log(Lr.join('\n'));
