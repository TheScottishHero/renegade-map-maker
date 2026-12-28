// gaps-check.test.mjs: the check says no to an object with a side missing, and looks at every built object of a map
import test from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync, spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { look, lookAll, piecesOf } from './gaps-check.mjs';
import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path';
import { unseen, work } from './unseen-faces.mjs';
import { PIECES } from './base-pieces.mjs';

const tool = fileURLToPath(new URL('./gaps-check.mjs', import.meta.url));
const box = ([x0, y0, z0], [x1, y1, z1]) => [[[x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1]], [[x0, y1, z0], [x1, y1, z0], [x1, y0, z0], [x0, y0, z0]], [[x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1]], [[x1, y1, z0], [x0, y1, z0], [x0, y1, z1], [x1, y1, z1]], [[x1, y0, z0], [x1, y1, z0], [x1, y1, z1], [x1, y0, z1]], [[x0, y1, z0], [x0, y0, z0], [x0, y0, z1], [x0, y1, z1]]].map((c) => ({ tex: 'metlside.tga', c }));

test('only built objects of a map are looked at, each one once', () => {
  assert.deepEqual(piecesOf({ models: [{ model: 'RL-Bench' }, { model: 'dsp_mrcrate' }], extra_models: [{ model: 'rl-bench' }, { model: 'rl-planks' }] }), ['rl-bench', 'rl-planks']);
});
test('a slit 1 cm wide between two planks stays closed at the back, and two that touch lose the faces between them', () => {
  const two = (gap) => [...box([0, 0, 0], [0.3, 0.1, 2]), ...box([0.3 + gap, 0, 0], [0.6 + gap, 0.1, 2])], between = [4, 11];
  assert.deepEqual(between.filter((n) => unseen(two(0.01)).has(n)), []); assert.deepEqual(between.filter((n) => unseen(two(0)).has(n)), between);
});
test('a face that shows at one corner stays; the back of a thin cloth is no cover', () => {
  const big = box([-1, -1, 0], [1, 1, 1]), on = box([-1, -1, 1], [0.9, 1, 2]); assert.ok(!unseen([...big, ...on]).has(0), 'the top shows along one side');
  const cloth = [[[0, 0, 1], [1, 0, 1], [1, 1, 1], [0, 1, 1]]].flatMap((c) => [{ tex: 'a.tga', c }, { tex: 'a.tga', c: [...c].reverse() }]); assert.equal(unseen(cloth).size, 0);
});
test('the pieces that once could be seen through are closed', async () => {
  const r = await lookAll(['rl-planks', 'rs-mantlets', 'rl-bridgestack', 'rl-tent', 'rl-palms', 'rl-skirack'].filter((n) => PIECES[n])); assert.ok(r.length >= 5); assert.deepEqual(r.filter((q) => q.bad).map((q) => q.name), []);
});
test('the command: 0 for a closed object, 2 for a name that is not there', () => {
  assert.match(execFileSync(process.execPath, [tool, 'rl-bench'], { encoding: 'utf8' }), /GAPS none: 1/); assert.equal(spawnSync(process.execPath, [tool, 'no-such-thing']).status, 2);
});
test('a kept answer is the same as a fresh one, a broken or missing one is worked out again, and glass counts as another shape', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'unseen-')), at = (x) => [...box([x, 0, 0], [x + 1, 1, 1]), ...box([x + 1, 0, 0], [x + 2, 1, 1])], faces = at(7.3), fresh = [...work(faces)]; assert.ok(fresh.length);
  assert.deepEqual([...unseen(faces, dir)], fresh); const [file] = fs.readdirSync(dir); assert.deepEqual(JSON.parse(fs.readFileSync(path.join(dir, file), 'utf8')).gone, fresh);
  const run = () => JSON.parse(execFileSync(process.execPath, ['--input-type=module', '-e', `import { unseen } from ${JSON.stringify(new URL('./unseen-faces.mjs', import.meta.url).href)}; console.log(JSON.stringify([...unseen(${JSON.stringify(faces)}, ${JSON.stringify(dir)})]))`], { encoding: 'utf8' }));
  assert.deepEqual(run(), fresh, 'read back by another process'); fs.writeFileSync(path.join(dir, file), '{"fa'); assert.deepEqual(run(), fresh, 'a broken file');
  unseen(faces.map((f) => ({ ...f, tex: 'lv8_bglas.tga*' })), dir); assert.equal(fs.readdirSync(dir).length, 2); fs.rmSync(dir, { recursive: true });
});
