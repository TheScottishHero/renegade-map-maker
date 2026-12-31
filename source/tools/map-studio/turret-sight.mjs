// turret-sight.mjs (30 Dec 2026, the owner: "Turrets behind a hill so can't fire right"). The front gun of a base stood on one spot on every map, whatever hills came
// round it: outside the ridge of the base, in a pocket no road goes near. It saw a third of the ground and no way into the base. Now every gun is asked what it sees, and one that sees too little moves to the best free spot in front of the same base.
import { heightAt } from '../renegade-builder/terrain-field.mjs';
import { ground } from './teleporters.mjs'; import { DEFENCE_RANGE, emplacementsOf } from '../renegade-builder/check-object-placement.mjs';
import { isReal, putReal, realBlocks } from '../renegade-builder/real-pieces.mjs';
import { PLANT } from './repair.mjs';
import { solids } from '../renegade-builder/move-check.mjs';
export const RULE = { reach: 60, muzzle: 2, target: 1.6, good: 0.6, least: 0.45, apart: 45, move: 90, flat: 0.35, road: 6.5, front: [-215, -100], side: 105 };
const RAYS = 24, STEP = 3;
// the share of the open ground in reach that a gun at x, y sees: 0 to 1. What lies towards the enemy counts double. walls: boxes [x0, x1, y0, y1] nothing is seen through
export function sees(d, x, y, walls = []) {
  const h = (a, b) => heightAt(d, a, b), z = h(x, y) + RULE.muzzle, front = x < 0 ? 1 : -1; let see = 0, all = 0;
  for (let k = 0; k < RAYS; k++) { const a = 2 * Math.PI * k / RAYS, c = Math.cos(a), s = Math.sin(a), w = c * front > 0.3 ? 2 : c * front > -0.3 ? 1 : 0.25; let top = -9, shut = false;
    for (let r = STEP; r <= RULE.reach; r += STEP) { const p = [x + c * r, y + s * r]; if (Math.abs(p[0]) > d.extent.x || Math.abs(p[1]) > d.extent.y) break; const g = h(...p); shut ||= walls.some((b) => p[0] > b[0] && p[0] < b[1] && p[1] > b[2] && p[1] < b[3]);
      const steep = Math.hypot(h(p[0] + 1, p[1]) - h(p[0] - 1, p[1]), h(p[0], p[1] + 1) - h(p[0], p[1] - 1)) / 2; if (r >= 9 && steep < 0.7) { all += w; if (!shut && (g + RULE.target - z) / r >= top) see += w; } top = Math.max(top, (g - z) / r); } }
  return all ? see / all : 0;
}
const wallsOf = (d) => solids(d).filter((q) => (q.max[2] ?? 9) - (q.min[2] ?? 0) > 3).map((q) => [q.min[0], q.max[0], q.min[1], q.max[1]]);
const both = (d, [x, y], walls) => Math.min(sees(d, x, y, walls), sees(d, -x, y, walls));
// the ways into a base, as an attacker comes out of them on the inside (routes-check.mjs, GAPS, has the same ways): the gate, the front tunnel, the back road and the back tunnel
export const WAYS = { gate: [-150, -72], 'front tunnel': [-162, 30], 'back road': [-240, 88], 'back tunnel': [-272, 65] };
const clear = (d, [x, y], [a, b], walls) => { const L = Math.hypot(a - x, b - y); if (L > RULE.reach) return false; const z = heightAt(d, x, y) + RULE.muzzle, t = heightAt(d, a, b) + RULE.target; for (let r = 2; r < L - 1; r += 1.5) { const k = r / L, p = [x + (a - x) * k, y + (b - y) * k]; if (heightAt(d, ...p) > z + (t - z) * k || walls.some((w) => p[0] > w[0] && p[0] < w[1] && p[1] > w[2] && p[1] < w[3])) return false; } return true; };
// seen on both halves, or it does not count
export const watches = (d, [x, y], walls = wallsOf(d)) => Object.keys(WAYS).filter((k) => [1, -1].every((s) => clear(d, [s * x, y], [s * WAYS[k][0], WAYS[k][1]], walls)));
export const sightOf = (d) => { const walls = wallsOf(d); return (d.turrets ?? []).filter((t) => !t[2]).map((t) => ({ at: t.slice(0, 2), watches: watches(d, t, walls), sees: +both(d, t, walls).toFixed(2) })); };

export function clearSight(design) {
  const now = sightOf(design), poor = now.filter((t) => !t.watches.length || t.sees < RULE.least); if (!poor.length || !design.terrain?.network?.outline) return { design, report: { moved: [], sight: now } };
  const d = structuredClone(design), walls = wallsOf(d), moved = [];
  // never on the pad of a building or in the Tiberium, and where harvester gates come (harvester-gates.mjs, KEPT.base) not on their way
  const pads = [...(d.terrain.flat ?? []).filter((f) => !/spawn/.test(f.key)).map((f) => [f.min[0] - 5, f.max[0] + 5, f.min[1] - 5, f.max[1] + 5]), ...((d.terrain.clear_sites ?? []).some((s) => s.harvester) ? [[-200, -124, -76, -46]] : [])].flatMap((b) => [b, [-b[1], -b[0], b[2], b[3]]]);
  for (const [i, t] of d.turrets.entries()) { if (t[2]) continue; const [x0, y0] = t, was = both(d, t, walls), mine = watches(d, t, walls); if (mine.length && was >= RULE.least) continue;
    const rest = d.turrets.filter((_, j) => j !== i), g = ground({ ...d, turrets: rest }), taken = new Set(rest.flatMap((q) => watches(d, q, walls))); let best = null; const list = [];
    for (let x = RULE.front[0]; x <= RULE.front[1]; x += 4) for (let y = -RULE.side; y <= RULE.side; y += 4) {
      if (Math.hypot(x - x0, y - y0) > RULE.move || emplacementsOf(d).some((e) => Math.hypot(e.at[0] - x, e.at[1] - y) < DEFENCE_RANGE.small + 1 || Math.hypot(e.at[0] + x, e.at[1] - y) < DEFENCE_RANGE.small + 1) || pads.some((b) => x > b[0] && x < b[1] && y > b[2] && y < b[3]) || (d.terrain.network.tunnels?.caves?.mouths ?? []).some((m) => Math.hypot((m.min[0] + m.max[0]) / 2 + 9 - x, (m.min[1] + m.max[1]) / 2 - y) < 12) || rest.some((q) => Math.hypot(q[0] - x, q[1] - y) < RULE.apart)) continue;
      if ([-1, 1].some((s) => { const c = heightAt(d, s * x, y); if (c < -0.5) return true; for (let k = 0; k < 8; k++) if (Math.abs(heightAt(d, s * x + 2.5 * Math.cos(k * Math.PI / 4), y + 2.5 * Math.sin(k * Math.PI / 4)) - c) > RULE.flat) return true;
        const p = [s * x, y]; return g.field(...p) || g.wet(...p) || g.things.some((b) => b[0] < p[0] + 3.4 && b[1] > p[0] - 3.4 && b[2] < p[1] + 3.4 && b[3] > p[1] - 3.4) || g.shut.some((b) => b[0] < p[0] + 2 && b[1] > p[0] - 2 && b[2] < p[1] + 2 && b[3] > p[1] - 2)
          || Math.min(...[...g.roads, ...(s > 0 ? g.more : [])].map((r) => Math.min(g.far(p, r), g.far([-p[0], p[1]], r))), ...g.drive.map((r) => g.far(p, r))) < RULE.road; })) continue;
      const w = watches(d, [x, y], walls); if (!w.length) continue; const v = both(d, [x, y], walls); if (v >= RULE.good) list.push({ x, y, v, w, s: v + (w.some((k) => !taken.has(k)) ? 1 : 0) + w.length * 0.2 - Math.hypot(x - x0, y - y0) * 0.004 }); }
    list.sort((a, b) => b.s - a.s); best = list.find((q) => !g.inYard([-1, 1].map((s) => (putReal('rl-mgnest', s * q.x, q.y, 0, 0)))));
    if (best) { d.turrets[i] = [best.x, best.y]; d.models = (d.models ?? []).filter((m) => !(m.at && m.under === undefined && PLANT.test(m.model ?? '') && Math.hypot(Math.abs(m.at[0]) + best.x, m.at[1] - best.y) < 4)); moved.push({ from: [x0, y0], to: [best.x, best.y], was: +was.toFixed(2), sees: +best.v.toFixed(2), watches: best.w }); } else moved.push({ from: [x0, y0], to: null, was: +was.toFixed(2), spots: list.length });
  }
  return { design: d, report: { moved, sight: sightOf(d) } };
}

// 30 Dec, the owner: "that map had a tower inside a tower". A list has a function called at, so `t.at ?? t` never gave the place of a gun, and a guard tower was moved onto one. No gun of either half stands in anything
export function gunsInside(d) {
  const out = [], G = 3; for (const t of d.turrets ?? []) for (const x of t[2] ? [t[0]] : [t[0], -t[0]]) for (const m of d.extra_models ?? []) {
    if (!m.at || m.under !== undefined) continue; const near = isReal(m.model) ? realBlocks(m).some((p) => { const X = p.map((q) => q[0]), Y = p.map((q) => q[1]); return Math.min(...X) < x + G && Math.max(...X) > x - G && Math.min(...Y) < t[1] + G && Math.max(...Y) > t[1] - G; }) : /tower|bunk|cabin|hut|lookout/.test(m.model ?? '') && Math.hypot(m.at[0] - x, m.at[1] - t[1]) < 7;
    if (near) out.push('the gun at ' + Math.round(x) + ', ' + Math.round(t[1]) + ' stands inside a ' + m.model); }
  return [...new Set(out)];
}
