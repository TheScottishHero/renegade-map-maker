// score-map.mjs (28 Dec 2026). All maps pass the same yes/no checks; this says how GOOD one is, so that the best of several can be picked.
// Ten things, 0 to 10 each, read from the design alone (some 5 to 10 s), with one sentence for each on what would raise it and words for the next wish.
// ADVICE ONLY: never a pass or a fail, and it replaces no check. It cannot see: ugly pictures, holes and bad textures need eyes, fun needs players.
//   node score-map.mjs <design> [more designs] [--map=<finished .mix>] [--json]
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { heightAt } from './terrain-field.mjs';
import { caveFloor } from './network-map.mjs';
import { loadDesignFile } from './check-object-placement.mjs';
import { solids, LIMITS } from './move-check.mjs';
import { routes } from './routes-check.mjs';
import { lightsOf } from './effects.mjs';
import { GAME, study } from './tank-study.mjs';
import { relief, stock } from '../map-studio/measure.mjs';
import { ALL, LIB, leansFor, senseFaults, storiesNamed, wished } from '../map-studio/structures.mjs';

const G = 2, PASS = 4.5, NEAR = 25, FIELD = 170;   // metres: the grid, half of two tanks side by side, "beside the road", where the base yards begin
const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), r1 = (v) => Math.round(v * 10) / 10, pc = (v) => Math.round(100 * v);
// 0 at `from`, 1 at `to`, straight between them; `from` may be the bigger one
export const ramp = (v, from, to) => clamp((v - from) / (to - from));
const WEIGHT = { outline: 1, tanks: 1.5, cover: 1.25, height: 1, tunnels: 1.25, scenes: 1.25, variety: 1, light: 0.75, story: 1.25, rooms: 0.75 };
export const ITEMS = Object.keys(WEIGHT);
const things = (d) => [...(d.models ?? []), ...(d.extra_models ?? [])].filter((m) => m.at && !m.effect);
const cavesOf = (d, side) => { const N = d.terrain.network, C = N?.tunnels?.caves ?? {}; return side > 0 ? N?.east?.tunnels?.caves ?? C : C; };

// ---- the ground as a graph with two floors: the field, and the tunnels under or in the rock ----
function groundOf(d) {
  const { x: W, y: H } = d.extent, nx = Math.floor(2 * W / G) + 1, ny = Math.floor(2 * H / G) + 1, N = nx * ny, X = (i) => -W + i * G, Y = (j) => -H + j * G;
  const z = new Float32Array(2 * N).fill(NaN), roof = new Uint8Array(2 * N), all = [...cavesOf(d, -1).halls ?? [], ...cavesOf(d, 1).halls ?? []], twin = !d.terrain.network?.east;
  for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
    const x = X(i), y = Y(j), n = i + j * nx; if (Math.abs(x) > W - 12 || Math.abs(y) > H - 12) continue;
    z[n] = twin && x > 0 ? z[(nx - 1 - i) + j * nx] : heightAt(d, x, y);
  }
  for (const s of [-1, 1]) for (const [list, isHall] of [[cavesOf(d, s).mouths ?? [], false], [cavesOf(d, s).halls ?? [], true]]) for (const h of list) for (let j = Math.ceil((h.min[1] + H) / G); Y(j) <= h.max[1]; j++) for (let k = Math.ceil(h.min[0] / G) * G; k <= h.max[0]; k += G) {
    if (s > 0 && k === 0) continue; const i = Math.round((-s * k + W) / G); if (i < 0 || i >= nx || j < 0 || j >= ny) continue; const n = i + j * nx, f = caveFloor(h, k, Y(j));
    // an open cutting is a hole in the field; a mouth is level ground at the field's own height
    if (!isHall) z[n] = 0; else { z[n + N] = Number.isNaN(z[n + N]) ? f : Math.max(f, z[n + N]); roof[n + N] = h.open ? 0 : 1; if (h.open || !h.sunk) z[n] = NaN; }
  }
  for (const f of (d.terrain.flat ?? []).filter((f) => !/tib|spawn/.test(f.key))) for (let j = Math.ceil((f.min[1] + H) / G); Y(j) <= f.max[1]; j++) for (let i = Math.ceil((f.min[0] + W) / G); X(i) <= f.max[0]; i++) z[i + j * nx] = NaN;
  for (const b of (d.extra_models ?? []).filter((m) => m.at && m.model === 'lake-bridge')) for (let n = 0; n < N; n++) { const x = X(n % nx), y = Y((n - n % nx) / nx); if (Math.abs(x - b.at[0]) < 26 && Math.abs(y - b.at[1]) < 5) z[n] = (b.z ?? 0) + 0.1; }
  const drop = (l) => l.map(({ under, ...m }) => m), inside = (d.models ?? []).filter((m) => m.under !== undefined), insideX = (d.extra_models ?? []).filter((m) => m.under !== undefined);
  const out = solids(d), under = solids({ models: drop(inside), extra_models: drop(insideX) });
  return { W, H, nx, ny, N, X, Y, z, roof, out, under, halls: all };
}
const D8 = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]];
function graph(g, up) {
  const { nx, ny, N, z } = g, shut = new Uint8Array(2 * N);
  for (const [list, plus] of [[g.out, 0], [g.under, N]]) for (const s of list) for (let j = Math.ceil((s.min[1] - 0.4 + g.H) / G); g.Y(j) <= s.max[1] + 0.4; j++) for (let i = Math.ceil((s.min[0] - 0.4 + g.W) / G); g.X(i) <= s.max[0] + 0.4; i++) if (i >= 0 && j >= 0 && i < nx && j < ny) { const n = i + j * nx + plus; if (plus && Math.abs((s.m.z ?? 0) - z[n]) > 2.5) continue; shut[n] = 1; }
  const next = (n, a, b) => {   // the neighbour on whichever floor can be stepped or driven onto
    const c = n % N, i = c % nx + a, j = (c - c % nx) / nx + b; if (i < 0 || j < 0 || i >= nx || j >= ny) return -1; const m = i + j * nx, lim = up * G * (a && b ? 1.414 : 1);
    for (const q of n < N ? [m, m + N] : [m + N, m]) if (!shut[q] && Math.abs(z[q] - z[n]) <= (n < N === q < N ? lim : Math.max(lim, 1.3))) return q; return -1;
  };
  const free = new Float32Array(2 * N); let q = [];
  for (let n = 0; n < 2 * N; n++) { if (shut[n] || Number.isNaN(z[n])) continue; free[n] = 1e9; if (D8.some(([a, b]) => next(n, a, b) < 0)) { free[n] = G / 2; q.push(n); } }
  while (q.length) { const w = []; for (const n of q) for (const [a, b] of D8) { const m = next(n, a, b); if (m < 0) continue; const v = free[n] + G * (a && b ? 1.414 : 1); if (v < free[m] - 0.01) { free[m] = v; w.push(m); } } q = w; }
  return { next, free };
}
// separate ways from base yard to base yard: the shortest, then its middle part is closed, and so on (the method of tank-study.mjs)
function waysOf(g, { next, free }, r, most) {
  const { nx, N } = g, yard = (s) => { const l = []; for (let n = 0; n < N; n++) { const x = g.X(n % nx) * s, y = g.Y((n - n % nx) / nx); if (x > 176 && x < 215 && Math.abs(y) < 92 && free[n] >= r) l.push(n); } return l; };
  const A = yard(-1), B = new Set(yard(1)), shut = new Set(), ways = [];
  while (ways.length < most) {
    const cost = new Float32Array(2 * N).fill(1e9), from = new Int32Array(2 * N).fill(-1), ring = [[]]; let end = -1;
    for (const n of A) { cost[n] = 0; ring[0].push(n); }
    for (let k = 0; k < ring.length && end < 0; k++) for (let s = 0; s < (ring[k]?.length ?? 0); s++) { const n = ring[k][s]; if (Math.floor(cost[n] / G) !== k) continue; if (B.has(n)) { end = n; break; } for (const [a, b] of D8) { const m = next(n, a, b); if (m < 0 || free[m] < r || shut.has(m)) continue; const c = cost[n] + G * (a && b ? 1.414 : 1) * (1 + 1.2 / free[m]); if (c < cost[m] - 1e-4) { cost[m] = c; from[m] = n; (ring[Math.floor(c / G)] ??= []).push(m); } } }
    if (end < 0) break;
    const P = []; for (let n = end; n >= 0; n = from[n]) P.push({ n, x: g.X(n % N % nx), y: g.Y((n % N - n % N % nx) / nx), z: g.z[n], free: free[n], hall: n >= N, roof: !!g.roof[n] }); P.reverse();
    let m = 0; for (let i = 1; i < P.length; i++) P[i].step = Math.hypot(P[i].x - P[i - 1].x, P[i].y - P[i - 1].y), m += P[i].step; P[0].step = 0;
    if (ways.length && m > ways[0].m * 2.2) break; ways.push({ m, path: P });
    for (const c of P.slice(Math.floor(P.length * 0.36), Math.ceil(P.length * 0.64))) for (let a = -7; a <= 7; a++) for (let b = -7; b <= 7; b++) if (a * a + b * b <= 50) { const q = c.n % N + a + b * nx; for (const f of [q, q + N]) if (Math.abs(g.z[f] - c.z) < 6) shut.add(f); }
  }
  return ways;
}
// the longest stretch of a way, in metres, on which `bad` holds
const longest = (path, bad) => { let best = 0, now = 0, at = null, start = null; for (const p of path) { if (bad(p)) { if (!now) start = p; now += p.step; if (now > best) { best = now; at = [start, p]; } } else now = 0; } return { m: Math.round(best), at: at && [Math.round((at[0].x + at[1].x) / 2), Math.round((at[0].y + at[1].y) / 2)] }; };
const share = (list, f) => { let a = 0, b = 0; for (const p of list) { b += p.step; if (f(p)) a += p.step; } return b ? a / b : 0; };
const toBox = (p, b) => Math.hypot(Math.max(b[0] - p.x, 0, p.x - b[1]), Math.max(b[2] - p.y, 0, p.y - b[3]));
const where = (at) => (!at ? '' : Math.abs(at[0]) < 40 ? 'in the middle' : 'on the ' + (at[0] < 0 ? 'GDI' : 'Nod') + ' side') + (at ? ' near ' + at.join(',') : '');

// ---- what there is to see: named scenes, big places, and what stands in the tunnels ----
const nameOf = (tag) => tag.replace(/ \d+$/, '');
export function scenesOf(d) {
  const by = new Map(), put = (key, name, kind, m) => { const s = by.get(key) ?? by.set(key, { name, kind, x: 0, y: 0, n: 0, models: new Set() }).get(key); s.x += m.at[0]; s.y += m.at[1]; s.n++; s.models.add(m.model); };
  const loose = [];
  for (const m of things(d)) {
    const side = m.at[0] < 0 ? 'w' : 'e';
    if (typeof m.scene === 'string') put(m.scene + side, nameOf(m.scene), 'scene', m); else if (m.scene) loose.push(m);
    else if (typeof m.fit === 'string' && !m.pocket) put(m.fit + side + Math.round(m.at[0] / 24) + '|' + Math.round(m.at[1] / 24), m.fit, 'inside', m);
  }
  // designs from before 27 Dec have scenes without a name: what stands together is one
  while (loose.length) { const g = [loose.pop()]; for (let i = 0; i < g.length; i++) for (let k = loose.length - 1; k >= 0; k--) if (Math.hypot(loose[k].at[0] - g[i].at[0], loose[k].at[1] - g[i].at[1]) < 9) g.push(...loose.splice(k, 1)); const name = 'unnamed: ' + [...new Set(g.map((m) => m.model))].sort().join('+'); g.forEach((m) => put('loose' + loose.length, name, 'scene', m)); }
  const out = [...by.values()].map((s) => ({ ...s, x: s.x / s.n, y: s.y / s.n }));
  return out;
}
const PLAIN = /^(raised|sunken|rolling) road$/;   // a road's own shape is no scene and no cover
const placesOf = (d) => { const l = d.landmarks ?? [], half = l.some((p) => p.half) || !!d.terrain.network?.east; return l.filter((p) => p.box && !PLAIN.test(p.kind)).flatMap((p) => { const b = p.box, t = [-b[1], -b[0], b[2], b[3]]; return p.half === 'east' || (b[0] < 0 && b[1] > 0) || (half && !p.both && b[0] > 0) ? [{ ...p, box: b }] : [{ ...p, box: b }, ...(l.some((q) => q.half === 'east' && q !== p && toBox({ x: (q.box[0] + q.box[1]) / 2, y: (q.box[2] + q.box[3]) / 2 }, t) === 0) ? [] : [{ ...p, box: t, twin: true }])]; }); };

// ---- the measures ----
export function measure(d, mix = null) {
  const g = groundOf(d), T = graph(g, LIMITS.driveUp), F = graph(g, LIMITS.walkUp), tank = waysOf(g, T, LIMITS.tank / 2, 5), foot = waysOf(g, F, 0.9, 4), R = routes(d), inField = (p) => Math.abs(p.x) < FIELD;
  const M = { name: d.name, time: d.look?.time ?? 'day' }, scenes = scenesOf(d), places = placesOf(d), roads = [...tank, ...foot].map((w) => w.path.filter(inField));
  // outline: open ground, how much of its own frame the walkable ground fills, mountains to go round, and turns of the roads
  let walk = 0, x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9; const on = new Uint8Array(g.N);
  { const q = foot[0] ? [foot[0].path[0].n % g.N] : []; for (const n of q) on[n] = 1; for (let k = 0; k < q.length; k++) for (const [a, b] of D8) { const m = F.next(q[k], a, b); if (m >= 0 && m < g.N && !on[m]) { on[m] = 1; q.push(m); } } }
  for (let n = 0; n < g.N; n++) { const x = g.X(n % g.nx), y = g.Y((n - n % g.nx) / g.nx); if (!on[n] || Math.abs(x) > 150) continue; walk++; x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
  let rocks = 0; { const seen = new Uint8Array(g.N); for (let s = 0; s < g.N; s++) { const sx = g.X(s % g.nx); if (on[s] || seen[s] || Math.abs(sx) > 150) continue; const q = [s]; let edge = false; seen[s] = 1; for (let k = 0; k < q.length; k++) { const i = q[k] % g.nx, j = (q[k] - i) / g.nx; for (const [a, b] of D8.slice(0, 4)) { const u = i + a, v = j + b, m = u + v * g.nx; if (u < 0 || v < 0 || u >= g.nx || v >= g.ny || Math.abs(g.Y(v)) > g.H - 16 || Math.abs(g.X(u)) > 220) { edge = true; continue; } if (!on[m] && !seen[m]) { seen[m] = 1; q.push(m); } } } if (!edge && q.length * G * G > 500) rocks++; } }
  const turn = (P) => { let t = 0, m = 0; const S = P.filter((_, i) => i % 10 === 0); for (let i = 2; i < S.length; i++) { const a = Math.atan2(S[i - 1].y - S[i - 2].y, S[i - 1].x - S[i - 2].x), b = Math.atan2(S[i].y - S[i - 1].y, S[i].x - S[i - 1].x); t += Math.abs(Math.atan2(Math.sin(b - a), Math.cos(b - a))); } for (const p of P) m += p.step; return m ? 100 * t * 180 / Math.PI / m : 0; };
  M.outline = { open: R.open, fills: +(walk * G * G / Math.max(1, (x1 - x0) * (y1 - y0))).toFixed(2), rocks, turns: Math.round(roads.reduce((s, P) => s + turn(P), 0) / Math.max(1, roads.length)) };
  // tanks
  const W = tank.map((w) => { const f = w.path.map((p) => p.free * 2).sort((a, b) => a - b), q = longest(w.path, (p) => p.free < PASS); return { m: Math.round(w.m), usual: Math.round(f[f.length >> 1] ?? 0), oneTank: pc(share(w.path, (p) => p.free < PASS)), squeeze: q.m, at: q.at, roofed: pc(share(w.path, (p) => p.roof)) }; });
  M.tanks = { ways: W, from: 'design' };
  if (mix) { const s = study(mix); if (s.ways) M.tanks = { from: 'finished map', ways: s.ways.map((w) => ({ m: w.m, usual: w.usual, oneTank: w.onlyOneTank, squeeze: w.oneTankRun, roofed: w.roofed, at: w.middle })) }; }
  // cover: something solid, a wall of a big place or a bend of a narrow foot tunnel within 8 m
  const hides = (l) => l.filter((s) => { const w = Math.max(s.max[0] - s.min[0], s.max[1] - s.min[1]); return w > 0.7; }).map((s) => [s.min[0], s.max[0], s.min[1], s.max[1]]), O = hides(g.out), U = hides(g.under), solid = places.filter((p) => !/tiberium|waterfall|spill|crater|grove/.test(p.kind)).map(({ box: [a, b, c, e] }) => { const x = (a + b) / 2, y = (c + e) / 2, u = Math.min(30, (b - a) / 2), v = Math.min(20, (e - c) / 2); return [x - u, x + u, y - v, y + v]; });
  const bare = (p) => !(p.hall && p.free * 2 < 6) && !(p.hall ? U : O).some((b) => toBox(p, b) < 8) && !(!p.hall && solid.some((b) => toBox(p, b) === 0)), feet = [...foot, ...tank].map((w) => longest(w.path.filter(inField), bare)).sort((a, b) => b.m - a.m);
  M.cover = { longest: feet[0]?.m ?? 0, usual: feet[feet.length >> 1]?.m ?? 0, at: feet[0]?.at, bare: pc(share(roads.flat(), bare)) };
  // height: the bands of measure.mjs, and how much the roads themselves climb
  const climb = (P) => { let c = 0, m = 0, h = null; for (let i = 0; i < P.length; i += 4) { if (h !== null) c += Math.abs(P[i].z - h); h = P[i].z; } for (const p of P) m += p.step; return m ? 100 * c / m : 0; }, rel = relief(d), zs = roads.flat().map((p) => p.z).sort((a, b) => a - b);
  M.height = { flat: rel.flat, above3m: rel.above3m, climb: r1(roads.reduce((s, P) => s + climb(P), 0) / Math.max(1, roads.length)), range: r1((zs[Math.floor(zs.length * 0.97)] ?? 0) - (zs[Math.floor(zs.length * 0.03)] ?? 0)), high: (d.landmarks ?? []).filter((l) => /overlook|ledge|ridge|bridge|cliff|castle|dam|temple|radio|reactor|launch|pass/.test(l.kind)).length };
  // tunnels: counted on one side, the bases' own store tunnel left out
  const H = cavesOf(d, -1).halls ?? [], HE = d.terrain.network?.east ? cavesOf(d, 1).halls ?? [] : [], mine = H.filter((h) => !(h.max[0] < -200)), len = (h) => Math.max(h.max[0] - h.min[0], h.max[1] - h.min[1]), axis = (h) => (h.max[0] - h.min[0] >= h.max[1] - h.min[1] ? 0 : 1), wide = (h) => h.max[1 - axis(h)] - h.min[1 - axis(h)];
  const chain = mine.map((h) => { const a = axis(h); let lo = h.min[a], hi = h.max[a]; for (let go = true; go;) { go = false; for (const q of mine) if (Math.max(q.min[1 - a], h.min[1 - a]) + 2 < Math.min(q.max[1 - a], h.max[1 - a]) && q.min[a] <= hi + 0.5 && q.max[a] >= lo - 0.5 && !(q.z && h.z && Math.abs(Math.max(...q.z) - Math.max(...h.z)) > 3) && (q.min[a] < lo - 0.5 || q.max[a] > hi + 0.5)) { lo = Math.min(lo, q.min[a]); hi = Math.max(hi, q.max[a]); go = true; } } return hi - lo; });
  const TK = /tunnel|cave|gallery|crossing|cavern|mountain base|pass/;
  M.tunnels = { halls: mine.length, metres: Math.round([...mine, ...HE.filter((h) => !(h.max[0] < -200))].reduce((s, h) => s + len(h), 0) / (HE.length ? 2 : 1)), looks: new Set([...mine, ...HE].map((h) => h.dress)).size, kinds: new Set((d.landmarks ?? []).filter((l) => TK.test(l.kind)).map((l) => l.kind)).size, levels: new Set(mine.map((h) => (h.z ? (Math.min(...h.z) < -2 ? 'under' : Math.max(...h.z) > 1.5 ? 'above' : 'level') : 'level'))).size, daylight: mine.filter((h) => h.open).length, forTanks: mine.filter((h) => wide(h) >= 9 && !h.link).length, links: mine.filter((h) => h.link && len(h) > 20).length, view: Math.round(Math.max(0, ...chain)) };
  // scenes along the roads: every spot of road counts once
  const cells = new Map(); for (const p of roads.flat()) cells.set(Math.round(p.x / 8) + ',' + Math.round(p.y / 8), p); const metres = cells.size * 8;
  const stops = [...scenes.map((s) => [s.x, s.x, s.y, s.y]), ...places.map((p) => p.box)], empty = (p) => !stops.some((b) => toBox(p, b) < NEAR), gaps = roads.map((P) => longest(P, empty)).sort((a, b) => b.m - a.m), seen = stops.filter((b) => [...cells.values()].some((p) => toBox(p, b) < NEAR)).length;
  M.scenes = { road: metres, beside: seen, per100: r1(100 * seen / Math.max(1, metres)), emptiest: gaps[0]?.m ?? 0, at: gaps[0]?.at, empty: pc(share(roads.flat(), empty)) };
  // variety: the ground between the bases. The same scene on both sides, or twice on one, is a repeat
  const named = [...scenes.filter((s) => Math.abs(s.x) < 240 && s.kind === 'scene').map((s) => s.name), ...places.map((p) => p.title?.replace(/ \(usual\)/, '') ?? p.kind)], insides = scenes.filter((s) => s.kind === 'inside'), count = (l) => { const c = new Map(); for (const k of l) c.set(k, (c.get(k) ?? 0) + 1); return [...c].sort((a, b) => b[1] - a[1]); };
  const field = things(d).filter((m) => Math.abs(m.at[0]) < 240 && !m.pocket && !/^(e_|cut-|wall-|room-|gdi-|rl-(brick|blast|timber|conc))/i.test(m.model)).map((m) => m.model.toLowerCase()), objects = count(field), kinds = count(named), few = objects.slice(0, 5).reduce((s, [, n]) => s + n, 0) / Math.max(1, field.length);
  M.variety = { scenes: named.length, different: kinds.length, objects: objects.length, few: pc(few), most: kinds.filter(([k, n]) => n > 1 && !/unnamed/.test(k)).slice(0, 3).map(([k, n]) => k + ' ' + n + ' times'), insides: new Set(insides.map((s) => s.name)).size, top: objects.slice(0, 2).map(([k]) => k) };
  // light
  if (M.time !== 'day') { let l = []; try { l = lightsOf(d); } catch { /* an old design: count by name */ } const lit = [...l.map((q) => [...q.at.slice(0, 2), q.reach]), ...things(d).filter((m) => /lamp|flood|streetl|searchl|campfire|fire/i.test(m.model)).map((m) => [...m.at, 13])], out = roads.flat().filter((p) => !p.hall), dark = (p) => !lit.some(([x, y, r]) => Math.hypot(p.x - x, p.y - y) < Math.max(12, r) + 4); const L = roads.map((P) => longest(P.filter((p) => !p.hall), dark)).sort((a, b) => b.m - a.m); M.light = { lit: pc(1 - share(out, dark)), darkest: L[0]?.m ?? 0, at: L[0]?.at, lamps: lit.length }; }
  // story and land
  const wish = d.studio?.wish ?? '', look = d.look?.theme ?? d.theme ?? 'grass', tags = new Set([...scenes.map((s) => s.name), ...things(d).map((m) => m.group_of).filter((t) => typeof t === 'string').map(nameOf)]), text = [...(d.landmarks ?? []).map((l) => l.kind + ' ' + (l.title ?? '')), ...tags].join(' ').toLowerCase(), asked = new Map();
  for (const n of wish ? wished(wish, look) : []) { const k = LIB.called?.[n] ?? n; asked.set(k, [...(asked.get(k) ?? []), n]); }
  const got = [], miss = []; for (const [, l] of asked) (l.some((n) => tags.has(n) || text.includes(n.toLowerCase())) ? got : miss).push(l[0]);
  for (const [k, re, has] of BIG) if (re.test(wish)) (has.test(text) || has.test(JSON.stringify(d.studio?.cards ?? {}) && (d.landmarks ?? []).map((l) => l.kind).join()) ? got : miss).push(k);
  const leans = leansFor(wish), told = wish ? storiesNamed(wish) : new Set(), fits = scenes.filter((s) => s.kind === 'scene' && ALL[s.name] && (asked.size && [...asked.values()].flat().includes(s.name) || told.has(ALL[s.name].story) || (ALL[s.name].needs ?? []).some((n) => leans.has(n)) || leans.has(ALL[s.name].kind)));
  M.story = { asked: got.length + miss.length, got: [...new Set(got)], missing: [...new Set(miss)], wrong: senseFaults(d, look, wish), helping: new Set(fits.map((s) => s.name)).size, theme: [...leans, ...told] };
  // furnished rooms: a room is a named group of three things or more that people live or work in
  const rooms = new Map(); for (const s of [...insides, ...scenes.filter((q) => HOUSE.test(q.name))]) if (ROOM.test(s.name) || HOUSE.test(s.name)) { const o = rooms.get(s.name) ?? { things: 0, house: HOUSE.test(s.name) }; o.things = Math.max(o.things, o.house ? 6 : s.n); rooms.set(s.name, o); }
  M.rooms = { kinds: [...rooms].filter(([, o]) => o.things >= 3).map(([n]) => n), usual: 0, houses: [...rooms].filter(([, o]) => o.house).length, wrongPlace: [...rooms].filter(([n, o]) => HOUSEHOLD.test(n) && !o.house).map(([n]) => n) }; M.rooms.usual = Math.round([...rooms.values()].reduce((s, o) => s + o.things, 0) / Math.max(1, rooms.size));
  return M;
}
const HOUSE = /cookhouse|bunkhouse|wash house|castle keep|log cabin|thatched cottage|stilt cabin|corner shop|stone chapel/, HOUSEHOLD = /kitchen|mess|canteen|sleeping quarters|barracks|wash room/;
const ROOM = /^(research|command|radio|armoury|barracks|mess|workshop|nod-ops|sick bay|army kitchen|long mess table|pillared mess|sleeping quarters|wash room|guard post)$|hospital|operating|office|briefing|signals|guard room|bag check|weapon store|off duty|laborator|microscope|control room|specimen|sleeping|planning table|turning shop|cave (workshop|garage)/;
// big places a wish can name, and how they show up among the landmarks
const BIG = [['tunnel for tanks', /twin tunnel|tank tunnel/i, /twin tunnel/], ['cliff gallery', /gallery/i, /cliff gallery/], ['underpass', /underpass|sunken court/i, /sunken crossing/], ['castle', /castle|fortress/i, /castle/], ['temple', /temple|pyramid/i, /temple/], ['lake or waterfall', /\blake|waterfall/i, /lake|waterfall/], ['bridge', /bridge/i, /bridge|canyon crossing|lake/], ['streets', /street|city/i, /street|town/], ['dam', /\bdam\b/i, /\bdam\b/], ['railway', /railway|train/i, /station|rail|train|wagon/], ['reactor', /reactor/i, /reactor/], ['rocket', /rocket|launch pad/i, /launch pad|rocket/], ['radio dish', /radio dish|satellite dish/i, /radio dish/], ['crashed ship', /crashed (star|space)?ship/i, /crashed ship/], ['mine', /\bmine\b|mining/i, /mine|digging|\bore\b/], ['bunkers', /bunkers?\b/i, /bunker|cliff pass|overlook|key-card/], ['forge', /forge|foundry|molten/i, /forge/]];

// ---- from the measures to marks and sentences ----
export function marks(M) {
  const out = {}, put = (k, score, says, tip, words) => { out[k] = { score: score === null ? null : r1(clamp(score, 0, 10)), says, tip, words }; };
  const o = M.outline; put('outline', 5 * ramp(o.open, 0.66, 0.4) + 2 * ramp(o.rocks, 0, 5) + 3 * ramp(o.turns, 40, 110), pc(o.open) + ' % of the middle is open, ' + o.rocks + ' mountains to go round, the roads turn ' + o.turns + ' degrees in 100 m',
    o.open > 0.52 ? 'Too much is one open field: ask for narrow roads between mountains.' : o.rocks < 3 ? 'There is little to drive round: ask for an outline with a ring or crossing roads.' : 'The roads run rather straight: ask for bends.', o.open > 0.52 ? 'narrow canyons, shape=canyon-maze' : o.rocks < 3 ? 'shape=figure-8 or shape=x-cross' : 'winding, shape=serpent');
  const w = M.tanks.ways, one = w.length ? w.reduce((s, q) => s + q.oneTank, 0) / w.length : 100, sq = Math.max(0, ...w.map((q) => q.squeeze)), us = w.length ? w.reduce((s, q) => s + q.usual, 0) / w.length : 0, tight = w.find((q) => q.squeeze === sq);
  put('tanks', w.length ? 4 * ramp(w.length, 0, GAME.ways) + 2.5 * ramp(us, 8, GAME.usual) + 1.5 * ramp(one, 30, GAME.onlyOneTank) + 2 * ramp(sq, 60, GAME.oneTankRun) : 0, w.length + ' separate tank roads, usually ' + Math.round(us) + ' m wide, two tanks cannot pass for ' + sq + ' m at most',
    w.length < GAME.ways ? 'Give tanks another road from base to base.' : sq > GAME.oneTankRun ? 'Two tanks cannot pass ' + where(tight?.at) + ': ask for wider roads there.' : us < GAME.usual ? 'The roads are narrower than the ' + GAME.usual + ' m of the game\'s own maps: ask for wide roads.' : 'Good for tanks: keep it.', w.length < GAME.ways ? 'twin tunnel, a second road' : 'twin tunnel, wide tank road');
  const c = M.cover; put('cover', 4 * ramp(c.longest, 170, 40) + 3 * ramp(c.usual, 110, 25) + 3 * ramp(c.bare, 75, 25), 'the longest run without cover is ' + c.longest + ' m, ' + c.bare + ' % of the roads have nothing to hide behind',
    c.longest > 60 ? 'Put something to hide behind ' + where(c.at) + ', where a soldier runs ' + c.longest + ' m in the open.' : 'A little more cover beside the roads would help.', 'lots of cover, roadblock, sandbags, old defence line');
  const h = M.height; let st = { flat: 40 }; try { st = stock(); } catch { /* the study of the game's maps is not in every package */ }
  put('height', 3 * ramp(h.flat, 75, Math.max(25, st.flat)) + 2.5 * ramp(h.climb, 2, 11) + 2.5 * ramp(h.range, 1, 9) + 2 * ramp(h.high, 0, 3), h.flat + ' % is flat, the roads climb and fall over ' + h.range + ' m, ' + h.high + ' high places', h.high < 2 ? 'Add a high place that both teams want.' : h.climb < 6 ? 'The roads themselves stay level: let one rise and dip.' : 'Ask for steeper hills between the roads.', h.high < 2 ? 'cliff overlook, high road, high bridge' : h.climb < 6 ? 'rolling road, sunken road, hilly' : 'hilly, two ridges');
  const t = M.tunnels; put('tunnels', 2 * ramp(t.kinds, 0, 3) + 2 * ramp(t.looks, 1, 5) + 1.5 * ramp(t.metres, 80, 600) + 1.5 * ramp(t.levels, 1, 3) + ramp(t.daylight, 0, 2) + ramp(t.links, 0, 3) + ramp(t.view, 130, 55), t.metres + ' m of tunnel, ' + t.kinds + ' kinds of place, ' + t.looks + ' looks of wall, longest straight view ' + t.view + ' m',
    t.kinds < 2 ? 'Add a tunnel of another kind.' : t.view > 84 ? 'One can see ' + t.view + ' m down a tunnel, 55 is enough: ask for bends or a court with daylight.' : t.looks < 4 ? 'The tunnels look alike: name another sort of wall.' : 'Add a passage on another level.', t.kinds < 2 ? 'cliff gallery, twin tunnel, underpass' : t.view > 84 ? 'winding tunnel, sunken court' : t.looks < 4 ? 'timber tunnel, brick tunnel, steel base hall' : 'joined, network');
  const s = M.scenes; put('scenes', 4 * ramp(s.per100, 0.3, 2.2) + 3 * ramp(s.emptiest, 130, 25) + 3 * ramp(s.empty, 60, 8), s.per100 + ' things to see in 100 m of road, the longest empty stretch is ' + s.emptiest + ' m', s.emptiest > 40 ? 'Nothing happens for ' + s.emptiest + ' m ' + where(s.at) + ': name one more scene.' : s.per100 < 1.6 ? 'Name one or two more scenes for the roadside.' : 'Full enough: name no more scenes.', 'a camp, a wreck and a lookout beside the road');
  const v = M.variety; put('variety', 4 * ramp(v.different / Math.max(1, v.scenes), 0.45, 0.95) * ramp(v.scenes, 0, 8) + 3 * ramp(v.objects, 15, 90) + 3 * ramp(v.few, 65, 22), v.different + ' of ' + v.scenes + ' scenes differ, ' + v.objects + ' sorts of object, the five commonest are ' + v.few + ' % of all', v.most.length ? 'Seen more than once: ' + v.most.join(', ') + '. Name other scenes instead.' : v.few > 40 ? 'The same few objects stand everywhere (' + v.top.join(', ') + '): name more sorts of place.' : 'Name one scene nobody expects, from the same story.', 'three different scenes by name, see guides/STRUCTURES.md');
  const l = M.light; put('light', l ? 6 * ramp(l.lit, 5, 65) + 4 * ramp(l.darkest, 200, 45) : null, l ? l.lit + ' % of the open road is lit, the longest dark stretch is ' + l.darkest + ' m' : 'a map by day: not counted', l ? (l.darkest > 60 ? 'It is dark for ' + l.darkest + ' m ' + where(l.at) + ': put a lamp or a fire there.' : 'Well lit: keep some shadow.') : 'Nothing to do.', l ? 'street lamps, campfires, a searchlight post' : '');
  const y = M.story, had = y.got.length / Math.max(1, y.asked); put('story', (y.asked ? 6.5 * had : 3.5) + 3.5 * ramp(y.helping, 0, 4) - 2 * y.wrong.length, (y.asked ? y.got.length + ' of ' + y.asked + ' things the wish names are there' : 'the wish names no scene') + ', ' + y.helping + ' sorts of scene help its story' + (y.wrong.length ? ', does not belong: ' + y.wrong.join('; ') : ''), y.wrong.length ? 'Take out what does not belong, or say it in the wish.' : y.missing.length ? 'Asked for but not there: ' + y.missing.join(', ') + '. Ask for it by its name, with fewer other things.' : y.helping < 4 ? 'Name two or three scenes that tell the same story.' : 'The story is clear: keep it.', y.missing.length ? y.missing.join(', ') : y.theme.includes('farm') ? 'big red barn, sheep pen, old windmill' : y.theme.includes('street') ? 'market hall, parked bus, clock tower square' : 'one story: a farm, a street, a mine or an army camp');
  const m = M.rooms; put('rooms', 7 * ramp(m.kinds.length, 0, 6) + 2 * ramp(m.usual, 2, 7) + ramp(m.houses, 0, 2) - 1.5 * m.wrongPlace.length, m.kinds.length + ' sorts of furnished room' + (m.kinds.length ? ': ' + m.kinds.slice(0, 6).join(', ') : ''), m.wrongPlace.length ? m.wrongPlace.join(' and ') + ' stands in a tunnel: ask for a house instead.' : m.kinds.length < 5 ? 'Ask for one or two more rooms by name.' : 'Rooms enough.', m.wrongPlace.length ? 'a cookhouse and a bunkhouse' : 'command office, briefing room, signals room, hospital ward, a cookhouse');
  const used = ITEMS.filter((k) => out[k].score !== null), sum = used.reduce((a, k) => a + WEIGHT[k], 0), low = [...used].sort((a, b) => (10 - out[b].score) * WEIGHT[b] - (10 - out[a].score) * WEIGHT[a]).slice(0, 3);
  return { score: r1(used.reduce((a, k) => a + WEIGHT[k] * out[k].score, 0) / sum), items: out, first: low.map((k) => k + ': ' + out[k].tip + ' Words: ' + out[k].words) };
}
export function scoreMap(d, { mix = null } = {}) { const M = measure(d, mix), r = marks(M); return { ok: true, name: d.name, score: r.score, outOf: 10, note: 'advice, not a pass or a fail. It cannot see pictures and has not played the map', first: r.first, items: r.items, measured: M }; }

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const names = process.argv.slice(2).filter((a) => !a.startsWith('--')), mix = process.argv.find((a) => a.startsWith('--map='))?.slice(6), json = process.argv.includes('--json'), all = [];
  if (!names.length) { console.log('node score-map.mjs <design> [more] [--map=<finished .mix>] [--json]'); process.exit(2); }
  for (const n of names) try { const r = scoreMap(loadDesignFile(n), { mix: mix && path.resolve(mix) }); r.name = n; all.push(r); if (json) console.log(JSON.stringify(r)); else if (names.length === 1) { console.log(n + ': ' + r.score + ' of 10 (advice, not a pass or a fail)'); for (const k of ITEMS) console.log((k + ' ').padEnd(9) + String(r.items[k].score ?? '-').padStart(4) + '  ' + r.items[k].says + '. ' + r.items[k].tip + (r.items[k].words ? ' [' + r.items[k].words + ']' : '')); } } catch (e) { console.log(n + ': cannot be scored: ' + e.message.slice(0, 160)); process.exitCode = 2; }
  if (!json && names.length > 1) { console.log(['map'.padEnd(18), 'all ', ...ITEMS.map((k) => k.slice(0, 7).padStart(7))].join(' ')); for (const r of all.sort((a, b) => b.score - a.score)) console.log([r.name.padEnd(18), String(r.score).padEnd(4), ...ITEMS.map((k) => String(r.items[k].score ?? '-').padStart(7))].join(' ')); }
}
