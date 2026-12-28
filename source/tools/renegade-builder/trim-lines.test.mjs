// trim-lines.test.mjs (7 Dec 2026, the owner: "I need some lines around them"): dark outline strips, kept as an option (no model uses them now).
import test from 'node:test';
import assert from 'node:assert/strict';
import { fileURLToPath } from 'node:url';
import { loadMissionModels } from './mission-models.mjs';
import { outline, trimChunk } from './trim-lines.mjs';

test('outline strips are drawn only: they have edges to follow and no collision', () => {
  const r = loadMissionModels([{ from: 'M01', model: 'wall-high', at: [0, 0], solid: true }], fileURLToPath(new URL('../game-data', import.meta.url)));
  const data = r.files.find((f) => f.name.toLowerCase() === 'wall-high.w3d').data, chunk = trimChunk(data, 'wall-high');
  assert.ok(outline(data).length > 4 && chunk.length > 200);
  assert.equal(chunk.readUInt32LE(8 + 8 + 4) & 0x10, 0);
});

test('a seam across a flat wall is not outlined', () => {
  const r = loadMissionModels([{ from: 'M01', model: 'wall-high', at: [0, 0], solid: true }], fileURLToPath(new URL('../game-data', import.meta.url)));
  assert.equal(outline(r.files.find((f) => f.name.toLowerCase() === 'wall-high.w3d').data).filter(([a, b]) => Math.abs(a[1]) === 0.5 && a[1] === b[1] && a[0] !== b[0] && a[2] !== b[2]).length, 0);
});
