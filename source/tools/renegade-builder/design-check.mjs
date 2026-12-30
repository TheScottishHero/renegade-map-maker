import { KIT_ROOT } from './kit-root.mjs';
import { blocksPath, overlapsBox, propBounds } from './prop-bounds.mjs';
import { readModelNorms } from '../map-lab/metrics.mjs';
import { propWarnings, baseDistanceWarning } from './prop-metrics.mjs';
// design-check.mjs - check a map design against the rules learned from the stock maps and proven in game, BEFORE building.
// Reads a design (designs/<name>.design.json) and reports ERROR / WARN / OK lines with the numbers behind them.
// Rules (22 Nov): building footprints come from stock Under's shells turned to the design's facing (same as the build);
//   spacing: no overlap, edge gaps 3-40 m (stock median 6 m, 90% under 14 m)
//   map: every footprint inside the extent with a 5 m margin
//   Airstrip: C-130 flight line clear of buildings 12 m either side, 130 m each way from the drop point; edge walls not on the line
//   Refinery: harvester dock and entrance (stock DockTM turned with the building) clear of buildings; Tiberium field on the dock side,
//             30-250 m from the dock (stock fields: 100-230 m from the nearest Refinery); field inside the map
//   spawns: at least 14 m from every building
// Usage: node design-check.mjs designs/test-nod.design.json   (exit code 1 when there are errors)
import { fields, fieldFor, fieldProblems } from './tiberium.mjs';
import { readFileSync } from 'node:fs';
import { buildingFootprints, stockMat } from './building-clearance.mjs';
import { heightAt, expand } from './terrain-field.mjs';
import { drivenLines, hasHarvesterGates } from './harvester-gate.mjs';
import { inTheWay } from '../map-studio/clear-doorways.mjs';
import { scatterProps } from './prop-scatter.mjs';
import { tunnelPlan, tunnelNetwork, structurePlan, hillPlan } from './design-gen.mjs';
// every tunnel piece of the design: plain tunnels and each branch of a network, with its own path spec
const tunnelPieces = (d) => (d.tunnels || []).flatMap((t, i) => { if (t.network || t.from) { const nw = tunnelNetwork(d, t, i + 1); return nw.plans.map((p, k) => ({ t: nw.branches[k], p, net: nw.info.name })); } return [{ t, p: tunnelPlan(d, t, i + 1) }]; });

const T = (KIT_ROOT + '/tools');
const d = JSON.parse(readFileSync(process.argv[2], 'utf8'));
if (d.terrain && d.terrain.scatter) d.props = [...(d.props || []), ...scatterProps(d)];
d.models = [...(d.models || []), ...(d.props || []).filter((p) => p.model)]; d.props = (d.props || []).filter((p) => !p.model);
const out = []; const say = (lvl, msg) => out.push(`${lvl.padEnd(5)} ${msg}`);
const advisory = (rule, msg) => say('WARN', `[advisory:${rule}] ${msg}`);

const B = buildingFootprints(d, message => say('WARN', message));
if (process.argv.includes('--footprints')) { console.log(JSON.stringify(B.map((b) => ({ key: b.key, min: b.min.map((v) => +v.toFixed(1)), max: b.max.map((v) => +v.toFixed(1)) })))); process.exit(0); }
const gap = (a, b) => { const dx = Math.max(a.min[0] - b.max[0], b.min[0] - a.max[0]), dy = Math.max(a.min[1] - b.max[1], b.min[1] - a.max[1]); return dx < 0 && dy < 0 ? Math.max(dx, dy) : Math.hypot(Math.max(dx, 0), Math.max(dy, 0)); };
const inBox = (p, b, m = 0) => p[0] > b.min[0] - m && p[0] < b.max[0] + m && p[1] > b.min[1] - m && p[1] < b.max[1] + m;
const segHits = (a, c, m, skip) => B.filter((b) => b.key !== skip && Array.from({ length: 60 }, (_, i) => [a[0] + (c[0] - a[0]) * i / 59, a[1] + (c[1] - a[1]) * i / 59]).some((p) => inBox(p, b, m))).map((b) => b.key);
const ex = d.extent || { x: 1e9, y: 1e9 };
const KEEP_CLEAR = [];   // { a, b, half, why } corridors props must not block (filled by the sections below)

// 2. spacing and map bounds
for (let i = 0; i < B.length; i++) {
  const b = B[i];
  if (b.min[0] < -ex.x + 5 || b.max[0] > ex.x - 5 || b.min[1] < -ex.y + 5 || b.max[1] > ex.y - 5) say('ERROR', `${b.key}: footprint (${b.min.map((v) => v.toFixed(0))}) to (${b.max.map((v) => v.toFixed(0))}) is outside the map or within 5 m of the edge`);
  const near = B.filter((o) => o !== b).map((o) => ({ o, g: gap(b, o) })).sort((x, y) => x.g - y.g)[0];
  if (!near) continue;
  if (near.g < 0) advisory('building-footprint-overlap', `${b.key} overlaps ${near.o.key} by ${(-near.g).toFixed(1)} m`);
  else if (near.g < 3) say('WARN', `${b.key} is only ${near.g.toFixed(1)} m from ${near.o.key} (stock minimum about 3 m)`);
  else if (near.g > 40) say('WARN', `${b.key}: nearest building ${near.o.key} is ${near.g.toFixed(0)} m away (stock bases: 90% of gaps under 14 m)`);
  else say('OK', `${b.key}: nearest building ${near.o.key} ${near.g.toFixed(1)} m (stock median 6 m)`);
}

// 3. Airstrip flight line
for (const b of B.filter((x) => x.key === 'Nod_Airstrip')) {
  const DROP = stockMat(b.key, 1); if (!DROP) continue;
  const p = b.toOurs(DROP.pos), ax = b.turn(DROP.axis), A = [p[0] - ax[0] * 130, p[1] - ax[1] * 130], C = [p[0] + ax[0] * 130, p[1] + ax[1] * 130];
  const hits = segHits(A, C, 12, b.key); KEEP_CLEAR.push({ a: A, b: C, half: 12, why: 'Airstrip flight line' });
  if (hits.length) advisory('airstrip-building-corridor', `Airstrip flight line (drop point ${p.map((v) => v.toFixed(0))}, 130 m each way, 12 m wide): blocked by ${hits.join(', ')}`);
  else say('OK', `Airstrip flight line (drop point ${p.map((v) => v.toFixed(0))}, 130 m each way, 12 m wide): clear of buildings`);
  const edge = Math.min(...[A, C].flatMap((q) => [ex.x - Math.abs(q[0]), ex.y - Math.abs(q[1])]));
  if (edge < 0 && !d.terrain) say('WARN', `Airstrip flight line runs ${(-edge).toFixed(0)} m past the map edge: the plane flies through the edge walls (C-130 is only 33 m up at 87 m out)`);
}

// 4. Refinery dock and Tiberium field
for (const b of B.filter((x) => /Refinery/.test(x.key))) {
  const DOCK = stockMat(b.key, 6); if (!DOCK) { say('WARN', b.key + ': no stock dock transform found'); continue; }
  const dock = b.toOurs(DOCK.pos), ax = b.turn(DOCK.axis), ent = [dock[0] + ax[0] * 10, dock[1] + ax[1] * 10];
  KEEP_CLEAR.push({ a: dock, b: [dock[0] + ax[0] * 20, dock[1] + ax[1] * 20], half: 3, why: b.key + ' dock entrance' });
  const hits = segHits(dock, [dock[0] + ax[0] * 20, dock[1] + ax[1] * 20], 3, b.key);
  say(hits.length ? 'ERROR' : 'OK', `${b.key} dock at (${dock.map((v) => v.toFixed(0))}), entrance (${ent.map((v) => v.toFixed(0))}): ${hits.length ? 'blocked by ' + hits.join(', ') : 'clear 20 m out'}`);
  const field = fieldFor(d, b.key) || (d.cave ? [d.cave.c[0], d.cave.c[1], d.cave.top_z] : null);     // older designs: the cave is the field
  if (!field) { say('ERROR', `${b.key}: the design has no Tiberium field ("tiberium": [x, y, z])`); continue; }
  const f = field, dist = Math.hypot(f[0] - dock[0], f[1] - dock[1]), side = (f[0] - dock[0]) * ax[0] + (f[1] - dock[1]) * ax[1];
  if (side < 0) say('WARN', `${b.key}: the Tiberium field is BEHIND the dock side (the harvester has to drive round the building)`);
  say(hasHarvesterGates(d) ? 'OK' : dist < 30 ? 'WARN' : dist > 250 ? 'WARN' : 'OK', `${b.key} -> Tiberium field ${dist.toFixed(0)} m from the dock (stock 100-230 m; under 30 m crowds the dock)`);
  // 29 Dec: with a harvester gate (harvester-gate.mjs) it drives from the dock to the gate, and from the other gate to the field: never over the land between
  const parts = hasHarvesterGates(d) ? drivenLines(d).filter((q) => q.label.startsWith(b.key)) : null;
  if (parts) for (const q of parts) KEEP_CLEAR.push({ a: q.line[0], b: q.line.at(-1), path: q.line, half: 4, why: b.key + ' harvester route (' + q.label.split(': ')[1] + ')' });
  else KEEP_CLEAR.push({ a: dock, b: f, path: [dock, ...((d.harvester_via || {})[b.key] || []), f], half: 6, why: b.key + ' harvester route (dock -> field)' });
  KEEP_CLEAR.push({ a: f, b: f, half: (d.tiberium_radius || 22) + 2, why: 'Tiberium field' });
  const blocked = parts ? [] : segHits(ent, f, 2, b.key); if (blocked.length) say('WARN', `straight line dock -> field crosses ${blocked.join(', ')} (the harvester must drive round)`);
  const r = d.tiberium_radius || (d.cave && !d.tiberium ? d.cave.r : 22); if (Math.abs(f[0]) + r > ex.x || Math.abs(f[1]) + r > ex.y) say('ERROR', `Tiberium field (radius ${r} m) reaches outside the map`);
  const onB = B.filter((o) => gap({ min: [f[0] - r, f[1] - r], max: [f[0] + r, f[1] + r] }, o) < 0).map((o) => o.key); if (onB.length) say('ERROR', `Tiberium field overlaps ${onB.join(', ')}`);
}

for (const p of fieldProblems(d, B.filter((x) => /Refinery/.test(x.key)).map((b) => ({ key: b.key, at: b.toOurs(stockMat(b.key, 6)?.pos ?? [0, 0, 0]) })))) say('ERROR', p);

// 5. spawns
const spots = []; if (d.spawn_nod) spots.push(['Nod spawn', d.spawn_nod]); if (d.spawn_area && d.spawn_area.centre) spots.push(['GDI spawn area centre', d.spawn_area.centre]);
for (const [n, p] of spots) { const near = B.map((b) => ({ b, g: gap({ min: p, max: p }, b) })).sort((x, y) => x.g - y.g)[0]; if (near) say(near.g < 14 ? 'WARN' : 'OK', `${n} (${p.join(', ')}): nearest building ${near.b.key} ${near.g.toFixed(0)} m (build needs 14 m)`); }

// 30 Dec: nothing solid in the doorway of a tunnel that joins two caves
{ const l = inTheWay(d); for (const q of l) say('ERROR', `${q.name} stands in the tunnel entrance at (${q.door.map(Math.round).join(', ')})`); if (!l.length) say('OK', 'every joining tunnel has a free entrance'); }

// 6. tunnels (rule card: game-data/catalog/rule-cards.json > tunnel)
const CARD = JSON.parse(readFileSync(T + '/game-data/catalog/rule-cards.json', 'utf8')).tunnel;
tunnelPieces(d).forEach(({ t, p, net }) => {
  const I = p.info, n = I.name;
  if (net && I.name === net) say('OK', `${n}: network main line ${JSON.stringify(t.path)} (auto-routed), ${(d.tunnels.find((x) => (x.name || '') === net) || {}).exits?.length || 0} exits`);
  if (Math.min(...I.levels) < d.floor.z + 3) say('OK', `${n}: lowest floor ${Math.min(...I.levels)} is below the map floor (${d.floor.z}); the generator lowers the map floor to ${Math.floor(Math.min(...I.levels) - 3)}`);
  if (I.levels.length > 1) say('OK', `${n}: levels (floor z) ${I.levels.join(' -> ')}, internal ramps at <= ${CARD.ramp_slope_max_deg} deg`);
  const bad = t.path.slice(1).some((q, j) => q[0] !== t.path[j][0] && q[1] !== t.path[j][1]); if (bad) say('ERROR', n + ': path segments must be straight along x or y (generator v1)');
  if (t.path.flat().some((v) => v % 4)) say('ERROR', n + ': path points must be on the 4 m grid');
  { const GO = d.grid_offset ?? 2, hwv = I.width / 2; if ((((hwv - GO) % 4) + 4) % 4 !== 0) say('ERROR', `${n}: half width ${hwv} m does not end on the ground grid (grid lines at ${GO} mod 4): the cut would leave open strips beside the tunnel; use widths 4, 12, 20 ...`); }
  const inf = I.kind === 'infantry';
  if (inf) { say(I.width >= CARD.width.min_infantry ? 'OK' : 'ERROR', `${n}: infantry tunnel, width ${I.width} m (rule >= ${CARD.width.min_infantry})`); say(I.height >= 3 ? 'OK' : 'ERROR', `${n}: height ${I.height} m (infantry >= 3)`); say(I.blockers >= 4 ? 'OK' : 'WARN', `${n}: ${I.blockers} crate blockers at the mouths (vehicles kept out)`); }
  else { say(I.width >= CARD.width.min_vehicle ? 'OK' : I.width >= CARD.width.min_infantry ? 'WARN' : 'ERROR', `${n}: width ${I.width} m (vehicles need ${CARD.width.min_vehicle} m)`);
  say(I.height >= CARD.height.min && I.height <= CARD.height.max ? 'OK' : 'WARN', `${n}: height ${I.height} m (rule ${CARD.height.min}-${CARD.height.max}, stock median 9)`); }
  say(I.ground_above >= CARD.ground_above_min ? 'OK' : 'ERROR', `${n}: at least ${I.ground_above} m of ground above the ceiling along the covered part (rule >= ${CARD.ground_above_min})`);
  say(I.ramp_slope_deg <= CARD.ramp_slope_max_deg + 0.1 ? 'OK' : 'ERROR', `${n}: steepest ramp ${I.ramp_slope_deg} deg (entrance ramps ${I.ramp_length} m; rule <= ${CARD.ramp_slope_max_deg})`);
  const ks = I.knots.map((k) => k[0]); if (ks.some((v, j) => j && v < ks[j - 1] - 0.01)) say('ERROR', `${n}: too short for its ramps and level changes (${I.length} m; profile ${JSON.stringify(I.knots)})`);
  const lane = I.cover_boxes ? I.width - (CARD.cover.size[0] + 0.4) : I.width;   // boxes alternate sides: one box per cross-section
  say(I.covered > 0 ? 'OK' : 'WARN', `${n}: ${I.length} m long, ${I.covered} m covered, ${I.cover_boxes} cover boxes`);
  if (!inf) say(lane >= CARD.cover.lane_min ? 'OK' : 'ERROR', `${n}: driving lane beside each cover box ${lane.toFixed(1)} m (rule >= ${CARD.cover.lane_min})`);
  const hitB = B.filter((b) => p.holes.some((h) => gap(h, b) < 2)).map((b) => b.key); if (hitB.length) say('ERROR', `${n}: the cut runs under or into ${hitB.join(', ')}`);
  if (t.path.some((q) => Math.abs(q[0]) > ex.x - 4 || Math.abs(q[1]) > ex.y - 4)) say('ERROR', n + ': a path point is outside the map');
});

// 7. structures and overlaps between features (buildings, tunnels, structures, ramps, Tiberium)
const RC = JSON.parse(readFileSync(T + '/game-data/catalog/rule-cards.json', 'utf8'));
const tunHoles = tunnelPieces(d).flatMap(({ p, net }) => p.holes.map((h) => ({ ...h, key: net || p.info.name })));   // branches of one network share a key (they are meant to join)
(d.structures || []).forEach((s, i) => {
  const p = structurePlan(d, s, i + 1), n = p.info.name, boxes = [{ ...p.footprint, key: n }];
  for (const r of p.info.ramps) { const o = { '+x': [1, 0], '-x': [-1, 0], '+y': [0, 1], '-y': [0, -1] }[r.side]; const lo = [Math.min(r.foot[0], p.footprint.min[0]), Math.min(r.foot[1], p.footprint.min[1])]; boxes.push({ min: [o[0] > 0 ? p.footprint.max[0] : o[0] < 0 ? p.footprint.min[0] - r.width : lo[0], o[1] > 0 ? p.footprint.max[1] : o[1] < 0 ? p.footprint.min[1] - r.width : lo[1]], max: [o[0] > 0 ? p.footprint.max[0] + r.width : o[0] < 0 ? p.footprint.min[0] : p.footprint.max[0], o[1] > 0 ? p.footprint.max[1] + r.width : o[1] < 0 ? p.footprint.min[1] : p.footprint.max[1]], key: n + ' ramp ' + r.side });
    say(r.slope_deg <= RC.ramp.slope_max_deg ? 'OK' : 'ERROR', `${n}: ramp ${r.side} ${r.length} m at ${r.slope_deg} deg (rule <= ${RC.ramp.slope_max_deg}), foot at (${r.foot})`); }
  const H = s.size[2], lg = RC.ladder_geometry.climb_height; for (const l of p.info.ladders) say(H >= lg.min && H <= lg.max ? 'OK' : 'WARN', `${n}: ladder ${l.side} climbs ${H} m (mission ladders ${lg.min}-${lg.max} m)`);
  say(H >= RC.structure.height.min && H <= RC.structure.height.max ? 'OK' : 'WARN', `${n}: ${s.size.join('x')} m, walkable roof at ${p.info.roof_z} (${p.info.ramps.length ? 'ramp' : ''}${p.info.ladders.length ? ' ladder' : ''} access${!p.info.ramps.length && !p.info.ladders.length ? 'NO ACCESS' : ''})`);
  for (const bx of boxes) { const hit = [...B.map((b) => ({ k: b.key, g: gap(bx, b) })), ...tunHoles.map((h) => ({ k: h.key, g: gap(bx, h) }))].filter((x) => x.g < 2).map((x) => x.k); if (hit.length) say('ERROR', `${bx.key} overlaps or touches ${[...new Set(hit)].join(', ')}`); }
  if (boxes.some((bx) => bx.min[0] < -ex.x + 5 || bx.max[0] > ex.x - 5 || bx.min[1] < -ex.y + 5 || bx.max[1] > ex.y - 5)) say('ERROR', n + ': outside the map or within 5 m of the edge');
});
for (let i = 0; i < tunHoles.length; i++) for (let j = i + 1; j < tunHoles.length; j++) if (tunHoles[i].key !== tunHoles[j].key && gap(tunHoles[i], tunHoles[j]) < 4) say('ERROR', `${tunHoles[i].key} and ${tunHoles[j].key} cut into each other`);
for (const at of fields(d)) { const r = d.tiberium_radius || 22, f = { min: [at[0] - r, at[1] - r], max: [at[0] + r, at[1] + r] }; const hit = tunHoles.filter((h) => gap(f, h) < 0).map((h) => h.key); if (hit.length) say('ERROR', 'Tiberium field overlaps ' + [...new Set(hit)].join(', ')); }

// 8. hills: slope for driving, road ramps, overlaps with everything placed
const strBoxes = (d.structures || []).map((s, i) => ({ ...structurePlan(d, s, i + 1).footprint, key: s.name || 'structure' }));
(d.hills || []).forEach((h, i) => {
  const p = hillPlan(d, h, i + 1), I = p.info;
  say(I.slope_deg <= RC.hill.drive_slope_max_deg ? 'OK' : 'WARN', `${I.name}: ${I.height} m high, radius ${I.radius} m, flat top radius ${I.top_radius} m, slope ${I.slope_deg} deg (vehicles <= ${RC.hill.drive_slope_max_deg}), texture ${h.texture || 'l02_snow.tga'}`);
  for (const r of I.ramps) say('OK', `${I.name}: road ${r.dir} ${r.length} m at ${r.slope_deg} deg, ${r.width} m wide, foot at (${r.foot}), texture ${r.texture}`);
  for (const bx of p.boxes) { const hit = [...B.map((b) => ({ k: b.key, g: gap(bx, b) })), ...tunHoles.map((t) => ({ k: t.key, g: gap(bx, t) })), ...strBoxes.map((s) => ({ k: s.key, g: gap(bx, s) }))].filter((x) => x.g < 2).map((x) => x.k); if (hit.length) say('ERROR', `${bx.key} overlaps or touches ${[...new Set(hit)].join(', ')}`); if (bx.min[0] < -ex.x + 5 || bx.max[0] > ex.x - 5 || bx.min[1] < -ex.y + 5 || bx.max[1] > ex.y - 5) say('ERROR', bx.key + ': outside the map or within 5 m of the edge'); }
});

// 9. props must not block harvester routes, the Tiberium field, the flight line or tunnel cuts (22 Nov, user rule)
const dressing = [...(d.props ?? []), ...(d.models ?? [])];
if (dressing.length) {
  const norms = readModelNorms();
  for (const p of dressing) { const warning = baseDistanceWarning(p, norms[p.model?.toLowerCase()]); if (warning) say('WARN', 'prop base distance: ' + warning); }
  let bad = 0;
  for (const p of dressing) {
    const box = propBounds(p, norms);
    const name = (p.model || p.kit || p.group) + ' at (' + p.at + ')';
    for (const z of KEEP_CLEAR) if (blocksPath(box, z.path ?? [z.a, z.b], z.half)) {
      advisory('dressing-clearance', 'prop ' + name + ' blocks the ' + z.why); bad++;
    }
    const onCut = tunHoles.filter(h => overlapsBox(box, h)).map(h => h.key);
    if (onCut.length) { say('ERROR', 'prop ' + name + ' sits on the tunnel cut of ' + [...new Set(onCut)].join(', ')); bad++; }
    const onB = B.filter(b => gap(box, b) < 1).map(b => b.key);
    if (onB.length) { advisory('dressing-clearance', 'prop ' + name + ' overlaps ' + onB.join(', ')); bad++; }
  }
  if (!bad) say('OK', dressing.length + ' props clear of harvester routes, the Tiberium field, the flight line, tunnel cuts and buildings');
}

// 10. freeform terrain (22 Nov): every footprint flat, harvester routes gentle and low, flight line over the rock, spawns on open ground
if (d.terrain) {
  const H = (x, y) => heightAt(d, x, y);
  for (const b of B) { let lo = 1e9, hi = -1e9; for (let x = b.min[0]; x <= b.max[0]; x += 2) for (let y = b.min[1]; y <= b.max[1]; y += 2) { const z = H(x, y); lo = Math.min(lo, z); hi = Math.max(hi, z); }
    if (hi - lo > 0.3) advisory('building-footprint-flatness', `${b.key}: ground under the footprint ${lo.toFixed(2)}..${hi.toFixed(2)} m (not flat: add it to terrain.flat from design-check --footprints)`);
    else say('OK', `${b.key}: ground under the footprint ${lo.toFixed(2)}..${hi.toFixed(2)} m`); }
  for (const z of KEEP_CLEAR.filter((k) => /harvester route/.test(k.why))) {
    const key = z.why.split(' ')[0], pts = z.path; let worst = 0, high = -1e9, wall = 0;
    for (let i = 0; i + 1 < pts.length; i++) { const L = Math.hypot(pts[i + 1][0] - pts[i][0], pts[i + 1][1] - pts[i][1]), n = Math.ceil(L / 2); for (let k = 0; k < n; k++) { const p = [pts[i][0] + (pts[i + 1][0] - pts[i][0]) * k / n, pts[i][1] + (pts[i + 1][1] - pts[i][1]) * k / n], q = [pts[i][0] + (pts[i + 1][0] - pts[i][0]) * (k + 1) / n, pts[i][1] + (pts[i + 1][1] - pts[i][1]) * (k + 1) / n];
      const g = Math.atan2(Math.abs(H(...q) - H(...p)), Math.hypot(q[0] - p[0], q[1] - p[1])) * 180 / Math.PI; worst = Math.max(worst, g); high = Math.max(high, H(...p));
      for (const s of [-5, 5]) { const dx = q[0] - p[0], dy = q[1] - p[1], l = Math.hypot(dx, dy) || 1; wall = Math.max(wall, H(p[0] - dy / l * s, p[1] + dx / l * s) - H(...p)); } } }
    const bad = worst > 20 || wall > 2.5; say(bad ? 'ERROR' : 'OK', `${key} harvester route: steepest ${worst.toFixed(0)} deg (max 20), highest ground ${high.toFixed(1)} m, ground 5 m to the side rises at most ${wall.toFixed(1)} m (max 2.5)`); }
  for (const z of KEEP_CLEAR.filter((k) => /flight line/.test(k.why))) { let worst = -1e9, at = null; const mid = [(z.a[0] + z.b[0]) / 2, (z.a[1] + z.b[1]) / 2];
    for (let i = 0; i <= 130; i++) { const p = [z.a[0] + (z.b[0] - z.a[0]) * i / 130, z.a[1] + (z.b[1] - z.a[1]) * i / 130], out = Math.hypot(p[0] - mid[0], p[1] - mid[1]), ceil = 4 + out * 0.33; const m = H(...p) - ceil; if (m > worst) { worst = m; at = p; } }
    say(worst > 0 ? 'ERROR' : 'OK', `Airstrip flight line over the terrain: ${worst > 0 ? 'rock ' + worst.toFixed(1) + ' m above the C-130 near (' + at.map((v) => v.toFixed(0)) + ')' : 'clear (C-130 climbs about 0.33 m per m, 33 m up at 87 m out)'}`); }
  // tunnels (tunnel-free.mjs): ground at least 1.5 m above the roof along the covered tube, ramps under 20 deg
  for (const g of expand(d).tunnels) { let minC = 1e9, at = null; for (let s = g.R + 7; s < g.L - g.R - 7; s += 2) { const p = g.at(s).p, c = H(p[0], p[1]) - (g.D + g.H); if (c < minC) { minC = c; at = p; } }   // 25 Nov: skip the 6 m pit past each portal (heightfield cut there, ground-level lid over it)
    const grade = Math.atan(Math.abs(g.D - g.fz) / g.R) * 180 / Math.PI;
    const maxGrade = g.W >= 8 ? 22 : 30;   // 25 Nov: vehicle tunnels 22 deg, infantry tunnels 30 deg (the owner: steeper ramps, shorter open trench)
    say(minC < 1.5 || grade > maxGrade ? 'ERROR' : 'OK', `tunnel ${g.name}: ${g.L.toFixed(0)} m, ${g.W} m wide, ${g.H} m high, floor ${g.D} m, ramps ${grade.toFixed(0)} deg, ground over the roof at least ${minC.toFixed(1)} m${at ? ' (thinnest at ' + at.map((v) => v.toFixed(0)) + ')' : ''}${g.blockers ? ', infantry-only pillars' : ''}`); }
  const sp = [d.spawn_area?.centre, d.spawn_nod].filter(Boolean); for (const p of sp) { const z = H(...p), r = Math.max(...[[6, 0], [-6, 0], [0, 6], [0, -6]].map(([a, b2]) => Math.abs(H(p[0] + a, p[1] + b2) - z))); say(r > 1.5 && d.spawn_nod_z === undefined ? 'ERROR' : 'OK', `spawn (${p}) ground ${z.toFixed(1)} m, 6 m around varies ${r.toFixed(1)} m`); }
}

for (const warning of propWarnings(d)) say('WARN', 'prop metrics: ' + warning);

const errors = out.filter((l) => l.startsWith('ERROR')).length, warns = out.filter((l) => l.startsWith('WARN')).length;
console.log(`design check: ${process.argv[2].split(/[\\/]/).pop()}  (${B.length} buildings)\n` + out.join('\n') + `\n=> ${errors} errors, ${warns} warnings`);
process.exit(errors ? 1 : 0);
