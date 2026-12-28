// drawn-meshes.test.mjs (7 Dec 2026): pins that bone offsets are applied, using the real game models the owner saw floating.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { drawnMeshes, turn } from './drawn-meshes.mjs';

const load = (m) => drawnMeshes(fs.readFileSync(new URL('../game-data/Archive/always/' + m + '.w3d', import.meta.url)));
const bottom = (m) => Math.min(...load(m).map((x) => x.min[2]));

test('a quarter turn about z moves x onto y', () => {
  const v = turn([0, 0, Math.SQRT1_2, Math.SQRT1_2], [1, 0, 0]);
  assert.ok(Math.abs(v[0]) < 1e-6 && Math.abs(v[1] - 1) < 1e-6);
});
test('cryo tank, AC unit, drum stack and rock4 stand near their origin once bones are applied', () => {
  for (const m of ['dsp_cryobig', 'dsp_drumstack1', 'dsp_rock4']) assert.ok(Math.abs(bottom(m)) < 0.2, m + ' bottom ' + bottom(m));
  assert.ok(bottom('dsp_big_ac') > -1, 'big_ac bottom ' + bottom('dsp_big_ac'));
});

test('every ground prop in a preset stands on its own origin (wall signs and roof units are refused)', () => {
  const dir = new URL('preset-library/', import.meta.url);
  for (const f of fs.readdirSync(dir).filter((x) => x.endsWith('.json'))) {
    const p = JSON.parse(fs.readFileSync(new URL(f, dir), 'utf8').replace(/^﻿/, ''));
    // the Nod console's origin is in its middle; applyPresets lifts it by that much (checked below)
    for (const prop of p.props ?? []) if (prop.model !== 'o_nod_console-o') assert.ok(Math.abs(bottom(prop.model)) < 0.15, f + ' ' + prop.model + ' ' + bottom(prop.model));
  }
});

test('a prop whose origin is in its middle is lifted to stand on the floor', async () => {
  const { applyPresets } = await import('./apply-preset.mjs'), { loadDesignFile } = await import('./check-object-placement.mjs'), n = 'mb-round-snow-single-1-1';
  const { design } = applyPresets(loadDesignFile(n), loadDesignFile(n), [{ preset: 'room-command-center', side: 'west' }], { level: true });
  const table = design.models.find((m) => m.model === 'dsp_table' && m.z !== undefined), desk = design.models.find((m) => m.model === 'o_nod_console-o');
  assert.ok(Math.abs(desk.z + bottom(desk.model) - (table.z + bottom('dsp_table'))) < 0.02, 'console at ' + desk.z);
});
