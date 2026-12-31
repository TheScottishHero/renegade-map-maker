// gun-hills.mjs (31 Dec 2026, the owner, with a photo of three cannons side by side: "Cannons all grouped. They should be on higher up points to shoot down on").
// The guns nobody owns (cannon and rocket emplacements) used to move to the nearest level spot when their own was not free, so three of them ended up in one
// place. Now each gets a hill of its own beside a road, in a bay cut into the rock wall because the valleys are narrow: a flat top, steep sides and one way up on foot. No two of one half are close together, none is in reach of a base defence.
import { inDefenceRange, emplacementsOf } from '../renegade-builder/check-object-placement.mjs';
import { heightAt } from '../renegade-builder/terrain-field.mjs';
import { solids } from '../renegade-builder/move-check.mjs';
import { openness } from '../renegade-builder/outline.mjs';
import { inBase } from './teleporters.mjs';
export const RULE = { most: 3, apart: 45, height: 4.5, top: 4.5, slope: 0.5, road: [14, 24], open: -8, bay: 17, middle: 34, out: 134, view: 60, least: 3 };   // metres; most: guns for each half; least: how much higher than the road a gun stands
const seg = (p, a, b) => { const l = (b[0] - a[0]) ** 2 + (b[1] - a[1]) ** 2, t = l ? Math.max(0, Math.min(1, ((p[0] - a[0]) * (b[0] - a[0]) + (p[1] - a[1]) * (b[1] - a[1])) / l)) : 0; return Math.hypot(p[0] - a[0] - (b[0] - a[0]) * t, p[1] - a[1] - (b[1] - a[1]) * t); };
const far = (p, path) => (path.length > 1 ? Math.min(...path.slice(1).map((q, i) => seg(p, path[i], q))) : Math.hypot(p[0] - path[0][0], p[1] - path[0][1]));
const box = (b, x, y, g) => x > b[0] - g && x < b[1] + g && y > b[2] - g && y < b[3] + g;
// west half of a layout; its twin on the other half is the same until the halves are joined
export function gunHills(design) {
  const d = structuredClone(design), N = d.terrain.network, all = emplacementsOf(d).filter((e) => !e.twin).map((e) => e.s); if (!all.length || !N.outline) return { design: d, moved: [] };
  const kinds = [...new Set(all.map((s) => s.preset))].sort(); d.spawners = d.spawners.filter((s) => !all.includes(s)); d.gun_hills = [];
  const caves = [...(N.tunnels?.caves?.halls ?? []), ...(N.tunnels?.caves?.mouths ?? []), ...(N.tunnels?.halls ?? []), ...(N.tunnels?.ramps ?? [])].filter((q) => q.min).map((q) => [q.min[0], q.max[0], q.min[1], q.max[1]]);
  const shut = [...caves, ...(d.landmarks ?? []).map((l) => l.box).filter(Boolean)], walls = solids(d).map((q) => [q.min[0], q.max[0], q.min[1], q.max[1]]), sites = (d.terrain.clear_sites ?? []).filter((s) => s.c), strokes = (N.outline.strokes ?? []).map((t) => t.path), roads = [...strokes, ...(N.back?.length ? [N.back] : []), ...(N.bays ?? []).map((b) => b.path)].filter((p) => p?.length), T = d.tiberium;
  const road = (p) => Math.min(...roads.map((r) => far(p, r)), 1e9);
  // may this round piece of ground be used: r metres round x, y
  const free = (x, y, r) => !shut.some((b) => box(b, x, y, r + 3)) && !walls.some((b) => box(b, x, y, r + 1)) && !sites.some((s) => Math.hypot(Math.abs(s.c[0]) + x, s.c[1] - y) < (s.r ?? 14) + r) && !(T && Math.hypot(Math.abs(T[0]) + x, T[1] - y) < (d.tiberium_radius ?? 22) + r + 6)
    && !d.spawners.some((s) => s.at && Math.hypot(Math.abs(s.at[0]) + x, s.at[1] - y) < r + 2) && !(d.pickups ?? []).some((p) => Math.hypot(Math.abs(p[0]) + x, p[1] - y) < r + 2) && !(d.turrets ?? []).some((t) => Math.hypot(Math.abs(t[0]) + x, t[1] - y) < r + 6);
  const foot = RULE.top + 4, long = RULE.top + RULE.height / RULE.slope, list = [], marks = strokes.flatMap((p) => p.slice(1).flatMap((q, i) => { const a = p[i], n = Math.max(1, Math.round(Math.hypot(q[0] - a[0], q[1] - a[1]) / 6)); return Array.from({ length: n }, (_, k) => [a[0] + (q[0] - a[0]) * k / n, a[1] + (q[1] - a[1]) * k / n]); }));
  // how much of the road a gun up there can shoot at: no rock wall between
  const view = (x, y) => marks.filter(([a, b]) => { const l = Math.hypot(a - x, b - y); if (l > RULE.view || l < 6) return false; for (let t = 14; t < l; t += 4) if (openness(N.outline, x + (a - x) * t / l, y + (b - y) * t / l) < 0) return false; return true; }).reduce((n, [a, b]) => n + (Math.abs(a) < 125 && Math.abs(b) < 115 ? 1 : 0.25), 0);   // the fight is in the middle, not on the back roads
  for (let x = -RULE.out; x <= -RULE.middle; x += 4) for (let y = -d.extent.y + 45; y <= d.extent.y - 45; y += 4) {
    if (inBase(x, y, 14)) continue; const o = openness(N.outline, x, y); if (o < RULE.open) continue; const w = road([x, y]); if (w < RULE.road[0] || w > RULE.road[1] || inDefenceRange(d, [x, y]).length || inDefenceRange(d, [-x, y]).length || !free(x, y, foot + 2)) continue;
    let way = null; for (let k = 0; k < 12; k++) { const a = k * Math.PI / 6, at = (q) => [x + q * Math.cos(a), y + q * Math.sin(a)], end = at(long); if (road(end) < 6 || road(at(foot)) < 6 || !free(...end, 3) || openness(N.outline, ...end) < -6) continue; const cost = end[0] - x + road(end) * 0.5; if (!way || cost < way.cost) way = { cost, end: end.map((v) => +v.toFixed(1)) }; }   // up from the own side
    if (way) list.push({ x, y, way: way.end, v: view(x, y) });
  }
  const moved = [];
  for (let n = 0; n < Math.min(RULE.most, all.length); n++) {
    const pick = list.filter((q) => d.gun_hills.every((h) => Math.hypot(h.at[0] - q.x, h.at[1] - q.y) >= RULE.apart)).sort((a, b) => b.v - a.v || a.x - b.x)[0]; if (!pick || pick.v < 2) break;
    (N.bays ??= []).push({ path: [[pick.x, pick.y], [pick.x, pick.y]], r: RULE.bay, gun: true });
    (N.lookouts ??= []).push({ c: [pick.x, pick.y], r: RULE.top, h: RULE.height, ways: [pick.way], gun: true });
    const preset = kinds[n % kinds.length]; d.spawners.push({ preset, at: [pick.x, pick.y] }); d.gun_hills.push({ at: [pick.x, pick.y], way: pick.way, sees: pick.v }); moved.push(preset + ' on a hill at ' + pick.x + ',' + pick.y);
    for (const k of ['models', 'props']) d[k] = (d[k] ?? []).filter((m) => !m.at || m.landmark || m.under !== undefined || (Math.hypot(Math.abs(m.at[0]) + pick.x, m.at[1] - pick.y) > foot + 1 && far([-Math.abs(m.at[0]), m.at[1]], [pick.way, [pick.x, pick.y]]) > 5));
  }
  if (!moved.length) moved.push('no room for a gun hill: no guns for anyone on this map');
  return { design: d, moved };
}
// as many guns near one team as near the other
export function evenGuns(d) {
  const gun = (g) => /Emplacement/i.test(g.preset ?? ''), of = (side) => (d.spawners ?? []).filter((g) => gun(g) && g.mirror === false && Math.sign(g.at[0]) === side), most = Math.min(of(-1).length, of(1).length), keep = new Set([...of(-1).slice(0, most), ...of(1).slice(0, most)]);
  d.spawners = (d.spawners ?? []).filter((g) => !gun(g) || g.mirror !== false || keep.has(g)); return d;
}
// a finished layout: every gun stands high, alone and out of reach of the bases
export function gunFaults(d) {
  const G = emplacementsOf(d).flatMap((e) => [e.at]), out = [];
  for (const [i, a] of G.entries()) { const z = heightAt(d, ...a), ring = Array.from({ length: 12 }, (_, k) => heightAt(d, a[0] + 16 * Math.cos(k * Math.PI / 6), a[1] + 16 * Math.sin(k * Math.PI / 6))).sort((p, q) => p - q)[3];
    if (z - ring < RULE.least) out.push('the gun at ' + a + ' does not stand high: ' + (z - ring).toFixed(1) + ' m over the ground beside it'); if (inDefenceRange(d, a).length) out.push('the gun at ' + a + ' is in reach of a base defence');
    for (const b of G.slice(i + 1)) if (Math.sign(a[0]) === Math.sign(b[0]) && Math.hypot(a[0] - b[0], a[1] - b[1]) < RULE.apart - 1) out.push('two guns stand together, at ' + a + ' and ' + b); }
  const side = (s) => G.filter((a) => Math.sign(a[0]) === s).length; if (side(-1) !== side(1)) out.push('one team has more guns near than the other: ' + side(-1) + ' and ' + side(1)); return out;
}
