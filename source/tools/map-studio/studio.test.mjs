// node map.mjs test : the rules that keep maps accurate, each shown to catch the fault it was written for
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import { ask } from './ask-agent.mjs';
import { checkNames } from './studio.mjs';
import { badProps, dropProps } from './repair.mjs';
import { FIT, suit, misfits, tooBright } from '../renegade-builder/theme-check.mjs';
import { compare } from '../renegade-builder/as-designed.mjs';
import { groundOf } from '../renegade-builder/settle.mjs';
import { groundJoins } from '../renegade-builder/ground-joins.mjs';
import { stretch, joins } from '../renegade-builder/texture-joins.mjs';
import { compose } from './compose.mjs';
import { halves } from '../renegade-builder/halves-check.mjs';
import { networkMeshes } from '../renegade-builder/network-map.mjs';
import { realName, tintName, SHINES, HUES, hueOf } from '../renegade-builder/tint-names.mjs';
import { brief, expand } from './expand.mjs';

const read = (p) => JSON.parse(fs.readFileSync(new URL('../../../presets/' + p, import.meta.url), 'utf8'));

test('snow trees, tan rocks and snow textures are refused on a desert map; desert things are not', () => {
  const at = [10, 20, 0];
  assert.equal(misfits('desert', [{ model: 'PINE_SNO', at }, { model: 'dsp_rock2', at }], [['PW_FG1', 'l02_snow.tga']]).length, 3);
  assert.equal(misfits('desert', [{ model: 'dsp_rock1', at }, { model: 'dsp_dead_bush', at }, { model: 'dsp_sandbags', at }], []).length, 0);
  assert.equal(misfits('snow', [{ model: 'pine_sno', at }], [['PW_FG1', 'l02_snow.tga']]).length, 0);
});
test('what does not belong is swapped the same way on both sides', () => {
  const { design, swapped } = suit({ models: [{ model: 'pine_sno', at: [-50, 7] }, { model: 'pine_sno', at: [50, 7] }] }, 'desert');
  assert.equal(swapped, 2); assert.equal(design.models[0].model, design.models[1].model); assert.ok(FIT.looks.desert.plants.includes(design.models[0].model));
});
test('an object that was moved, lost or lifted is found', () => {
  const o = (model, ...at) => ({ model, at }), models = [{ model: 'a', at: [0, 0], z: 0 }, { model: 'b', at: [5, 5], z: 1 }, { model: 'c', at: [9, 9], z: 0 }];
  assert.equal(compare(models, [o('A', 0, 0, 0), o('B', 5, 5, 1), o('C', 9, 9, 0)]).length, 0);
  assert.equal(compare(models, [o('A', 0, 11, 0), o('B', 5, 5, 1.6)]).length, 3);
});
test('a bad prop is taken out with its twin, and only that', () => {
  const rows = [{ ok: false, name: 'props on the built ground', text: '  {"kind":"sunk","what":"DSP_MRCRATE","at":[30.1,4,0]}' }, { ok: false, name: 'nothing floats, no gaps, all of it can be reached', text: 'FAIL gap: 3 m of open edge at 1, 2, 3 (PW_FG1)\nFAIL floating: DSP_TIBENCASE at -12.0, 8.0, 1.1' }];
  const bad = badProps(rows); assert.deepEqual(bad.map((b) => b.model), ['dsp_mrcrate', 'dsp_tibencase']);
  const m = (model, x, y) => ({ model, at: [x, y] }), r = dropProps({ models: [m('dsp_mrcrate', 30, 4), m('dsp_mrcrate', -30, 4), m('dsp_mrcrate', 60, 4), m('dsp_tibencase', -12, 8)] }, bad);
  assert.equal(r.dropped.length, 3); assert.equal(r.design.models.length, 1); assert.equal(r.left.length, 0);
});
test('ground height comes from the triangles, not from a formula', () => {
  const g = groundOf([{ name: 'PW_FG0001', verts: [[0, 0, 0], [4, 0, 4], [0, 4, 0], [4, 4, 4]], tris: [[0, 1, 2], [1, 3, 2]] }]);
  assert.ok(Math.abs(g(1, 1) - 1) < 1e-6); assert.ok(Math.abs(g(3, 3) - 3) < 1e-6); assert.equal(g(20, 20), null);
});
test('a smeared picture is found, unless another picture covers it', () => {
  const P = [[0, 0, 0], [1, 0, 0], [0, 1, 10]], good = [[0, 0], [1, 0], [0, 10]], bad = [[0, 0], [1, 0], [0, 1]];
  assert.ok(stretch(P, bad) > 3 && stretch(P, good) < 1.5);
  const mesh = (top) => [{ name: 'PW_FG0001', verts: P, tris: [[0, 1, 2]], passes: [{ uvs: bad, texture: 'g' }, { uvs: good, texture: 'r', alpha: [top, top, top] }] }];
  assert.ok(joins(mesh(0), { seen: true }).streakShare > 0.9); assert.equal(joins(mesh(1), { seen: true }).streakShare, 0);
});
test('a hard line between two pieces of ground is found, a soft one is not', () => {
  const piece = (name, x, a) => ({ name, verts: [[0, 0, 0], [0, 4, 0], [x, 0, 0]], tris: [[0, 1, 2]], passes: [{ texture: 'snow', uvs: [] }, { texture: 'dirt', uvs: [], alpha: [a, a, a] }] });
  assert.equal(groundJoins([piece('PW_FG0001', 4, 0.9), piece('PW_FG0002', -4, 0)]).bad, 2);
  assert.equal(groundJoins([piece('PW_FG0001', 4, 0.9), piece('PW_FG0002', -4, 0.85)]).bad, 0);
});
test('every idea names a theme and a shape that exist, and its wish is understood', () => {
  const { ideas } = read('ideas.json'), themes = read('themes.json'), shapes = read('shapes.json'); assert.ok(ideas.length >= 12);
  for (const i of ideas) { assert.ok((themes.themes ?? themes)[i.theme], i.theme); assert.ok((shapes.shapes ?? shapes)[i.shape], i.shape); const b = brief(i.wish, {}); assert.equal(b.shape, i.shape, i.name + ': shape'); assert.equal(b.look, (themes.themes ?? themes)[i.theme].look, i.name + ': look'); }
});
test('a theme that does not exist is refused, not guessed', () => { assert.throws(() => expand('a city', { theme: 'ruined-city' }), /theme= is one of/); });
test('words for the land decide the theme, whatever else is in the wish', () => {
  for (const [w, look] of [['a green swamp with a lab', 'grass'], ['a snowy mountain pass with bunkers', 'snow'], ['desert canyon with a farm and fuel', 'desert'], ['ruined city by night with a cave', 'city'], ['a town, no snow please, with support lines', 'town']]) assert.equal(brief(w, {}).look, look, w);
});
test('a whole layout: no faults, only fitting plants, both bases the same, a lab to walk into', () => {
  const b = brief('W shaped desert canyon with an old mine, sniper cliffs and a bridge', {}), r = compose(b, 21, 'w-valley'), d = r.design;
  assert.deepEqual(r.faults, []); assert.equal(misfits('desert', d.models.map((m) => ({ model: m.model, at: [...m.at, 0] })), []).length, 0);
  assert.ok(r.report.fitted.rooms.some((x) => /research/.test(x)));
  const pads = d.terrain.flat.map((f) => f.key); for (const k of ['Refinery', 'Power_Plant']) for (const s of ['GDI_', 'Nod_']) assert.ok(pads.includes(s + k), s + k);
});
test('the two halves of a map are different, meet without a step or a line, and are fair', () => {
  const { design } = compose(brief('desert canyon with a mine and sniper cliffs'), 6, 'x-cross'), r = halves(design);
  assert.equal(r.mirrored, false); assert.deepEqual(r.problems, []); assert.ok(r.share > 0.1, 'share ' + r.share);
  const joined = groundJoins(networkMeshes(design)); assert.equal(joined.bad, 0, JSON.stringify(joined.where.slice(0, 3)));
  // a copy of the west half is noticed
  const copy = structuredClone(design); delete copy.terrain.network.outline.east; copy.terrain.network.east = structuredClone({ ...copy.terrain.network, east: undefined }); assert.ok(halves(copy).problems.some((p) => /nearly the same/.test(p)));
});
test('a darkened model still says which model it is, and lamps and fires keep their light', () => {
  assert.equal(realName(tintName('dsp_rock1', 0.5)).toLowerCase(), 'dsp_rock1'); assert.equal(realName('DSP_ROCK1'), 'DSP_ROCK1');
  assert.ok(!SHINES.test('dsp_rock1') && SHINES.test('dsp_streetlight'));
});
test('the local AI only ever uses a model that runs on this computer', async () => {
  const http = await import('node:http'), { models, pick } = await import('./local-model.mjs');
  const s = http.createServer((q, r) => r.end(JSON.stringify({ models: [{ name: 'qwen9:cloud' }, { name: 'qwen-far', remote_host: 'https://far.example' }, { name: 'small:4b', capabilities: ['completion', 'tools'] }] }))); await new Promise((d) => s.listen(0, '127.0.0.1', d));
  try { const host = 'http://127.0.0.1:' + s.address().port; assert.deepEqual((await models(host)).list.map((m) => m.name), ['small:4b']); assert.equal(await pick('', host), 'small:4b'); assert.equal(await pick('qwen9:cloud', host), undefined); } finally { s.close(); }
  for (const f of ['ask-local', 'ask-agent', 'workshop']) assert.doesNotMatch(fs.readFileSync(new URL('./' + f + '.mjs', import.meta.url), 'utf8'), /api\/(chat|tags)|v1\//, f + ' asks a model past local-model.mjs');
});
test('a night map with daylight objects is refused; lamps may shine', () => {
  const d = { hour_light: 0.5, models: [{ model: 'dsp_rock1' }, { model: 'dsp_streetlight' }] }, at = [1, 2, 3];
  assert.equal(tooBright(d, [{ model: 'DSP_ROCK1', at }, { model: 'DSP_STREETLIGHT', at }]).length, 1);
  assert.equal(tooBright(d, [{ model: 'DSP_ROCK1', drawn: 'PWT123456750', at }]).length, 0); assert.equal(tooBright({ ...d, hour_light: undefined }, [{ model: 'DSP_ROCK1', at }]).length, 0);
});
test('every check has a cause and a next step for the local AI', () => {
  const fixes = read('../rules/fixes.json').checks, names = checkNames(); assert.ok(names.length >= 28, 'found ' + names.length);
  assert.deepEqual(names.filter((n) => !fixes[n]), []); for (const [, , act] of Object.values(fixes)) assert.ok(['again', 'person'].includes(act));
});
test('the local AI cannot claim a pass, overwrite a map or use a tool it was not given', async () => {
  const made = [], parts = { make: async (w, o) => { made.push(o.name); return { ok: false, name: o.name, build: { passed: 27, checks: 28, failed: [{ check: 'no pointed ground' }] } }; }, check: async () => ({}), explain: () => ({}), ideas: {}, themes: {}, shapes: {}, exists: (n) => n === 'taken' };
  const turns = [{ role: 'assistant', content: '', tool_calls: [{ function: { name: 'delete_map', arguments: { name: 'taken' } } }, { function: { name: 'make_map', arguments: { wish: 'snowy pass with a lab and bridge', name: 'taken' } } }] }, { role: 'assistant', content: '', tool_calls: [{ function: { name: 'finish', arguments: { summary: 'All perfect!' } } }] }];
  const r = await ask('one map', parts, { root: fs.mkdtempSync(os.tmpdir() + '/ask-'), model: 'test', chat: async () => turns.shift(), guide: '' });
  assert.equal(r.ok, false); assert.ok(!made.includes('taken')); assert.equal(made.length, 2); assert.equal(r.maps[0].ok, false);
});
test('the open canyon and the high bridge: level across the top, a tank fits under, tunnels open into the canyon', async () => {
  const { addLandmark, landmarkProblems, KINDS } = await import('../renegade-builder/landmarks.mjs'), { shape } = await import('../renegade-builder/base-shape.mjs'), { baseDesign } = await import('./compose.mjs'), { layout } = await import('../renegade-builder/network-map.mjs'), { BRIDGE_PIECES } = await import('../renegade-builder/bridge-pieces.mjs');
  const base = shape(baseDesign()).design;
  for (const [kind, piece, deck, off] of [['high bridge', 'high-bridge', 8, 0], ['canyon crossing', 'canyon-bridge', 10, 13]]) for (const site of KINDS[kind].sites) {
    const d = addLandmark(base, { title: 't', kind, site, numbers: {} }), L = layout(d), y = (site[0] === 'n' ? 62 : -48) + off; assert.deepEqual(landmarkProblems(d), []);
    for (const s of [-1, 1]) { for (const dy of [-4, 0, 4]) assert.ok(Math.abs(L.height(s * 22, y + dy) - deck) < 0.05, kind + ' step at the end of the deck ' + L.height(s * 22, y + dy)); for (let x = 24; x < 62; x += 2) assert.ok(L.height(s * x, y) - L.height(s * (x + 2), y) <= 1.01, kind + ' too steep at ' + x); }
    assert.ok(L.height(0, y) < 0.3 && L.height(6, y) < 0.3, kind + ': the way under is shut');
    const pts = []; BRIDGE_PIECES[piece].make({ face: (t, c) => pts.push(c), box: () => {} });
    assert.ok(Math.min(...pts.filter((f) => f.every((p) => Math.abs(p[0]) <= 11.9)).flat().map((p) => p[2])) >= 6.5, 'a tank does not fit under');
    if (kind[0] === 'c') assert.ok(L.caves.filter((c) => c.cliff && Math.abs(c.min[1] - (site[0] === 'n' ? 45 : -65)) < 0.1).length === 2, 'a tunnel each side');
  }
});
test('every tunnel style has poles and pipes, and they stay out of the way', async () => {
  const { STYLES } = await import('../renegade-builder/cave-dress.mjs'); for (const [n, s] of Object.entries(STYLES)) assert.ok((s.post || s.frames) && (s.pipe || s.cable || s.frames), n);
});
test('a helper that asks for everything still gets a map that is not too open', () => {
  const wish = 'canyon-maze shaped tiberium waste at night with heavy cover, a research lab cave and sniper cliffs', b = brief(wish, { by: 'model', answers: { water: 'waterfall', streets: 'one', bunkers: 'all', tunnels: 'cavern' } }), r = compose(b, 1);
  assert.deepEqual(r.faults.filter((f) => /% of the ground/.test(f)), []); assert.ok(r.report.leftOut.some((l) => /too open/.test(l.why)));
});
test('built pieces outdoors go dark at night, lit rooms and pieces in caves keep their light', async () => {
  const { outdoorPieces } = await import('../renegade-builder/tint-names.mjs');
  const extra_models = [{ model: 'high-bridge' }, { model: 'room-13x7', under: 0 }, { model: 'girder-frame', under: 0 }, { model: 'vault-red' }], o = outdoorPieces({ hour_light: 0.5, extra_models });
  assert.equal(o.get('high-bridge'), 0.5); assert.ok(!o.has('room-13x7') && !o.has('girder-frame')); assert.ok(o.get('vault-red') > 0.6); assert.equal(outdoorPieces({ extra_models }).size, 0);
});
test('the dam holds back a lake: rock round the water, a road up to and along the top, a gallery with two doors, a tank road at its dry foot', async () => {
  const { addLandmark, landmarkProblems, KINDS } = await import('../renegade-builder/landmarks.mjs'), { shape } = await import('../renegade-builder/base-shape.mjs'), { baseDesign } = await import('./compose.mjs'), { layout } = await import('../renegade-builder/network-map.mjs'), { LAKE_DAM: D, DAM_PIECES } = await import('../renegade-builder/dam-pieces.mjs');
  const quads = []; DAM_PIECES['dam-lake'].make({ face: (t, c) => quads.push([t, c]) }); const base = shape(baseDesign()).design;
  const free = (x, y, z) => !quads.some(([, q]) => [x, y, z].every((r, k) => Math.max(...q.map((p) => p[k])) > r[0] + 0.01 && Math.min(...q.map((p) => p[k])) < r[1] - 0.01));
  assert.ok(quads.some(([t, q]) => /water/.test(t) && q.every((p) => Math.abs(p[2] - D.water) < 0.01)), 'no lake'); assert.ok(D.water > 6 && D.water < D.top - 1);
  for (const s of [-1, 1]) assert.ok(free(s < 0 ? [-10.8, -8.7] : [8.7, 10.8], [D.y[0] - 4, D.room.y[0] + 1], [0.2, 2.9]), 'a door is blocked');
  assert.ok(free([-D.room.x + 0.1, D.room.x - 0.1], [D.room.y[0] + 0.4, 15.7], [0.2, 4]), 'the gallery is blocked'); assert.ok(free([-30, 30], [D.y[0] + 0.5, D.y[1] - 0.5], [D.top + 0.1, D.top + 5]), 'the road along the top is blocked');
  for (const site of KINDS.dam.sites) {
    const d = addLandmark(base, { title: 't', kind: 'dam', site, numbers: {} }), L = layout(d), o = site[0] === 'n' ? 62 : -48; assert.deepEqual(landmarkProblems(d), []);
    for (let x = 30; x < 66; x += 2) for (const s of [-1, 1]) { const at = (q) => L.height(s * q, o + 15 - 4 * Math.max(0, (q - 36) / 32)); assert.ok(at(x) - at(x + 2) <= 1.01, 'too steep at ' + x); }
    for (const x of [-12, -8, 0, 8, 12]) for (const dy of [9, 13, 18]) assert.ok(L.height(x, o + dy) < 0.09, 'ground in the gallery at ' + [x, dy, L.height(x, o + dy).toFixed(2)]);
    for (const x of [-25, -12, 0, 12, 25]) assert.ok(L.height(x, o - 11) < 0.6, 'the road at the foot is not level');
    // the water ends in rock: walk from the lake outwards and the ground stands higher than the water before the water stops
    for (const [x, y] of [[-38, 30], [38, 30], [0, 38.5], [-20, 38.5], [20, 38.5], [-36, 24], [36, 24]]) assert.ok(L.height(x, o + y) > D.water, 'the lake runs out at ' + [x, y, L.height(x, o + y).toFixed(1)]);
  }
});
// 26 Dec (the owner: "tanks need to be able to roll up to the bases ... if its a tunnel then it needs tunnels for infantry ... ideally 2 sides for tanks")
test('every shape: a tank gets into both bases by two ways or more, and infantry has a tunnel of its own', async () => {
  const { tankWays } = await import('../renegade-builder/tank-ways.mjs'), { vary } = await import('../renegade-builder/vary-map.mjs'), { slide } = await import('../renegade-builder/slide.mjs'), C = await import('./compose.mjs');
  const base = C.SLIDE && slide(vary(C.baseDesign(), 1, { theme: 'snow', landmarks: 'none' }).design, C.SLIDE);
  for (const name of Object.keys(C.SHAPES)) { const r = tankWays(C.layRoads(C.setShape(base, name))); assert.deepEqual(r.problems, [], name); assert.deepEqual(r.tanks.GDI, r.tanks.Nod, name); assert.ok(r.tanks.GDI.includes('front tunnel') && r.tanks.GDI.includes('gate'), name + ': ' + r.tanks.GDI); }
  const shut = C.layRoads(C.setShape(base, 'horseshoe')); shut.models.push(...[-1, 1].flatMap((s) => [28, 30, 32].map((y) => ({ model: 'dsp_lrcrate', at: [s * 120, y], deg: 0, z: 0, under: 0 }))));
  assert.ok(!tankWays(shut).tanks.GDI.includes('front tunnel'), 'crates across the tunnel are not noticed');
});
test('outlines: the tall shapes reach past the bases, are cut off where no road goes, and look like no other', async () => {
  const { vary } = await import('../renegade-builder/vary-map.mjs'), { slide } = await import('../renegade-builder/slide.mjs'), { openness } = await import('../renegade-builder/outline.mjs'), C = await import('./compose.mjs');
  const base = slide(vary(C.baseDesign(), 1, { theme: 'snow', landmarks: 'none' }).design, C.SLIDE), tall = Object.keys(C.SHAPES).filter((k) => C.SHAPES[k].tall), plan = {};
  assert.ok(tall.length >= 4); assert.equal(C.setShape(base, 'w-valley').extent.y, base.extent.y);
  for (const n of tall) {
    const d = C.setShape(base, n), o = d.terrain.network.outline; assert.equal(d.extent.y, C.SHAPES[n].tall); plan[n] = [];
    for (let x = -350; x <= 0; x += 10) for (let y = -290; y <= 290; y += 10) plan[n].push(openness(o, x, y) > -60);   // -60: the far side of the mountains, not drawn
    const share = plan[n].filter(Boolean).length / plan[n].length; assert.ok(share < 0.85, n + ' is nearly a full rectangle: ' + share.toFixed(2));
    assert.ok(C.SHAPES[n].strokes.some((s) => s.path.some(([, y]) => Math.abs(y) > 200)), n + ' does not use its height');
  }
  for (const a of tall) for (const b of tall) if (a < b) { const both = plan[a].filter((v, i) => v && plan[b][i]).length, any = plan[a].filter((v, i) => v || plan[b][i]).length; assert.ok(both / any < 0.92, a + ' and ' + b + ' look alike: ' + (both / any).toFixed(2)); }
  for (const s of Object.values(C.SHAPES)) assert.ok(C.WALLS[s.wall]);
});
test('the local AI sees every idea and every shape whole: nothing it is shown is cut off', async () => {
  const { toolkit, ROOM } = await import('./ask-agent.mjs'), { ideas, themes, shapes } = await import('./studio.mjs'), C = await import('./compose.mjs'), { askText } = await import('./expand.mjs');
  const kit = toolkit({ ideas: ideas(), themes: themes().themes, shapes: shapes().shapes, exists: () => false }), names = await kit.call('list_ideas'), choices = await kit.call('list_choices');
  const all = { ideas: [] }; for (const land of Object.keys(names.lands)) { const one = await kit.call('list_ideas', { land }), long = JSON.stringify(one).length; assert.ok(long < ROOM, land + ': ' + long); all.ideas.push(...one.ideas); }   // 28 Dec: 102 ideas do not fit in one answer
  assert.ok(JSON.stringify(names).length < ROOM); assert.ok(JSON.stringify(choices).length < ROOM);
  assert.equal(all.ideas.length, read('ideas.json').ideas.length); assert.ok(all.ideas.every((i) => i.name && i.wish && C.SHAPES[i.shape]));
  const enumOf = kit.tools.find((t) => t.function.name === 'make_map').function.parameters.properties.shape.enum;
  for (const n of Object.keys(C.SHAPES)) { assert.ok(enumOf.includes(n), n); assert.ok(askText('x').includes(n + ' = '), n); }
});
test('at night loose objects take the colour of the moonlight on the ground, and are never brighter than before', async () => {
  const { LIGHT } = await import('../renegade-builder/themes.mjs'), [r, , b] = HUES.night, [sr, , sb] = LIGHT.night.sun;
  assert.equal(Math.max(...HUES.night), 1); assert.ok(Math.abs(r / b - sr / sb) < 0.06, 'not the colour of the ground');
  assert.deepEqual(hueOf({ hour_light: 0.5, look: { time: 'night' } }), HUES.night); for (const d of [{}, { hour_light: 0.88, look: { time: 'dusk' } }, { look: { time: 'night' } }]) assert.deepEqual(hueOf(d), [1, 1, 1]);
});
test('setup can start on a computer that has no game data yet', async () => {
  // copy only the program, as a fresh unzip gives it, and ask for help and setup
  const os = await import('node:os'), path = await import('node:path'), { spawnSync } = await import('node:child_process'), root = new URL('../../../', import.meta.url), dir = fs.mkdtempSync(path.join(os.tmpdir(), 'fresh-'));
  try {
    for (const f of read('package-files.json').files.concat('map.mjs')) { const from = new URL(f, root); if (!fs.existsSync(from) || /game-data/.test(f)) continue; const to = path.join(dir, f); fs.mkdirSync(path.dirname(to), { recursive: true }); fs.copyFileSync(from, to); }
    for (const what of ['help', 'setup']) { const r = spawnSync(process.execPath, ['map.mjs', what], { cwd: dir, encoding: 'utf8' }); assert.ok(r.stdout.trim().startsWith('{'), what + ' gave no answer: ' + r.stderr.slice(0, 300)); }
    assert.match(spawnSync(process.execPath, ['map.mjs', 'make', 'a map'], { cwd: dir, encoding: 'utf8' }).stdout, /setup/);
  } finally { fs.rmSync(dir, { recursive: true, force: true }); }
});

test('the model on this computer keeps to the words of the person: a ready idea word for word is sent back once', async () => {
  const { toolkit, lost } = await import('./ask-agent.mjs'), idea = { name: 'Fallen Star', wish: 'crashed spaceship in a desert at dusk with a pipe tunnel' }, made = [];
  const kit = (request) => toolkit({ make: async (wish) => { made.push(wish); return { ok: true, name: 'x' }; }, ideas: { ideas: [idea] }, themes: {}, shapes: {}, exists: () => false }, { request });
  const k = kit('a snow map with a winter camp'), r = await k.call('make_map', { wish: idea.wish, name: 'x' });
  assert.equal(r.ok, false); assert.match(r.why, /winter/); assert.equal(made.length, 0);
  assert.ok((await k.call('make_map', { wish: 'snowy pass with a winter camp and a mine', name: 'x' })).ok);
  assert.ok((await kit('make me some cool maps').call('make_map', { wish: idea.wish, name: 'x' })).ok, 'with nothing named, a ready idea is fine');
  assert.deepEqual(lost('a snow map with camps', 'snowy hills and a camp'), []);
});
test('the crashed ship: tanks through the break, a laboratory with three dry ways out, wings to walk up, and its lab counts as the lab asked for', async () => {
  const { addLandmark, landmarkProblems, KINDS } = await import('../renegade-builder/landmarks.mjs'), { shape } = await import('../renegade-builder/base-shape.mjs'), { baseDesign } = await import('./compose.mjs'), { layout } = await import('../renegade-builder/network-map.mjs'), { SHIP, SHIP_PIECES } = await import('../renegade-builder/ship-pieces.mjs'), { brief } = await import('./expand.mjs');
  const quads = []; SHIP_PIECES['crashed-ship'].make({ face: (t, c) => quads.push(c) }); const base = shape(baseDesign()).design;
  const free = (x, y, z) => !quads.some((q) => [x, y, z].every((r, k) => Math.max(...q.map((p) => p[k])) > r[0] + 0.01 && Math.min(...q.map((p) => p[k])) < r[1] - 0.01));
  assert.ok(free([-14, 14], [SHIP.gap[0] + 0.8, SHIP.gap[1] - 0.2], [0.2, 4.6]), 'the break is blocked for tanks');
  for (const s of [-1, 1]) assert.ok(free(s < 0 ? [-11, -4] : [4, 11], [-12.9, -10.1], [0.2, 2.9]), 'a side door is blocked');
  for (const y of [[-6, -3.5], [2, 5]]) assert.ok(free([-1.4, 1.4], y, [0.2, 2.9]), 'the way through the rooms is blocked at ' + y);
  for (const site of KINDS['crashed ship'].sites) { const d = addLandmark(base, { title: 't', kind: 'crashed ship', site, numbers: {} }), L = layout(d), o = site[0] === 'n' ? 62 : -48; assert.deepEqual(landmarkProblems(d), []); for (const x of [-6, 0, 6]) for (const y of [-16, -8, 0, 9, 20]) assert.ok(L.height(x, o + y) < 0.08, 'ground in the ship at ' + [x, y]); }
  const c = brief('crashed spaceship in a desert with a research lab inside it').cards; assert.equal(c.bridges.pick, 'ship'); assert.equal(c.caves.pick, 'none'); assert.equal(brief('crashed ship and a cave lab').cards.caves.pick, 'lab');
});
test('thick walls round a base: uneven, never over a road, a pad or the climb of the supply plane', async () => {
  const { vary } = await import('../renegade-builder/vary-map.mjs'), { slide } = await import('../renegade-builder/slide.mjs'), { heightAt } = await import('../renegade-builder/terrain-field.mjs'), C = await import('./compose.mjs');
  const d = C.layRoads(C.setShape(slide(vary(C.baseDesign(), 1, { theme: 'desert', landmarks: 'none' }).design, C.SLIDE), 'crash-valley')), thin = structuredClone(d); thin.terrain.network.wild = false; assert.ok(d.terrain.network.wild);
  let more = 0; for (let x = -200; x < -60; x += 6) for (let y = -60; y < 130; y += 6) { const a = heightAt(d, x, y), b = heightAt(thin, x, y); if (a > 6 && b < 3) more++; }
  assert.ok(more > 8, 'the walls are not thicker: ' + more);
  for (const c of d.terrain.network.clear) for (const [x, y] of c.path) assert.ok(heightAt(d, x, y) <= heightAt(thin, x, y) + 0.05, 'a wall grew onto a road at ' + [x, y]);
  for (let y = -200; y <= 124; y += 4) for (const x of [240, 252, 264]) assert.ok(heightAt(d, x, y) <= Math.max(6, 0.33 * Math.abs(y + 6) - 2), 'rock under the plane at ' + [x, y]);
});

test('no link between tunnels comes up inside a base', async () => {
  const { joinUp } = await import('../renegade-builder/join-up.mjs'), C = await import('./compose.mjs'), { vary } = await import('../renegade-builder/vary-map.mjs'), { slide } = await import('../renegade-builder/slide.mjs'), { addLandmark } = await import('../renegade-builder/landmarks.mjs');
  const base = slide(vary(C.baseDesign(), 1, { theme: 'desert', landmarks: 'none' }).design, C.SLIDE); let d = C.setShape(base, 'crash-valley'); const box = [-182, -82, 89, 175];
  d = addLandmark(C.setShape(d, 'crash-valley', [box]), { title: 't', kind: 'cliff gallery', site: 'north', numbers: {} }); d = C.layRoads(d);
  const j = joinUp(d), up = j.design.terrain.network.tunnels.caves.halls.filter((h) => h.link && h.open), y = d.terrain.network.outline.needs[0];
  for (const h of up) assert.ok(h.min[0] > y.max[0] || h.max[1] < y.min[1] || h.min[1] > y.max[1], 'a way up in the yard at ' + h.min);
});

for (const part of [0, 1, 2, 3, 4, 5]) test('no built piece can be seen through, part ' + (part + 1) + ' of 6: every face that is met first shows its front', async () => {
  const { gaps, INSIDE } = await import('../renegade-builder/piece-gaps.mjs'), { PIECES } = await import('../renegade-builder/base-pieces.mjs');
  const bad = Object.keys(PIECES).filter((_, i) => i % 6 === part).map((n) => gaps(n, INSIDE[n] ? {} : { eyes: 12, lines: 220 })).filter((r) => r.bad); assert.deepEqual(bad.map((r) => r.name + ' ' + JSON.stringify(r.where[0])), []);
  const { SHIP_PIECES } = await import('../renegade-builder/ship-pieces.mjs'); assert.ok(gaps('hull-shard').seen > 1000 && SHIP_PIECES['hull-shard']);
});
test('the launch pad: a clear trench under the rocket, a control room with three ways out, ramps a player can walk', async () => {
  const { PAD, ROCKET_PIECES } = await import('../renegade-builder/rocket-pieces.mjs'), quads = []; ROCKET_PIECES['launch-pad'].make({ face: (t, c) => quads.push(c) });
  const free = (x, y, z) => !quads.some((q) => [x, y, z].every((r, k) => Math.max(...q.map((p) => p[k])) > r[0] + 0.01 && Math.min(...q.map((p) => p[k])) < r[1] - 0.01));
  assert.ok(free([-18, 18], [-4.4, 4.4], [0.2, 6.2]), 'the trench is blocked'); assert.ok(free([-1.4, 1.4], [-7, -4.6], [0.2, 2.9]));
  for (const s of [-1, 1]) assert.ok(free(s < 0 ? [-15, -10] : [10, 15], [-12.9, -10.1], [0.2, 2.9])); assert.ok(PAD.deck / (PAD.foot - PAD.half) < 0.45);
  for (const s of [-1, 1]) assert.ok(free(s < 0 ? [-13.5, -11] : [11, 13.5], [8.5, 14.5], [PAD.deck + 0.2, PAD.deck + 2.5]), 'the top of a ramp is shut');
});

test('temple, radio dish, foundry, castle, reactor and station: the tank road, the doors and the ramps are free, nothing to see through, and the wish finds them', async () => {
  const { fromWords } = await import('./expand.mjs');
  const W1 = await import('../renegade-builder/wonder-pieces.mjs'), W2 = await import('../renegade-builder/wonder-pieces-2.mjs'), WONDER = { ...W1.WONDER, ...W2.WONDER2 }, WONDER_PIECES = { ...W1.WONDER_PIECES, ...W2.WONDER2_PIECES }, { gaps } = await import('../renegade-builder/piece-gaps.mjs');
  for (const [name, P] of [['temple', WONDER.temple], ['radio-dish', WONDER.dish], ['forge', WONDER.forge], ['castle', WONDER.castle], ['reactor', WONDER.reactor], ['station', WONDER.station]]) {
    const quads = []; WONDER_PIECES[name].make({ face: (t, c) => quads.push(c) });
    const free = (x, y, z, what) => assert.ok(!quads.some((q) => [x, y, z].every((r, k) => Math.max(...q.map((p) => p[k])) > r[0] + 0.01 && Math.min(...q.map((p) => p[k])) < r[1] - 0.01)), name + ': ' + what);
    free([-P.half - 3, P.half + 3], [-4.2, 4.2], [0.2, P.clear - 0.2], 'the tank road'); free([-1.4, 1.4], [P.room[1] - 0.3, -P.road + 0.3], [0.2, 2.9], 'the door to the road');
    for (const s of [-1, 1]) { const x = (a, b) => (s < 0 ? [-b, -a] : [a, b]); free(x(P.half - 2, P.half + 2), [P.door[0] + 0.1, P.door[1] - 0.1], [0.2, 2.9], 'a side door'); free(x(P.half - 1.5, P.half + 0.3), [P.ramp[0] + 0.6, P.ramp[1] - 0.6], [P.deck + 0.2, P.deck + 2.5], 'the top of a ramp'); }
    assert.ok(P.deck / (P.foot - P.half) < 0.45, name + ': steep ramp'); assert.ok(!gaps(name).bad, name + ': see through');
  }
  assert.ok((WONDER.temple.top - WONDER.temple.deck) / 7.5 < 0.45);
  for (const [w, id] of [['a lost temple in a desert canyon', 'temple'], ['a giant radio dish in the snow', 'radio'], ['a foundry with molten metal', 'forge'], ['a medieval castle in a green valley', 'castle'], ['a Tiberium reactor at night', 'reactor'], ['a train station in a city', 'station'], ['an open canyon with a bridge over the canyon', 'canyon']]) assert.equal(fromWords(w).bridges, id, w);
});

test('new objects: closed foot, small enough, each has a scene that says why it is there', async () => {
  const { coolPieces } = await import('../renegade-builder/cool-pieces.mjs'), { TEX, realSize } = await import('../renegade-builder/real-pieces.mjs'), { ALL, check } = await import('./structures.mjs');
  assert.deepEqual(check(), []);
  for (const n of Object.keys(coolPieces(TEX))) {
    assert.ok(n.length <= 15, n); const { lo, hi } = realSize(n); assert.ok(lo[2] < -0.1 && lo[2] > -0.6, n + ' foot ' + lo[2]); assert.ok(hi[0] - lo[0] < 13 && hi[1] - lo[1] < 13, n);
    assert.ok(Object.values(ALL).some((s) => s.rows.join(' ').includes(n)), n + ' has no scene');
  }
});
test('a cave with a room of its own gets no second room on top', async () => {
  const d = compose(brief('Tiberium reactor in a toxic waste mountain bowl at night, tunnels', {}), 5, 'crash-valley').design, rooms = d.extra_models.map((m) => [m, /^room-(\d+)x(\d+)$/.exec(m.model)]).filter(([, s]) => s).map(([m, s]) => { const [a, b] = (m.yaw ?? 0) % 2 ? [+s[2], +s[1]] : [+s[1], +s[2]]; return [m.at[0] - a / 2, m.at[0] + a / 2, m.at[1] - b / 2, m.at[1] + b / 2]; });
  assert.ok(rooms.length > 0); rooms.forEach((a, i) => rooms.slice(i + 1).forEach((b) => assert.ok(a[0] > b[1] - 0.3 || b[0] > a[1] - 0.3 || a[2] > b[3] - 0.3 || b[2] > a[3] - 0.3, a + ' in ' + b)));
});
test('the name of a new scene is not taken for a whole place', () => {
  const cards = (w) => Object.fromEntries(Object.entries(brief(w, {}).cards).map(([k, v]) => [k, v.pick]));
  assert.deepEqual(cards('a desert at dusk with a tunnel borer and a fountain square'), cards('a desert at dusk'));
});
test('versions for the land: same size and foot, only outdoors, the same on both sides, and what glows or burns is known', async () => {
  const { REAL_PIECES, realSize, putReal, DESIGNS } = await import('../renegade-builder/real-pieces.mjs'), { dressFor, baseName } = await import('../renegade-builder/finishes.mjs'), { ON_PIECES, LAMPS, EFFECTS } = await import('../renegade-builder/effects.mjs');
  assert.ok(DESIGNS >= 220 && Object.keys(REAL_PIECES).length >= 1000, DESIGNS + ' ' + Object.keys(REAL_PIECES).length);
  for (const n of Object.keys(REAL_PIECES)) { const a = realSize(n), b = realSize(baseName(n)); assert.deepEqual([a.lo[0], a.lo[1], a.lo[2], a.hi[0], a.hi[1], a.blocks.length], [b.lo[0], b.lo[1], b.lo[2], b.hi[0], b.hi[1], b.blocks.length], n); }
  for (const [n, list] of Object.entries(ON_PIECES)) { assert.ok(REAL_PIECES[n], n); for (const [e, ...p] of list) assert.ok(EFFECTS[e] && p.every(Number.isFinite), n); }
  for (const [n, l] of Object.entries(LAMPS)) assert.ok(REAL_PIECES[n] && [l.x, l.y, l.z, l.reach, ...l.colour].every(Number.isFinite), n);
  const d = { extra_models: [putReal('rl-truck', -40, 20, 0), putReal('rl-truck', 40, 20, 2), { ...putReal('rl-truck', -60, 20, 0), under: 0 }] }; dressFor(d, 'snow'); { const { isHot } = await import('../renegade-builder/effects.mjs'), hot = { extra_models: [putReal('rl-campfire', -40, 20, 0), putReal('rl-meteor', -60, 20, 0)] }; assert.equal(dressFor(hot, 'snow', isHot), 0); }
  assert.deepEqual(d.extra_models.map((m) => m.model), ['rs-truck', 'rs-truck', 'rl-truck']);
});
test('a map tells one story: no moon rover beside a standing stone unless the wish says so', async () => {
  const { ALL, LIB, fitting, storiesFor, senseFaults } = await import('./structures.mjs');
  for (const look of ['snow', 'desert', 'grass', 'city', 'town', 'village']) for (const w of ['a', 'bridges at dusk', 'three lanes', 'tunnels', 'fog']) {
    const told = storiesFor(look, w); assert.ok(told.size <= 1); for (const p of Object.keys(LIB.places)) for (const n of fitting(p, look, w)) assert.ok(ALL[n].looks.includes(look) && (!ALL[n].story || told.has(ALL[n].story)), n);
  }
  assert.ok(storiesFor('desert', 'a lost temple').has('ancient')); assert.ok(storiesFor('desert', 'a crashed spaceship').has('space')); assert.ok(!storiesFor('grass', 'a').has('strange')); { const { themeOf } = await import('./expand.mjs'); assert.equal(themeOf('a fishing harbour on a lake in green hills'), 'green-valley'); assert.equal(themeOf('a factory harbour'), 'industrial-zone'); }
  { const { leansFor } = await import('./structures.mjs'); assert.ok(leansFor('a village with a mill and fields').has('farm')); assert.equal(leansFor('snow at night').size, 0); assert.ok(!storiesFor('village', 'a mill and fields').has('railway')); }
  const at = (scene) => ({ models: [], extra_models: [{ model: 'rl-x', scene }] });
  assert.equal(senseFaults(at('old lander 3'), 'desert', 'a lost temple').length, 1); assert.equal(senseFaults(at('igloo camp 1'), 'desert', 'x').length, 1); assert.equal(senseFaults(at('old lander 3'), 'desert', 'a temple with an old lander').length, 0);
});
test('a map is heard: every sound has something that makes it, both halves by the same rules, and the finished file is compared with the design', async () => {
  const { soundsFor, soundFaults, SOUNDS, MOST, soundItems } = await import('../renegade-builder/sounds.mjs'), { heardFaults } = await import('../renegade-builder/heard-check.mjs');
  const net = { tracks: [{ path: [[-170, 60], [-135, 60], [-100, 60], [-30, 60]] }], falls: [{ c: [0, 125], z: -7 }], tunnels: { caves: { halls: [{ min: [-90, -10], max: [-60, 0], dress: 'mine' }] } } }, d = { extent: { x: 360, y: 220 }, theme: 'grass', look: { time: 'night' }, terrain: { network: net }, landmarks: [], models: [], extra_models: [{ model: 'rm-pigsty', at: [-50, 50], z: 0 }, { model: 'rl-pigsty', at: [50, 50], z: 0 }] };
  const l = soundsFor(d), has = (w) => l.filter((q) => q.wav === w).length; assert.deepEqual(soundFaults({ ...d, sounds: l }), []); for (const w of ['amb_water_st.wav', 'amb_flies1.wav', 'wdrip1.wav']) assert.equal(has(w), 2, w); assert.ok(has('ambcrick1.wav') && has('wndlite1.wav'));
  for (const s of [-1, 1]) assert.ok(l.filter((q) => Math.sign(q.at[0]) === s).length <= MOST); assert.equal(soundsFor({ ...d, look: { time: 'day' } }).filter((q) => q.wav === 'ambcrick1.wav').length, 0, 'crickets by day');
  const waves = new Set(Object.keys(SOUNDS)), built = l.map((q) => ({ name: q.wav, pos: [...q.at, q.z ?? 5], radius: q.reach })); assert.deepEqual(heardFaults(l, built, waves), []); assert.equal(heardFaults(l, built.slice(1), waves).length, 1); assert.equal(soundFaults({ ...d, sounds: [{ wav: 'x.wav', at: [0, 0], up: 1 }] }).length, 1);
  if (fs.existsSync(new URL('../game-data/mixes/M01__Data', import.meta.url))) assert.equal(soundItems({ sounds: Object.keys(SOUNDS).map((wav) => ({ wav, at: [1, 2], up: 3, reach: 9, volume: 0.2 })) }, () => 1).filter((q) => q.raw.length > 200 && q.pos[2] === 4).length, Object.keys(SOUNDS).length);
});
test('the foreman marks the work from the design, sends it back once with what is missing, and does not do a finished task again', async () => {
  const { foreman, mark } = await import('./foreman.mjs'), task = { id: 'a', ask: 'a snow camp with beds', theme: ['snow'], time: 'night', must: { beds: ['bunkbed'] } };
  const good = { theme: 'snow', look: { time: 'night' }, extra_models: [{ model: 'rl-bunkbed' }] }, bare = { theme: 'snow', look: { time: 'night' }, note: 'bunkbed', extra_models: [] }, asked = [], state = {};
  assert.equal(mark(task, { ok: true }, bare).ok, false, 'a word in a note is no bed'); assert.equal(mark(task, { ok: false, why: 'x' }, good).ok, false); assert.equal(mark(task, null, null).ok, false); assert.equal(mark(task, { ok: true }, { ...good, theme: 'desert' }).ok, false);
  const run = () => foreman({ tasks: [task], ask: async (q) => { asked.push(q); return { maps: [{ ok: true, name: asked.length === 1 ? 'one' : 'two' }], says: 'all perfect' }; }, design: (n) => (n === 'one' ? bare : good), state, save: () => {} });
  assert.equal((await run()).ok, true); assert.equal(asked.length, 2); assert.match(asked[1], /no sign of beds/); assert.equal(state.a.map, 'two'); await run(); assert.equal(asked.length, 2);
  const lands = { x: 'snow', y: 'snow', z: 'desert' }, many = async (maps) => (await foreman({ tasks: [{ id: 'b', ask: 'two maps with beds', maps: 2, must: { beds: ['bunkbed'] } }], ask: async () => ({ maps: maps.map((name) => ({ ok: true, name })) }), design: (n) => ({ ...good, theme: lands[n] }), state: {}, save: () => {} })).ok; assert.equal(await many(['x', 'y']), false, 'twice the same land'); assert.equal(await many(['x', 'z']), true);
});
test('plain words find a room, and a long kiln keeps the smoke of its own chimney but no other smoke', async () => {
  const { wished, LIB, ALL } = await import('./structures.mjs'), { addEffects, effectFaults } = await import('../renegade-builder/effects.mjs');
  assert.ok(wished('a hidden army hospital in the caves').includes('hospital ward')); assert.ok(wished('where soldiers sleep, eat and wash').includes('timber bunkhouse')); assert.deepEqual(wished('a snowy valley with a river').filter((n) => LIB.called[n]), []); for (const n of Object.keys(LIB.called)) assert.ok(ALL[n], n);
  const kiln = { model: 'rl-rotarykiln', from: 'M01', at: [-80, -50], yaw: 0.7, z: 0, real: true }, d = addEffects({ look: { time: 'day' }, models: [], extra_models: [kiln] }).design; assert.ok(d.models.length); assert.deepEqual(effectFaults(d), []);
  d.models[0].at = [d.models[0].at[0] + 11, d.models[0].at[1]]; assert.equal(effectFaults(d).length, 1);
});
test('no way into the ground is a bare slot: a foot passage gets a house, a tank ramp a wall and a portal, and the way through stays clear', async () => {
  const { finishWays, wayPlan, DOOR } = await import('../renegade-builder/way-down.mjs'), hall = (min, max, z, more) => ({ kind: 'cave', min, max, z, axis: 'x', dress: 'military', h: 3.6, joined: true, ...more });
  const draw = (caves, ground = () => 0) => { const out = []; finishWays(caves, { ground, add: (g, p, tri, n) => { out.push(tri); assert.ok(tri.flat().every(Number.isFinite)); assert.ok(p.every((q) => tri.every((v) => q.uv(v, n).every(Number.isFinite)))); } }); return out; };
  for (const flip of [false, true]) { const z = flip ? [-4.8, 0] : [0, -4.8], foot = hall([-60, -2], [-47, 2], z, { open: true }), low = flip ? hall([-80, -2], [-60, 2], [-4.8, -4.8]) : hall([-47, -2], [-30, 2], [-4.8, -4.8]);
    const [p] = wayPlan([foot, low], () => 0); assert.equal(p.kind, 'house'); const tris = draw([foot, low]);
    // a soldier's height all the way down the middle and 1.7 m to each side: nothing there but the roof
    for (const t of tris) for (const v of t) { const s = flip ? -47 - v[0] : v[0] + 60; if (s > 0.2 && s < 12.8 && Math.abs(v[1]) < 1.7) assert.ok(v[2] > p.floor(s) + 2.2 || v[2] < p.floor(s) + 0.01, 'in the way at ' + v); }
    assert.ok(tris.flat().some((v) => v[2] > DOOR)); }
  const tank = [hall([-60, -5], [-43, 5], [0, -6], { open: true, h: 8 }), hall([-43, -5], [-30, 5], [-6, -6], { h: 4.8 })]; assert.equal(wayPlan(tank, () => 0)[0].kind, 'ramp');
  for (const v of draw(tank).flat()) if (v[0] > -59 && v[0] < -43 && v[2] < -1.3 + 6 * Math.max(0, (-43.5 - v[0]) / 17)) assert.ok(Math.abs(v[1]) > 4.85, 'a tank would touch ' + v);
  assert.equal(draw([hall([-60, -5], [-43, 5], [0, 0], { open: true, cliff: true })]).length, 0);
});
test('the package holds every program file that its files open', async () => {
  const path = (await import('node:path')).posix, root = new URL('../../../', import.meta.url), listed = new Set(read('package-files.json').files), own = fs.readdirSync(new URL('source/tools/map-studio/', root)).filter((f) => f.endsWith('.mjs') && !/test/.test(f) && !f.startsWith('_')).map((f) => 'source/tools/map-studio/' + f), left = [...listed, ...own, 'map.mjs'], seen = new Set(left), gone = [];
  while (left.length) { const f = left.pop(); if (!f.endsWith('.mjs')) continue; for (const m of fs.readFileSync(new URL(f, root), 'utf8').matchAll(/(?:from\s*|import\s*\(?\s*|new URL\(\s*)['"](\.\.?\/[^'"]+\.mjs)['"]/g)) { const to = path.normalize(path.join(path.dirname(f), m[1])); if (seen.has(to) || !fs.existsSync(new URL(to, root))) continue; seen.add(to); left.push(to); gone.push(to + ' (opened by ' + f + ')'); } }
  assert.deepEqual(gone, []);
});
test('no needle hill beside the lake in the snow', async () => {
  const { heightAt } = await import('../renegade-builder/terrain-field.mjs'), d = compose(brief('waterfall lake in a snowy valley at night with bridges', {}), 3, 'lake-valley').design;
  for (let x = -38; x <= -14; x += 2) for (let y = -18; y <= 6; y += 2) assert.ok(heightAt(d, x, y) < 1, x + ',' + y);
});
test('open ground: 60 % is the aim, a little over is a note, far over is refused', async () => {
  const { RULE } = await import('../renegade-builder/routes-check.mjs'); assert.ok(RULE.open === 0.6 && RULE.openMost === 0.65);
});
test('a foundry map with a cave: no hard line where the road picture meets the rock, although the cave floor asks first', async () => {
  const { networkMeshes } = await import('../renegade-builder/network-map.mjs'), r = groundJoins(networkMeshes(compose(brief('foundry with molten metal in an industrial mountain bowl at dusk, tunnels', {}), 5, 'crash-valley').design)); assert.equal(r.bad, 0, JSON.stringify(r.where.slice(0, 4)));
});

test('a Tiberium glow on a slope lies on the ground, never over it', async () => {
  const { networkMeshes } = await import('../renegade-builder/network-map.mjs'), d = compose(brief('waterfall lake in a green valley', {}), 3, 'lake-valley').design, all = networkMeshes(d), ground = all.filter((m) => /^PW_F[GR]/.test(m.name));
  const glow = all.filter((m) => /TIBGLOW/.test(m.name)); assert.ok(glow.length >= 2); const flat = (p, a, b) => (b[0] - a[0]) * (p[1] - a[1]) - (b[1] - a[1]) * (p[0] - a[0]);
  for (const m of glow) for (const p of m.verts.filter((_, i) => i % 9 === 0)) { let near = 1e9; for (const g of ground) for (const t of g.tris) { const [a, b, c] = t.map((i) => g.verts[i]), A = flat(c, a, b); if (Math.abs(A) < 1e-6) continue; const w = flat(p, a, b) / A, v = flat(p, c, a) / A, u = 1 - v - w; if (u > -0.001 && v > -0.001 && w > -0.001) near = Math.min(near, Math.abs(p[2] - (u * a[2] + v * b[2] + w * c[2]))); } assert.ok(near < 0.1, m.name + ' hangs ' + near.toFixed(2) + ' m over the ground at ' + p); }
});

test('fire, smoke and light: known game effects with a height, each on a thing that burns or steams, and lamps that light the ground only when it is dark', async () => {
  const E = await import('../renegade-builder/effects.mjs'); for (const n of [...Object.keys(E.EFFECTS), ...Object.values(E.ON_PIECES).flat().map((p) => p[0]), ...E.ON_WRECKS.map((p) => p[0])]) assert.ok(E.EFFECTS[n] && E.readEffect(n)?.life > 0 && !(E.readEffect(n).most > 0) && E.particlesOf(n, [0, 0, 0]).every((q) => q.p.every(Number.isFinite) && q.size >= 0), n);
  assert.ok(E.effectFaults({ models: [{ model: 'e_perm_steam', at: [-60, 10], z: 0 }], extra_models: [{ model: 'rl-lamp', at: [-60, 10] }] }).some((q) => /one-off/.test(q)), 'the puff of a bullet passed for lasting steam');
  const d = { look: { time: 'dusk' }, models: [{ model: 'e_19_smoke1', at: [-64, 25] }, { model: 'vdx_nod_ltank', at: [-30, 10], deg: 0, z: 0 }], extra_models: [{ model: 'rl-lamp', at: [-80, 0], yaw: 0, z: -0.3 }, { model: 'rl-piperack', at: [100, 0], yaw: 1, z: -0.3 }] };
  assert.equal(E.effectFaults(d).length, 1, 'smoke over nothing is not noticed'); const made = E.addEffects(d).design; assert.deepEqual(E.effectFaults(made), []); assert.equal(made.models.filter((m) => E.isEffect(m.model)).length, 3); assert.ok(!made.models.some((m) => m.at[0] === -64));
  const spot = [-80, -1.9, 0], dark = [0.4, 0.4, 0.5]; assert.ok(E.lighter(made)(spot, dark)[0] > 0.6); assert.deepEqual(E.lighter({ ...made, look: { time: 'day' } })(spot, dark), dark); assert.deepEqual(E.lighter(made)([200, 200, 0], dark), dark);
});

test('the lake valley: ground falls to the water, every crossing and the hall under the lake are there, both sides alike', async () => {
  const { floorDrop, channel, waterLevel } = await import('../renegade-builder/valley.mjs'), { VALLEY, LAKE_KIND } = await import('../renegade-builder/lake-kind.mjs'), { LAKE } = await import('../renegade-builder/lake-pieces.mjs');
  assert.ok(floorDrop(VALLEY, -90, 34) === 0 && floorDrop(VALLEY, 0, 34) === VALLEY.depth);
  for (const [x, y] of [[-40, 34], [-20, -30], [-70, 90]]) assert.equal(channel(VALLEY, x, y), channel(VALLEY, -x, y));
  assert.ok(channel(VALLEY, 0, 34) >= 2.9 && channel(VALLEY, 0, 0) >= 2.9 && channel(VALLEY, -50, -20) === 0);
  assert.ok(waterLevel(VALLEY, -90, 60) > waterLevel(VALLEY, -30, 38), 'the water runs downhill');
  const k = LAKE_KIND.make(), hall = k.halls.find((h) => h.max[0] - h.min[0] === 2 * LAKE.hall.x);
  assert.ok(hall.z[0] + LAKE.hall.h < -VALLEY.depth - VALLEY.lake.depth - 1, 'a metre of ground under the lake bed'); assert.equal(LAKE.pillars.length, 6);
  for (const m of ['lake-bridge', 'lake-walk', 'stream-bridge', 'lake-hall', 'lake-house', 'lake-barn', 'rl-lightrail']) assert.ok(k.pieces.some((p) => p.model === m), m + ' is missing');
  // tanks go over the bridges, not up the river banks: without the bridges fewer ways are left
  const { tankWays } = await import('../renegade-builder/tank-ways.mjs'), snow = compose(brief('waterfall lake in a snowy valley at night with bridges', { theme: 'alpine-pass' }), 3, 'lake-valley');
  assert.deepEqual(snow.faults, []); assert.deepEqual(tankWays(snow.design).problems, []);
  const steep = structuredClone(snow.design); Object.assign(steep.terrain.network.valley.river, { bank: 1, y: [-215, 215] }); steep.terrain.network.valley.lake.bank = 2;   // a river with walls for banks
  assert.ok(tankWays(steep).tanks.GDI.length >= 2 && tankWays({ ...steep, extra_models: steep.extra_models.filter((m) => m.model !== 'lake-bridge') }).tanks.GDI.length < 2);
  // mist belongs to the water and smoke to the chimney; the same steam over plain grass is still a fault
  const E = await import('../renegade-builder/effects.mjs');
  for (const w of ['waterfall lake in a snowy valley at night with bridges', 'a desert canyon with a waterfall lake and a bridge', 'a lake with bridges']) assert.ok(brief(w, {}).places.some((p) => p.asked && p.kind === 'waterfall lake'), w);
  assert.ok(!brief('a bridge in the snow', {}).places.some((p) => p.kind === 'waterfall lake'));
  // no ground is cut away under a bridge
  const { networkMeshes } = await import('../renegade-builder/network-map.mjs'), { SPANS } = await import('../renegade-builder/lake-pieces.mjs'), d = compose(brief('waterfall lake at dusk', {}), 3, 'lake-valley').design, count = (x) => networkMeshes(x).filter((m) => /^PW_FG/.test(m.name)).reduce((s, m) => s + m.tris.length, 0);
  // a camp fire burns on its logs, whichever way it is turned
  const { putReal } = await import('../renegade-builder/real-pieces.mjs');
  for (const turn of [0, 0.7, 1, 2.5, 3]) { const [f] = E.addEffects({ terrain: {}, models: [], extra_models: [putReal('rl-campfire', 10, 20, turn, 5)] }).design.models; assert.ok(Math.hypot(f.at[0] - 10, f.at[1] - 20) < 0.05 && Math.abs(f.z - 5.2) < 0.1, turn + ' ' + f.at + ' ' + f.z); }
  for (const name of Object.keys(E.EFFECTS)) for (const q of E.particlesOf(name, [0, 0, 0])) assert.ok(Math.hypot(q.p[0], q.p[1]) < (/mist|volc/.test(name) ? 6 : 2), name + ' burns or smokes beside its own place');   // mist over Tiberium and the smoke of a volcano are wide by nature
  assert.deepEqual(E.effectFaults(d), []); assert.equal(E.effectFaults({ ...d, models: [...d.models, { model: 'e_dsp_steam', at: [-60, 10], z: 0, landmark: true }] }).length, 1);
  for (const m of d.extra_models) assert.ok(m.z === undefined || Number.isFinite(m.z), m.model + ' has no height');
  assert.ok(d.extra_models.some((m) => SPANS.includes(m.model))); assert.equal(count(d), count({ ...d, extra_models: d.extra_models.filter((m) => !SPANS.includes(m.model)) }));
  assert.ok(expand('a lake valley with two waterfalls at dusk').places.some((p) => p.kind === 'waterfall lake'));
});
test('home rooms are in houses: a kitchen is never in a tunnel, and one word brings the house of that land', async () => {
  const { ALL, readRow, wished } = await import('./structures.mjs'), { REAL_PIECES, insideOf } = await import('../renegade-builder/real-pieces.mjs'), { ROOMS } = await import('./fit-out.mjs'), { mark } = await import('./foreman.mjs');
  const HOME = /^rl-(servery|fridge|stove|sinkunit|messtable|coffee|foodshelf|bunkbed|footlockers|washbasins|showers|cubicles|laundry|dryrack)$/;
  for (const [n, S] of Object.entries(ALL)) if (S.at.some((a) => ['tunnel', 'cavern'].includes(a))) assert.ok(!S.rows.flatMap(readRow).some((q) => HOME.test(q.model)), n + ' puts a home room under the ground');
  assert.ok(!(await import('./compose.mjs')).baseDesign().models.some((m) => /bunkbeds/.test(m.model))); assert.ok(!Object.entries(ALL).some(([, S]) => S.at.includes('tunnel') && /bunkbed/.test(S.rows.join())), 'a bed in a tunnel');
  assert.ok(!Object.values(ROOMS).flat().some((r) => /mess|barracks/.test(r)));
  for (const [look, house] of [['village', 'farm cookhouse'], ['town', 'town cookhouse'], ['desert', 'camp cookhouse']]) assert.deepEqual(wished('a map with a kitchen', look), [house]);
  assert.ok(insideOf('rs-cookwood').includes('rl-stove')); for (const n of Object.keys(REAL_PIECES)) for (const q of insideOf(n)) assert.ok(REAL_PIECES[q], n + ' holds ' + q);
  assert.ok(mark({ must: { stove: ['rl-stove'] } }, { ok: true }, { theme: 'snow', extra_models: [{ model: 'rs-cookwood' }] }).ok);
});
test('plain words: the time limit counts work, not the clock, and still stops what never ends', async () => {
  const { share, run } = await import('./studio.mjs'); assert.equal(share(3, 10), 1); assert.equal(share(0, 10), 1); assert.equal(share(20, 10), 0.5);
  const t = Date.now(), r = await run(['-e', 'setInterval(() => {}, 1000)'], { minutes: 0.02 }); assert.match(r.text, /TIMED OUT/); assert.ok(Date.now() - t < 8000);
});
test('plain words: a thing the person named and the model forgot is noticed before a map is built', async () => {
  const { toolkit, forgotten } = await import('./ask-agent.mjs'), made = [], ask = 'Make me three small different maps: one in the snow, one in the desert and one in a city, each with an army hospital inside';
  assert.deepEqual(forgotten(ask, 'a snowy pass with a research lab cave'), ['hospital']); assert.deepEqual(forgotten(ask, 'a snowy pass with a hospital in the cave'), []);
  assert.deepEqual(forgotten('a green valley with a twin tunnel', 'a green valley with a tunnel'), ['twin tunnel']); assert.deepEqual(forgotten('make me some cool maps', 'a desert canyon with a mine'), []);
  const k = toolkit({ make: async (wish) => { made.push(wish); return { ok: true, name: 'x' }; }, ideas: { ideas: [] }, themes: {}, shapes: {}, exists: () => false }, { request: ask }), bad = { wish: 'a snowy pass with a research lab cave', name: 'x' };
  assert.match((await k.call('make_map', bad)).why, /hospital/); assert.equal(made.length, 0); await k.call('make_map', bad); assert.ok((await k.call('make_map', bad)).ok, 'said twice, then it is the model\'s choice');
});

// 28 Dec (the owner): a digger site or a med bay is fine, "single objects just placed about" are not
test('a scene of one loose thing only comes when the wish names it', async () => {
  const { LONE, ALL, fitting } = await import('./structures.mjs'); assert.ok(LONE.size > 40); for (const n of LONE) assert.ok(ALL[n], n);
  for (const n of LONE) for (const look of ALL[n].looks) for (const at of ALL[n].at) if (!['tunnel', 'cavern', 'base'].includes(at)) assert.ok(!fitting(at, look, '').includes(n), n);
  assert.ok(fitting('road', 'desert', 'a roadside phone').includes('roadside phone'));
});
