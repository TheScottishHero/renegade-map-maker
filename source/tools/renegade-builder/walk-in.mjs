// walk-in.mjs (7 Dec 2026, the owner: "the character can't jump, so it has to be level or a ramp joining"): for one building model, with the
// ground laid where the build seats it, can a player WALK from outside onto its floors, and is there anywhere to drop into and not get back?
// A step up of at most STEP is walkable, any drop is allowed, ladders are climbable both ways, walls block.
// Usage: node walk-in.mjs [mission model ...]     e.g. node walk-in.mjs M01:l01-church02:1.5   (third part = sink to try)
//        with no argument: every building in preset-library/building-models.json
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
import { loadMissionModels } from './mission-models.mjs';

export const STEP = 0.45, CELL = 0.3, HEAD = 1.7;
const PHYSICAL = 0x10;
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], cross = (u, v) => [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]], dot = (u, v) => u[0] * v[0] + u[1] * v[1] + u[2] * v[2];

// every triangle a player collides with, including hidden collision meshes (stair ramps are often invisible)
export function solidTris(data) {
  const out = [];
  const each = (s, e, fn) => { for (let p = s; p + 8 <= e;) { const t = data.readUInt32LE(p), n = data.readUInt32LE(p + 4) & 0x7fffffff; if (p + 8 + n > e) break; fn(t, p + 8, p + 8 + n); p += 8 + n; } };
  each(0, data.length, (type, s, e) => {
    if (type !== 0) return;
    let attr = 0; const V = [], T = [];
    each(s, e, (t, a, b) => {
      if (t === 0x1f) attr = data.readUInt32LE(a + 4);
      if (t === 2) for (let q = a; q + 12 <= b; q += 12) V.push([data.readFloatLE(q), data.readFloatLE(q + 4), data.readFloatLE(q + 8)]);
      if (t === 0x20) for (let q = a; q + 32 <= b; q += 32) T.push([0, 4, 8].map((o) => data.readUInt32LE(q + o)));
    });
    if (attr & PHYSICAL) for (const i of T) out.push(i.map((k) => V[k]));
  });
  return out;
}

function hits(o, d, [a, b, c]) {   // distance along d (0..1 = the segment) or null
  const e1 = sub(b, a), e2 = sub(c, a), P = cross(d, e2), det = dot(e1, P);
  if (Math.abs(det) < 1e-10) return null;
  const T = sub(o, a), x = dot(T, P) / det; if (x < -1e-6 || x > 1 + 1e-6) return null;
  const Q = cross(T, e1), y = dot(d, Q) / det; if (y < -1e-6 || x + y > 1 + 1e-6) return null;
  return dot(e2, Q) / det;
}

// tris: collision triangles in model space. ground: the outside ground height. ladders: [[x, y, z]] climb object positions.
export function walkIn(tris, ground, ladders = [], holes = []) {
  // 8 Dec: a prop with nothing solid used to crash this (and 11 props never got catalogued)
  if (!tris.length) return { inside: [], doorAt: [], trapAt: null, ground, doors: [], insideM2: 0, floorM2: 0, trapM2: 0, highest: ground };
  // holes: ground triangles the build removes besides floors (an open stairwell)
  const holed = (x, y) => holes.some(([a, b, c]) => { const s = [[a, b], [b, c], [c, a]].map(([p, q]) => (q[0] - p[0]) * (y - p[1]) - (q[1] - p[1]) * (x - p[0])); return s.every((v) => v >= 0) || s.every((v) => v <= 0); });
  const lo = [0, 1].map((a) => Math.min(...tris.flatMap((t) => t.map((p) => p[a]))) - 2), hi = [0, 1].map((a) => Math.max(...tris.flatMap((t) => t.map((p) => p[a]))) + 2);
  const nx = Math.ceil((hi[0] - lo[0]) / CELL), ny = Math.ceil((hi[1] - lo[1]) / CELL), bins = Array.from({ length: nx * ny }, () => []);
  for (const t of tris) {
    const r = [0, 1].map((a) => [Math.max(0, Math.floor((Math.min(...t.map((p) => p[a])) - lo[a]) / CELL) - 1), Math.min((a ? ny : nx) - 1, Math.floor((Math.max(...t.map((p) => p[a])) - lo[a]) / CELL) + 1)]);
    for (let i = r[0][0]; i <= r[0][1]; i++) for (let j = r[1][0]; j <= r[1][1]; j++) bins[j * nx + i].push(t);
  }
  const centre = (i, j) => [lo[0] + (i + 0.5) * CELL + 0.0013, lo[1] + (j + 0.5) * CELL + 0.0017];
  const nodes = [], at = Array.from({ length: nx * ny }, () => []), laid = Array.from({ length: nx * ny }, () => []);   // laid: every floor in a spot, also one with no room to stand on it (28 Dec: bars on a pillar made its floor count as a hole)
  for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
    const [x, y] = centre(i, j), faces = [];
    for (const t of bins[j * nx + i]) {
      const d = hits([x, y, 1000], [0, 0, -1], t); if (d === null) continue;
      const n = cross(sub(t[1], t[0]), sub(t[2], t[0])), len = Math.hypot(...n);
      faces.push({ z: 1000 - d, flat: len > 0 && Math.abs(n[2]) / len > 0.65 });
    }
    // the build cuts the ground away under floors, so ground only exists where no floor lies just below it
    const levels = faces.filter((f) => f.flat).map((f) => f.z); laid[j * nx + i] = levels.slice();
    if (!holed(x, y) && !levels.some((z) => z <= ground + 0.06 && z > ground - 0.45)) levels.push(ground);
    levels.sort((a, b) => a - b);
    for (const z of levels) {
      if (at[j * nx + i].some((k) => Math.abs(nodes[k].z - z) < 0.1)) continue;
      if (faces.some((f) => f.z > z + 0.12 && f.z < z + HEAD)) continue;
      at[j * nx + i].push(nodes.length);
      nodes.push({ i, j, z, real: faces.some((f) => f.flat && Math.abs(f.z - z) < 0.1) || (holes.length > 0 && Math.abs(z - ground) < 0.01), roofed: faces.some((f) => f.z > z + HEAD), edge: i === 0 || j === 0 || i === nx - 1 || j === ny - 1, to: [], from: [] });
    }
  }
  const blocked = (a, b) => {
    const p = centre(a.i, a.j), q = centre(b.i, b.j), base = Math.max(a.z, b.z);
    return [STEP + 0.12, 1.3].some((h) => bins[a.j * nx + a.i].some((t) => { const d = hits([p[0], p[1], base + h], [q[0] - p[0], q[1] - p[1], 0], t); return d !== null && d >= 0 && d <= 1; }));
  };
  const link = (a, b) => { nodes[a].to.push(b); nodes[b].from.push(a); };
  nodes.forEach((a, ia) => {
    for (const [di, dj] of [[1, 0], [0, 1], [-1, 0], [0, -1]]) {
      const i = a.i + di, j = a.j + dj; if (i < 0 || j < 0 || i >= nx || j >= ny) continue;
      for (const ib of at[j * nx + i]) { const b = nodes[ib]; // nobody falls through a floor: no other floor in that spot between where you are and where you would land
        const under = laid[j * nx + i].some((z) => z > b.z + 0.1 && z <= a.z + 0.1) || at[j * nx + i].some((k) => nodes[k].real && nodes[k].z > b.z + 0.1 && nodes[k].z <= a.z + STEP);   // a floor nobody can stand on counts only when it lies underfoot: a table top beside you is no floor
        if (b.z - a.z <= STEP && !under && !blocked(a, b)) link(ia, ib); }
    }
  });
  const top = ladders.some((l) => l.length > 2) ? Math.max(...ladders.map((l) => l[2])) + 1.2 : Infinity;   // a ladder only goes as high as its top object
  for (const [x, y] of ladders) {
    const near = nodes.map((n, k) => ({ k, d: Math.hypot(centre(n.i, n.j)[0] - x, centre(n.i, n.j)[1] - y) })).filter((n) => n.d < 1.3 && nodes[n.k].z <= top).map((n) => n.k);
    for (const a of near) for (const b of near) if (nodes[b].z - nodes[a].z > STEP) { link(a, b); link(b, a); }
  }
  const spread = (dir) => { const seen = new Set(), stack = nodes.map((n, k) => k).filter((k) => nodes[k].edge && Math.abs(nodes[k].z - ground) < 0.01); stack.forEach((k) => seen.add(k)); while (stack.length) for (const k of nodes[stack.pop()][dir]) if (!seen.has(k)) { seen.add(k); stack.push(k); } return seen; };
  const go = spread('to'), back = spread('from'), area = CELL * CELL;
  const floors = nodes.map((n, k) => k).filter((k) => nodes[k].roofed);
  const trap = [...go].filter((k) => !back.has(k) && nodes[k].roofed).map((k) => [...centre(nodes[k].i, nodes[k].j), nodes[k].z]);
  const point = (k) => [...centre(nodes[k].i, nodes[k].j), nodes[k].z];
  return {
    // 7 Dec: the floor a player can stand on indoors, and where they come in (furnish.mjs)
    inside: floors.filter((k) => go.has(k)).map(point),
    doorAt: floors.filter((k) => go.has(k) && nodes[k].from.some((f) => go.has(f) && !nodes[f].roofed)).map(point),
    trapAt: trap.length ? [0, 1, 2].map((a) => [Math.min(...trap.map((p) => p[a])).toFixed(1), Math.max(...trap.map((p) => p[a])).toFixed(1)].join(" to ")) : null,
    ground,
    doors: Object.entries(floors.filter((k) => go.has(k) && nodes[k].from.some((f) => go.has(f) && !nodes[f].roofed)).reduce((h, k) => { const z = (Math.round((nodes[k].z - ground) * 5) / 5).toFixed(1); h[z] = (h[z] || 0) + 1; return h; }, {})),
    insideM2: Math.round(floors.filter((k) => go.has(k)).length * area),
    floorM2: Math.round(floors.length * area),
    trapM2: Math.round([...go].filter((k) => !back.has(k) && nodes[k].roofed).length * area),
    highest: +Math.max(ground, ...floors.filter((k) => go.has(k)).map((k) => nodes[k].z)).toFixed(2),
  };
}

if (process.argv[1] && /walk-in\.mjs$/.test(process.argv[1])) {
  const gameData = fileURLToPath(new URL('../game-data', import.meta.url));
  const list = process.argv.slice(2).length ? process.argv.slice(2).map((s) => { const [from, model, sink] = s.split(':'); return { from, model, sink: sink === undefined ? undefined : Number(sink) }; })
    : JSON.parse(fs.readFileSync(new URL('preset-library/building-models.json', import.meta.url), 'utf8').replace(/^﻿/, ''));
  for (const m of list) {
    const r = loadMissionModels([{ from: m.from, model: m.model, at: [0, 0], solid: true }], gameData), p = r.placements[0];
    const sink = m.sink ?? p.sink, data = r.files.find((f) => f.name.toLowerCase() === m.model + '.w3d').data;
    const res = walkIn(solidTris(data), p.anchor[2] + sink, p.ladders.map((l) => [l.transform[3], l.transform[7], l.transform[11]]));
    console.log(m.model.padEnd(14), 'sink', sink, '| inside floor you can walk to', res.insideM2, 'of', res.floorM2, 'm2 | drop-in traps', res.trapM2, 'm2');
  }
}
