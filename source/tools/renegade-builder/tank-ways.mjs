// tank-ways.mjs (26 Dec 2026, the owner: "tanks need to be able to roll up to the bases ... tunnels for them or open paths, if its a tunnel then it
// needs tunnels for infantry to go via to the base that can rush in, ideally 2 sides for tanks").
// Drives a tank from the middle line into each base with only ONE way in open at a time, round every solid object, support post and crate, and
// walks a soldier through the rush tunnel. A design check, not a game test: the climb limit and the tank's width are those of move-check.mjs.
//   node tank-ways.mjs <design>        exit 0 pass, 1 problems
import { pathToFileURL } from 'node:url';
import { heightAt } from './terrain-field.mjs';
import { loadDesignFile } from './check-object-placement.mjs';
import { solids, LIMITS } from './move-check.mjs';
import { GAPS, gapAt } from './routes-check.mjs';
import { LAKE } from './lake-pieces.mjs';
const G = 2, POST = 1.6;   // support posts, pipes and lamps take up to 1.6 m along a tunnel's walls
export const TANK_WAYS = 2;

export function tankWays(d) {
  const { x: W, y: H } = d.extent, east = d.terrain.network?.east, C = d.terrain.network?.tunnels?.caves ?? {}, CE = east?.tunnels?.caves ?? C, out = { tanks: {}, rush: {}, problems: [] };
  // things inside the caves too, which move-check leaves out
  const list = [...solids(d), ...solids({ models: (d.models ?? []).filter((m) => m.under !== undefined && m.under < 1.5).map(({ under, ...m }) => m) })], all = list.map((s) => [s.min[0], s.max[0], s.min[1], s.max[1]]);
  const pads = (d.terrain.flat ?? []).filter((f) => !/tib|spawn/.test(f.key)).map((f) => [f.min[0], f.max[0], f.min[1], f.max[1]]);
  const walls = (d.extra_models ?? []).filter((m) => m.at && m.solid && /wall|tower/i.test(m.model)).map((m) => (/tower/.test(m.model) ? [m.at[0] - 4, m.at[0] + 4, m.at[1] - 4, m.at[1] + 4] : [m.at[0] - 2, m.at[0] + 2, m.at[1] - 6, m.at[1] + 6]));
  // a road bridge is driven over: on its deck the height is the deck's, not that of the river bed below it (27 Dec: tanks were sent up the river banks)
  const decks = (d.extra_models ?? []).filter((m) => m.at && m.model === 'lake-bridge').map((m) => ({ x: m.at[0], y: m.at[1], z: (m.z ?? 0) + 0.1 })), deck = (x, y) => decks.find((b) => Math.abs(x - b.x) <= LAKE.bridge.half + 1 && Math.abs(y - b.y) <= LAKE.bridge.wide - 0.6);
  // 28 Dec: a link that runs under the field is no wall on it: a tank drives over its roof. Its open ends do bar the way, and routes-check.mjs reads it the same
  for (const [team, side, plant] of [['GDI', -1, 'GDI_Power_Plant'], ['Nod', 1, 'Nod_Power_Plant']]) {
    const caves = side < 0 ? C : CE, halls = (caves.halls ?? []).filter((q) => !(q.sunk && q.link && !q.open)), mouths = caves.mouths ?? [], at = (r, x, y, g = 0) => -Math.abs(x) >= r.min[0] + g && -Math.abs(x) <= r.max[0] - g && y >= r.min[1] && y <= r.max[1];
    const near = [...all, ...pads, ...walls].filter((b) => b[1] * side > -4), z = new Map(), [px, py] = d.pads[plant];
    // is there room here, r metres each way?
    const room = (x, y, r) => {
      // on the line where two halls join, either one may let it through
      const here = halls.filter((h) => at(h, x, y)), free = (hall) => { const ns = hall.max[1] - hall.min[1] > hall.max[0] - hall.min[0], off = ns ? Math.abs(-Math.abs(x) - (hall.min[0] + hall.max[0]) / 2) : Math.abs(y - (hall.min[1] + hall.max[1]) / 2), half = (ns ? hall.max[0] - hall.min[0] : hall.max[1] - hall.min[1]) / 2; return off <= half - r - (r > 1 && half < 10 ? POST : 0.3); };
      if (here.length && !here.some(free)) return false;
      return !near.some((b) => x > b[0] - r && x < b[1] + r && y > b[2] - r && y < b[3] + r);
    };
    const h = (x, y) => { const k = x * 1000 + y; if (!z.has(k)) z.set(k, [...halls, ...mouths].some((r) => at(r, x, y)) ? 0 : deck(x, y)?.z ?? heightAt(d, x, y)); return z.get(k); };
    const go = (allowed, r, up) => {
      const seen = new Set(), queue = [], put = (x, y) => { const k = x * 1000 + y; if (!seen.has(k)) { seen.add(k); if (room(x, y, r)) queue.push([x, y]); } };
      for (let y = -H + 20; y <= H - 20; y += G) if (h(0, y) < 9) put(0, y);
      for (let q = 0; q < queue.length; q++) {
        const [x, y] = queue[q]; if (Math.hypot(x - px, y - py) < 36) return true;
        for (const [a, b] of [[G, 0], [-G, 0], [0, G], [0, -G]]) { const X = x + a, Y = y + b, g = gapAt(X, Y, (u, v) => halls.some((c) => at(c, u, v))); if (X * side < 0 || Math.abs(X) > W - 12 || Math.abs(Y) > H - 12 || (g && g !== allowed) || Math.abs(h(X, Y) - h(x, y)) > G * up) continue; put(X, Y); }
      }
      return false;
    };
    out.tanks[team] = Object.keys(GAPS).filter((k) => go(k, LIMITS.tank / 2, LIMITS.driveUp));
    out.rush[team] = go('rush tunnel', 0.5, LIMITS.walkUp);
    if (out.tanks[team].length < TANK_WAYS) out.problems.push('only ' + out.tanks[team].length + ' way for a tank into the ' + team + ' base' + (out.tanks[team].length ? ': ' + out.tanks[team] : ''));
    if (out.tanks[team].includes('rush tunnel')) out.problems.push('a tank fits through the ' + team + ' rush tunnel');
    if (!out.rush[team]) out.problems.push('no infantry tunnel into the ' + team + ' base');
  }
  return out;
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const r = tankWays(loadDesignFile(process.argv[2]));
  for (const t of ['GDI', 'Nod']) console.log(t + ': tanks by ' + (r.tanks[t].join(', ') || 'nothing') + '; infantry tunnel ' + (r.rush[t] ? 'open' : 'NOT open'));
  console.log(r.problems.length ? 'TANK WAYS FAILED: ' + r.problems.join('; ') : 'TANK WAYS OK'); process.exit(r.problems.length ? 1 : 0);
}
