// 28 Dec 2026, the owner: the model on this computer must be able to do this too. No model is asked here: a fake one answers.
import test from 'node:test'; import assert from 'node:assert/strict'; import fs from 'node:fs'; import path from 'node:path'; import { fileURLToPath } from 'node:url';
import { KINDS, work, missing, find, joinRoads, oddOnes, remembered } from './workshop.mjs'; import { faultsOf, fitTogether } from '../renegade-builder/made-things.mjs'; import { inBase } from '../renegade-builder/base-doors.mjs';
const ROOT = fileURLToPath(new URL('../../../', import.meta.url)), T = JSON.parse(fs.readFileSync(path.join(ROOT, 'presets/workshop.json'), 'utf8')), copy = (v) => structuredClone(v), away = (r) => { for (const f of [r.file, r.picture]) if (f) fs.rmSync(path.join(ROOT, f), { force: true }); };
test('every kind is taught: how, an example and practice tasks', () => { for (const k of Object.keys(KINDS)) { assert.ok(T[k].how.length >= 5, k); assert.ok(T[k].good, k); assert.ok(T.drills.filter((d) => d.kind === k).length >= 2, k); } });
test('the example object and the example scene get full marks', async () => { for (const k of ['thing', 'scene']) { const d = KINDS[k].tidy ? await KINDS[k].tidy(copy(T[k].good)) : T[k].good; assert.deepEqual(await KINDS[k].mark(d, KINDS[k].name(d)), [], k); } });
test('the example base holds only what may stand in a base', async () => { for (const i of T.base.good.items) assert.ok(inBase(i.object), i.object); const d = copy(T.base.good); d.items[0].object = 'rl-drumrack'; assert.ok((await KINDS.base.mark(d, 'trial')).some((f) => /loose stuff/.test(f))); });
test('small gaps are closed by the program, big ones are told in plain words', () => {
  const t = copy(T.thing.good); t.parts[8].z = 2.6; assert.ok(faultsOf(t).some((f) => /floats/.test(f))); assert.deepEqual(faultsOf(fitTogether(t)), []);
  t.parts.push({ ...t.parts[0] }); assert.equal(fitTogether(t).parts.length, 9, 'a part drawn twice'); t.parts[4] = { ...t.parts[4], y: 3, y2: 3 }; assert.ok(faultsOf(fitTogether(t)).some((f) => /both ends lie on parts that stand/.test(f)));
  for (const p of t.parts) p.x += 5; assert.ok(!faultsOf(fitTogether({ ...t, parts: t.parts.slice(0, 4) })).some((f) => /middle/.test(f)));
});
test('a wrong draft is sent back with the reason, and the right one is kept for a person', async () => {
  const bad = copy(T.scene.good); bad.rows = [['rl-boat']]; bad.name = 'trial landing'; const good = { ...copy(T.scene.good), name: 'trial landing' }, told = [], turns = [{ things: ['boat', 'tent', 'camp fire', 'logs'] }, bad, good];
  const r = await work('scene', 'a woodman\'s landing by a lake', { look: false, sense: false, must: ['boat'], chat: async (m) => { told.push(m.at(-1).content); return JSON.stringify(turns.shift()); } });
  try { assert.equal(r.ok, true, JSON.stringify(r)); assert.equal(r.tries, 2); assert.match(told[2], /it has 1 objects/); assert.ok(fs.existsSync(path.join(ROOT, r.file))); assert.ok(!JSON.parse(fs.readFileSync(path.join(ROOT, 'presets/structures.json'), 'utf8')).structures['trial landing'], 'nothing goes in without a person'); } finally { away(r); }
});
test('what was asked for must be there; looking up finds the real thing', async () => { assert.deepEqual(missing({ rows: ['rl-boat'] }, ['boat|ship']), []); assert.equal(missing({}, ['boat']).length, 1); assert.ok((await find(['fishing boat', 'tent'])).has('rl-boat')); });
test('a thing is odd only when it is called odd twice, and that is no lesson for other places', async () => {
  const say = (odd) => { let n = 0; return async (m) => { const l = [...m[0].content.matchAll(/^(\d+)\. (.*)$/gm)], bad = odd[Math.min(n++, odd.length - 1)]; return { things: l.map(([, k, t]) => ({ number: +k, why: '', natural: !bad.test(t) })) }; }; }, d = { rows: ['rl-boat rl-roller'] };
  assert.deepEqual((await oddOnes('a fishing spot', d, 'scene', say([/oller/]))).map((o) => o[0]), ['rl-roller']); assert.deepEqual(await oddOnes('a fishing spot', d, 'scene', say([/oller|oat/, /ray/i])), []); assert.deepEqual(await oddOnes('a fishing spot', d, 'scene', say([/nothing/])), []);
  assert.deepEqual(remembered('scene', { scene: { a: { fault: 'rl-roller does not belong at a road repair: Odd', times: 9 }, b: { fault: 'it has 1 objects: use 4 to 8', times: 1 } } }), ['it has 1 objects: use 4 to 8']);
});
test('two roads that never meet are joined by the program', () => { const d = { roads: [{ path: [[-140, -80], [-60, -100], [0, -90]], half_width: 9 }, { path: [[-82, 30], [-40, 60], [0, 50]], half_width: 9 }] }, j = joinRoads(d); assert.deepEqual(j.roads[0].path[0], [-146, -84]); assert.equal(j.roads.length, 3); assert.deepEqual(j.roads[2].path.map((p) => p[0]), [0, 0]); });
test('a fourth copy of the same thing is left out', () => { const r = KINDS.scene.tidy({ rows: ['rl-mast rl-mast', ['rl-mast', 'rl-mast', 'dsp_sandbags']] }).rows; assert.deepEqual(r, ['rl-mast rl-mast', 'rl-mast dsp_sandbags']); });
