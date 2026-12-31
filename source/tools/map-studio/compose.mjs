// compose.mjs (25 Dec 2026): turns a brief (expand.mjs) into a map design with the builder's richer tools, which the old brief
// pipeline never used: landmarks, outposts, key-card bunkers, rolling ground, blended ground and the whole-map stuck check.
import { cardSpots, releaseVaults, reserveVaults } from '../renegade-builder/vaults.mjs';
import { wayFaults } from '../renegade-builder/way-check.mjs';
import fs from 'node:fs';
import { vary, BASE, problems as layoutProblems } from '../renegade-builder/vary-map.mjs';
import { turnEast } from '../renegade-builder/lake-kind.mjs';
import { presets, addLandmark, landmarkProblems, KINDS, SITES } from '../renegade-builder/landmarks.mjs';
import { dressMap, THEME_DRESS } from '../renegade-builder/dress-map.mjs';
import { applyPresets } from '../renegade-builder/apply-preset.mjs';
import { dressField, dressScenes, stillThere } from './field-dress.mjs';
import { growRound, noFirs, onItsGround } from './planting.mjs';
import { FIT, suit } from '../renegade-builder/theme-check.mjs';
import { placeDefences } from '../renegade-builder/place-defences.mjs';
import { slide, slideX } from '../renegade-builder/slide.mjs';
import { HOURS } from '../renegade-builder/tint-names.mjs';
import { dressFor, teamLook } from '../renegade-builder/finishes.mjs';
import { addTeleporters, placeTeleporter, reservePads } from './teleporters.mjs'; import { clearSight, gunsInside, sightOf } from './turret-sight.mjs';
import { addTankGates, clearStrips, placeTankGates } from './tank-gates.mjs';
import { judge as driveHarvesters, planned } from '../renegade-builder/harvester-gate-check.mjs';
import { giveBack, placeHarvesterGates, reserveField } from './harvester-gates.mjs';
import { clearDoorways } from './clear-doorways.mjs';
import { addStorm } from './ion-storms.mjs';
import { addRain } from './rocket-rains.mjs';
import { addStrikes } from './sky-plans.mjs';
import { isHot, addEffects, effectFaults } from '../renegade-builder/effects.mjs';
import { settle } from '../renegade-builder/settle.mjs';
import { peaks } from '../renegade-builder/peak-check.mjs';
import { mirrorNew } from '../renegade-builder/dress-map.mjs';
import { blendGround } from '../renegade-builder/themes.mjs';
import { heightAt } from '../renegade-builder/terrain-field.mjs';
import { checkPlacement, emplacementsOf, inDefenceRange } from '../renegade-builder/check-object-placement.mjs';
import { moveCheck, freeGaps, solids } from '../renegade-builder/move-check.mjs';
import { interest } from './measure.mjs';
import { routes } from '../renegade-builder/routes-check.mjs';
import { clearLanes, yardLanes } from '../renegade-builder/yard-lanes.mjs';
import { tankWays } from '../renegade-builder/tank-ways.mjs';
import { openness, nearest } from '../renegade-builder/outline.mjs';
import { fitOut } from './fit-out.mjs';
import { namedScenes } from './scene-names.mjs';
import { senseFaults, refused, wished as wishedStructures } from './structures.mjs';
import { soundsFor, soundFaults } from '../renegade-builder/sounds.mjs';
import { realism, lineSystems, baseSense } from './realism.mjs';
import { tidyBase } from '../renegade-builder/base-doors.mjs';
import { joinUp } from '../renegade-builder/join-up.mjs';
import { clearHouses } from '../renegade-builder/city-street.mjs';
import { footprint } from '../renegade-builder/landmarks.mjs';

// how far each base has come in from its place on the old 840 m map; shapes.json and the fixed ways below are written for that map
export const SLIDE = 60;
const sx = (path) => path.map(([x, y]) => [slideX(x, y, SLIDE), y]), sr = (r) => ({ ...r, min: sx([r.min])[0], max: sx([r.max])[0] });
export const SHAPES = JSON.parse(fs.readFileSync(new URL('../../../presets/shapes.json', import.meta.url), 'utf8')).shapes;
// with less room between the bases, what lies beside a base yard moves in too, so a wide valley never opens the front of the base
const nearer = ([x, y]) => (Math.abs(y) < 100 && x < -80 && x > -178 && !(y > 14 && y < 46 && x < -100) ? [+(-80 + (x + 80) * (98 - SLIDE) / 98).toFixed(1), y] : [x, y]);
for (const s of Object.values(SHAPES)) if (!s.today) s.strokes = s.strokes.map((k) => ({ ...k, path: sx(k.path.map(nearer)) }));
// ground that must stay open whatever the shape: the base yard, its gate and the front tunnel
const YARD = [{ min: [-384, -92], max: [-236, 92], r: 22 }, { min: [-236, -98], max: [-190, -66], r: 14 }, { min: [-222, 22], max: [-100, 38], r: 10 }].map(sr);
// a narrow gully round the north side into the back of the base: the way in that the base defence cannot see
const GOAT = [[-96, 48], [-85, 110], [-86, 170], [-130, 177], [-230, 177], [-300, 172], [-300, 96]].map((p) => sx([p])[0]);
// each shape has its own second road into the base (26 Dec, the owner: two paths into the base, not one square map)
// the rock rampart round a base: nobody walks or drives over it, so the ways in are the gate, the front tunnel under it and the second road
export const RAMPART = [[[-222, 106], [-170, 103], [-152, 84], [-146, 66], [-128, 50], [-118, 40], [-118, 20], [-130, 10], [-148, -10], [-146, -44]], [[-153, -115], [-172, -111], [-232, -113], [-304, -112], [-324, -103], [-346, -86]], [[-258, 106], [-306, 105], [-332, 90], [-348, 72]]];
// 26 Dec (every map had the same outline from above): three courses for the wall. The three ways in are at the same spots in all of them
// (they differ only where nothing else depends on them: past y 46 to y 10 the front stands where the turrets and the closed-front rule need it)
const FRONT = [[-128, 50], [-118, 40], [-118, 20], [-130, 10], [-148, -10], [-146, -44]], BEHIND = RAMPART[2];
export const WALLS = { angled: RAMPART,
  bastion: [[[-222, 106], [-186, 117], [-160, 108], [-158, 86], [-146, 66], ...FRONT], RAMPART[1], BEHIND],
  swept: [[[-222, 106], [-196, 100], [-176, 88], [-160, 76], [-146, 66], ...FRONT], RAMPART[1], BEHIND] };
// where a big place stands on it, the road goes round behind that place instead
const ROUNDS = [[[-85, 110], [-86, 164], [-116, 180], [-170, 174], [-214, 182], [-238, 150], [-240, 96]], [[-84, 84], [-112, 116], [-146, 132], [-188, 130], [-222, 134], [-240, 122], [-240, 96]], [[-80, 100], [-104, 142], [-140, 152], [-176, 146], [-206, 164], [-236, 146], [-240, 96]]];
export function backRoad(name, boxes = []) {
  const own = SHAPES[name].back; if (!own) return GOAT;
  // a way round is taken as it is only if it misses every big place; the shapes start with different ones
  const hits = (way) => way.some((p, i) => i && Array.from({ length: 11 }, (_, k) => [0, 1].map((a) => way[i - 1][a] + (p[a] - way[i - 1][a]) * k / 10)).some(([x, y]) => boxes.some((b) => x > b[0] - 11 && x < b[1] + 11 && y > b[2] - 11 && y < b[3] + 11)));
  if (!hits(own)) return own;
  const n = Object.keys(SHAPES).indexOf(name), ways = ROUNDS.map((_, i) => [[-96, 48], ...ROUNDS[(n + i) % ROUNDS.length]]);
  return ways.find((w) => !hits(w)) ?? [[-96, 48], ...ROUNDS[0]];
}
// 26 Dec (the owner: tanks roll up to the base by two sides, and infantry has its own tunnel to rush in by): the passage behind each base went to a
// cave and stopped. It goes on through the mountain now, 4 m wide, too narrow for a tank, and comes out beside the second road
export const RUSH = { hall: { kind: 'cave', min: [-282, 116], max: [-278, 138], h: 4.5, dress: 'military', rush: true }, mouth: { kind: 'mouth', min: [-284, 138], max: [-276, 160], rush: true }, path: [[-280, 163], [-240, 148]] };
export function setShape(design, name, boxes = []) {
  // a place as big as the field itself (the lake valley) has its ground drawn by the shape: its whole plot is not laid open
  if (SHAPES[name].plot) boxes = boxes.filter((b) => String(b) !== String(SHAPES[name].plot));
  const d = structuredClone(design), N = d.terrain.network, S = SHAPES[name];
  d.extent = { ...d.extent, y: S.tall ?? d.extent.y };
  // 27 Dec: a place's own cliff runs back to the edge of a map of the usual size (y 200). A tall map goes on behind it: there the cliff stops where its
  // plot does, so the back road can go round it (it crossed the road before, and left a pit nobody got out of)
  if (S.tall) N.cliffs = (N.cliffs ?? []).map((k) => { const xs = k.outline.map((p) => p[0]), road = backRoad(name, boxes), crossed = road.slice(1).some((q, i) => { for (let t = 0; t <= 1; t += 0.05) { const x = road[i][0] + (q[0] - road[i][0]) * t, y = road[i][1] + (q[1] - road[i][1]) * t; if (x > Math.min(...xs) - 6 && x < Math.max(...xs) + 6 && y > Math.min(...k.outline.map((p) => p[1])) && y < 210) return true; } return false; }); if (!crossed) return k; const mid = (Math.min(...xs) + Math.max(...xs)) / 2, plot = (d.landmarks ?? []).find(({ box: b }) => mid > b[0] && mid < b[1] && k.outline.some(([, y]) => y > b[2] && y < b[3]))?.box; return !plot ? k : { ...k, outline: k.outline.map(([x, y]) => [x, y >= 195 ? plot[3] : y <= -195 ? plot[2] : y]) }; });
  if (!N.outline) {   // the old rectangle's lanes and mounds between the bases go; the shape brings its own
    N.clear = (N.clear ?? []).map((c) => ({ ...c, path: c.w === 0 ? c.path : c.path.filter(([x]) => x <= -185 + SLIDE) })).filter((c) => c.path.length);
    N.tracks = (N.tracks ?? []).map((c) => ({ ...c, path: c.path.filter(([x]) => x <= -185 + SLIDE) })).filter((c) => c.path.length > 1);
    N.clear.push({ path: sx([[-250, -64], [-206, -84]]), w: 12 }, ...(d.turrets ?? []).map((t) => ({ path: [[t[0], t[1]], [t[0], t[1]]], w: 7 })));
  }
  const back = N.back = backRoad(name, boxes); N.clear = [...N.clear.filter((c) => !c.back), { path: back, w: S.back && back === S.back ? 8 : 5, back: true }];
  if (S.today && !N.rampart) {   // the soft hills that stood there before go
    N.rampart = (WALLS[S.wall] ?? RAMPART).map((path) => ({ path, h: 10 })); N.wild = true;
    N.rampart.push({ path: [[-348, 72], [-351, 34], [-347, -8], [-351, -50], [-346, -86]], h: 5 });   // the far side of the yard ran along the frame of the map like a ruler
    // where buildings stand: the walls keep their old line beside them
    N.keep = [{ min: [-346, -106], max: [-292, 56] }, { min: [-292, -8], max: [-228, 76] }].map(sr);
    N.ridges = (N.ridges ?? []).filter((m) => !(m.path.some(([x, y]) => x > -150 && y > -44 && y < 75) && m.path.every(([x, y]) => x > -165 && x < -130 && Math.abs(y) < 95)));
  }
  const C = N.tunnels?.caves, rush = S.today && C?.halls && !boxes.some((b) => b[0] < -236 && b[3] > 100);
  if (rush && !C.halls.some((h) => h.rush)) { C.halls.push(structuredClone(RUSH.hall)); C.mouths.push(structuredClone(RUSH.mouth)); N.clear.push({ path: RUSH.path, w: 6 }); }
  if (rush) d.models = (d.models ?? []).filter((m) => !(m.at && Math.abs(Math.abs(m.at[0]) - 280) < 5 && m.at[1] > 107 && m.at[1] < 164));   // nothing stands in its doorway
  const rect = (x, y, r) => ({ min: [-Math.abs(x), y], max: [-Math.abs(x), y], r });
  N.outline = { shape: name, run: 26, core: 8, ...(S.wobble && { wobble: S.wobble }), strokes: [...S.strokes, { path: back, r: back === S.back ? 10 : 8 }, ...(rush ? [{ path: RUSH.path, r: 7 }] : []), ...(N.bays ?? [])], needs: [...YARD, ...(rush ? [{ min: [-284, 152], max: [-240, 162], r: 11 }] : []), ...boxes.map((b) => ({ min: [b[0], b[2]], max: [b[1], b[3]], r: 2 })), ...(d.turrets ?? []).map((t) => rect(t[0], t[1], 12)), ...(d.terrain.clear_sites ?? []).filter((s) => s.c && openness({ strokes: [...S.strokes, ...(N.bays ?? [])] }, s.c[0], s.c[1]) > 0).map((s) => rect(s.c[0], s.c[1], (s.r ?? 14) + 5))] };
  return d;
}
const boxesOf = (d) => (d.landmarks ?? []).map((l) => l.box);
export const openAt = (d, x, y) => openness(d.terrain.network.outline, x, y);

// the old map's lanes ran in straight lines over ground that is now mountain. A dirt road follows every stroke instead, kept level,
// broken where it meets a landmark (which brings its own road)
export function layRoads(design) {
  const d = structuredClone(design), N = d.terrain.network, S = SHAPES[N.outline.shape], boxes = boxesOf(d);
  // the base keeps its level ground: a lane that left it is cut off at the gate
  const outpost = ([x, y]) => (d.terrain.clear_sites ?? []).some((s) => s.c && Math.hypot(-Math.abs(s.c[0]) - x, s.c[1] - y) < (s.r ?? 14) + 1);   // a track stops at the wall, not inside it
  const inBox = ([x, y]) => outpost([x, y]) || boxes.some((b) => x > b[0] - 3 && x < b[1] + 3 && y > b[2] - 3 && y < b[3] + 3) || (x > -222 + SLIDE && x < -104 + SLIDE / 2 && y > 18 && y < 42);
  // the shape's own roads, and a short spur into every side valley
  [...S.strokes.filter((s) => s.path[0].join() !== s.path[1].join()), ...(S.back ? [{ path: N.back }] : []), ...(N.bays ?? []).map((b) => ({ path: [...b.path].reverse(), spur: true })).filter((b) => b.path[0] !== b.path[1] && b.path[0].join() !== b.path[1].join())].forEach((s, i) => {
    const pts = [];
    s.path.slice(1).forEach((q, k) => { const p = s.path[k], n = Math.max(1, Math.round(Math.hypot(q[0] - p[0], q[1] - p[1]) / 6)); for (let t = k ? 1 : 0; t <= n; t++) pts.push([+(p[0] + (q[0] - p[0]) * t / n).toFixed(1), +(p[1] + (q[1] - p[1]) * t / n).toFixed(1)]); });
    // round the corners: a road bends
    for (let r = 0; r < 4; r++) for (let k = 1; k < pts.length - 1; k++) pts[k] = [0, 1].map((a) => +((pts[k - 1][a] + 2 * pts[k][a] + pts[k + 1][a]) / 4).toFixed(1));
    let run = []; const runs = [run];
    for (const p of pts) if (inBox(p)) { if (run.length) runs.push(run = []); } else run.push(p);
    for (const path of runs.filter((r) => r.length > 1)) { N.clear.push({ path, w: 9 }); N.tracks = [...(N.tracks ?? []), { kind: 'dirt', path, w: i ? 6 : 9, drive: true }]; }
  });
  // 26 Dec (the owner: "tanks need to be able to roll up to the bases"): a bank 2.5 m high stood at the outer end of the front tunnel, where the levelled
  // road stopped short. The way in is level now, along every road that starts there, until the road itself takes over
  const door = N.tunnels?.caves?.mouths?.find((m) => m.min[1] === 24 && m.max[0] > -110);
  if (door) for (const s of S.strokes) for (const [p, q] of [[s.path[0], s.path[1]], [s.path.at(-1), s.path.at(-2)]]) if (Math.hypot(p[0] - door.max[0], p[1] - 30) < 14) {
    const l = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1, t = Math.min(1, 34 / l); N.clear.push({ path: [[door.min[0], 30], [door.max[0] + 4, 30], [0, 1].map((k) => +(p[k] + (q[k] - p[k]) * t).toFixed(1))], w: 11 });
  }
  for (const list of ['models', 'props']) d[list] = (d[list] ?? []).filter((m) => !(m.at && m.under === undefined && !m.landmark && /pine|tree|rock/i.test(m.model ?? m.group ?? '') && Math.abs(m.at[1] - 30) < 8 && Math.abs(m.at[0]) > 66 && Math.abs(m.at[0]) < 196));   // no tree in the tunnel's mouth
  const onRoad = (x, y, w) => N.clear.some((c) => nearest(c.path, -Math.abs(x), y) < w);
  N.rocks = (N.rocks ?? []).filter((k) => !onRoad(k.c[0], k.c[1], 12) && openAt(d, ...k.c) > 4);
  const ofPlace = ([x, y]) => boxesOf(d).some((b) => x > b[0] && x < b[1] && y > b[2] && y < b[3]);   // the hill a place stands on is part of it
  N.lookouts = (N.lookouts ?? []).filter((k) => ofPlace(k.c) || (openAt(d, ...k.c) > 4 && !onRoad(k.c[0], k.c[1], 15)));
  for (const list of ['models', 'props']) d[list] = (d[list] ?? []).filter((m) => !m.at || m.landmark || m.pocket || m.under !== undefined || openAt(d, ...m.at) > (/pine|bush/i.test(m.model ?? '') ? -8 : 3) && !onRoad(m.at[0], m.at[1], 5.5));
  // pickups: out of the mountains and onto the roads, so there is a reason to use each one
  const spots = S.strokes.flatMap((s) => s.path.slice(1)).map(([x, y]) => [Math.min(x, -6), y]).filter((p) => !inBox(p) && !(d.turrets ?? []).some((t) => Math.hypot(-Math.abs(t[0]) - p[0], t[1] - p[1]) < 20));
  const kept = (d.pickups ?? []).filter((p) => openAt(d, ...p) > 5 && !boxes.some((b) => p[0] > b[0] && p[0] < b[1] && p[1] > b[2] && p[1] < b[3]));
  for (const p of spots) if (kept.length < 9 && !kept.some((q) => Math.hypot(q[0] - p[0], q[1] - p[1]) < 24)) kept.push(p);
  // where big places cover the bends of the roads, spots along the roads do (26 Dec: the dam map had two spots for six pickups and could not be built)
  if (kept.length < 5) for (const { path } of d.terrain.network.outline.strokes) for (let i = 1; i < path.length; i++) for (const t of [0.5, 0.25, 0.75]) {
    const p = [0, 1].map((k) => +(path[i - 1][k] + (path[i][k] - path[i - 1][k]) * t).toFixed(1)); if (kept.length >= 6 || p[0] > -6 || p[0] < -146) continue;
    if (openAt(d, ...p) > 5 && !boxes.some((b) => p[0] > b[0] && p[0] < b[1] && p[1] > b[2] && p[1] < b[3]) && kept.every((k) => Math.hypot(k[0] - p[0], k[1] - p[1]) > 20)) kept.push(p);
  }
  d.pickups = kept;
  return d;
}

const builder = (f) => new URL('../renegade-builder/' + f, import.meta.url);
// 27 Dec: the first base map had two bunk beds in its back tunnel. Beds are in houses now
export const baseDesign = () => { const d = JSON.parse(fs.readFileSync(builder('designs/' + BASE + '.design.json'), 'utf8').replace(/^\uFEFF/, '')); d.models = (d.models ?? []).filter((m) => !(m.under !== undefined && /^dsp_bunkbeds/.test(m.model)) && !(m.under === undefined && /^dsp_(palletbox|firelog)/.test(m.model))); d.props = (d.props ?? []).filter((m) => m.group !== 'BARR'); return d; };   // 28 Dec: nor the loose pallets, logs and barricades of the old base
const CORNERS = ['north', 'north middle', 'south', 'south middle'];
const key = (m) => (m.model ?? m.group) + '@' + Math.abs(m.at[0]).toFixed(1) + ',' + m.at[1];
export const shuffle = (list, seed) => { let s = (seed * 2654435761) >>> 0 || 1; const r = () => ((s = (Math.imul(s, 1664525) + 1013904223) >>> 0) / 4294967296); return list.map((v) => [r(), v]).sort((a, b) => a[0] - b[0]).map((v) => v[1]); };

// neutral guns: one inside a base defence's range is shot at as the map loads, which crashed Faultline on 12 and 13 December
export function moveGuns(design) {
  const d = structuredClone(design), moved = [];
  const things = () => solids(d);
  const level = (x, y) => { const h = [-2, 0, 2].flatMap((a) => [-2, 0, 2].map((b) => heightAt(d, x + a, y + b))); return Math.max(...h) - Math.min(...h) < 0.4; };
  const caves = [...(d.terrain.network.tunnels.caves?.halls ?? []), ...(d.terrain.network.tunnels.caves?.mouths ?? [])];
  for (const { s } of emplacementsOf(d).filter((e) => !e.twin)) {
    const bad = ([x, y]) => inDefenceRange(d, [x, y]).length || inDefenceRange(d, [-x, y]).length;
    if (!bad(s.at) && !(d.terrain.network.outline && openAt(d, ...s.at) < 8)) continue;
    const solid = things();
    let best = null;
    for (let x = -d.extent.x + 60; x <= -8; x += 4) for (let y = -d.extent.y + 50; y <= d.extent.y - 50; y += 4) {
      const far = Math.hypot(x - s.at[0], y - s.at[1]);
      if ((best && far >= best.far) || bad([x, y]) || (d.terrain.network.outline && openAt(d, x, y) < 8) || !level(x, y)) continue;
      if (caves.some((r) => x > r.min[0] - 4 && x < r.max[0] + 4 && y > r.min[1] - 4 && y < r.max[1] + 4)) continue;
      if ((d.landmarks ?? []).some(({ box: b }) => x > b[0] && x < b[1] && y > b[2] && y < b[3])) continue;
      if (d.spawners.some((o) => o !== s && Math.hypot(o.at[0] - x, o.at[1] - y) < 8) || solid.some((o) => x > o.min[0] - 3 && x < o.max[0] + 3 && y > o.min[1] - 3 && y < o.max[1] + 3)) continue;
      best = { far, at: [x, y] };
    }
    moved.push(s.preset + ' ' + s.at + ' -> ' + (best ? best.at : 'removed'));
    if (best) s.at = best.at; else d.spawners = d.spawners.filter((o) => o !== s);
  }
  return { design: d, moved };
}

// real ups and downs between the bases. Everything loose is set back on the new ground
export function rollGround(design, height, seed, before = design, look = 'snow') {
  const d = structuredClone(design), N = d.terrain.network, r = (x, y, g) => ({ min: [-Math.abs(x) - g, y - g], max: [-Math.abs(x) + g, y + g] });
  const keep = [
    ...(d.landmarks ?? []).map(({ box: b }) => ({ min: [b[0], b[2]], max: [b[1], b[3]] })),
    ...(d.terrain.clear_sites ?? []).filter((s) => s.c).map((s) => r(s.c[0], s.c[1], (s.r ?? 14) + 2)),
    ...(d.models ?? []).filter((m) => m.scene).map((m) => r(m.at[0], m.at[1], 4.5)),
    ...(d.turrets ?? []).map((t) => r(t[0], t[1], 7)),
    ...(d.spawners ?? []).filter((s) => s.at).map((s) => r(s.at[0], s.at[1], 5)),
    ...(d.extra_models ?? []).filter((m) => m.at).map((m) => r(m.at[0], m.at[1], 12)),
    ...(d.npc_spawners ?? []).filter((m) => m.at).map((m) => r(m.at[0], m.at[1], 5)),
  ];
  if (height) N.swell = { height, size: 58, reach: 186, seed: (seed % 89) + 1, keep };
  // where a hill's edge would leave a pointed tip, the ground stays as it was (26 Dec: about one layout in ten had one or two)
  for (let turn = 0; turn < 4; turn++) {
    const tips = peaks({ ...d, terrain: { ...d.terrain, network: { ...N, mountains: FIT.looks[look].mountains } } }); if (!tips.length) break;
    // 27 Dec: one that is still there is no rolling hill but the corner of a cliff: it is brought down to the ground round it
    if (turn || !height) { for (const [x, y] of tips.filter((p) => p[0] <= 0)) { const near = [[4, 0], [-4, 0], [0, 4], [0, -4], [3, 3], [-3, 3], [3, -3], [-3, -3]].map(([a, b]) => heightAt(d, x + a, y + b)).sort((a, b) => a - b); N.blunt = [...(N.blunt ?? []), [x, y, +((near[3] + near[4]) / 2 + 0.5).toFixed(2)]]; } }
    if (!height) { d.terrain = { ...d.terrain }; continue; }
    N.swell = { ...N.swell, keep: [...N.swell.keep, ...tips.map(([x, y]) => ({ min: [-Math.abs(x) - 7, y - 7], max: [-Math.abs(x) + 7, y + 7] }))] };
  }
  // a big or leaning thing cannot sit on a slope, so it goes; both sides the same
  const off = new Set();
  for (const list of ['models', 'props']) for (const m of d[list] ?? []) {
    if (!m.at || m.landmark || m.under !== undefined || m.pocket) continue;
    const [x, y] = m.at, was = heightAt(before, x, y), now = heightAt(d, x, y);
    if (Math.abs(now - was) < 0.05 && !/^VDX/i.test(m.model ?? '')) continue;
    const around = [-2, 0, 2].flatMap((a) => [-2, 0, 2].map((b) => heightAt(d, x + a, y + b))), tilt = Math.max(...around) - Math.min(...around);
    if (tilt > (/bush|pine/i.test(m.model ?? '') ? 1.2 : /rock/i.test(m.model ?? '') ? 0.9 : 0.35)) off.add(key(m));
    else if (m.z !== undefined && m.z !== null) m.z = +(m.z + now - was).toFixed(3);
  }
  for (const list of ['models', 'props']) d[list] = (d[list] ?? []).filter((m) => !m.at || m.landmark || m.under !== undefined || m.pocket || !off.has(key(m)));
  // crystals and rocks are bedded in: their foot goes down to the lowest ground under them, so no edge hangs
  for (const m of d.models ?? []) if (m.at && m.under === undefined && m.z != null && /blu_tib|ltib|mtib/i.test(m.model)) {
    const low = Math.min(...[-1.5, 0, 1.5].flatMap((a) => [-1.5, 0, 1.5].map((b) => heightAt(d, m.at[0] + a, m.at[1] + b)))), mid = heightAt(d, ...m.at);
    if (mid - low > 0.15) m.z = +(m.z - Math.min(0.8, mid - low)).toFixed(3);
  }
  return d;
}

// a rock, bush or crate that floats, is sunk or touches another goes from both sides
const HARVEST = sx([[-316, -2], [-292, -6], [-270, -22], [-250, -44]]);   // the harvester's road, dock to field
export function clearLoose(design) {
  let d = structuredClone(design);
  for (const list of ['models', 'props']) d[list] = (d[list] ?? []).filter((m) => !m.at || m.under !== undefined || nearest(HARVEST, -Math.abs(m.at[0]), m.at[1]) > (/pine/i.test(m.model ?? '') ? 14 : 5.5));
  for (let i = 0; i < 4; i++) {
    const fixed = (m) => m.landmark && !/rock|bush|container/i.test(m.model ?? '');
    const loose = [...(d.models ?? []), ...(d.props ?? [])].filter((m) => m.at && !fixed(m));
    const at = (p) => loose.filter((m) => Math.hypot(m.at[0] - p[0], m.at[1] - p[1]) < 0.3);
    const bad = checkPlacement(d).filter((p) => /floating|sunk|uneven|overlap/.test(p.kind)), gone = new Set();
    for (const p of bad) { const hit = at(p.at)[0] ?? (p.other && at(p.other)[0]); if (hit) gone.add(key(hit)); }
    if (!gone.size) break;
    for (const list of ['models', 'props']) d[list] = (d[list] ?? []).filter((m) => !m.at || fixed(m) || !gone.has(key(m)));
  }
  return d;
}

// one place of each wanted kind, wanted first, each at whichever of its sites has room
function addPlaces(design, wanted, seed, out, shape, allowed) {   // allowed: a spot that would reach over the middle line is passed over for the next one
  let d = design;
  const all = presets().filter((p) => p.status !== 'no' && !/^shape /.test(p.kind));
  // a kind with one possible site goes down before a kind that can go anywhere
  // the shape's own sites first; then a side valley of its own, cut through to the nearest road, so what was asked for finds room
  const own = (s) => SHAPES[shape].sites.includes(s), sites = (p) => (KINDS[p.kind].sites ?? CORNERS);
  const spur = (q, box) => {
    const c = [(box[0] + box[1]) / 2, (box[2] + box[3]) / 2].map((v, k) => (k ? v : Math.min(v, 0))); let to = null;
    for (const s of SHAPES[shape].strokes) for (let i = 1; i < s.path.length; i++) for (let t = 0; t <= 1; t += 0.1) { const p = [0, 1].map((k) => s.path[i - 1][k] + (s.path[i][k] - s.path[i - 1][k]) * t), g = Math.hypot(p[0] - c[0], p[1] - c[1]); if (!to || g < to.g) to = { g, p }; }
    const e = structuredClone(q); e.terrain.network.bays = [...(e.terrain.network.bays ?? []), { path: [c, to.p.map((v) => +v.toFixed(1))], r: SHAPES[shape].today ? 10 : 14 }]; return e;
  };
  const options = wanted.map((w, i) => ({ ...w, i, list: shuffle(w.names?.length ? w.names.map((n) => all.find((p) => p.name === n)).filter(Boolean) : all.filter((p) => p.kind === w.kind && !/-grand$/.test(p.name)), seed + i * 7) })).filter((w) => w.list.length);
  for (const w of options) if (!sites(w.list[0]).length) out.leftOut.push({ card: w.card, kind: w.kind ?? w.names?.[0], asked: !!w.asked, why: 'the ' + shape + ' has no ground there' });
  options.sort((a, b) => (b.asked ? 1 : 0) - (a.asked ? 1 : 0) || sites(a.list[0]).length - sites(b.list[0]).length || a.i - b.i);
  for (const w of options.filter((q) => sites(q.list[0]).length)) {
    let why = 'no room beside what is there', ok = false;
    // the usual size first, then the smaller ones
    const list = [...w.list.filter((p) => !/-small$/.test(p.name)).slice(0, 4), ...w.list.filter((p) => /-small$/.test(p.name))];
    // a thing out of a drawing: every size of it is tried on its own spot before any other spot is
    for (const there of w.site ? [true, false] : [false]) { if (ok) break; for (const p of list) { for (const site of shuffle(sites(p), seed + w.i).sort((a, b) => (b === w.site) - (a === w.site) || own(b) - own(a))) {
      if (there && site !== w.site) continue;
      if (w.avoid?.includes(site) && (!w.asked || sites(p).length > w.avoid.length)) continue;
      if (!own(site) && !w.asked && out.placed.length >= (SHAPES[shape].today ? 3 : 4)) continue;
      try { const from = own(site) ? d : spur(d, footprint({ ...p, site })), next = addLandmark(setShape(from, shape, [...boxesOf(d), footprint({ ...p, site })]), { ...p, site, ...(w.arrange && { arrange: w.arrange }) }), box = next.landmarks.at(-1).box;
        const site0 = (d.terrain.clear_sites ?? []).find((s) => s.c && -Math.abs(s.c[0]) + (s.r ?? 14) > box[0] && -Math.abs(s.c[0]) - (s.r ?? 14) < box[1] && s.c[1] + (s.r ?? 14) > box[2] && s.c[1] - (s.r ?? 14) < box[3]);
        if (site0) throw new Error('an outpost stands there');
        // the hill a place brings must not stand on the back road, or nobody reaches the infantry tunnel (27 Dec: "mountain base" on the lake valley)
        if ((SHAPES[shape].plot && p.kind !== 'waterfall lake') || (p.kind === 'mountain base' && SHAPES[shape].back)) { const S = SHAPES[shape].back, hills = next.terrain.network.cliffs ?? []; const on = (x, y) => hills.some((h) => inside(h.outline, x, y)); for (let i = 0; i + 1 < S.length; i++) for (let k = 0; k <= 8; k++) if (on(S[i][0] + (S[i + 1][0] - S[i][0]) * k / 8, S[i][1] + (S[i + 1][1] - S[i][1]) * k / 8)) throw new Error('its hill would stand on the back road'); }
        // 28 Dec: the way cut to a city street ran through the hill of a twin tunnel, and the whole layout failed. Another spot is taken instead
        if ((KINDS[p.kind].numbers?.mountain || p.kind === 'cliff gallery') && layoutProblems(setShape(next, shape, boxesOf(next))).some((q) => /no hill over/.test(q))) throw new Error('a road of this shape cuts through its hill');
        if (landmarkProblems(next).length) continue; if (allowed && !allowed(next)) throw new Error('it would reach over the middle line'); d = next; out.placed.push({ card: w.card, place: p.name, kind: p.kind, site, says: p.use }); ok = true; break; } catch (e) { why = e.message; }
    } if (ok) break; } }
    if (!ok) out.leftOut.push({ card: w.card, kind: w.kind ?? w.names?.[0], asked: !!w.asked, why });
  }
  return d;
}

const WIDE = 36, bayOf = (shape) => (SHAPES[shape].today ? 28 : WIDE);   // a clearing for an outpost: smaller on the narrow maps
function baysFor(d, shape, seed) {
  const BAY = bayOf(shape);
  const S = SHAPES[shape].strokes, N = d.terrain.network, boxes = boxesOf(d), caves = [...(N.tunnels.caves?.halls ?? []), ...(N.tunnels.caves?.mouths ?? [])], out = [];
  const Y = d.extent.y - 70; for (let x = -168; x <= -BAY - 2; x += 6) for (let y = -Y; y <= Y; y += 6) {
    const e = openness({ strokes: S, wobble: 0 }, x, y); if (e > 0 || e < -30) continue;
    const apart = (b, g) => x + BAY < b[0] - g || x - BAY > b[1] + g || y + BAY < b[2] - g || y - BAY > b[3] + g;
    if (!boxes.every((b) => apart(b, 0)) || !caves.every((h) => apart([h.min[0], h.max[0], h.min[1], h.max[1]], 2)) || !apart([-400, -188 + SLIDE, -96, 96], 0)) continue;
    if ((N.bays ?? []).some((b) => Math.hypot(b.path[0][0] - x, b.path[0][1] - y) < 70) || nearest(N.back, x, y) < BAY) continue;
    let to = null; for (const s of S) for (let i = 1; i < s.path.length; i++) for (let t = 0; t <= 1; t += 0.1) { const p = [0, 1].map((k) => s.path[i - 1][k] + (s.path[i][k] - s.path[i - 1][k]) * t), g = Math.hypot(p[0] - x, p[1] - y); if (!to || g < to.g) to = { g, p }; }
    out.push({ path: [[x, y], to.p.map((v) => +v.toFixed(1))], r: BAY });
  }
  return shuffle(out, seed).slice(0, 6);
}
function withBay(design, shape, bay) {
  const BAY = bayOf(shape);
  const d = structuredClone(design), N = d.terrain.network, [c] = bay.path, far = (p) => Math.hypot(-Math.abs(p[0]) - c[0], p[1] - c[1]) > BAY + 8;
  N.bays = [...(N.bays ?? []), { ...bay, path: [c, c] }, { path: bay.path, r: SHAPES[shape].today ? 10 : 14 }];
  N.rocks = (N.rocks ?? []).filter((k) => far(k.c)); N.lookouts = (N.lookouts ?? []).filter((k) => far(k.c));
  for (const list of ['models', 'props']) d[list] = (d[list] ?? []).filter((m) => !m.at || m.landmark || m.pocket || m.under !== undefined || far(m.at));
  d.spawners = (d.spawners ?? []).filter((s) => !s.at || far(s.at) || s.keep);
  return setShape(d, shape, boxesOf(d));
}

function addOutposts(design, ids, count, seed, out, ok = () => true) {
  let d = design;
  const shape = d.terrain.network.outline.shape;
  for (const id of shuffle(ids.filter((i) => !out.outposts.includes(i)), seed)) {
    if (out.outposts.length >= count) break;
    let why = 'no room for a side valley';
    // on open ground if there is room, else a side valley is cut for it beside one of the roads
    for (const bay of [null, ...baysFor(d, shape, seed)]) try {
      const level = false, at = bay ? withBay(d, shape, bay) : d;
      const { design: next } = applyPresets(at, at, [{ preset: id, side: 'west' }], level ? { level: true } : undefined);
      mirrorNew(at, next); if (bay) next.terrain.network.bays = at.terrain.network.bays; const shaped = setShape(next, shape, boxesOf(next)); if (!ok(shaped)) throw new Error('it would reach over the middle line'); d = shaped; out.outposts.push(id); why = null; break;
    } catch (e) { why = e.message.slice(0, 90); }
    if (why) out.leftOut.push({ card: 'outposts', kind: id, why });
  }
  return d;
}

// the supply plane climbs a metre in three either side of the airstrip; rock in its way means no vehicles for Nod
const underPlane = (d) => { let worst = -1e9; for (let y = -200; y <= 124; y += 4) for (const x of [300, 306, 312, 318, 324].map((v) => v - SLIDE)) worst = Math.max(worst, heightAt(d, x, y) - Math.max(6, 0.33 * Math.abs(y + 6) - 2)); return worst > 0 ? ['rock in the way of the supply plane'] : []; };
export function faultsOf(d, joined = false) {
  const move = moveCheck(d);
  // the map must make sense: every place is somewhere players can walk to from both bases
  const lost = (d.landmarks ?? []).filter((l) => !move.reach(l.box)).map((l) => 'nobody can reach the ' + l.title);
  return { move, faults: [...new Set([...underPlane(d), ...(joined ? [] : [...layoutProblems(d), ...landmarkProblems(d)]), ...checkPlacement(d).map((p) => p.kind + ' ' + p.what + ' at ' + p.at), ...move.problems, ...lost])] };
}

// what may stand in one half only: places in the open that keep clear of the middle line. Tunnels, caves, bridges and streets are for both sides
const OWN = ['cliff overlook', 'raised road', 'sunken road', 'rolling road', 'tiberium grove', 'spill site', 'pipeline', 'ruined post', 'roadblock', 'tiberium crater'];
const SUITS = { snow: ['cliff overlook', 'raised road', 'sunken road', 'ruined post', 'roadblock', 'rolling road'], desert: ['cliff overlook', 'raised road', 'sunken road', 'ruined post', 'roadblock', 'rolling road'], city: ['raised road', 'ruined post', 'roadblock', 'cliff overlook', 'sunken road'] };
const MID = 30;   // metres either side of the middle line that both halves share exactly

const inside = (ring, x, y) => { let c = false; for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) if ((ring[i][1] > y) !== (ring[j][1] > y) && x < (ring[j][0] - ring[i][0]) * (y - ring[i][1]) / (ring[j][1] - ring[i][1]) + ring[i][0]) c = !c; return c; };
export function compose(brief, seed, shape = brief.shape) {
  if (brief.drawn?.ground) SHAPES.drawn = structuredClone(brief.drawn.ground);   // the roads of a drawing (drawing.mjs)
  const out = { placed: [], leftOut: [], outposts: [], moved: [], cleared: [] };
  const harvest = brief.places.some((p) => p.kind === 'harvest crater');
  const { design: long } = vary(baseDesign(), seed, { theme: brief.look, time: brief.time, landmarks: 'none', pockets: 'tents', high: harvest && !['mounds', 'north ridge'].includes(brief.high) ? 'north ridge' : brief.high, ...(brief.tunnel && { tunnel: brief.tunnel }), ...(brief.store && { cave: brief.store }) });
  const design = slide(long, SLIDE);
  // the lake valley brings its own waterfalls and tunnels: 'waterfall' and 'tunnel' in the wish mean those, not a second set beside them
  if (brief.places.some((p) => p.asked && p.kind === 'waterfall lake')) brief = { ...brief, places: brief.places.filter((p) => !['water', 'tunnels'].includes(p.card)) };
  const kindOf = (p) => p.kind ?? presets().find((q) => q.name === p.names?.[0])?.kind, own = (p) => OWN.includes(kindOf(p));
  // a long high road over the middle fills a narrow map with open ground: only where it was asked for
  if (SHAPES[shape].today) brief = { ...brief, places: brief.places.filter((p) => p.asked || !['firing ledge', 'ridge road'].includes(kindOf(p))) };
  // ---- first what both sides share: caverns, tunnels, bridges, streets
  let d = setShape(design, shape);
  // 30 Dec: the harvester's road comes first and the map is built round it
  if (brief.harvesterGates) { const kept = reserveField(d, SHAPES[shape].strokes); out.harvesterFirst = kept.length ? kept[(seed % Math.min(3, kept.length))].y : null; if (kept.length) d = setShape(kept[seed % Math.min(3, kept.length)].design, shape, boxesOf(d)); }
  // 30 Dec: and so does the ground for the second pair of ring gates
  if (brief.teleporters === true && !brief.harvesterGates && !brief.tankGates && brief.look !== 'city') { const kept = reservePads(d, SHAPES[shape].strokes); if (kept) d = setShape(kept, shape, boxesOf(d)); }
  // 31 Dec: the ways into the three locked rooms too. They came last, and found no ground on any of today's maps
  if (brief.vaultsAsked && brief.look !== 'city') { const kept = reserveVaults(d, SHAPES[shape].strokes); if (kept) d = setShape(kept, shape, boxesOf(d)); }
  // every map gets a cavern big enough for furnished rooms (a lab, a command bunker, a barracks), and first: it needs the most room
  const cavern = (q) => fitOut(q, seed).report.rooms.length >= 3;
  // a cave that was asked for comes first: if rooms fit in it, no other cavern is needed
  if (brief.look === 'city') d = addPlaces(d, brief.places.filter((p) => p.asked && p.card === 'streets' && !own(p)), seed, out, shape);   // a city is its streets
  d = addPlaces(d, brief.places.filter((p) => p.asked && p.card === 'caves' && !own(p)), seed, out, shape);
  // 27 Dec: a crashed ship or a launch pad brings its own furnished rooms, so there what was asked for goes down before the cavern every other map must have
  const wished = () => { d = addPlaces(d, brief.places.filter((p) => p.asked && p.card !== 'caves' && !(brief.look === 'city' && p.card === 'streets') && !own(p)), seed, out, shape); };
  const ship = brief.places.some((p) => p.asked && /crashed ship|launch pad|waterfall lake|temple|radio dish|forge|castle|reactor|station/.test(p.kind ?? '')); if (ship) wished();
  // 29 Dec: "no caves" was read by the cards, and then this step gave the map a cave mine. The built mountain base is no cave; it gets more tries
  const noCave = ['cave', 'cavern', 'mine'].some((w) => refused(brief.wish ?? '', w));
  for (const kind of noCave ? ['mountain base'] : shuffle(['mountain base', 'open cave', 'tiberium cavern'], seed)) for (let go = 0; go < (noCave ? 6 : 2) && !cavern(d); go++) {
    const log = { placed: [], leftOut: [] }, next = addPlaces(d, [{ card: 'rooms', kind, avoid: brief.drawn?.avoid }], seed + 3 + go * 5, log, shape);
    if (cavern(next)) { d = next; out.placed.push(...log.placed); }
  }
  if (!ship) wished();
  // 26 Dec: a helper that fills in every card with something big opens the ground up again (the local AI's canyon maze came out at 61-62 %, limit 60).
  // The limit stays. Each half's own places add about 11 %, so what both share may open 47 %: the biggest places nobody asked for go, one at a time
  for (let extra = brief.places.filter((p) => !p.asked && !own(p)), before = d, had = [...out.placed], left = [...out.leftOut]; ;) {
    out.placed = [...had]; out.leftOut = [...left]; d = addPlaces(before, extra, seed, out, shape);
    if (!SHAPES[shape].today || routes(setShape(d, shape, boxesOf(d))).open <= 0.47) break;
    const size = (p) => { const b = d.landmarks.findLast((l) => l.kind === p.kind)?.box; return b ? (b[1] - b[0]) * (b[3] - b[2]) : 0; };
    const drop = out.placed.slice(had.length).sort((p, q) => size(q) - size(p))[0]; if (!drop) break;
    extra = extra.filter((p) => kindOf(p) !== drop.kind); left.push({ card: drop.card, kind: drop.kind, asked: false, why: 'the ground would be too open with it' });
  }
  // cave and tunnel fittings by theme, and the key-card bunkers
  if (d.vault_sites) d = releaseVaults(d);
  const dressed = dressMap(d, { theme: THEME_DRESS[brief.look] ? brief.look : 'default', seed, places: 0, landmarks: 0, vaults: brief.vaults });
  d = dressed.design; out.vaults = !!d.vaults; if (brief.vaults && !d.vaults) out.leftOut.push({ card: 'bunkers', kind: 'key-card bunkers', why: dressed.report.skipped.join('; ') });
  // 27 Dec: real tunnel fronts, a gate, a base yard and a ground of its own, the same for both teams
  { const made = realism(d, brief, seed); d = made.design; out.real = made.report; }
  // 27 Dec (the owner: "have them all join up"): tunnels that stand apart are linked by foot passages under the field
  { const made = joinUp(d); d = made.design; out.tunnels = { links: made.links, systems: made.systems }; }
  // ---- then each half its own way
  // 27 Dec: "green valley with a sunken court, a farmyard and a cave" failed on every shape at 64-68 % open (limit 60): the crossing is wide, and each half
  // still took a big place nobody asked for. Where the shared part is roomy already, each half takes a small one
  const small = (k) => (['ruined post', 'roadblock'].includes(k) ? 1 : 0), slim = SHAPES[shape].today, roomy = slim && routes(setShape(d, shape, boxesOf(d))).open > 0.47;
  const little = shuffle(['ruined post', 'roadblock'], seed).map((kind) => ({ card: 'own', kind })), all = [...(brief.drawn?.west ?? []), ...brief.places.filter(own)], wants = roomy ? [...all.filter((p) => p.asked || small(kindOf(p))), ...little] : all, west = half(d, { brief, seed, shape, design, wants, not: [], out, ...(slim && { most: Math.max(1, wants.filter((w) => w.asked).length) }) });
  const spare = shuffle((SUITS[brief.look] ?? SUITS.snow).filter((k) => !west.kinds.includes(k)), seed + 5).sort((a, b) => (roomy ? small(b) - small(a) : small(a) - small(b))).map((kind) => ({ card: 'own', kind }));
  // the east half: if its own place bends the road so much that one team has a shorter way, another place is tried in its stead
  let east, whole, best = null;
  for (let go = 0; go < Math.min(best && different(best.whole) < SAME ? 5 : 3, Math.max(1, spare.length)); go++) {
    const list = [...(brief.drawn?.east ?? []), ...spare.slice(go), ...spare.slice(0, go)], tryEast = half(d, { brief, seed: seed + go * 41, shape, design, wants: list, not: west.out.outposts, join: west.design, out: { ...out, placed: [], leftOut: [], outposts: [] }, most: Math.max(1, west.kinds.length) });
    const tryWhole = joinHalves(west.design, tryEast.design), bad = fairness(tryWhole).problems.length + tryEast.faults.length + (different(tryWhole) < SAME ? 1 : 0);
    if (!best || bad < best.bad) best = { bad, east: tryEast, whole: tryWhole }; if (!bad) break;
  }
  ({ east, whole } = best);
  { const lake = brief.places.find((p) => p.arrange); if (lake) turnEast(whole.terrain.network.east, lake.arrange); }
  whole.landmarksWanted = brief.places.length;
  { const N = whole.terrain.network; if (N.streets?.length) { const { list, gone } = clearHouses(N.streets, (x, y) => heightAt(whole, x, y)); if (gone) { N.streets = list; if (N.east) N.east.streets = structuredClone(list); west.out.housesLeftOut = gone; whole = structuredClone(whole); } } }
  { const made = clearLanes(whole); whole = made.design; west.out.clearedForTanks = made.gone.length; const neat = tidyBase(whole); whole = neat.design; west.out.tidied = neat.gone; }   // tanks get round every building, harvesters have their road
  whole = fillHollows(whole);   // the two halves together can close one off by the middle line
  // a group beside the road may bend one team's way: the one that does it goes, both teams keep the rest
  { let bad = fairness(whole).problems.length; const gone = [], tags = (w) => [...new Set([...w.models, ...(w.extra_models ?? [])].filter((m) => typeof m.scene === 'string').map((m) => (m.at[0] > 0 ? 'east|' : 'west|') + m.scene))], without = (w, t) => { const [side, name] = t.split('|'), keep = (m) => !(m.scene === name && (m.at[0] > 0) === (side === 'east')); return { ...w, models: w.models.filter(keep), extra_models: (w.extra_models ?? []).filter(keep) }; };
    if (bad) for (const t of tags(whole)) { const next = without(whole, t), n = fairness(next).problems.length; if (n < bad) { whole = next; bad = n; gone.push(t); if (!bad) break; } }
    if (gone.length) west.out.unfairGone = gone; }
  { const left = stillThere(whole, west.out.field?.scenes ?? []); whole = left.design; if (west.out.field) { west.out.field = { ...west.out.field, scenes: left.scenes, askedNot: [...(west.out.field.askedNot ?? []), ...left.lost.filter((n) => [...wishedStructures(brief.wish), ...namedScenes(brief.wish)].includes(n))] }; west.out.scenesLost = left.lost; for (const n of left.lost) delete west.out.field.where?.[n]; } }
  // 30 Dec, the owner: "turrets behind a hill so can't fire right": every gun sees a way into its base, or it moves
  { const got = clearSight(whole); whole = got.design; west.out.guns = got.report; }
  // the harvesters' gates first of all: they need the most ground, and the field of each team moves out to the far gate
  if (brief.harvesterGates) { whole = giveBack(whole); const asked = brief.harvesterGates.to || brief.harvesterGates.from ? brief.harvesterGates : null; let got = placeHarvesterGates(whole, asked ?? {}); const not = asked && !got.report.made ? got.report.why : null; if (not) got = placeHarvesterGates(whole); if (got.report.made) whole = got.design; west.out.harvesterGates = got.report; if (not || !got.report.made) west.out.leftOut.push({ card: 'harvester gates', kind: not ? 'a harvester gate to ' + (asked.to ?? asked.from) : 'harvester gates', asked: true, why: got.report.made ? not + '. The harvester gates stand in the best other places instead' : got.report.why }); }
  // gates for tanks before the plants: they cut their own ground, and nothing may grow on it
  if (brief.tankGates) { const asked = brief.tankGates.from ? brief.tankGates : null; let got = asked ? placeTankGates(whole, asked) : addTankGates(whole); const not = asked && !got.report.made ? got.report.why : null; if (not) got = addTankGates(whole); if (got.report.made) whole = got.design; west.out.tankGates = got.report; if (not || !got.report.made) west.out.leftOut.push({ card: 'tank gates', kind: not ? 'tank gates from ' + asked.from + ' to ' + asked.to : 'tank gates', asked: true, why: got.report.made ? not + '. The tank gates stand in the usual places instead' : got.report.why }); }
  { whole = noFirs(onItsGround(whole).design, brief.look); const grown = growRound(whole, brief.look); whole = grown.design; west.out.planted = grown.report; if (west.out.tankGates?.made || west.out.harvesterGates?.made) clearStrips(whole); } teamLook(whole);   // bushes and ferns behind huts, walls and boulders
  // teleporters last: they take the ground that is still free. A layout without room for them says so, and one with room is chosen before it
  if (brief.teleporters) { let got = brief.teleporters.from ? placeTeleporter(whole, brief.teleporters) : addTeleporters(whole); const not = brief.teleporters.from && !got.report.made ? got.report.why : null; if (not) { got = addTeleporters(whole); got.report.notWhereAsked = not; } whole = got.design; west.out.teleporters = got.report; if (not || !got.report.made) west.out.leftOut.push({ card: 'teleporters', kind: not ? 'gates from ' + brief.teleporters.from + ' to ' + brief.teleporters.to : 'teleporters', asked: true, why: got.report.made ? not + '. The gates stand in the usual places instead' : got.report.why }); }
  if (whole.vaults) { try { whole.vaults.cards = cardSpots(whole, seed, Object.fromEntries(whole.vaults.list.map((q) => [q.colour, q.at]))); } catch (e) { west.out.leftOut.push({ card: 'bunkers', kind: 'key cards', asked: true, why: e.message }); } }   // the cards last: nothing may stand on their spots
  if (brief.skyStrikes) { const got = addStrikes(whole, brief.skyStrikes, brief.strikeWave); whole = got.design; west.out.skyStrikes = got.report; for (const l of got.report.left ?? (got.report.made ? [] : [{ says: 'strikes from the sky', why: got.report.why }])) west.out.leftOut.push({ card: l.says, kind: l.says, asked: true, why: l.why }); }
  if (brief.rocketRain) { const got = addRain(whole, brief.rocketRain, brief.strikeWave); whole = got.design; west.out.rocketRain = got.report; if (!got.report.made) west.out.leftOut.push({ card: 'rocket bombardment', kind: 'rocket bombardment', asked: true, why: got.report.why }); }
  if (brief.ionStorm) { const got = addStorm(whole, brief.ionStorm, brief.strikeWave); whole = got.design; west.out.ionStorm = got.report; if (!got.report.made) west.out.leftOut.push({ card: 'ion storm', kind: 'ion storm', asked: true, why: got.report.why }); }
  // 30 Dec, the owner: "this also blocks tunnel entrances so we need space to move around it": last of all, whatever stands in the doorway of a joining tunnel goes
  { const made = clearDoorways(whole); whole = made.design; west.out.doorways = made.gone; }
  if (HOURS[whole.look?.time] < 1) whole.hour_light = HOURS[whole.look.time];   // loose objects are as dark as the ground they stand on
  // each half was looked at as a whole map of its own; the two together once more, and against each other
  const { faults, move } = faultsOf(whole, true); faults.push(...west.faults, ...east.faults.map((f) => 'east half: ' + f), ...seamFaults(west.design, east.design), ...fairness(whole, move).problems);
  if (!east.kinds.length && !east.out.outposts.length) faults.push('the east half has no place of its own');
  { const share = different(whole); if (share < SAME) faults.push('the two halves are nearly the same: only ' + Math.round(100 * share) + ' % of the ground differs'); }
  const ways = routes(whole); faults.push(...ways.problems);
  faults.push(...yardLanes(whole).problems);
  faults.push(...baseSense(whole));
  // driven once more now that everything stands: what came after the gates may be in the way of the harvesters
  if (west.out.harvesterGates?.made) faults.push(...driveHarvesters(whole, planned(whole)).bad.slice(0, 3));
  faults.push(...gunsInside(whole));
  if (whole.terrain?.network?.outline) for (const t of sightOf(whole)) if (!t.watches.length) faults.push('the gun at ' + t.at + ' sees no way into its base');
  const drive = SHAPES[shape].today ? tankWays(whole) : null; if (drive) faults.push(...drive.problems);
  if ((whole.pickups?.length ?? 0) < 3) faults.push('fewer than three places a side for weapons to pick up');
  const scored = interest(whole, move.lanes), { placed, leftOut, outposts } = west.out;
  return { design: whole, faults: [...new Set(faults)], report: { seed, shape, shapeSays: SHAPES[shape].says, ...west.out, placed: [...placed, ...east.out.placed.map((p) => ({ ...p, half: 'east' }))], outposts: [...outposts, ...east.out.outposts], leftOut: leftOut.filter((l, i, all) => !outposts.includes(l.kind) && all.findIndex((q) => q.kind === l.kind) === i), halves: { west: [...west.kinds, ...outposts], east: [...east.kinds, ...east.out.outposts] }, fair: fairness(whole, move).says, routes: { open: ways.open, intoBase: ways.ways.GDI.length, tunnels: ways.tunnels }, lanes: move.lanes, interest: scored.score, parts: scored.parts, relief: scored.relief, tightForTanks: move.tankJams.length } };
}

// 27 Dec: stepped mountain tops can hold a hollow: one that can be climbed into and not left is filled to its rim. Only high up, never on ground people play on
export function fillHollows(design) {
  let d = design;
  for (let turn = 0; turn < 4; turn++) {
    const deep = moveCheck(d).traps.filter((t) => heightAt(d, ...t.at) > 9); if (!deep.length) break;
    const more = deep.map(({ at: [x, y], m2 }) => { const r = Math.sqrt(m2 / Math.PI) + 3, rim = Array.from({ length: 16 }, (_, k) => heightAt(d, x + r * Math.cos(k * Math.PI / 8), y + r * Math.sin(k * Math.PI / 8))).sort((a, b) => a - b); return [-Math.abs(x), y, +r.toFixed(1), rim[8]]; });
    d = { ...d, terrain: { ...d.terrain, network: { ...d.terrain.network, fill: [...(d.terrain.network.fill ?? []), ...more], ...(d.terrain.network.east && { east: { ...d.terrain.network.east, fill: [...(d.terrain.network.east.fill ?? []), ...more] } }) } } };
  }
  return d;
}

function half(shared, { brief, seed, shape, design, wants, not, join, out, most = 9 }) {
  let d = shared; if (join) { d = structuredClone(shared); }
  const before = out.placed.length, mine = seed + (join ? 500 : 0);
  // nothing of one half may reach the strip both share
  const clear = (q) => (q.landmarks ?? []).slice((shared.landmarks ?? []).length).every((l) => l.box[1] < -MID - 4) && (q.terrain.network.bays ?? []).slice((shared.terrain.network.bays ?? []).length).every((b) => b.path.every((p) => p[0] < -MID - b.r - 4)) && (q.terrain.clear_sites ?? []).slice((shared.terrain.clear_sites ?? []).length).every((s) => !s.c || Math.abs(s.c[0]) - (s.r ?? 14) > MID + 4);
  for (const w of wants) { if (out.placed.length - before >= most) break; const log = { placed: [], leftOut: [] }, next = addPlaces(d, [w], mine, log, shape, clear); if (log.placed.length) { d = next; out.placed.push(...log.placed); } else if (!join) out.leftOut.push(...(log.leftOut.length ? log.leftOut : [{ card: w.card, kind: w.kind, asked: !!w.asked, why: 'it would reach over the middle line' }])); }
  const posts = brief.outposts.filter((id) => !not.includes(id));
  for (const id of shuffle(posts, mine)) { if (out.outposts.length >= (SHAPES[shape].today ? 1 : brief.outpostCount ?? 2)) break; const log = { outposts: [], leftOut: [] }, next = addOutposts(d, [id], 1, mine, log, clear); if (log.outposts.length) { d = next; out.outposts.push(id); } else if (!join) out.leftOut.push(...log.leftOut); }
  d = setShape(d, shape, boxesOf(d));
  d = layRoads(d);
  lineSystems(d, brief);   // a system that only this half has gets the walls the wish asked for as well
  const fitted = fitOut(d, seed, brief.look, brief.wish); d = fitted.design; out.fitted = fitted.report;
  d = moveGunsInto(d, out);
  // 28 Dec: the kind of mountain is chosen before anything stands on it. Chosen after, a desert hill foot grew steeper under scenes that already stood
  d.terrain.network.mountains = FIT.looks[brief.look].mountains === 'mesa' && SHAPES[shape].crags ? 'crag' : FIT.looks[brief.look].mountains;
  const scenes = dressScenes(d, mine, brief.look, brief.wish, brief.never?.scenes); d = scenes.design;   // before the ground is rolled, so it stays level under them
  if (join) d.terrain.network.join = { ...join.terrain.network, join: undefined };   // the ground by the middle line is the west half's
  // 28 Dec: Qwen4 chose "level ground" for a city, and all its layouts came out as two copies of one half. Streets are laid the same on both sides, so there the
  // ground between them always rolls a little (6 m: 16 % of it differs; 4 m gave 11 %, the limit is 10)
  d = rollGround(d, brief.swell || (brief.look === 'city' ? 6 : 0), mine, design, brief.look);
  d = blendGround(d, brief.look);
  if (brief.look === 'snow') { d.terrain.network.rock_max = 0.95; d.terrain.network.snow_light = 1; }
  const field = dressField(d, mine, brief.look); d = field.design; out.field = { ...field.report, scenes: scenes.report.scenes, where: scenes.report.where, no: scenes.report.no, askedNot: scenes.report.askedNot };
  const suited = suit(d, brief.look); d = clearLoose(suited.design);
  const freed = freeGaps(d); d = clearLoose(freed.design); out.cleared = freed.gone; out.closed = freed.closed.length;
  // the same thing twice in the same spot flickers in the game, and the builder keeps only one
  { const had = new Set(); d.models = (d.models ?? []).filter((m) => { if (!m.at) return true; const k = m.model.toLowerCase() + m.at.map((v) => Math.round(v * 20)).join() + ',' + Math.round((m.z ?? 0) * 20); if (had.has(k)) return false; had.add(k); return true; }); }
  // the builder moves barriers, tanks and fires to clearer spots after everything has been checked. A tank is part of its scene and stays;
  // the barriers are moved here instead, so that design and finished map agree
  for (const m of d.models ?? []) m.own_spot = true;
  placeDefences(d);
  d = fillHollows(d);   // last, when the ground and everything on it is final: stepped mountain tops can hold a crack nobody gets out of
  const sat = settle(d); d = sat.design; { const e = addEffects(d); d = e.design; out.effects = e.added; } out.versions = dressFor(d, brief.look, isHot); d.sounds = soundsFor({ ...d, theme: brief.look }); out.sounds = d.sounds.length; out.suited = suited.swapped; out.settled = sat.report;
  const faults = faultsOf(d).faults; faults.push(...effectFaults(d), ...soundFaults(d), ...wayFaults(d), ...senseFaults(d, brief.look, brief.wish)); if (sat.tips.length) faults.push(sat.tips.length + ' pointed tips in the ground, first at ' + sat.tips[0].slice(0, 2).join(','));
  return { design: d, faults, out, kinds: out.placed.slice(before).map((p) => p.kind) };
}

// the west half of one layout and the east half of the other
export function joinHalves(a, b) {
  const d = structuredClone(a), e = structuredClone(b), N = d.terrain.network;
  for (const list of ['models', 'props', 'extra_models']) d[list] = [...(d[list] ?? []).filter((m) => !m.at || m.at[0] <= 0), ...(e[list] ?? []).filter((m) => m.at && m.at[0] > 0)];
  const s = (q) => q.c?.[0] ?? -1; d.terrain.clear_sites = [...(d.terrain.clear_sites ?? []).filter((q) => s(q) <= 0), ...(e.terrain.clear_sites ?? []).filter((q) => s(q) > 0)];
  const guns = (q, side) => (q.spawners ?? []).filter((g) => g.at[0] && g.mirror !== false).map((g) => ({ ...g, at: [side * Math.abs(g.at[0]), g.at[1]], mirror: false, ...(g.points && { points: g.points.map((p) => [side * Math.abs(p[0]), p[1]]) }) }));
  d.spawners = [...(d.spawners ?? []).filter((g) => !g.at[0] || g.mirror === false), ...guns(d, -1), ...guns(e, 1)];
  const n = Math.min(d.pickups?.length ?? 0, e.pickups?.length ?? 0); d.pickups = (d.pickups ?? []).slice(0, n); d.pickups_east = (e.pickups ?? []).slice(0, n).map((p) => [-p[0], p[1]]);
  const key = (l) => l.title + l.box; const had = new Set((a.landmarks ?? []).map(key));
  d.landmarks = [...(d.landmarks ?? []), ...(e.landmarks ?? []).filter((l) => !had.has(key(l))).map((l) => ({ ...l, half: 'east', box: [-l.box[1], -l.box[0], l.box[2], l.box[3]] }))];
  delete e.terrain.network.join; N.east = e.terrain.network; N.outline.east = structuredClone(e.terrain.network.outline);
  return d;
}
function seamFaults(a, b) { let worst = 0, at = 0; for (let y = -a.extent.y + 2; y < a.extent.y; y += 2) for (const x of [0, -4, -8]) { const g = Math.abs(heightAt(a, x, y) - heightAt(b, x, y)); if (g > worst) { worst = g; at = y; } } return worst > 0.02 ? ['the halves do not meet at the middle line, y ' + at + ' (' + worst.toFixed(2) + ' m)'] : []; }

// share of the ground players use (40 to 160 m from the middle) that is not the same left and right. The mountains round it always differ a
// little, so a spot only counts when somebody can stand there on at least one side
export function different(d) {
  let n = 0, all = 0; const low = (x, y, h) => h < 7 && Math.hypot(heightAt(d, x + 2, y) - heightAt(d, x - 2, y), heightAt(d, x, y + 2) - heightAt(d, x, y - 2)) / 4 < 0.8;
  for (let x = 40; x <= 160; x += 8) for (let y = -d.extent.y + 40; y <= d.extent.y - 40; y += 8) { const a = heightAt(d, x, y), b = heightAt(d, -x, y); if (!low(x, y, a) && !low(-x, y, b)) continue; all++; if (Math.abs(a - b) > 0.8) n++; }
  return n / Math.max(1, all);
}
// 28 Dec: looked at while the layout is made. A railway map was built for ten minutes and only then found to have two halves nearly the same
export const SAME = 0.1;   // less than a tenth of the ground differs: they are copies

// different halves must still be a fair fight: the same way to the middle on foot and in a tank, and about as much high ground
export function fairness(d, move = moveCheck(d)) {
  const problems = [], says = {};
  for (const [name, list] of Object.entries(move.toMiddle)) { const [w, e] = list; says[name] = [Math.round(w), Math.round(e)]; if (![w, e].every(Number.isFinite)) problems.push('not fair: ' + name + ' there is no way to the middle for ' + [!Number.isFinite(w) && 'GDI', !Number.isFinite(e) && 'Nod'].filter(Boolean).join(' and '));   // 28 Dec: Infinity is within 6 % of Infinity, so a team with no way at all passed
    else if (!(Math.abs(w - e) <= Math.max(8, 0.06 * Math.max(w, e)))) problems.push('not fair: ' + name + ' to the middle is ' + Math.round(w) + ' m for GDI and ' + Math.round(e) + ' m for Nod'); }
  const [w, e] = move.high; says.high = [w, e]; if (Math.abs(w - e) > 12) problems.push('not fair: ' + w + ' % of the west is high ground and ' + e + ' % of the east');
  return { problems, says };
}
const moveGunsInto = (d, out) => { const r = moveGuns(d); out.moved = r.moved; return r.design; };

export { SITES };
