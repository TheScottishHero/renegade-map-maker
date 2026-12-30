// 27 Dec 2026: real tunnel fronts, gates and base yards (map-studio/realism.mjs, presets/real-life.json)
import test from 'node:test';
import assert from 'node:assert/strict';
import { REAL, kindsFor, twin, baseItems, yardOf } from '../map-studio/realism.mjs';
import { REAL_PIECES, putReal, realBlocks, realBox, realSize, frontName } from './real-pieces.mjs';
import { STYLES } from './cave-dress.mjs';
import { GROUNDS, THEMES } from './themes.mjs';
import { textureColour } from './colour-of.mjs';
import { basePiece } from './base-pieces.mjs';
import { brightest, glassMesh } from './tint-names.mjs';
import { listStaticObjects } from './list-static-objects.mjs';
import { wholeProblems } from './whole-check.mjs';
import { roomOnRoad, roadsOf, clearLanes, yardLanes, ROOM } from './yard-lanes.mjs';
import { loadDesignFile } from './check-object-placement.mjs';
import { isFreeProp } from './audit-level-statics.mjs';
import { SCENES } from '../map-studio/field-dress.mjs';
import { clearHouses } from './city-street.mjs';
import { TUNNEL } from '../map-studio/fit-out.mjs';
import { realFooting } from './mission-footing.mjs';
import { solids, gap, LIMITS } from './move-check.mjs';
import { brief } from '../map-studio/expand.mjs';

test('every choice in real-life.json can be built', () => {
  for (const [name, e] of Object.entries(REAL.entrances)) { for (const w of [12, 8, 4]) assert.ok(REAL_PIECES[frontName(name, w)], name + ' ' + w); for (const l of [e.lining, e.rush]) assert.ok(STYLES[l] && TUNNEL[l], l); }
  for (const G of [REAL.gates, REAL.bases]) for (const [name, g] of Object.entries(G)) for (const [model] of g.items) assert.ok(REAL_PIECES[model], name + ' ' + model);
  for (const [look, L] of Object.entries(REAL.looks)) { for (const k of ['entrances', 'gates', 'bases']) for (const n of L[k]) assert.ok(REAL[k][n], look + ' ' + n); for (const g of L.grounds) assert.ok(g === null || GROUNDS[look][g], look + ' ' + g); }
});
test('a built piece has a name the level file can hold', () => { for (const n of Object.keys(REAL_PIECES)) assert.ok(n.length <= 15, n); });
test('the wish chooses, and otherwise the seed varies it', () => {
  const k = kindsFor(brief('a snow map with a mine entrance, a gantry and an airbase', {}), 3); assert.deepEqual([k.entrance, k.gate, k.base], ['timber', 'gantry', 'airbase']);
  for (const card of ['entrance', 'gate', 'base']) assert.ok(new Set([1, 2, 3, 4, 5, 6].map((s) => kindsFor(brief('a snow map', {}), s)[card])).size > 1, card);
});
test('both teams get the same piece on the other side', () => {
  for (const yaw of [0, 1, 2, 3]) { const a = putReal('rl-hut', -100, 20, yaw, 0), b = twin('rl-hut', -100, 20, yaw, 0); assert.ok(Math.abs(a.at[1] - b.at[1]) < 1.5 && Math.abs(a.at[0] + b.at[0]) < 1.5, 'yaw ' + yaw); }
});
test('tanks fit through a tank tunnel front and soldiers through the small one', () => {
  for (const name of Object.keys(REAL.entrances)) for (const [w, need] of [[12, LIMITS.tank * 2], [8, LIMITS.tank], [4, LIMITS.soldier * 2]]) {
    const b = realBlocks(putReal(frontName(name, w), 0, 0, 0, 0)), left = Math.max(...b.filter((q) => q[0][0] < 0).map((q) => Math.max(...q.map((p) => p[0])))), right = Math.min(...b.filter((q) => q[0][0] >= 0).map((q) => Math.min(...q.map((p) => p[0]))));
    assert.ok(right - left >= need, name + ' ' + w + ': ' + (right - left).toFixed(1) + ' m');
  }
});
const flat = (h = () => 0) => ({ extent: { x: 100, y: 100 }, terrain: { cell: 4, floor_z: 0, wall_h: 0, bumps: 0, wobble: 0, open: [{ circle: { c: [0, 0], r: 400 } }], mounds: h() ? [{ c: [0, 0], r: 60, h: h(), top: 40 }] : [] }, models: [], props: [] });
test('a piece that hangs or is buried is found', () => {
  assert.deepEqual(realFooting(flat(), putReal('rl-nissen', 0, 0, 0, 0)), []);
  assert.match(realFooting(flat(), putReal('rl-nissen', 0, 0, 0, 1.5)).join(), /hangs/);
  assert.match(realFooting(flat(), putReal('rl-nissen', 0, 0, 0, -1.5)).join(), /into the ground/);
  assert.match(realFooting(flat(), putReal('rl-conc-12', 0, 0, 0, 2)).join(), /step at its opening/);
});
test('built pieces count as solid', () => {
  const d = { ...flat(), extra_models: [putReal('rl-block', 0, 0, 0, 0), putReal('rl-block', 0, 1.8, 0, 0)] }, s = solids(d);
  assert.ok(s.length >= 2); const g = Math.min(...s.filter((q) => q.m === d.extra_models[0]).flatMap((a) => s.filter((q) => q.m === d.extra_models[1]).map((b) => gap(a, b)))); assert.ok(g > 0 && g < 1.8, String(g));
  assert.ok(realBox(d.extra_models[0])[0] < realBox(d.extra_models[0])[1] && realSize('rl-block').blocks.length);
});
test('no ground, wall or floor is painted with a glow or a missing picture', () => {   // the city's tunnels had a red lens flare for a floor
  const all = [...Object.values(THEMES).flatMap((t) => Object.entries(t.tex)), ...Object.values(GROUNDS).flatMap((g) => Object.values(g).flatMap(Object.entries)), ...Object.values(STYLES).flatMap((s) => [['floor', s.floor], ['wall', s.lining?.wall], ['roof', s.lining?.roof]])].filter(([, t]) => typeof t === 'string');
  for (const [use, tex] of all) { const c = textureColour(tex); assert.ok(c, use + ' ' + tex + ' is not in the game'); assert.ok(Math.max(...c) > 25 && Math.max(...c) - Math.min(...c) < 150 && Math.min(...c) > 0, use + ' ' + tex + ' ' + c); }
});
test('a house inside a hill is left out on both sides, one you walk into stays', () => {
  const s = [{ c: [-100, 0], length: 60, walkIn: 1 }], hill = (x, y) => (x > 118 && x < 130 && y > 0 ? 9 : 0), r = clearHouses(s, hill);
  assert.equal(r.gone, 1); assert.equal(r.list[0].blocks.length, 3); assert.equal(r.list[0].walkIn, 0); assert.equal(clearHouses(s, () => 0).gone, 0);
});
test('a lamp post is one lit glass and the rest can go dark', () => {
  const b = basePiece('rl-lamp', 'rl-lamp'), buf = Buffer.from(b.data ?? b); let glass = 0, other = 0;
  for (let p = 0; p + 8 <= buf.length;) { const size = buf.readUInt32LE(p + 4) & 0x7fffffff; if (buf.readUInt32LE(p) === 0) glassMesh(buf, p + 8, p + 8 + size) ? glass++ : other++; p += 8 + size; }
  assert.ok(glass >= 1 && other >= 1, glass + ' glass, ' + other + ' other'); assert.ok(brightest(buf) > 0);
});
test('30 Dec: the blue of a ring gate keeps its own light at night, the ring itself goes dark', () => {
  for (const name of ['rl-telepad', 'rl-tankgate']) { const b = basePiece(name, name), buf = Buffer.from(b.data ?? b); let blue = 0, dark = 0;
    for (let p = 0; p + 8 <= buf.length;) { const size = buf.readUInt32LE(p + 4) & 0x7fffffff, has = buf.toString('latin1', p, p + 8 + size).toLowerCase(); if (has.includes('bluetibeffect')) { assert.ok(glassMesh(buf, p + 8, p + 8 + size), name + ': the blue would go dark'); blue++; } else if (!glassMesh(buf, p + 8, p + 8 + size)) dark++; p += 8 + size; }
    assert.ok(blue >= 1 && dark >= 1, name); }
});
test('a thing named in the wish comes to the base, once', () => {
  assert.equal(baseItems('depot', 'a desert with an oil well and pumpjacks').filter(([m]) => m === 'rl-pumpjack').length, 1);
  assert.equal(baseItems('airbase', 'snow with a helipad').filter(([m]) => m === 'rl-helipad').length, 1); assert.equal(baseItems('depot', 'snow').length, REAL.bases.depot.items.filter(([m]) => m !== 'rl-hazard').length, 'a hazard board is loose stuff');
  for (const [, model] of REAL.wished) assert.ok(REAL_PIECES[model], model);
});
test('the list of objects reads the names of the game\'s own interiors and doors (# and ^)', () => {
  const name = 'MGWEP_INT_N02.MGWEP#000', b = Buffer.alloc(120); b[4] = name.length; b.write(name, 5, 'latin1'); [1, 0, 0, 5, 0, 1, 0, 6, 0, 0, 1, 7].forEach((v, i) => b.writeFloatLE(v, 5 + name.length + 3 + i * 4));
  assert.equal(listStaticObjects(b)[0]?.model, 'MGWEP_INT_N02');
});
test('the War Factory shutter is a part of its building, not a loose object', () => { assert.equal(isFreeProp({ model: 'WEP#SHUNT' }), false); assert.equal(isFreeProp({ model: 'DSP_CONE' }), true); });
test('a building without its inside, or with a door off its wall, is told', () => {
  const wall = [[[-2, 0, 0], [2, 0, 0], [2, 0, 3]], [[-2, 0, 0], [2, 0, 3], [-2, 0, 3]]], door = (y) => ({ model: 'MPGDR_0', at: [0, y, 0], sides: [[-1, y, 1], [1, y, 1]] });
  const base = { pads: { GDI_War_Factory: [0, 0] }, stock: ['MGWEP_INT_N02.A', 'WEP#SHUNT'], shells: ['MGWEP^000'], walls: wall };
  assert.deepEqual(wholeProblems({ ...base, present: base.stock, doors: [door(0), door(0.1)] }), []);
  assert.match(wholeProblems({ ...base, present: ['WEP#SHUNT'], doors: [door(0), door(0)] }).join(), /parts missing: MGWEP_INT/); assert.match(wholeProblems({ ...base, present: base.stock, doors: [door(0), door(1.2)] }).join(), /1.20 m off its wall/); assert.match(wholeProblems({ ...base, present: base.stock, doors: [door(0)] }).join(), /1 of 2 doors/);
});
test('every scene and every base uses pieces that exist', () => { for (const b of Object.values(REAL.bases)) for (const [m] of b.items) assert.ok(REAL_PIECES[m], m); for (const s of Object.values(SCENES)) for (const [m] of s.items) if (/^rl-/.test(m)) assert.ok(REAL_PIECES[m], m); });
test('between two built pieces of a scene a soldier fits, or there is no gap at all', () => {
  for (const [name, { items }] of Object.entries(SCENES)) { const b = items.filter(([m]) => /^rl-/.test(m)).map(([m, x, y, deg]) => [m, realBox(putReal(m, x, y, deg / 90))]);
    b.forEach(([m, p], i) => b.slice(i + 1).forEach(([n, q]) => { const dx = Math.max(p[0] - q[1], q[0] - p[1]), dy = Math.max(p[2] - q[3], q[2] - p[3]), g = Math.max(dx, dy); assert.ok(g <= 0.15 || g >= 1.2, name + ': ' + g.toFixed(2) + ' m between ' + m + ' and ' + n); })); }
});
test('room beside a road is measured to the nearest side, and is nothing across it', () => {
  const box = (x) => [[x, -1], [x, 1], [x + 2, -1], [x + 2, 1]]; assert.equal(roomOnRoad(box(5), [[0, -20], [0, 20]]), 5); assert.equal(roomOnRoad(box(-1), [[0, -20], [0, 20]]), 0);
});
test('what shuts a tank out of a base or narrows the harvester road is told, and taken away on both sides alike', () => {
  const d = clearLanes(loadDesignFile('drywells')).design; assert.deepEqual(yardLanes(d).problems, []);
  const [a, b] = roadsOf(d).find((r) => /^GDI_Refinery/.test(r.label)).line.slice(-4), at = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], bad = structuredClone(d); bad.extra_models.push({ ...putReal('rl-container', at[0], at[1]) }, { ...putReal('rl-container', -at[0], at[1]) });
  assert.match(yardLanes(bad).problems.join(), /rl-container.* beside the road GDI_Refinery/); const again = clearLanes(bad); assert.deepEqual(yardLanes(again.design).problems, []); assert.equal(again.design.extra_models.filter((m) => m.model === 'rl-container').length, d.extra_models.filter((m) => m.model === 'rl-container').length); assert.ok(ROOM >= 4);
});

test('nothing stands in a base without a building it serves, and no loose stuff at all', async () => {
  const { baseSense, REACH } = await import('../map-studio/realism.mjs'), { YARD } = await import('../map-studio/fit-out.mjs');
  const pad = { key: 'GDI_Barracks', min: [-220, 40], max: [-200, 60] }, d = (m) => ({ terrain: { flat: [pad] }, models: [], extra_models: [{ model: 'rl-genset', yaw: 0, z: 0, real: true, ...m }] });
  assert.deepEqual(baseSense(d({ at: [-196, 50], serves: 'Barracks' })), []);
  assert.equal(baseSense(d({ at: [-200 + REACH + 9, 50], serves: 'Barracks' })).length, 1, 'too far from its building');
  assert.ok(baseSense(d({ model: 'rl-drumrack', at: [-196, 50], serves: 'Barracks' })).some((f) => /loose stuff/.test(f)));
  assert.ok(baseSense({ terrain: { flat: [pad] }, models: [{ model: 'dsp_mrcrate', at: [-196, 50], serves: 'Barracks' }], extra_models: [] }).some((f) => /loose stuff/.test(f)));
  assert.equal(Object.keys(YARD).length, 0);
});

test('a base is plain unless a style was asked for: only lights in the yard, and what the wish names', () => {
  for (const kind of Object.keys(REAL.bases)) for (const [m] of yardOf(kind, { wish: 'a green valley' })) assert.match(m, /lamp|flood/);
  assert.ok(yardOf('airbase', { wish: 'snow with a helipad' }).some(([m]) => m === 'rl-helipad'));
  assert.ok(yardOf('salvage', { wish: 'a repair yard', cards: { base: { pick: 'salvage', from: 'wish' } } }).length > 5);
  assert.ok(yardOf('salvage', { wish: 'x', cards: { base: { pick: 'salvage', from: 'theme' } } }).every(([m]) => /lamp|flood/.test(m)));
});
