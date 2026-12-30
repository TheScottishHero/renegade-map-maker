// dress-bugs.test.mjs (28 Dec 2026): five faults found by looking again at finished work. Each test fails on the code as it was
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { SCENES, dressField, eastOf, mirrorDeg, passOver, waysDown, reaches } from './field-dress.mjs';
import { ALL, layout, set, boxAt } from './structures.mjs';
import { isReal, realSize } from '../renegade-builder/real-pieces.mjs';
import { clearEye, views } from './pictures.mjs';
import { TUNNEL_KINDS } from '../renegade-builder/tunnel-kinds.mjs';
import { addLandmark, KINDS } from '../renegade-builder/landmarks.mjs';
import { joinUp } from '../renegade-builder/join-up.mjs';
import { heightAt } from '../renegade-builder/terrain-field.mjs';
import { shape } from '../renegade-builder/base-shape.mjs';
import { tankWays } from '../renegade-builder/tank-ways.mjs';
import { BASE } from '../renegade-builder/vary-map.mjs';
import { cheapest } from '../renegade-builder/tank-study.mjs';

const near = (a, b, e, say) => a.forEach((v, k) => assert.ok(Math.abs(v - b[k]) < e, say + ': ' + a.map((q) => q.toFixed(2)) + ' and ' + b.map((q) => q.toFixed(2))));
const items = [...Object.values(SCENES).flatMap((s) => s.items.map(([m, x, y, deg]) => [m, x, y, deg])), ...Object.keys(ALL).flatMap((n) => layout(n).items.map((q) => [q.model, q.x, q.y, q.deg])), ['rl-lamp', 0, 2, 0]];

test('a scene in the east is the mirror of the one in the west: every thing covers the mirrored ground, whichever way the scene is turned', () => {
  assert.ok(items.length > 200);
  for (const [model, x, y, own] of items) for (const turn of [0, 37, 90, 180, 270]) {
    const a = turn * Math.PI / 180, west = set(model, -60 + Math.cos(a) * x - Math.sin(a) * y, Math.sin(a) * x + Math.cos(a) * y, isReal(model) ? turn + own : Math.round(turn + own), 0), b = boxAt(west), c = [(b[0] + b[1]) / 2, (b[2] + b[3]) / 2], e = boxAt(eastOf(west, ...c, 0));
    near(e, [-b[1], -b[0], b[2], b[3]], 0.02, model + ' at ' + turn);
  }
});
test('what has a front keeps it to its scene in the east, what has a nose points it the mirrored way', () => {
  const front = (deg) => [Math.sin(deg * Math.PI / 180), -Math.cos(deg * Math.PI / 180)], nose = (deg) => [Math.cos(deg * Math.PI / 180), Math.sin(deg * Math.PI / 180)];
  for (const deg of [0, 30, 90, 180, 270]) {
    for (const m of ['rl-lamp', 'rl-hut', 'rl-bench', 'rl-shelter', 'rl-office', 'dsp_lockers']) { const w = front(deg), e = front(mirrorDeg(m, deg)); near(e, [-w[0], w[1]], 1e-6, m + ' ' + deg); }
    for (const m of ['rl-truck', 'rl-pumpjack', 'rl-wagon', 'vdx_nod_truck', 'vdx_gdi_humvee']) { const w = nose(deg), e = nose(mirrorDeg(m, deg)); near(e, [-w[0], w[1]], 1e-6, m + ' ' + deg); }
  }
  // the lamp itself: its arm hangs towards -y, and in the east it must still point at the scene it was put there for
  const { lo, hi } = realSize('rl-lamp'); assert.ok(-lo[1] > hi[1]);
});
test('room for two tanks is looked for along the whole of a long thing', () => {
  const road = [[[-100, 0], [-20, 0]]], long = [-70, -50, 5, 7], far = () => 20, rock = [-69, -67, -1, 1];
  assert.equal(passOver(long, road, far, [long]), true);
  assert.equal(passOver(long, road, far, [long, rock]), false, 'a rock across from its end');
  assert.equal(passOver([-61, -59, 5, 7], road, far, [rock]), true, 'the same rock is not in the way of a small thing');
  assert.equal(passOver(long, road, (x, y) => (x < -66 && y < 0 ? -5 : 20), [long]), false, 'the foot of a cliff across from its end');
  assert.equal(passOver([-61, -59, 25, 27], road, far, [rock]), true, 'far from any road');
});
test('the camera sees a big wall whose corners are far away, and may start 1 m from a tunnel wall', () => {
  const wall = [[[-300, 5, -200], [200, 5, -200], [200, 5, 400]]], eye = [-50, 12, 2], look = [-50, 0, 1];
  const got = clearEye(wall, { eye, look, orbit: { r: 2, z: () => 2 } }); assert.ok(got[1] < 5, 'still behind the wall: ' + got);
  const d = { landmarks: [], terrain: { network: { tracks: [], tunnels: { caves: { halls: [{ min: [-60, -6], max: [-20, 6], z: [0, 0], axis: 'x' }] } } } }, models: [{ model: 'dsp_mrcrate', at: [-50, -5.4], under: 0, fit: 'store' }] };
  const v = views(d).find((q) => q.what === 'store'); assert.ok(v.eye.some((q, k) => k < 2 && [-59, -21, -5, 5].includes(q)), 'the start spot is on the margin: ' + v.eye);
  assert.notEqual(v.orbit.z(v.eye[0], v.eye[1]), null); assert.deepEqual(clearEye([], v), v.eye);
});
test('every kind of tunnel system is photographed from the field', () => {
  const d = on('joined caves');
  for (const kind of Object.keys(TUNNEL_KINDS)) { const e = { ...d, landmarks: d.landmarks.map((l) => (l.title === 't' ? { ...l, kind } : l)) }; assert.equal(views(e).filter((v) => v.what === 't from the field').length, 3, kind); }
});
const on = (kind) => addLandmark(shape(JSON.parse(fs.readFileSync(new URL('../renegade-builder/designs/' + BASE + '.design.json', import.meta.url), 'utf8').replace(/^\uFEFF/, ''))).design, { title: 't', kind, site: KINDS[kind].sites?.[0] ?? 'north', numbers: {} });
test('the mound over a passage does not bury the floor of a place beside it', () => {
  const d = on('joined caves'), b = [-134, -121, 50, 62], raised = (j) => { let most = 0; for (let x = b[0] + 1; x < b[1]; x++) for (let y = b[2] + 1; y < b[3]; y++) { const was = heightAt(d, x, y); if (was < 1) most = Math.max(most, heightAt(j, x, y) - was); } return most; };
  assert.ok(raised(joinUp(d).design) > 1, 'nothing to test: the passage went elsewhere');   // with no place there, it may
  const e = structuredClone(d); e.landmarks.push({ title: 'yard', kind: 'yard', site: 'north', half: 'west', box: b }); assert.ok(raised(joinUp(e).design) <= 0.31);
});
test('a cost just under a whole metre does not lose the way', () => {
  const step = 3 - 1e-9; assert.equal(Math.fround(step), 3);   // rounded, it falls into the next box
  const got = cheapest(3, [0], new Set([2]), (id) => (id < 2 ? [[id + 1, step]] : [])); assert.deepEqual(got?.path, [0, 1, 2]); assert.ok(Math.abs(got.m - 2 * step) < 1e-12);
});

test('a furnished corner in a tunnel or a yard faces the room on the east side too', () => {
  for (const f of ['fit-out.mjs', 'field-dress.mjs']) assert.ok(!/\? deg : 180 - deg/.test(fs.readFileSync(new URL(f, import.meta.url), 'utf8')), f + ' turns a twin without looking at its shape');
  for (const m of ['rl-firepoint', 'rl-sosphone', 'rl-weldset', 'room-13x7']) assert.deepEqual([mirrorDeg(m, 0), mirrorDeg(m, 180), mirrorDeg(m, 90)], [0, 180, 270], m);
});
test('the nose of a long lorry does not reach into a way into the ground', () => {
  const ways = waysDown({ halls: [{ min: [-90, -80], max: [-82, -66], open: true }, { min: [0, 0], max: [9, 9] }] }), lorry = (y) => [-88, -84, y - 5.5, y + 5.5];
  assert.equal(ways.length, 1);   // a hall under the ground keeps nothing off the grass above it
  assert.ok(reaches(lorry(-57), ways)); assert.ok(!reaches(lorry(-56), ways));
  assert.match(fs.readFileSync(new URL('field-dress.mjs', import.meta.url), 'utf8'), /inDown\(q\)\) return 'taken'/);
});
test('the fronts, the gate and the yards of a base are photographed', () => {
  const d = JSON.parse(fs.readFileSync(new URL('../renegade-builder/designs/blastpass.design.json', import.meta.url))), all = views(d), what = all.map((v) => v.what);
  assert.equal(what.filter((w) => w.startsWith('tunnel front')).length, 4); assert.equal(what.filter((w) => w.startsWith('gate of the base')).length, 1); assert.ok(what.some((w) => /yard of the base.*cemsilo/.test(w)));
  assert.ok(all.length < 90 && all.every((v) => [...v.eye, ...v.look].every(Number.isFinite)));
});
test('a tank drives over a link that runs under the field, and a wall on the field still stops it', () => {
  const d = JSON.parse(fs.readFileSync(new URL('../renegade-builder/designs/tankvale.design.json', import.meta.url)));
  assert.ok(d.terrain.network.tunnels.caves.halls.some((h) => h.sunk && h.link)); for (const t of ['GDI', 'Nod']) assert.ok(tankWays(d).tanks[t].includes('back road'), t);
  for (let x = -300; x <= 300; x += 4) d.extra_models.push({ model: 'x-wall', solid: true, at: [x, 100] });
  for (const t of ['GDI', 'Nod']) assert.ok(!tankWays(d).tanks[t].includes('back road'), t);
});
test('what the wish names is put down before the scenes nobody asked for, so it still finds room', () => {
  const d = JSON.parse(fs.readFileSync(new URL('../renegade-builder/designs/boxcanyon.design.json', import.meta.url), 'utf8')); d.models = d.models.filter((m) => !m.scene); d.extra_models = (d.extra_models ?? []).filter((m) => !m.scene);
  const { report } = dressField(d, 1, 'desert', 'scenes', 'oil wells beside the road'); assert.ok(report.scenes.includes('oil field'), report.scenes.join()); assert.deepEqual(report.askedNot, []); assert.ok(report.scenes.length > 3, 'the others still come');
});
test('a scene that lost all its things loses its lamp, and is not reported', async () => {
  const { stillThere } = await import('./field-dress.mjs'), m = (model, x, scene) => ({ model, at: [x, 5], scene });
  const d = { models: [m('dsp_l-tank', -30, 'fuel stop 2'), m('dsp_metdrum01', 9, 'cable works 5'), { model: 'dsp_rock1', at: [-3, 3] }], extra_models: [m('rs-lamp', -30, 'fuel stop 2'), m('rs-lamp', -9, 'watch camp 5'), m('rs-lamp', 9, 'cable works 5'), m('rs-lamp', -50, 'road lamp 3')] };
  const r = stillThere(d, ['fuel stop', 'watch camp', 'road lamp']); assert.deepEqual(r.scenes, ['fuel stop', 'road lamp']); assert.deepEqual(r.lost, ['watch camp']); assert.equal(r.design.extra_models.length, 3); assert.equal(r.design.models.length, 3);
});
test('no scene stands so near the middle line that it bars the way of its own mirror image', () => {
  for (const [name, look] of [['boxcanyon', 'desert'], ['blastpass', 'snow']]) for (const seed of [1, 2]) {
    const d = JSON.parse(fs.readFileSync(new URL('../renegade-builder/designs/' + name + '.design.json', import.meta.url), 'utf8')); d.models = d.models.filter((m) => !m.scene); d.extra_models = (d.extra_models ?? []).filter((m) => !m.scene);
    const { design } = dressField(d, seed, look, 'scenes', 'a fuel stop'); for (const m of [...design.models, ...design.extra_models]) if (typeof m.scene === 'string' && m.at && !/lamp/.test(m.model)) assert.ok(Math.abs(m.at[0]) > 9, name + ' ' + m.model + ' at ' + m.at);
  }
});
test('every older roadside scene can be asked for by name, goes down first, and is told when it finds no place', async () => {
  const { SAID, namedScenes } = await import('./scene-names.mjs'), { SCENES } = await import('./field-dress.mjs'); for (const n of Object.keys(SAID)) assert.ok(SCENES[n] && namedScenes('a map with a ' + n).includes(n), n);
  assert.deepEqual(namedScenes('a pass with a fuel station, no wind turbines'), ['fuel stop']); assert.deepEqual(namedScenes('a snowy valley with a lab'), []);
  const d = JSON.parse(fs.readFileSync(new URL('../renegade-builder/designs/boxcanyon.design.json', import.meta.url), 'utf8')); d.models = d.models.filter((m) => !m.scene); d.extra_models = (d.extra_models ?? []).filter((m) => !m.scene);
  const { report } = dressField(d, 1, 'desert', 'scenes', 'a desert with a fuel stop and a wind turbine'); for (const n of ['fuel stop', 'wind turbine']) assert.ok(report.scenes.includes(n) || report.askedNot.includes(n), n); assert.ok(report.scenes.includes('fuel stop'), JSON.stringify(report.askedNot));
});
test('a water tower is no wish for a waterfall, and it finds a spot in a desert without a farm', async () => {
  const { brief } = await import('./expand.mjs'), wish = 'a desert canyon with a water tower'; assert.notEqual(brief(wish).cards.water?.pick ?? brief(wish).cards.water, 'waterfall'); assert.match(JSON.stringify(brief('a desert canyon with a waterfall').cards.water), /waterfall/);
  const d = JSON.parse(fs.readFileSync(new URL('../renegade-builder/designs/boxcanyon.design.json', import.meta.url), 'utf8')); d.models = d.models.filter((m) => !m.scene); d.extra_models = (d.extra_models ?? []).filter((m) => !m.scene);
  const { report } = dressField(d, 1, 'desert', 'scenes', wish); assert.ok(report.scenes.includes('water tower'), JSON.stringify(report.askedNot));
});

test('nothing is put down in the water, and what belongs at a quay stands at the edge of real water', async () => {
  const { atShore } = await import('./structures.mjs'), { channel } = await import('../renegade-builder/valley.mjs'), { LAKE_KIND } = await import('../renegade-builder/lake-kind.mjs'), { loadDesignFile } = await import('../renegade-builder/check-object-placement.mjs');
  assert.ok(atShore('lake jetty') && atShore('mooring dolphins')); for (const n of ['rope ferry', 'fishing boat ashore', 'lifeboat station', 'sea buoy', 'stilt cabin']) assert.ok(atShore(n), n + ' on dry land');   // 30 Dec: a rope ferry stood on a dry meadow
  assert.ok(!atShore('village smithy') && !atShore('hidden bunker'));
  const d = loadDesignFile('shipinn'), V = d.terrain.network.valley; assert.ok(V && LAKE_KIND); for (const l of ['models', 'extra_models']) d[l] = (d[l] ?? []).filter((m) => !m.scene && !m.plant); const old = new Set([...d.models, ...d.extra_models].map((m) => m.model + m.at));
  for (const seed of [1, 2]) { const { design, report } = dressField(d, seed, 'grass', 'scenes', 'boats by the lake'), made = [...design.models, ...design.extra_models].filter((m) => m.scene && !old.has(m.model + m.at)); assert.ok(report.scenes.length); for (const m of made) assert.ok(channel(V, ...m.at) < 0.3, m.scene + ' stands in the water'); }
});
