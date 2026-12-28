// themes.test.mjs: every place type uses textures and models the game has, and the terrain really takes them.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { THEMES, TIMES, dress, lookOf } from './themes.mjs';
import { THINGS } from './zones.mjs';
import { networkMeshes } from './network-map.mjs';

const here = (p) => new URL(p, import.meta.url);
const base = JSON.parse(fs.readFileSync(here('designs/shaped-bases-4.design.json'), 'utf8').replace(/^﻿/, ''));
const have = new Set(fs.readdirSync(here('../game-data/Archive/always/')).map((f) => f.toLowerCase()));
const textures = (meshes) => new Set(meshes.flatMap((m) => m.passes.map((p) => p.texture.toLowerCase())));

test('every theme names textures, trees and clutter that exist', () => {
  for (const [name, t] of Object.entries(THEMES)) {
    for (const tex of Object.values(t.tex)) assert.ok(have.has(tex) || have.has(tex.replace('.tga', '.dds')), name + ': ' + tex);
    for (const m of t.trees) assert.ok(have.has(m + '.w3d'), name + ': ' + m);
    for (const f of t.fill) assert.ok(THINGS[f], name + ': ' + f);
  }
});

test('no look means snow by day, as before', () => {
  assert.equal(lookOf(base).ground, 'l02_snow.tga');
  assert.deepEqual(lookOf(base).tint, [1, 1, 1]);
});

test('a grass map by night has no snow left, and its ground is dimmed towards blue', () => {
  const d = dress(base, 'grass', 'night');
  assert.ok(!d.models.some((m) => m.model === 'pine_sno'));
  const meshes = networkMeshes(d);
  assert.deepEqual([...textures(meshes)].filter((t) => /snow|snw/.test(t)), []);
  assert.ok(textures(meshes).has('cc_grass1.tga'));
  const [r, g, b] = meshes.find((m) => /^PW_FG/.test(m.name)).light[0];
  assert.ok(r < 0.45 && b > r);
});

test('unknown theme or time is refused', () => {
  assert.throws(() => dress(base, 'moon'), /unknown theme/);
  assert.throws(() => dress(base, 'snow', 'noon'), /unknown time/);
  assert.equal(Object.keys(TIMES).length, 3);
});
