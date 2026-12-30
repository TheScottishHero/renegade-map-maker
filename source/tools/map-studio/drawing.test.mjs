import { fileURLToPath } from 'node:url';
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { markPlan, readingExam, inPercent, cleanPlan, layoutOf, planBrief, groundPlans, readPicture, loadPlan, checkPlan, planSvg, HOME } from './drawing.mjs';
import { LAKE_KIND, turnEast } from '../renegade-builder/lake-kind.mjs';
import { ALL as STRUCTURES } from './structures.mjs';
import { toOpenAI } from './local-model.mjs';

const base = (team, x, y) => ({ what: 'base', team, label: '', colour: '', x, y, w: 14, h: 40 }), thing = (what, x, y, more = {}) => ({ what, label: '', team: '', colour: '', x, y, w: 5, h: 5, ...more }), frame = { x0: 0, y0: 0, x1: 100, y1: 100 };
const lake = { frame, things: [base('GDI', 10, 50), base('Nod', 90, 50), thing('lake', 50, 50), thing('tiberium field', 38, 20, { colour: 'blue' }), thing('tiberium field', 62, 80, { colour: 'blue' }), thing('tiberium field', 38, 80, { colour: 'green', label: 'REF BLUE TIB' }), thing('tiberium field', 62, 20, { colour: 'green' }), thing('house', 42, 40), thing('barn', 58, 60), thing('bunker', 45, 8), thing('bunker', 55, 92)], roads: [] };
test('a picture in percent becomes metres, GDI west, north up', () => {
  const p = cleanPlan(lake), blue = p.things.find((t) => t.colour === 'blue' && t.side === 'west'); assert.ok(blue.at[0] < -50 && blue.at[1] > 60, String(blue.at)); assert.equal(p.layout, 'half-turn');
  assert.equal(p.things.filter((t) => t.colour === 'green').length, 2, 'what is painted counts before what is written');
});
test('GDI on the right, or at the bottom, is turned and never flipped', () => {
  const swap = cleanPlan({ frame, things: [base('Nod', 10, 50), base('GDI', 90, 50), thing('house', 70, 20)], roads: [] }).things[0]; assert.ok(swap.at[0] < 0 && swap.at[1] < 0, String(swap.at));   // right and up from Nod's view is left and down after half a turn
  const up = cleanPlan({ frame, things: [base('GDI', 50, 90), base('Nod', 50, 10), thing('house', 20, 65)], roads: [] }).things[0]; assert.ok(up.at[0] < 0 && up.at[1] > 0, String(up.at));   // on the left hand of somebody leaving the GDI base
});
test('mistakes small models make are put right: fields called bases, counting to 1000, a road called a river, a frame round the bases only', () => {
  const p = cleanPlan({ frame: { x0: 50, y0: 400, x1: 950, y1: 600 }, things: [base('GDI', 100, 500), base('Nod', 900, 500), { ...base('GDI', 350, 200), label: 'WF Blue Tib Field', colour: 'blue' }, thing('river', 500, 600, { label: 'road' })], roads: [] });
  assert.deepEqual(p.things.map((t) => t.what), ['tiberium field']); assert.ok(p.things[0].at[1] < 165 && p.things[0].at[1] > 60, String(p.things[0].at));
});
test('each answer is put into percent on its own: things counted to 100, water to 1000, roads as parts of one', () => {
  assert.equal(inPercent([{ x: 300, y: 480 }])[0].x, 30); assert.equal(inPercent([{ x: 30, y: 48 }])[0].x, 30); assert.equal(inPercent([{ x: 0.3, y: 0.9 }])[0].x, 30);
  const p = cleanPlan({ frame, things: [base('GDI', 10, 50), base('Nod', 90, 50), { ...base('GDI', 45, 50), label: 'Underlake Tunnels' }], roads: [{ kind: 'road', label: '', points: [[100, 500], [900, 500]] }, { kind: 'road', label: 'WATERFALL RIVER', points: [[1, 2], [3, 4]] }] }); assert.deepEqual(p.things.map((t) => t.what), ['lake']); assert.equal(p.roads.length, 1); assert.ok(Math.abs(p.roads[0].path[0][0] + 225) < 2);
});
test('bases seen a little off do not push the whole map to one side', () => { const p = cleanPlan({ frame, things: [base('GDI', 25, 40), base('Nod', 80, 40), thing('bridge', 50, 30), thing('cave', 45, 50, { label: 'Underlake tunnels w/ pillars' })], roads: [] }); assert.equal(p.things[0].at[0], 0); assert.equal(p.things[1].what, 'lake'); });
test('mirror, half-turn and free are told apart', () => {
  const t = (side, x, y, what = 'house') => ({ what, side, at: [x, y] }); assert.equal(layoutOf([t('west', -60, 80), t('east', 60, 80)]), 'mirror'); assert.equal(layoutOf([t('west', -60, 80), t('east', 60, -80)]), 'half-turn'); assert.equal(layoutOf([t('west', -60, 80), t('east', 60, 0, 'bunker')]), 'free');
});
test('a lake drawn half round: each thing stands on its own side, and what is not kept is said', async () => {
  const b = await planBrief(cleanPlan(lake)); assert.equal(b.shape, 'lake-valley');
  assert.deepEqual(b.arrange, { west: { north: 'blue', south: 'green', homes: [{ is: 'lake-house', at: 'north' }], bunker: 'north' }, east: { south: 'blue', north: 'green', homes: [{ is: 'lake-barn', at: 'south' }], bunker: 'south' } });
  assert.match(b.changed.join(), /bases .* mirrored, not turned/);
  const m = LAKE_KIND.make({}, { arrange: b.arrange }), on = (re) => m.pieces.filter((p) => re.test(p.model)).map((p) => p.model + ' ' + p.only); assert.deepEqual(on(/lake-(house|barn)|pillbox/).sort(), ['lake-barn east', 'lake-house west', 'rl-pillbox east', 'rl-pillbox west']);
  const N = turnEast({ greens: [{ c: [-72, -36], r: 9 }, { c: [-10, -10], r: 5 }] }, b.arrange); assert.deepEqual(N.greens.map((g) => g.c), [[-10, -10], [-68, 108]]);
});
test('drawn roads become a ground plan tied to both ways out of the base, the first one that passes is taken', async () => {
  const p = JSON.parse(fs.readFileSync(new URL('../../../drawings/examples/threeroads.json', import.meta.url), 'utf8')), all = groundPlans(p); assert.ok(all.length > 2);
  for (const { shape } of all) { const starts = shape.strokes.map((s) => String(s.path[0])); assert.ok(starts.includes('-146,-84') && starts.includes('-82,30')); assert.ok(shape.strokes.every((s) => s.path.every(([x]) => x <= 0))); assert.deepEqual(shape.back.at(-1), [-240, 96]); }
  let n = 0; const b = await planBrief(p, { drawShape: async () => ({ ok: ++n === 3, open: 0.4, problems: ['x'] }) }); assert.equal(b.shape, 'drawn'); assert.match(b.changed.join(), /added/);
  const no = await planBrief(p, { drawShape: async () => ({ ok: false, open: 0.7 }) }); assert.equal(no.shape, undefined); assert.match(no.changed.join(), /drawn roads were not used/);
});
test('houses, barns and bunkers of a drawing are real buildings that fit the country', () => { for (const byLook of Object.values(HOME)) for (const [look, n] of Object.entries(byLook)) assert.ok(STRUCTURES[n]?.looks.includes(look), n + ' ' + look); });
test('the lake is found by the question about water alone; a picture with nothing on it is a fault; a plan is saved, drawn and read again', async () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'plan-')), pic = path.join(dir, 'my plan.png'); fs.writeFileSync(pic, 'x');
  const chat = async ([m]) => ({ content: /Look only at the water/.test(m.content) ? '```json\n{"water":[{"what":"lake","label":"","x":50,"y":50,"w":20,"h":20}]}\n```' : /List the ways/.test(m.content) ? '{"roads":[]}' : JSON.stringify({ frame, things: lake.things.filter((t) => t.what !== 'lake') }) });
  const got = await loadPlan(pic, { root: dir, chat }); assert.ok(got.plan.things.some((t) => t.what === 'lake')); assert.ok(fs.readFileSync(got.file.replace('.json', '.svg'), 'utf8').startsWith('<svg')); assert.equal((await loadPlan('my-plan', { root: dir })).plan.layout, 'half-turn');
  await assert.rejects(readPicture(pic, { chat: async () => ({ content: '{"frame":{},"things":[],"roads":[],"water":[]}' }) }), /saw nothing/); await assert.rejects(loadPlan('none.png', { root: dir }), /no picture or plan/); fs.rmSync(dir, { recursive: true });
});
test('a plan written by hand is checked, and names cannot break the little drawing', () => { assert.match(checkPlan({ things: [{ what: 'castle', at: [0, 0] }, { what: 'house', at: [900, 0] }] }).join(), /thing 1: what.*thing 2 needs at/); assert.ok(!planSvg({ things: [{ what: 'house', at: [0, 0], label: '<script>' }] }).includes('<script>')); });
test('a jpg goes to the model as a jpg', () => assert.match(toOpenAI([{ role: 'user', content: 'x', images: ['/9j/AAA'] }])[0].content[1].image_url.url, /^data:image\/jpeg/));
test('the reading exam marks what was seen, missed and made up', async () => {
  const w = cleanPlan(lake), g = { ...w, things: w.things.filter((t) => t.what !== 'barn').concat({ what: 'cave', side: 'west', end: 'north', at: [-9, 9] }) }; assert.deepEqual(markPlan(w, w).missed, []); const m = markPlan(w, g); assert.deepEqual([m.of - m.right, m.missed, m.invented], [1, ['barn east south'], ['cave west']]);
  const e = await readingExam(fileURLToPath(new URL('../../../', import.meta.url)), { chat: async () => ({ content: '{}' }), only: 'sketch' }); assert.equal(e.ok, false); assert.match(e.drawings['sketch.png'].missed[0], /saw nothing/);
});
test('the report never says "as drawn" of what nobody drew, and owns up to a lake that is not frozen', async () => {
  const thing = (what, at, label = '') => ({ what, at, label, side: 'middle', end: 'middle' }), { brief: _, ...r } = await planBrief({ things: [thing('lake', [0, 0], 'FROZEN LAKE'), thing('bridge', [0, 70])], roads: [], layout: 'mirror' }, { drawShape: async () => null }).then((q) => ({ brief: null, ...q })), all = JSON.stringify(r);
  assert.match(all, /not drawn, but every lake valley has it: a waterfall[^"]*pillared hall/); assert.match(all, /open water, not ice/);
});
test('a bridge or a cave of a drawing without a lake is told to stand elsewhere', async () => {
  const p = JSON.parse((await import('node:fs')).readFileSync(new URL('../../../drawings/examples/threeroads.json', import.meta.url), 'utf8')), r = await planBrief(p, { drawShape: async () => ({ ok: false }), look: 'desert' }); assert.match(r.changed.join('|'), /bridge, cave: asked for, but/);
});
test('every building a drawing can ask for exists and belongs in its country', async () => {
  const { HOME } = await import('./drawing.mjs'), fs = await import('node:fs'), all = JSON.parse(fs.readFileSync(new URL('../../../presets/structures.json', import.meta.url))), list = Object.values(all).find((v) => v && v['concrete watch']?.rows) ?? all;
  for (const [what, by] of Object.entries(HOME)) for (const [look, name] of Object.entries(by)) assert.ok(list[name]?.looks.includes(look), what + ' in ' + look + ': ' + name);
  assert.ok(HOME.bunker.city);
});
