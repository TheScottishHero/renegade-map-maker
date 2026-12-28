// preset-library.test.mjs (7 Dec 2026): presets reproduce the reference map exactly, new presets cannot overlap, bad plans are refused.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { applyPresets, listPresets, skins } from './apply-preset.mjs';
import { loadMissionModels } from './mission-models.mjs';
import { checkLocks } from './sign-off.mjs';
import { planPreset } from './make-preset.mjs';
import { runPlan, freshName } from './local-preset-ai.mjs';
import { loadDesignFile } from './check-object-placement.mjs';

const read = (n) => JSON.parse(fs.readFileSync(new URL(`designs/${n}.design.json`, import.meta.url), 'utf8').replace(/^﻿/, ''));

// 26 Dec: recorded again. Since 13 Dec a site keeps 14 m clear of rock mounds; the old lake at -56,142 did not
test('farm-yard east plus lake west on the snow map gives the recorded design, the lake clear of every rock mound', () => {
  const { design } = applyPresets(read('mb-round-snow-single-1-1'), loadDesignFile('mb-round-snow-single-1-1'), [{ preset: 'farm-yard', side: 'east' }, { preset: 'lake', side: 'west' }]);
  const want = JSON.parse(fs.readFileSync(new URL('test-baselines/snow-lake-village.json', import.meta.url), 'utf8'));
  for (const lake of design.terrain.lakes) for (const m of design.terrain.network.rocks ?? []) for (const s of [-1, 1])
    assert.ok(Math.hypot(s * Math.abs(m.c[0]) - lake.c[0], m.c[1] - lake.c[1]) >= lake.r + (m.r ?? 5) + 13.9, 'lake too near the mound at ' + m.c);
  assert.deepEqual(design.terrain.lakes, want.lakes);
  assert.deepEqual(design.extra_models, want.extra_models);
  assert.deepEqual(design.models, want.models);
});

test('a new preset spaces its buildings so they cannot overlap', () => {
  const p = planPreset('test-hamlet', 'Test', ['cabin001', 'barn001', 'l01-f_house']);
  for (let i = 0; i < p.parts.length; i++) for (let j = i + 1; j < p.parts.length; j++)
    assert.ok(Math.hypot(p.parts[i].offset[0] - p.parts[j].offset[0], p.parts[i].offset[1] - p.parts[j].offset[1]) >= 18, i + ' ' + j);
});

test('plans naming unknown models or presets are refused', () => {
  assert.throws(() => planPreset('bad', 'Bad', ['castle']), /unknown model/);
  assert.throws(() => applyPresets(read('mb-round-snow-single-1-1'), loadDesignFile('mb-round-snow-single-1-1'), [{ preset: 'castle', side: 'east' }]), /unknown preset/);
  assert.throws(() => runPlan({ action: 'build', place: [] }), /nothing to build/);
  assert.ok(listPresets().length >= 2);
});

test('a plan that drops a side the request mentions is refused, and used or example names are replaced', () => {
  const plan = { action: 'build', name: 'x', place: [{ preset: 'lake', side: 'west' }] };
  assert.throws(() => runPlan(plan, { request: 'a lake on the left and the farm on the right', dry: true }), /east side/);
  assert.equal(freshName('short-lower-case-name'), 'preset-map');
  assert.equal(freshName('snow-lake-village-1'), 'snow-lake-village-1-2');
});

test('every saved building preset loads: models, looks, textures and props exist', () => {
  for (const p of listPresets().filter((x) => x.kind === 'buildings')) {
    const m = loadMissionModels(p.parts.map((h) => ({ from: h.from, model: h.model, at: [0, 0], ...(h.skin ? { skin: skins()[h.skin] } : {}) })), '../game-data');
    assert.equal(m.placements.length, p.parts.length, p.id);
    for (const q of p.props ?? []) assert.ok(fs.existsSync(new URL('../game-data/Archive/always/' + q.model + '.w3d', import.meta.url)), p.id + ' ' + q.model);
  }
});

test('a re-textured house is a separate model with the new wall texture and its own mesh names', () => {
  const m = loadMissionModels([{ from: 'M01', model: 'cabin001', at: [0, 0], skin: skins().stone }, { from: 'M01', model: 'cabin001', at: [9, 9] }], '../game-data');
  const [stone, plain] = m.placements;
  assert.notEqual(stone.stem, plain.stem);
  assert.ok(stone.meshes.every((x) => x.container.toLowerCase() === stone.stem));
  const text = m.files.find((f) => f.name === stone.stem + '.w3d').data.toString('latin1').toLowerCase();
  assert.ok(text.includes('l05_stone06.tga') && !text.includes('l01-woodplanks.tga'));
});

test('no signed-off preset has changed since it was approved', () => {
  assert.deepEqual(checkLocks().filter((x) => x.changed.length), []);
});
