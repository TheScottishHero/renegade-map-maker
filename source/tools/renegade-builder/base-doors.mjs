// base-doors.mjs (28 Dec 2026, the owner: "ensure things don't block the base entrance, doors to buildings, and aren't just single objects placed about").
//   doorWays   the way out of every ground floor door of every base building (rules/base-doors.json, read from finished maps) and
//              the ground in front of every way into a base: gate, tank tunnel, back road, the tunnel for people. Nothing solid stands there
//   lonely     a small thing in a base with nothing beside it. Things in a base stand in groups; only something big (a shed, a tower) stands by itself
//   tidyBase   takes both kinds out of a layout, on both sides alike. For a layout from before these rules, everything that serves no building too
// The rule sits in keeper (yard-lanes.mjs), which every step asks before it puts something down.
import fs from 'node:fs';
import { slideOf } from './slide.mjs';
import { solids } from './move-check.mjs';
import { isReal, realBox } from './real-pieces.mjs';
const DOORS = JSON.parse(fs.readFileSync(new URL('../../../rules/base-doors.json', import.meta.url)));
const LIFE = JSON.parse(fs.readFileSync(new URL('../../../presets/real-life.json', import.meta.url))), bare = (m) => m.toLowerCase().replace(/^[a-z]{2}-/, '');
const KEEP = new Set(LIFE.in_a_base), REPAIR = new Set(LIFE.repair_yard);
export const inBase = (model) => KEEP.has(bare(model)) || REPAIR.has(bare(model));   // what may stand in a base (presets/real-life.json)
export const OUT = 6, WIDE = 2, TOGETHER = 6, BIG = 5;   // metres: kept clear outside the building, to each side of the middle; how near a companion stands; from this size a thing may stand alone
const TEAM = /^(GDI_|Nod_|Hand_)/, PLANT = /bush|small_dead|tree|pine|cactus|grass|rock|boulder|rubble|fern|flower|stump|weed|palm|tropic40|cut-/i;
export const basePads = (d) => (d.terrain.flat ?? []).filter((f) => TEAM.test(f.key));
const across = (a, b, c, e) => { const s = (p, q, r) => Math.sign((q[0] - p[0]) * (r[1] - p[1]) - (q[1] - p[1]) * (r[0] - p[0])); return s(a, b, c) !== s(a, b, e) && s(c, e, a) !== s(c, e, b); };
const inside = (p, r) => { let on = false; r.forEach(([ax, ay], i) => { const [bx, by] = r[(i + 1) % r.length]; if (ay > p[1] !== by > p[1] && p[0] < ax + (bx - ax) * (p[1] - ay) / (by - ay)) on = !on; }); return on; };
export const overlap = (a, b) => a.some((p) => inside(p, b)) || b.some((p) => inside(p, a)) || a.some((p, i) => b.some((q, j) => across(p, a[(i + 1) % a.length], q, b[(j + 1) % b.length])));
// the owner, 28 Dec: "you can have generators and lampposts, that makes sense"; places that are their own area (a digger site, a med bay) are right as they are
const ALONE = /lamp|flood|light|mast|pole|flag|notice|sign|hazard|hedgehog|perim|gate|genrtr|genset|generator/i;
const box = (x0, x1, y0, y1) => [[x0, y0], [x1, y0], [x1, y1], [x0, y1]];
export function doorWays(d) {
  const out = [];
  for (const f of basePads(d)) for (const [dx, dy, nx, ny] of DOORS[f.key] ?? []) {
    const x = (f.min[0] + f.max[0]) / 2 + dx, y = (f.min[1] + f.max[1]) / 2 + dy; let far = 0;   // a door may lie back in a porch: the way starts at the edge of the ground the building has
    while (far < 24 && x + nx * far > f.min[0] && x + nx * far < f.max[0] && y + ny * far > f.min[1] && y + ny * far < f.max[1]) far += 0.5;
    if (far >= 16) far = 0; const l = far + OUT, p = [-ny * WIDE, nx * WIDE];
    out.push({ says: 'a door of the ' + f.key.replaceAll('_', ' '), points: [[x + p[0], y + p[1]], [x - p[0], y - p[1]], [x - p[0] + nx * l, y - p[1] + ny * l], [x + p[0] + nx * l, y + p[1] + ny * l]] });
  }
  const pads = basePads(d); if (!pads.length) return out; const s = slideOf(d);
  for (const m of d.terrain.network?.tunnels?.caves?.mouths ?? []) if (!m.window && m.max[0] < 0 && pads.some((p) => p.min[0] < 0 && m.min[0] < p.max[0] + 34 && m.max[0] > p.min[0] - 34 && m.min[1] < p.max[1] + 40 && m.max[1] > p.min[1] - 40) && m.max[0] < -130) for (const k of [1, -1]) out.push({ says: 'a tunnel into the ' + (k > 0 ? 'west' : 'east') + ' base', points: box(...(k > 0 ? [m.min[0], m.max[0]] : [-m.max[0], -m.min[0]]), m.min[1], m.max[1]) });
  for (const k of [1, -1]) { const x = -206 + s, e = [k * (x - 12), k * (x + 12)].sort((a, b) => a - b); out.push({ says: 'the gate of the ' + (k > 0 ? 'west' : 'east') + ' base', gate: true, points: box(e[0], e[1], -87.5, -78.5) }); }
  return out;
}
// what stands in a door way. The fronts of tunnels, the gate's own pieces and what came with the base belong there
const belongs = (m) => /^rl-(conc|brick|timb|blast|rock|[a-z]+)-(4|8|12)$/i.test(m.model ?? '') || m.landmark || (m.group && m.map);
export function inDoorWays(shapes, ways) { const out = []; for (const q of shapes) { if (belongs(q.m)) continue; const ring = q.points.length === 4 ? [q.points[0], q.points[1], q.points[3], q.points[2]] : null, r = ring ?? q.points; for (const w of ways) if (!(w.gate && isReal(q.m.model ?? '')) && overlap(r, w.points)) out.push([q.m, w.says]); } return out; }
const boxOf = (m) => (isReal(m.model ?? '') ? realBox(m) : [m.at[0] - 0.6, m.at[0] + 0.6, m.at[1] - 0.6, m.at[1] + 0.6]);
const gap = (a, b) => Math.hypot(Math.max(0, a[0] - b[1], b[0] - a[1]), Math.max(0, a[2] - b[3], b[2] - a[3]));
const things = (d) => { const pads = basePads(d).map((p) => ({ key: p.key, b: [p.min[0], p.max[0], p.min[1], p.max[1]] })); return ['models', 'extra_models'].flatMap((l) => (d[l] ?? []).filter((m) => m.at && m.under === undefined && !m.scene && !m.teleporter && !belongs(m) && !PLANT.test(m.model ?? '') && !/^(e_|room-)/i.test(m.model ?? '')).map((m) => { const b = boxOf(m), near = pads.map((p) => [gap(b, p.b), p.key]).sort((x, y) => x[0] - y[0])[0]; return { m, b, near: near?.[0] ?? 1e9, pad: near?.[1] }; })).filter((q) => q.near < 25); };
// 28 Dec (the owner, of a picture of the yards: a base should not "have all these random stuff in it"): crates, drums, logs, boards and barriers. What the wish
// asked for by name (group_of, asked) stays; what the game's own base came with (group, map) is no concern of ours
export function clutter(d) {
  const gx = 206 - slideOf(d), atGate = (m) => Math.abs(Math.abs(m.at[0]) - gx) < 22 && Math.abs(m.at[1] + 83) < 14;   // a barrier at the gate is part of the gate
  const T = things(d).filter((q) => !q.m.group_of && !q.m.asked && !atGate(q.m)), yard = T.filter((q) => REPAIR.has(bare(q.m.model)));
  return T.filter((q) => isReal(q.m.model) ? !(KEEP.has(bare(q.m.model)) || REPAIR.has(bare(q.m.model)) && yard.filter((o) => Math.sign(o.m.at[0]) === Math.sign(q.m.at[0])).length >= 3) : /^dsp_/i.test(q.m.model) && !/genrtr|tower|shack/i.test(q.m.model)).map((q) => q.m);
}
export function lonely(d) { const T = things(d); return T.filter((q) => q.b[1] - q.b[0] < BIG && q.b[3] - q.b[2] < BIG && !ALONE.test(q.m.model) && !T.some((o) => o !== q && gap(o.b, q.b) < TOGETHER)).map((q) => q.m); }
// the same for the whole map: goods that lie about with nothing beside them, in the field or in a tunnel. A heap, a yard, a hut with its things: all fine
const GOODS = /crate|drum|barrel|pallet|toolbox|cone|bottle|co2|o2tank|f-tank|tyre|harvytire|brick|sawhorse|haybail|(?<!work)bench|ladder|locker|bunkbed|logs|log-pile|woodpile|trough|desk|chair|table/i;
export function strays(d) {
  const T = ['models', 'extra_models'].flatMap((l) => (d[l] ?? []).filter((m) => m.at && !PLANT.test(m.model ?? '') && !/^e_/i.test(m.model ?? '')).map((m) => ({ m, b: isReal(m.model ?? '') ? realBox(m) : l === 'models' ? boxOf(m) : [m.at[0] - 5, m.at[0] + 5, m.at[1] - 5, m.at[1] + 5] })));
  return T.filter(({ m, b }) => GOODS.test(m.model) && b[1] - b[0] < BIG && b[3] - b[2] < BIG && !T.some((o) => o.m !== m && Math.abs((o.m.under ?? 0) - (m.under ?? 0)) < 2 && !/lamp|lightrail|frame|pillar|flood/i.test(o.m.model) && gap(o.b, b) < TOGETHER)).map((q) => q.m);
}
export function tidyBase(design, { old = false } = {}) {
  const d = structuredClone(design), gone = [], drop = (list, why) => {
    const out = new Set(list); for (const l of ['models', 'extra_models', 'props']) for (const m of d[l] ?? []) if (m.at) for (const q of list) if (m !== q && m.model === q.model && Math.hypot(m.at[0] + q.at[0], m.at[1] - q.at[1]) < 3) out.add(m);
    for (const m of out) gone.push(m.model + ' at ' + m.at.map(Math.round).join(', ') + ': ' + why); for (const l of ['models', 'extra_models', 'props']) if (d[l]) d[l] = d[l].filter((m) => !out.has(m)); };
  drop([...new Set(inDoorWays(solids(d), doorWays(d)).map(([m]) => m))], 'it stood in a door way or an entrance');
  drop(clutter(d), 'loose stuff in a base');
  if (old) {   // which building does a heap serve? The one it stands beside. What stands further off, or is no heap, goes
    const T = things(d); drop(T.filter((q) => !q.m.serves && !ALONE.test(q.m.model) && !isReal(q.m.model ?? '') && (q.near > 6 || T.filter((o) => o !== q && gap(o.b, q.b) < 4).length < 2)).map((q) => q.m), 'it served no building');
    for (const q of things(d)) if (!q.m.serves && q.near <= 14) q.m.serves = q.pad.replace(/^(GDI|Nod)_/, '').replace('Hand_of_Nod', 'Barracks').replace('Airstrip', 'War_Factory');
  }
  for (let turn = 0; turn < 4; turn++) { const l = [...new Set([...lonely(d), ...strays(d)])]; if (!l.length) break; drop(l, 'it stood there by itself'); }
  return { design: d, gone };
}
