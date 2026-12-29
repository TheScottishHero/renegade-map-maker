// fly-map.mjs (29 Dec 2026, a player: "swap the buildings of C&C_HourglassPad3 for their flying variants"): helicopters for a finished map.
// The game's own flying maps (Walls_Flying, City_Flying) have the same ten buildings as the others. Three things differ, and this adds all three:
//   1. the switch EnableVTOL, in the .ldd and in the .lsd (EA's source: Combat/mapmgr.cpp). The buy menu, the War Factory and the Airstrip go by it;
//   2. the ramps to the roofs, out of Walls_Flying, each put to its building the way it stands there, with the unseen parts that let a person walk on them;
//   3. an unseen lid and unseen walls that keep the helicopters over the map. Without them they fly out of it.
// The table of what is seen from where is taken out: it was made for people on the ground, and from the air half the map would vanish.
// Anything else stays as it was. The map read is never written.
import { readFileSync, existsSync } from 'node:fs'; import path from 'node:path'; import { fileURLToPath } from 'node:url';
import { readMix } from './mix-lib.mjs';
import { placeMeshMatrix } from './w3d-move.mjs';
import { kids, chain, micros, splice, chunk, u32s, f32s, tree, renew, nameInside, readMesh, unpacked } from './widen-base.mjs';
import { readStatics } from './lsd-statics-survey.mjs';
const MIXES = fileURLToPath(new URL('../game-data/mixes/', import.meta.url)), ALWAYS = fileURLToPath(new URL('../game-data/Archive/', import.meta.url)), MODEL = 'PWFLY';
export const NEEDS = ['C&C_Walls__Data', 'C&C_Walls_Flying__Data'];
// what stands at which building in Walls_Flying
const PARTS = { MGPWR: ['MGPWR^RAMP', 'VEHI_GPOWER', 'PHYS_GPOWER'], MGREF: ['MGREF^RAMP', 'MGREF^RAMP2', 'VEHI_GREF', 'PHYS_GREF', 'REFFIX1'], MGBAR: ['MGBAR^RAMP', 'VEHI_GMGBAR', 'PHYS_GMGBAR'], MGWEP: ['MGWEP^RAMP', 'VEHI_GWEAP', 'PHYS_MGWEP'], MNPWR: ['MNPWR^RAMP', 'VEHI_NPOWER', 'PHYS_NPOWER'], MNREF: ['MNREF^RAMP', 'MNREF^RAMP2', 'VEHI_NREF', 'PHYS_NREF', 'REFFIX2'], MNHND: ['MNHND^RAMP', 'VEHI_NHAND', 'PHYS_NHAND'], MNATR: ['MNATR^RAMP', 'VEHI_NMNATR'] };
export const TITLE = { MGPWR: 'GDI Power Plant', MGREF: 'GDI Refinery', MGBAR: 'GDI Barracks', MGWEP: 'GDI Weapons Factory', MNPWR: 'Nod Power Plant', MNREF: 'Nod Refinery', MNHND: 'Hand of Nod', MNATR: 'Nod Airstrip' };
const VTOL = 0x40147, VARS = 0x7020522;
const deep = (b, t, s = 0, e = b.length, up = []) => kids(b, s, e).flatMap((k) => (k.t === t ? [[...up, k]] : k.c ? deep(b, t, k.ds, k.de, [...up, k]) : []));
export const flies = (b) => deep(b, VARS).some((u) => micros(b, u.at(-1)).some((m) => m.id === 6 && b[m.o] === 1));
export function letFly(src) { const b = Buffer.from(src); let n = 0; for (const u of deep(b, VARS)) { if (!u.some((k) => k.t === VTOL)) continue; for (const m of micros(b, u.at(-1))) if (m.id === 6 && m.n === 1) { b[m.o] = 1; n++; } } if (!n) throw Error('the switch for helicopters was not found in this level file'); return b; }

// ---- where a building stands, measured against the same building in Walls: a turn about the vertical and a step
export function placeOf(own, home) {
  const sets = home.flatMap((h) => { const o = own.filter((q) => q.name === h.name && q.verts.length === h.verts.length); return o.length === 1 ? [h.verts.map((v, i) => [v, o[0].verts[i]])] : []; }), all = sets.flat(); if (all.length < 20) return null;
  const fit = (pairs) => { const mean = (k) => [0, 1, 2].map((a) => pairs.reduce((s, p) => s + p[k][a], 0) / pairs.length), a = mean(0), b = mean(1); let c = 0, s = 0; for (const [p, q] of pairs) { const x = p[0] - a[0], y = p[1] - a[1], u = q[0] - b[0], v = q[1] - b[1]; c += x * u + y * v; s += x * v - y * u; }
    const l = Math.hypot(c, s) || 1; c /= l; s /= l; if (Math.abs(s) < 1e-4) { s = 0; c = Math.sign(c); } const R = [[c, -s, 0], [s, c, 0], [0, 0, 1]], t = [b[0] - (c * a[0] - s * a[1]), b[1] - (s * a[0] + c * a[1]), b[2] - a[2]]; return { R, t, go: (p) => [c * p[0] - s * p[1] + t[0], s * p[0] + c * p[1] + t[1], p[2] + t[2]] }; };
  const holds = (f, pairs) => pairs.filter(([p, q]) => Math.hypot(...f.go(p).map((v, i) => v - q[i])) < 0.15);
  // one part may stand apart (the runway of a widened base stays where it was while its tower moves): the place most of the building agrees on counts
  const top = [all, ...sets.filter((q) => q.length > 7)].map((q) => fit(q)).map((f) => [holds(f, all).length, f]).sort((x, y) => y[0] - x[0])[0]; return top[0] > all.length * 0.6 ? fit(holds(top[1], all)) : null;
}
// ---- unseen walls: the faces look both ways, so nothing slips through from either side
const template = (b, name) => { for (const k of kids(b)) if (k.t === 0) { const M = readMesh(b, k); if (M.name === name) return b.subarray(k.p, k.de); } throw Error('no ' + name + ' in Walls_Flying'); };
function wallMesh(like, name, verts, tris) {
  const all = [...tris, ...tris.map(([a, b, c]) => [a, c, b])], K = kids(like, 8), of = (t) => like.subarray(K.find((k) => k.t === t).ds, K.find((k) => k.t === t).de), h = Buffer.from(of(0x1f)), lo = [0, 1, 2].map((a) => Math.min(...verts.map((v) => v[a]))), hi = [0, 1, 2].map((a) => Math.max(...verts.map((v) => v[a]))), mid = lo.map((v, a) => (v + hi[a]) / 2);
  h.writeUInt32LE(0x1100, 4); h.fill(0, 8, 24); h.write(name, 8, 'latin1'); h.writeUInt32LE(all.length, 40); h.writeUInt32LE(verts.length, 44); [...lo, ...hi, ...mid, Math.max(...verts.map((v) => Math.hypot(...v.map((q, a) => q - mid[a]))))].forEach((v, i) => h.writeFloatLE(v, 76 + i * 4));
  const face = all.map((t) => { const [p, q, r] = t.map((i) => verts[i]), u = q.map((v, a) => v - p[a]), w = r.map((v, a) => v - p[a]), n = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]], l = Math.hypot(...n) || 1, N = n.map((v) => v / l); return Buffer.concat([u32s([...t, 13]), f32s([...N, N.reduce((s, v, a) => s + v * p[a], 0)])]); });
  const put = { 0x1f: h, 2: f32s(verts.flat()), 3: f32s(verts.flatMap(() => [0, 0, 1])), 0x20: Buffer.concat(face), 0x22: u32s(verts.map((_, i) => i)) };
  return chunk(0, Buffer.concat([...K.filter((k) => k.t !== 0x90).map((k) => (put[k.t] ? chunk(k.t, put[k.t], k.c) : like.subarray(k.p, k.de))), tree(all, verts, 1)]), 1);
}
export const hull = (P) => { const s = [...P].sort((a, b) => a[0] - b[0] || a[1] - b[1]), turn = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]), half = (l) => { const h = []; for (const p of l) { while (h.length > 1 && turn(h.at(-2), h.at(-1), p) <= 0) h.pop(); h.push(p); } h.pop(); return h; }; return [...half(s), ...half([...s].reverse())]; };
// places people and vehicles get to: walking areas, ways, spawn points and what stands in the level
function reached(lsd, ldd) {
  const P = [], ok = (x, y, z) => { if ([x, y, z].every(Number.isFinite) && Math.abs(x) < 600 && Math.abs(y) < 600 && z > -60 && z < 90) P.push([x, y, z]); }, F = (b, o) => [0, 4, 8].map((i) => b.readFloatLE(o + i));
  for (const u of deep(lsd, 0x1060654)) for (const m of micros(lsd, u.at(-1))) if (m.id === 1 && m.n === 24) { const [x, y, z] = F(lsd, m.o), [a, c, d] = F(lsd, m.o + 12); for (const i of [-1, 1]) for (const j of [-1, 1]) ok(x + i * a, y + j * c, z - d); }
  for (const u of deep(lsd, 0x4290112)) for (const m of micros(lsd, u.at(-1))) if (m.id === 3) ok(...F(lsd, m.o));
  for (const u of deep(ldd, 0x3c7f88ce)) for (const m of micros(ldd, u.at(-1))) if (m.n === 48 && (m.id === 2 || m.id === 7)) ok(...[12, 28, 44].map((o) => ldd.readFloatLE(m.o + o)));
  return P;
}
const overlap = (lo, hi, p, r) => p[0] > lo[0] - r && p[0] < hi[0] + r && p[1] > lo[1] - r && p[1] < hi[1] + r;
// points on the faces of a mesh, about every metre
const sprinkle = (M, go, step = 1) => M.tris.flatMap((t) => { const [a, b, c] = t.map((i) => go(M.verts[i])), n = Math.max(1, Math.ceil(Math.max(...[[a, b], [b, c], [a, c]].map(([p, q]) => Math.hypot(...p.map((v, k) => v - q[k])))) / step)), out = []; for (let i = 0; i <= n; i++) for (let j = 0; i + j <= n; j++) out.push([0, 1, 2].map((k) => a[k] + (b[k] - a[k]) * i / n + (c[k] - a[k]) * j / n)); return out; });

export function fly(source, name, { ramps = true, folder = MIXES } = {}) {
  const get = (re) => source.find((e) => re.test(e.name)), lsd0 = get(/\.lsd$/i)?.data, ldd0 = get(/\.ldd$/i)?.data; if (!lsd0 || !ldd0) throw Error('this file has no level in it');
  const title = get(/\.lsd$/i).name.replace(/\.lsd$/i, ''), log = { ramps: [], noRamp: [] }, WF = unpacked(path.join(folder, NEEDS[1])), wf = (n) => WF.find((e) => e.name.toLowerCase() === n).data, had = flies(ldd0);
  if (had) throw Error('helicopters are allowed in this map already');
  let lsd = letFly(lsd0), ldd = letFly(ldd0);
  const vis = deep(lsd, 0x4700).filter((u) => u.length === 3 && u[0].t === 0x20000); for (const u of vis.reverse()) lsd = splice(lsd, u.slice(0, -1), u.at(-1).p, u.at(-1).de, Buffer.alloc(0));
  // the ground: every model of the map the level places mesh by mesh
  const names = new Set(readStatics(lsd).filter((s) => s.name.includes('.')).map((s) => s.name.split('.')[0].toLowerCase())), files0 = new Map(source.filter((e) => /\.w3d$/i.test(e.name)).map((e) => [e.name.slice(0, -4).toLowerCase(), e.data])),
    kept = (n) => ['always', 'Always2', 'always3'].map((d) => path.join(ALWAYS, d, n + '.w3d')).filter(existsSync).map((f) => readFileSync(f))[0],   // Under keeps its ground in the files of the game
    land = [...names].map((n) => ({ data: files0.get(n) ?? kept(n) })).filter((e) => e.data).flatMap((e) => kids(e.data).filter((k) => k.t === 0).map((k) => readMesh(e.data, k)));
  const P = reached(lsd, ldd), seen = land.filter((M) => !(M.attr & 0x1000)); if (!P.length || !seen.length) throw Error('no ground was found in this map');
  const parts = [], model = [], add = (data, n) => { const own = Buffer.from(data), h = kids(own, 8).find((k) => k.t === 0x1f); own.fill(0, h.ds + 8, h.ds + 40); own.write(n.slice(0, 15), h.ds + 8, 'latin1'); own.write(MODEL, h.ds + 24, 'latin1'); model.push(own); parts.push(n.slice(0, 15)); return own; };
  if (ramps) {
    const walls = readFileSync(path.join(folder, NEEDS[0], 'mp_walls.w3d')), home = kids(walls).filter((k) => k.t === 0).map((k) => readMesh(walls, k)), pool = new Map(['mpwalls_airfix.w3d', 'wallfly_ramp.w3d'].flatMap((f) => { const b = wf(f); return kids(b).filter((k) => k.t === 0).map((k) => { const M = readMesh(b, k); return [M.name, { M, raw: b.subarray(k.p, k.de) }]; }); }));
    const ways = deep(lsd, 0x4290112).flatMap((u) => micros(lsd, u.at(-1)).filter((m) => m.id === 3).map((m) => [0, 4, 8].map((o) => lsd.readFloatLE(m.o + o)))), stands = deep(ldd, 0x3c7f88ce).flatMap((u) => micros(ldd, u.at(-1)).filter((m) => m.n === 48 && m.id === 7).map((m) => [12, 28, 44].map((o) => ldd.readFloatLE(m.o + o))));
    for (const [code, list] of Object.entries(PARTS)) {
      const mine = seen.filter((M) => M.name.startsWith(code + '^')), h = home.filter((M) => M.name.startsWith(code + '^')); if (!mine.length) continue;
      const at = placeOf(mine, h); if (!at) { log.noRamp.push(TITLE[code] + ': it is not built like the one of the game'); continue; }
      // is there room? nothing of the ramp in a rock or a wall, not on a way of the harvester, not where people appear
      const pts = sprinkle(pool.get(list[0]).M, at.go), lo = [0, 1, 2].map((k) => Math.min(...pts.map((p) => p[k]))), hi = [0, 1, 2].map((k) => Math.max(...pts.map((p) => p[k]))), near = seen.filter((M) => !/^M[GN][A-Z]{3}\^/.test(M.name)).flatMap((M) => M.tris.map((t) => t.map((i) => M.verts[i]))).filter((t) => [0, 1].every((k) => Math.max(...t.map((p) => p[k])) > lo[k] && Math.min(...t.map((p) => p[k])) < hi[k]) && (t[1][0] - t[0][0]) * (t[2][1] - t[0][1]) - (t[1][1] - t[0][1]) * (t[2][0] - t[0][0]) > 0);   // only what faces up: a painted sky or a cave roof is over a building, not in its way
      const top = (x, y) => { let z = -1e9; for (const [a, b, c] of near) { const d = (b[1] - c[1]) * (a[0] - c[0]) + (c[0] - b[0]) * (a[1] - c[1]); if (Math.abs(d) < 1e-9) continue; const u = ((b[1] - c[1]) * (x - c[0]) + (c[0] - b[0]) * (y - c[1])) / d, v = ((c[1] - a[1]) * (x - c[0]) + (a[0] - c[0]) * (y - c[1])) / d; if (u < 0 || v < 0 || u + v > 1) continue; z = Math.max(z, u * a[2] + v * b[2] + (1 - u - v) * c[2]); } return z; };
      const buried = pts.filter((p) => p[2] > lo[2] + 1 && top(p[0], p[1]) > p[2] + 0.4).length / pts.filter((p) => p[2] > lo[2] + 1).length, low = pts.filter((p) => p[2] < lo[2] + 3.2), foot = pts.filter((p) => p[2] < lo[2] + 0.3), floor = foot.map((p) => top(p[0], p[1])).filter((z) => z > -1e8).sort((a, b) => a - b), gap = floor.length ? lo[2] - floor[floor.length >> 1] : 1e9;
      const way = ways.some((w) => w[2] < lo[2] + 3 && low.some((p) => Math.hypot(p[0] - w[0], p[1] - w[1]) < 2.6)), person = stands.some((w) => w[2] < hi[2] && w[2] > lo[2] - 2 && low.some((p) => Math.hypot(p[0] - w[0], p[1] - w[1]) < 0.8));
      (log.measured ??= {})[code] = { buried: +buried.toFixed(3), gap: +gap.toFixed(2), way, person };
      const why = buried > 0.04 ? 'a rock or a wall is in the way' : gap > 0.5 ? 'the ground is too low there' : way ? 'it would stand on the way of the harvester' : person ? 'it would stand where people appear' : null; if (why) { log.noRamp.push(TITLE[code] + ': ' + why); continue; }
      for (const n of list) { const q = pool.get(n), own = add(q.raw, n); placeMeshMatrix(own, 8, own.length, at.R, at.t); } log.ramps.push(TITLE[code]);
    }
  }
  // the lid and the walls: round every place people get to, 20 m further out, but never beyond the edge of the ground
  const R = hull(P), mid = [0, 1].map((k) => R.reduce((s, p) => s + p[k], 0) / R.length), edge = hull(seen.flatMap((M) => M.verts).filter((p) => p[2] > -60)), inside = (p) => edge.every((a, i) => { const b = edge[(i + 1) % edge.length], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return ((b[0] - a[0]) * (p[1] - a[1]) - (b[1] - a[1]) * (p[0] - a[0])) / l > 4; });
  const ring = hull(R.map((p) => { const d = Math.hypot(p[0] - mid[0], p[1] - mid[1]) || 1; for (let far = 20; far >= 0; far -= 2) { const q = [p[0] + (p[0] - mid[0]) / d * far, p[1] + (p[1] - mid[1]) / d * far]; if (inside(q)) return q; } return [p[0], p[1]]; }));
  const floor = Math.min(...P.map((p) => p[2])) - 12, high = Math.max(...P.map((p) => p[2])), lid = Math.max(46, Math.round(high + 24)), n = ring.length, V = [...ring.map((p) => [...p, floor]), ...ring.map((p) => [...p, lid]), [...mid, lid]], T = ring.flatMap((_, i) => { const j = (i + 1) % n; return [[i, j, n + i], [j, n + j, n + i], [n + i, n + j, 2 * n]]; });
  add(wallMesh(template(wf('mpwalls_airfix.w3d'), 'VEHI_GWEAP'), 'VEHI_LID', V, T), 'VEHI_LID'); log.lid = lid; log.ring = ring.map((p) => p.map((v) => Math.round(v)));
  // every new mesh gets its record in the level, written after one of the game's, with fresh numbers
  const wl = wf('c&c_walls_flying.lsd'), one = readStatics(wl).find((s) => s.name === 'WALLFLY_RAMP.MGREF^RAMP').raw, LIST = [0x20001, 0x6090609, 0x770100]; let id = 1; for (const u of deep(lsd, 0x660055)) for (const m of micros(lsd, u.at(-1))) if (m.id === 7) id = Math.max(id, lsd.readUInt32LE(m.o)); const recs = [];
  parts.forEach((p, i) => { const { data } = renew(one, 293000000 + 4000 * i), w = deep(data, 0x660055)[0]; for (const m of micros(data, w.at(-1))) if (m.id === 7) data.writeUInt32LE(id + 1 + i, m.o); const u = deep(data, 0x555040)[0], leaf = u.at(-1), v = Buffer.from(MODEL + '.' + p + '\0', 'latin1'), body = Buffer.concat(micros(data, leaf).map((m) => { const d = m.id === 1 ? v : data.subarray(m.o, m.o + m.n); return Buffer.concat([Buffer.from([m.id, d.length]), d]); })); recs.push(splice(data, u, leaf.ds, leaf.de, body), chunk(0x770102, chunk(0x200, u32s([0])), 1)); });
  const up = chain(lsd, LIST); lsd = splice(lsd, up, up.at(-1).de, up.at(-1).de, Buffer.concat(recs)); ldd = nameInside(ldd, name);
  const own = (f) => (f.toLowerCase().startsWith(title.toLowerCase() + '.') ? name + f.slice(title.length) : f), files = source.map((e) => ({ name: own(e.name), data: /\.lsd$/i.test(e.name) ? lsd : /\.ldd$/i.test(e.name) ? ldd : e.data }));
  files.push({ name: MODEL.toLowerCase() + '.w3d', data: Buffer.concat(model) }); if (log.ramps.length) for (const e of WF) if (/^wallfly_ramp\+.*\.dds$/i.test(e.name)) files.push(e);
  return { files, log: { ...log, parts: parts.length } };
}
if (process.argv[1] && fileURLToPath(import.meta.url) === path.resolve(process.argv[1])) { const [mix, out, name] = process.argv.slice(2), { writeMix } = await import('./mix-lib.mjs'), r = fly(readMix(mix).entries, name); writeMix(out, r.files); console.log(JSON.stringify(r.log, null, 1)); }
