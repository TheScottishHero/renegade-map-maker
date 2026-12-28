// asset-library.test.mjs: the night's data becomes a data-only library with presets, and pink textures are joined.
import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, rmSync, existsSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { load, sortWithAI, install, kit, find } from './asset-library.mjs';
import { findTexture } from './texture-find.mjs';
import { wasPink } from './catalogue-night.mjs';

const object = (id, over = {}) => ({ id, kind: 'model', from: 'M06', name: id.split(':')[1], picture: 'pictures/x.png', tags: { title: 'nod tower', tags: ['tower', 'nod'], use: 'look out', sure: true }, facts: { size: [4, 4, 12], tris: 100, textures: ['a.tga', 'b.tga'], problems: [] }, preset: 'presets/x.json', ...over });
const preset = (r) => ({ preset: { id: r.id.toLowerCase().replace(':', '-'), kind: 'buildings', parts: [{ from: r.from, model: r.name, offset: [0, 0] }] }, lifted: null });
const rows = [object('M06:one'), object('M06:two', { tags: { title: 'x', tags: [], sure: false } }), { id: 'M07:copy', dupOf: 'M06:one' }];

test('library holds data and presets but no pictures', () => {
  const lib = load(rows, preset);
  assert.equal(lib.objects['M06:one'].ready, true);
  assert.equal(lib.objects['M06:one'].category, 'tower');
  assert.equal(lib.objects['M06:two'].ready, 'unsure what it is');
  assert.deepEqual(lib.objects['M06:one'].copies, ['M07:copy']);
  assert.deepEqual(lib.textures['a.tga'].pairedWith, ['b.tga']);
  assert.ok(!/png|picture/.test(JSON.stringify(lib)));
  assert.equal(find(lib.objects, ['tower', 'ready']).length, 1);
});

test('a model sorting answer is only taken in allowed words', async () => {
  const { objects } = load(rows, preset);
  await sortWithAI(objects, async () => ({ 'M06:one': { category: 'bunker', side: 'martians' } }));
  assert.equal(objects['M06:one'].category, 'bunker');
  assert.equal(objects['M06:one'].side, 'nod');
});

test('ready ones install once and a kit lays parts side by side', () => {
  const { objects } = load(rows, preset), folder = mkdtempSync(join(tmpdir(), 'lib-'));
  assert.deepEqual(install(objects, ['tower'], folder), ['m06-one']);
  assert.ok(existsSync(join(folder, 'm06-one.json')));
  assert.deepEqual(install(objects, ['tower'], folder), []);
  assert.deepEqual(kit(objects, 'pair', ['M06:one', 'M06:two']).preset.parts.map((p) => p.offset[0]), [-3, 3]);
  rmSync(folder, { recursive: true });
});

test('a texture only another mission ships is found there', () => assert.equal(findTexture('l02_ice.tga', 'M06__Data').borrowed, 'M02'));

test('a drawing with a bare or missing texture is looked at again', () => {
  assert.ok(wasPink({ picture: 'p', facts: { missing: [], meshes: [{ hidden: false, textures: [] }] } }));
  assert.ok(!wasPink({ picture: 'p', facts: { missing: [], meshes: [{ hidden: true, textures: [] }] } }));
});
