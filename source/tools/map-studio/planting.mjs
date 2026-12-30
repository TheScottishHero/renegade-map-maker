// planting.mjs (28 Dec 2026, the owner: "see if we can use more plants and bushes around things"). Where nobody walks or drives, things grow: behind a hut, in the
// lee of a wall, beside a tunnel front, along the back of a building, round a boulder. So a plant always leans on something; none stands in the open by itself.
// Bases get the same on both sides. A bush is one piece since one-mesh.mjs, so a hundred of them cost less than ten used to.
import { boxOf, looseAt, mirrorDeg } from './fit-out.mjs';
import { heightAt } from '../renegade-builder/terrain-field.mjs';
import { isReal, realBox } from '../renegade-builder/real-pieces.mjs';
import { basePads, doorWays, overlap } from '../renegade-builder/base-doors.mjs';
import { LAKE_PIECES } from '../renegade-builder/lake-pieces.mjs';
import { channel } from '../renegade-builder/valley.mjs';
import { nearest } from '../renegade-builder/outline.mjs';
// tall first, then what grows at its foot
export const GROWS = { grass: [['dsp_large_bush'], ['fern_sml', 'dsp_small_bush']], village: [['dsp_large_bush'], ['dsp_small_bush', 'fern_sml']], town: [['dsp_large_bush'], ['dsp_small_bush', 'fern_sml']], desert: [['dsp_dead_bush', 'dsp_tropic40'], ['dsp_small_dead']], snow: [['dsp_small_dead'], ['dsp_small_dead']], city: [['dsp_dead_bush'], ['dsp_small_dead']] };
export const MOST = 170, YARD = 16, PLANT = /bush|small_dead|fern|tropic40/i;
// ground, light and what moves or burns: nothing grows against these
const BARE = /apron|tarmac|paved|-bay|helipad|lamp|flood|pole|line|flag|fire|flame|campfire|barrel|guardrail|crane|digger|dump|mixer|truck|tank$|humvee|e_|tib|bush|dead|pine|fern|cone|steps|bridge|walk|cut-|piece|room|screen|crystal|light|smoke|rocket|crash/i;
const hash = (...v) => { let h = 2166136261; for (const c of v.join('|')) h = Math.imul(h ^ c.charCodeAt(0), 16777619) >>> 0; return () => ((h = (Math.imul(h, 1664525) + 1013904223) >>> 0) / 4294967296); };
const gap = (a, b) => Math.hypot(Math.max(0, a[0] - b[1], b[0] - a[1]), Math.max(0, a[2] - b[3], b[2] - a[3]));
// 28 Dec: bushes grew inside the red barn and in its doors. A house of the lake was taken for a thing of 3 m, because only the real-life pieces are measured there.
// Now it is measured from its own walls, with 3 m kept free before every door side
const homes = new Map(), homeBox = (m) => { const P = LAKE_PIECES[m.model]; if (!P || !/house|barn/.test(m.model)) return null; if (!homes.has(m.model)) { const v = []; P.make({ face: (_, pts) => v.push(...pts) }); homes.set(m.model, Math.max(...v.map((q) => Math.hypot(q[0], q[1])))); } const r = homes.get(m.model) + 1; return [m.at[0] - r, m.at[0] + r, m.at[1] - r, m.at[1] + r]; };
const box = (m) => { const home = homeBox(m); if (home) return home; try { return isReal(m.model ?? '') ? realBox(m) : boxOf({ deg: (m.yaw ?? 0) * 90, ...m }); } catch { return [m.at[0] - 3, m.at[0] + 3, m.at[1] - 3, m.at[1] + 3]; } };
// people look and shoot out of these on every side, and the door is at the back: nothing grows round them
export const LOOKS_OUT = /pillbox|bunker|guard(?!rail)|lookout|sentry|watchtower|mgnest|gunpit/i;
// what is towed or driven away has no bush against it (a wreck or an old boat may)
export const MOVES = /genset|genny|generator|lighttower|trailer|truck|lorry|digger|dozer|roller|forklift|tractor|crane|humvee|jeep|_apc|tank$|trawler/i;
// 28 Dec: a bush up a slope was tried on one square metre, and Nod's copy on GDI's ground; on a turned map every second build had to be made again for one shrub.
// Each plant is held against the finished ground under its whole foot: one that hangs or leans goes
export function onItsGround(design) {
  const d = structuredClone(design), gone = [];
  d.models = (d.models ?? []).filter((m) => {
    if (!m.at || m.landmark || m.under !== undefined || m.z == null || m.deg == null || !PLANT.test(m.model ?? '')) return true;
    const b = boxOf(m), z = [0, 0.25, 0.5, 0.75, 1].flatMap((s) => [0, 0.25, 0.5, 0.75, 1].map((t) => heightAt(d, b[0] + (b[1] - b[0]) * s, b[2] + (b[3] - b[2]) * t))), low = Math.min(...z), foot = m.z - looseAt(m.model, ...m.at, m.deg, 0).z;
    if (Math.max(...z) - low <= 0.9 && foot - low <= 0.3 && !(d.terrain.network?.valley && channel(d.terrain.network.valley, (b[0] + b[1]) / 2, (b[2] + b[3]) / 2) > 0.2)) return true; gone.push([m.model, ...m.at]); return false;
  });
  return { design: d, gone };
}
// 28 Dec: the waterfall brings its fir wood with it, also into a red desert and a burnt city, where no fir grows
export const noFirs = (d, look) => (['desert', 'city'].includes(look) ? { ...d, ...Object.fromEntries(['models', 'extra_models'].map((l) => [l, (d[l] ?? []).filter((m) => m.model !== 'pine_grn')])) } : d);
export function growRound(design, look, { most = MOST } = {}) {
  const d = structuredClone(design), G = GROWS[look], N = d.terrain.network ?? {}, out = { plants: 0, inBases: 0, by: {} }; if (!G) return { design: d, report: out };
  const h = (x, y) => heightAt(d, x, y), all = [...(d.models ?? []), ...(d.extra_models ?? [])].filter((m) => m.at && m.under === undefined && !m.landmark), stand = all.map((m) => ({ m, b: box(m) }));
  const pads = basePads(d), ways = doorWays(d), sides = [[1, N], [-1, N.east ?? N]], onSide = (x) => sides[x < 0 ? 0 : 1];
  const roads = sides.map(([k, n]) => [...(n.tracks ?? N.tracks ?? []), ...(n.clear ?? N.clear ?? [])].filter((t) => t.path?.length > 1).map((t) => ({ w: t.w ?? 6, path: t.path.map(([x, y]) => (k < 0 && t.path.every((p) => p[0] <= 0.01) ? [-x, y] : [x, y])) })));
  const holes = [...(N.tunnels?.caves?.halls ?? []).filter((q) => q.open), ...(N.tunnels?.caves?.mouths ?? []), ...(N.tunnels?.halls ?? []), ...(N.tunnels?.ramps ?? [])].filter((q) => q.min).flatMap((q) => [[q.min[0], q.max[0], q.min[1], q.max[1]], [-q.max[0], -q.min[0], q.min[1], q.max[1]]]);
  const flats = pads.map((p) => [p.min[0], p.max[0], p.min[1], p.max[1]]), marks = (d.landmarks ?? []).filter((l) => /bridge|canyon|dam/i.test(l.kind + ' ' + l.title)).map((l) => l.box), spots = [...(d.pickups ?? []), ...(d.pickups_east ?? []), ...(d.spawners ?? [])].map((s) => (Array.isArray(s) ? s : s.at)).filter((s) => Array.isArray(s) && s.length === 2);
  // may a plant with this foot stand here? off the road, out of every door and tunnel, on ground that is nearly level, clear of all that stands
  const fine = (b, host) => {
    const x = (b[0] + b[1]) / 2, y = (b[2] + b[3]) / 2, ring = [[b[0], b[2]], [b[1], b[2]], [b[1], b[3]], [b[0], b[3]]]; if (Math.abs(x) < 3 || Math.abs(y) > d.extent.y - 16 || N.valley && channel(N.valley, x, y) > 0.3) return false;   // nor in a river or a lake
   
    if (roads[x < 0 ? 0 : 1].some((t) => nearest(t.path, x, y) < Math.max(5.2, t.w / 2 + 2.2))) return false; if (holes.some((q) => gap(q, b) < 4.2) || marks.some((q) => gap(q, b) < 1) || flats.some((q) => gap(q, b) < 0.4) || spots.some((s) => Math.hypot(s[0] - x, s[1] - y) < 3)) return false;
    if (ways.some((w) => overlap(ring, w.points)) || stand.some((s) => gap(s.b, b) < (s.m === host ? 0.12 : PLANT.test(s.m.model ?? '') ? -0.7 : 0.35))) return false;
    const z = [b[0], x, b[1]].flatMap((q) => [b[2], y, b[3]].map((w) => h(q, w))); return Math.max(...z) - Math.min(...z) < 0.55;
  };
  const put = (model, x, y, deg, host) => { const m = looseAt(model, x, y, deg, 0), b = boxOf(m); if (!fine(b, host)) return null; m.z = +(m.z + Math.min(...[b[0], b[1]].flatMap((q) => [b[2], b[3]].map((w) => h(q, w))), h(x, y)) - 0.05).toFixed(3); m.plant = true; return { m, b }; };
  const add = (list) => { for (const { m, b } of list) { (d.models ??= []).push(m); stand.push({ m, b }); out.plants++; } };
  const same = (x, y) => Math.abs(x) > 138 && pads.length && Math.abs(y) < 135;   // in a base: the same on both sides, or not at all
  // round one thing: places along its edge, the ones furthest from a road first
  const round = (b, host, seed, want, label) => {
    const r = hash(seed, Math.round(Math.abs(b[0] + b[1])), Math.round(b[2] + b[3])), edge = [], base = same((b[0] + b[1]) / 2, (b[2] + b[3]) / 2), k = b[0] + b[1] < 0 ? 1 : -1; if (base && (k < 0 || out.inBases >= YARD)) return 0;   // the west yard is planted, the east gets its twins
    for (let t = 0.12; t < 1; t += 0.19) for (const [x, y, nx, ny] of [[b[0] + (b[1] - b[0]) * t, b[2], 0, -1], [b[0] + (b[1] - b[0]) * t, b[3], 0, 1], [b[0], b[2] + (b[3] - b[2]) * t, -1, 0], [b[1], b[2] + (b[3] - b[2]) * t, 1, 0]]) edge.push([Math.min(40, ...roads[b[0] + b[1] < 0 ? 0 : 1].map((q) => nearest(q.path, x, y))) + r() * 5, x, y, nx, ny]);
    // a built piece looks towards -y: its door, slit or counter stays free
    const a = (host?.yaw ?? 0) * Math.PI / 2, front = host && isReal(host.model ?? '') && size(b) > 2.5 ? [Math.sin(a), -Math.cos(a)] : null;
    let n = 0; const used = [];
    for (const [, x, y, nx, ny] of edge.sort((p, q) => q[0] - p[0])) {
      if (n >= want || out.plants >= most) break; if (front && nx * front[0] + ny * front[1] > 0.6 || used.some((u) => Math.hypot(u[0] - x, u[1] - y) < 4.5)) continue;
      const tall = G[0][Math.floor(r() * G[0].length)], low = G[1][Math.floor(r() * G[1].length)], turn = r() * 360, q = boxOf(looseAt(tall, 0, 0, turn, 0)), off = (nx ? q[1] - q[0] : q[3] - q[2]) / 2 + 0.45, big = put(tall, x + nx * off, y + ny * off, turn, host); if (!big) { r(); r(); r(); continue; }
      const s = r() < 0.5 ? 1 : -1, small = put(low, x + nx * (off - 0.2) + ny * s * 1.9, y + ny * (off - 0.2) + nx * s * 1.9, r() * 360, host), clump = [big, ...(small ? [small] : [])];
      if (base) { const twins = clump.map(({ m, b: q }) => put(m.model, -(q[0] + q[1]) / 2, (q[2] + q[3]) / 2, mirrorDeg(m.model, m.deg), null)); if (twins.some((t) => !t || !flats.some((f) => gap(f, t.b) < 3) && !stand.some((o) => !PLANT.test(o.m.model ?? '') && gap(o.b, t.b) < 3))) continue;   // the two teams' buildings differ in size: the twin must have a wall too
      clump.push(...twins); }
      add(clump); if (base) out.inBases += clump.length; used.push([x, y]); n++;
    }
    if (n) out.by[label] = (out.by[label] ?? 0) + n; return n;
  };
  const size = (b) => Math.max(b[1] - b[0], b[3] - b[2]), hosts = stand.filter((s) => !BARE.test(s.m.model ?? 'x_e_') && !LOOKS_OUT.test(s.m.model ?? '') && !MOVES.test(s.m.model ?? '') && size(s.b) >= 1.2 && size(s.b) < 24);
  // first what people built, the biggest first; then the backs of the base's buildings; boulders last
  const built = hosts.filter((s) => !/rock|boulder/i.test(s.m.model)).sort((p, q) => size(q.b) - size(p.b) || Math.abs(p.b[0]) - Math.abs(q.b[0]) || p.b[0] - q.b[0]), stones = hosts.filter((s) => /rock|boulder/i.test(s.m.model)).sort((p, q) => Math.abs(p.b[0] + p.b[1]) - Math.abs(q.b[0] + q.b[1]) || p.b[0] - q.b[0]);
  for (const f of flats) round(f, null, 'pad', 2, 'base buildings');
  for (const s of built) round(s.b, s.m, 'built', size(s.b) > 5 ? 2 : 1, 'huts, walls and scenes');
  for (const s of stones) round(s.b, s.m, 'stone', 1, 'boulders');
  return { design: d, report: out };
}
