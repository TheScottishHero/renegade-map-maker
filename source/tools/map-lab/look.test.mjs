import test from 'node:test'; import assert from 'node:assert';
import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path';
import { meshes, render, textureLoader } from './render-w3d.mjs';
import { describePictureAccuracy, STEPS } from './run-all.mjs';
import { score, recognition, validateAnswer, terrainSource, resultKey, resultRow, resultStatuses, ownerAccuracy, reviewHTML, PC_MODEL } from './look.mjs';
const tri = (z, tex) => ({ p: [[0, 0, z], [10, 0, z], [0, 10, z]], uv: [[0, 0], [1, 0], [0, 1]], tex });
const solid = (c, a) => ({ w: 1, h: 1, rgb: Buffer.from(c), a: a === undefined ? null : Buffer.from([a]) });
const middle = (r) => { const i = (Math.floor(r.size * 0.6) * r.size + Math.floor(r.size * 0.3)) * 3; return [...r.rgb.subarray(i, i + 3)]; };

test('the higher surface hides the lower one', () => {
  const r = render([tri(0, 'red'), tri(5, 'blue')], (n) => solid(n === 'red' ? [200, 0, 0] : [0, 0, 200]), { top: true, size: 64 });
  const [red, , blue] = middle(r); assert.ok(blue > 100 && red === 0);
});
test('see-through texels let what is behind show', () => {
  const r = render([tri(0, 'red'), tri(5, 'glass')], (n) => (n === 'red' ? solid([200, 0, 0]) : solid([0, 0, 200], 0)), { top: true, size: 64 });
  assert.ok(middle(r)[0] > 100);
});
test('agreement counts only clear measured cases', () => {
  const norms = { tree: { where: { outdoors: 98 } }, box: { where: { outdoors: 50 } } };
  const c = score([{ model: 'tree', setting: 'outdoors' }, { model: 'box', setting: 'indoors' }, { model: 'tree', setting: 'either' }], norms, [{ map: 'a', theme: 'snow' }], { a: { theme: 'desert' } });
  assert.deepEqual(c, { settingAgree: 1, settingOf: 1, themeAgree: 0, themeOf: 1 });
});

const chunk = (id, ...payload) => {
  const data = Buffer.concat(payload), header = Buffer.alloc(8);
  header.writeUInt32LE(id); header.writeUInt32LE(data.length, 4);
  return Buffer.concat([header, data]);
};
const numbers = (values, type = 'Float') => {
  const b = Buffer.alloc(values.length * 4);
  values.forEach((v, i) => b['write' + type + 'LE'](v, i * 4));
  return b;
};
const binding = (name, pivot) => {
  const b = Buffer.alloc(36); b.writeUInt32LE(pivot); b.write(name, 4);
  return chunk(0x704, b);
};
const pivot = (parent, xyz, quat) => Buffer.concat([Buffer.alloc(16), numbers([parent], 'Int32'), numbers([...xyz, 0, 0, 0, ...quat])]);
const texture = (name) => chunk(0x31, chunk(0x32, Buffer.from(name + '\0')));
const stage = (id, uv) => chunk(0x48, chunk(0x49, numbers([id], 'UInt32')), chunk(0x4a, numbers(uv)));
function meshFixture(material) {
  const head = Buffer.alloc(116);
  head.write('part', 8); head.write('object', 24);
  return chunk(0, chunk(0x1f, head), chunk(2, numbers([0, 0, 0, 1, 0, 0, 0, 1, 0])),
    chunk(0x20, numbers([0, 1, 2, 0, 0, 0, 0, 0], 'UInt32')), material);
}
const pass = (file) => chunk(0x24, chunk(0x30, texture(file)), chunk(0x38, stage(0, [0, 0, 1, 0, 0, 1])));

test('HLOD binds repeated mesh parts and accumulates parent rotation and translation', () => {
  const name = Buffer.alloc(36); name.write('hierarchy', 4);
  const lod = Buffer.alloc(40); lod.write('hierarchy', 24);
  const root = pivot(-1, [10, 20, 0], [0, 0, Math.SQRT1_2, Math.SQRT1_2]);
  const child = pivot(0, [2, 0, 0], [0, 0, 0, 1]);
  const other = pivot(0, [-2, 0, 0], [0, 0, 0, 1]);
  const raw = Buffer.concat([meshFixture(pass('wood.dds')), chunk(0x100, chunk(0x101, name), chunk(0x102, root, child, other)),
    chunk(0x700, chunk(0x701, lod), chunk(0x702, binding('object.part', 1), binding('object.part', 2)))]);
  const tris = meshes('', raw);
  assert.deepStrictEqual(tris.map((t) => t.p.map((p) => p.map(Math.round))), [
    [[10, 22, 0], [10, 23, 0], [9, 22, 0]], [[10, 18, 0], [10, 19, 0], [9, 18, 0]],
  ]);
});

test('base and secondary stages use the selected material table and their own UVs', () => {
  const raw = meshFixture(Buffer.concat([
    chunk(0x25, chunk(0x30, texture('unwanted.dds'))),
    chunk(0x24, chunk(0x30, texture('wood.dds'), texture('overlay.dds')),
      chunk(0x38, stage(1, [0.5, 0, 1, 0, 0, 1]), stage(0, [0, 0, 1, 0, 0, 1]))),
  ]));
  const [t] = meshes('', raw);
  assert.deepStrictEqual([t.tex, t.uv[0], t.extraTextures], ['overlay', [0.5, 0], ['wood']]);
});

test('material diagnostics distinguish missing resources and invalid files and accept grayscale TGA', (t) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'look-textures-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  fs.writeFileSync(path.join(dir, 'broken.dds'), 'bad');
  const grey = Buffer.alloc(19); grey[2] = 3; grey[12] = grey[14] = 1; grey[16] = 8; grey[18] = 97;
  fs.writeFileSync(path.join(dir, 'grey.tga'), grey);
  const load = textureLoader([dir]);
  assert.deepStrictEqual([...load('grey').rgb], [97, 97, 97]);
  const previousHash = load.hashes.get('grey');
  grey[18] = 81;
  fs.writeFileSync(path.join(dir, 'grey.tga'), grey);
  const refreshed = textureLoader([dir]);
  assert.deepStrictEqual([...refreshed('grey').rgb], [81, 81, 81]);
  assert.notStrictEqual(refreshed.hashes.get('grey'), previousHash);
  const r = render([{ ...tri(0, 'missing'), mesh: 'top', extraTextures: ['broken'] }], load, { size: 32, top: true });
  assert.deepStrictEqual(r.materialIssues.map((x) => [x.texture, x.meshes, x.reason]), [
    ['missing', ['top'], 'missing'], ['broken', ['top'], 'decode failed (broken.dds): invalid DDS header'],
  ]);
});

test('the explicit height cutaway exposes the floor while the overview keeps the roof', () => {
  const tris = [tri(0, 'floor'), tri(5, 'roof')], load = (n) => solid(n === 'floor' ? [200, 0, 0] : [0, 0, 200]);
  assert.deepStrictEqual(middle(render(tris, load, { size: 64, top: true })), [0, 0, 200]);
  assert.deepStrictEqual(middle(render(tris, load, { size: 64, top: true, cutawayZ: 3 })), [200, 0, 0]);
});

test('maps require a named source and the prompt asks for visible evidence with an unknown option', (t) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'look-map-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  fs.writeFileSync(path.join(dir, 'mp_city.w3d'), 'named terrain');
  fs.writeFileSync(path.join(dir, 'large_prop.w3d'), 'larger file'.repeat(20));
  const s = { maps: new Map([['city', dir], ['unmapped', dir]]), arch: [] };
  assert.strictEqual(terrainSource(s, 'city'), path.join(dir, 'mp_city.w3d'));
  assert.strictEqual(terrainSource(s, 'unmapped'), undefined);
  assert.match(recognition('map').prompt, /terrain overview.*Placed objects.*observable features/);
  assert.deepStrictEqual(validateAnswer('map', { theme: 'unknown', features: ['grey road'] }), { theme: 'unknown', features: ['grey road'] });
  assert.strictEqual(validateAnswer('map', { theme: 'desert', features: [] }).theme, 'unknown');
  assert.throws(() => validateAnswer('map', { theme: 'dunes', features: [] }), /invalid answer field theme/);
});

test('category validation flags a buggy tagged as a plant and retains the contradiction', () => {
  const mismatch = validateAnswer('model', { category: 'tree or plant', looksLike: 'Military buggy', setting: 'outdoors' });
  assert.strictEqual(mismatch.category, 'unknown');
  assert.deepStrictEqual(mismatch.category_issue, { reported: 'tree or plant', descriptionSuggests: 'wreck or vehicle' });
  assert.throws(() => validateAnswer('model', { category: 'weapon', looksLike: 'Tank', setting: 'outdoors' }), /invalid answer field category/);
  assert.strictEqual(validateAnswer('model', { category: 'wreck or vehicle', looksLike: 'Military buggy', setting: 'either' }).setting, 'either');
});

const photo = (name = 'dsp_table', kind = 'model') => ({ kind, name, source_hash: 'source', image_hash: 'image', renderer_version: 'renderer' });
test('source, pixels, renderer and model invalidate recognition and legacy or incomplete rows are superseded', () => {
  const p = photo(), result = resultRow(p, PC_MODEL, { category: 'furniture or equipment' });
  assert.notStrictEqual(resultKey(p, PC_MODEL), resultKey(p, PC_MODEL + '-other'));
  assert.notStrictEqual(resultKey(p, PC_MODEL), resultKey(p, PC_MODEL, 'future-prompt'));
  for (const field of ['source_hash', 'image_hash', 'renderer_version']) assert.notStrictEqual(resultKey(p, PC_MODEL), resultKey({ ...p, [field]: 'changed' }, PC_MODEL));
  assert.ok(result.prompt_version);
  const legacy = { model: 'dsp_table', looksLike: 'old' };
  const rows = [legacy, result, result];
  assert.deepStrictEqual(resultStatuses(rows, [p], PC_MODEL, 'model').map((r) => r.status), ['superseded', 'superseded', 'current']);
  assert.deepStrictEqual(resultStatuses(rows, [{ ...p, materialIssues: ['texture'] }], PC_MODEL, 'model').map((r) => r.status), ['superseded', 'superseded', 'superseded']);
  assert.deepStrictEqual(rows[0], legacy);
});

test('owner metrics keep the fixed labelled denominator, exclude material failures and track abstentions', () => {
  const pictures = [photo(), photo('dsp_chair'), { ...photo('vdx_nod_buggy'), exclusion: 'incomplete materials' }, photo('city', 'map')];
  const labels = { model: { dsp_table: { setting: 'either' }, dsp_chair: { setting: 'indoors' }, vdx_nod_buggy: { setting: 'outdoors' }, outside_sample: { setting: 'indoors' } },
    map: { city: { theme: ['city', 'industrial'] } } };
  const m = ownerAccuracy('model', 'setting', labels, [{ model: 'dsp_table', setting: 'either' }, { model: 'dsp_chair', setting: 'unknown' }], pictures);
  assert.deepStrictEqual([m.labelled, m.excluded, m.correct, m.covered, m.coverage], [2, 1, 1, 1, 0.5]);
  assert.deepStrictEqual(m.confusion, { either: { either: 1 }, indoors: { unknown: 1 } });
  assert.strictEqual(m.macroF1, 1 / 3);
  assert.strictEqual(ownerAccuracy('map', 'theme', labels, [{ map: 'city', theme: 'industrial' }], pictures).accuracy, 1);
  assert.strictEqual(ownerAccuracy('model', 'setting', {}, [], pictures).accuracy, null);
  const sheet = reviewHTML(pictures);
  assert.strictEqual((sheet.match(/<article /g) ?? []).length, 7);
  assert.match(sheet, /Save owner labels/);
  assert.match(sheet, /Scoring excluded: incomplete materials/);
});

test('pipeline accepts counted picture exclusions and displays unmeasured owner accuracy', () => {
  const step = STEPS.find((s) => s.name === 'map pictures seen by local AI');
  const work = { attempted: 2, completed: 1, failed: 0, exclusions: { map: { count: 1, reason: 'incomplete materials' } } };
  assert.match(step.check('WORK ' + JSON.stringify(work)), /1 of 2 completed.*incomplete materials/);
  assert.throws(() => step.check('WORK ' + JSON.stringify({ ...work, exclusions: {} })), /incomplete/);
  const pending = { labelled: 0, correct: 0 };
  const metrics = { [PC_MODEL]: { category: pending, setting: pending, theme: { labelled: 2, correct: 1 } } };
  assert.match(describePictureAccuracy(JSON.stringify({ metrics })), /category unmeasured, setting unmeasured, theme 1\/2/);
  assert.throws(() => describePictureAccuracy('{"settingAgree":30,"settingOf":51}'), /invalid owner accuracy/);
});
