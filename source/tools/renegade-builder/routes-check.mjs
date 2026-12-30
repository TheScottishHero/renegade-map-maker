// routes-check.mjs (26 Dec 2026, the owner: "they seem to be open. We need like 2 paths into the base and some tunnels ... not one square map").
// Over the ground shape of a design it measures: how much of the ground between the bases is open (narrow roads and arenas, not one field),
// by which ways one can get from the middle into each base, and that nobody walks over its front, and how many tunnels and caves can be walked through.
//   node routes-check.mjs <design>        exit 0 pass, 1 problems. Not a game test.
import { pathToFileURL } from 'node:url';
import { heightAt } from './terrain-field.mjs';
import { loadDesignFile } from './check-object-placement.mjs';
import { isReal, realSize } from './real-pieces.mjs';
// open: the aim. 27 Dec, the owner: "the figures just a guide": a little over is a note, only a map over openMost is refused
export const RULE = { open: 0.6, openMost: 0.65, field: 0.07, ways: 2, tunnels: 2 };
const G = 4;
// the ways into a base. Everything else round it is a rampart of rock nobody gets over
export const GAPS = { gate: { x: [126, 164], y: [-114, -50] }, 'front tunnel': { x: [82, 160], y: [22, 38], cave: true }, 'back road': { x: [218, 262], y: [92, 124] }, 'rush tunnel': { x: [266, 294], y: [72, 140], cave: true } };
// which way in is this spot part of? (a tunnel only inside the tunnel itself)
export const gapAt = (x, y, inCave) => { const a = Math.abs(x); for (const [k, g] of Object.entries(GAPS)) if (a >= g.x[0] && a <= g.x[1] && y >= g.y[0] && y <= g.y[1] && (!g.cave || inCave(x, y))) return k; };
export function routes(d) {
  const { x: W, y: H } = d.extent, halls = d.terrain.network?.tunnels?.caves?.halls ?? [], mouths = d.terrain.network?.tunnels?.caves?.mouths ?? [];
  const inCave = (x, y) => [...halls.filter((h) => !(h.sunk && h.link)), ...mouths].some((r) => -Math.abs(x) >= r.min[0] && -Math.abs(x) <= r.max[0] && y >= r.min[1] && y <= r.max[1]);
  const walls = (d.extra_models ?? []).filter((m) => m.at && /wall|tower/i.test(m.model)), pads = (d.terrain.flat ?? []).filter((f) => !/tib|spawn/.test(f.key));
  const solid = (x, y) => walls.some((m) => Math.abs(m.at[0] - x) < 6 && Math.abs(m.at[1] - y) < 7) || pads.some((f) => x > f.min[0] && x < f.max[0] && y > f.min[1] && y < f.max[1]);
  const nx = Math.floor(W / G), ny = Math.floor(H / G), z = new Map(), key = (i, j) => (i + 500) * 2000 + j + 500, h = (i, j) => { const k = key(i, j); if (!z.has(k)) z.set(k, inCave(i * G, j * G) ? 0 : heightAt(d, i * G, j * G)); return z.get(k); };
  // how steep the ground itself is: a sheer face cannot be crept up sideways
  const lean = new Map(), steep = (i, j) => { const k = key(i, j); if (!lean.has(k)) { const x = i * G, y = j * G; lean.set(k, inCave(x, y) ? 0 : Math.hypot(heightAt(d, x + 2, y) - heightAt(d, x - 2, y), heightAt(d, x, y + 2) - heightAt(d, x, y - 2)) / 4); } return lean.get(k); };
  const out = { ways: {}, over: {} }, front = Math.min(...Object.values(d.pads).map((p) => Math.abs(p[0]))) - 30;
  let open = 0, all = 0, nearOpen = 0, nearAll = 0;
  const flat = (i, j) => { const a = heightAt(d, i * G, j * G); return a < 9 && Math.abs(a - heightAt(d, (i + 1) * G, j * G)) <= G * 0.8 && Math.abs(a - heightAt(d, i * G, (j + 1) * G)) <= G * 0.8; };
  for (let i = -Math.floor(front / G); i <= front / G; i++) for (let j = -Math.floor((H - 16) / G); j <= (H - 16) / G; j++) { const f = flat(i, j), near = Math.abs(j * G) <= 204; all++; if (f) open++; if (near) { nearAll++; if (f) nearOpen++; } }
  out.open = +Math.max(open / all, nearOpen / nearAll).toFixed(2);   // a taller map gets no easier limit: its middle 408 m must pass by themselves too
  // on foot from the middle line to the Power Plant with only one gap open at a time, then with all of them shut
  for (const [team, side, plant] of [['GDI', -1, 'GDI_Power_Plant'], ['Nod', 1, 'Nod_Power_Plant']]) {
    const [px, py] = d.pads[plant], gapOf = (x, y) => gapAt(x, y, inCave);
    const walk = (allowed) => {
      const from = new Map(), queue = [];
      for (let j = -ny + 4; j <= ny - 4; j++) if (h(0, j) < 9) { queue.push([0, j]); from.set(key(0, j), null); }
      for (let q = 0; q < queue.length; q++) { const [i, j] = queue[q]; if (Math.hypot(i * G - px, j * G - py) < 34) { const path = []; for (let p = [i, j]; p; p = from.get(key(...p))) path.push(p); return path; }
        for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const m = i + a, n = j + b, k = key(m, n); if (from.has(k) || Math.abs(m) > nx - 4 || Math.abs(n) > ny - 4 || m * side < 0) continue; const X = m * G, Y = n * G, g = gapOf(X, Y); if ((g && g !== allowed) || solid(X, Y) || Math.abs(h(i, j) - h(m, n)) > G * (allowed ? 0.7 : 1) || (!inCave(X, Y) && steep(m, n) > (allowed ? 0.7 : 1))) continue; from.set(k, [i, j]); queue.push([m, n]); } }
      return null;
    };
    const over = walk(null); if (over) { const at = over.find(([i]) => Math.abs(i * G) <= 146) ?? over[0]; out.over[team] = at.map((v) => v * G); }
    out.ways[team] = over ? ['open front'] : Object.keys(GAPS).filter((k) => walk(k));
  }
  // 28 Dec: a city (city-grid.mjs) is level ground cut up by its blocks, not by rock. There the streets are the ways in: at least three long ones to each base,
  // and a road tunnel. What closes the view is the houses: at least half of the blocks must have a row of them
  const grid = d.terrain.network?.grid;
  if (grid) {
    const long = grid.roads.filter((r) => r.along === 'x' && r.w >= 12), ends = [...new Set(long.map((r) => r.at))].filter((y) => Math.min(...long.filter((r) => r.at === y).map((r) => r.from)) < -170), built = [-1, 1].map((s) => grid.blocks.filter((b) => (d.extra_models ?? []).filter((m) => m.at && m.at[0] * s > 0 && -Math.abs(m.at[0]) > b.min[0] && -Math.abs(m.at[0]) < b.max[0] && m.at[1] > b.min[1] && m.at[1] < b.max[1] && isReal(m.model) && realSize(m.model).hi[2] > 3.5 && realSize(m.model).hi[0] - realSize(m.model).lo[0] > 6).length >= 2).length);
    out.city = { streets: ends.length, builtBlocks: built, of: grid.blocks.length }; out.ways = { GDI: ends.map((y) => 'street at ' + y), Nod: ends.map((y) => 'street at ' + y) }; out.over = {}; out.tunnels = Math.ceil(mouths.length / 2); out.problems = [];
    if (ends.length < 3) out.problems.push('only ' + ends.length + ' long streets from the middle to a base'); if (out.tunnels < 1) out.problems.push('no road tunnel'); for (const [i, n] of built.entries()) if (n < grid.blocks.length / 2) out.problems.push('only ' + n + ' of ' + grid.blocks.length + ' blocks of the ' + ['west', 'east'][i] + ' half have houses');
    return out;
  }
  out.tunnels = Math.floor(mouths.length / 2);   // mouths come in pairs, one pair for each way through
  out.problems = [];
  // a harvester gate brings a field and the ground a harvester turns on, which nobody hides in but which has to be level (30 Dec): so much more may be open there
  const most = RULE.openMost + (d.harvester_gate?.field ? RULE.field : 0); if (out.open > most) out.problems.push(Math.round(out.open * 100) + ' % of the ground between the bases is open, at most ' + Math.round(most * 100)); else if (out.open > RULE.open) (out.notes ??= []).push(Math.round(out.open * 100) + ' % of the ground between the bases is open, the aim is ' + RULE.open * 100);
  for (const t of ['GDI', 'Nod']) if (out.over[t]) out.problems.push('the ' + t + ' base can be walked into over its front, near ' + out.over[t]); else if (out.ways[t].length < RULE.ways) out.problems.push('only ' + out.ways[t].length + ' way into the ' + t + ' base: ' + out.ways[t]);
  if (out.tunnels < RULE.tunnels) out.problems.push('only ' + out.tunnels + ' tunnel');
  return out;
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const r = routes(loadDesignFile(process.argv[2]));
  console.log('open ground between the bases ' + Math.round(r.open * 100) + ' %, ways into GDI: ' + r.ways.GDI.join(', ') + '; into Nod: ' + r.ways.Nod.join(', ') + '; tunnels and caves ' + r.tunnels);
  console.log(r.problems.length ? 'ROUTES CHECK FAILED: ' + r.problems.join('; ') : 'ROUTES CHECK OK'); process.exit(r.problems.length ? 1 : 0);
}
