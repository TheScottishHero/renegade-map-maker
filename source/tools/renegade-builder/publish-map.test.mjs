import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { publishMap } from './publish-map.mjs';

test('publishes named map files and atomically replaces latest contents', t => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'publish-map-'));
  t.after(() => fs.rmSync(root, { recursive: true, force: true }));
  const build = path.join(root, 'out', 'sample-v1');
  const maps = path.join(root, 'out', 'maps');
  const design = path.join(root, 'designs', 'mb-sample-1.design.json');
  fs.mkdirSync(build, { recursive: true }); fs.mkdirSync(path.dirname(design), { recursive: true });
  fs.writeFileSync(path.join(build, 'C&C_Peniswar.mix'), 'map-data');
  fs.writeFileSync(path.join(build, 'build-log.txt'), 'build log');
  fs.writeFileSync(design, '{"design":true}');
  fs.mkdirSync(path.join(maps, 'latest'), { recursive: true });
  fs.writeFileSync(path.join(maps, 'latest', 'old.txt'), 'old');

  const result = publishMap({ outputRoot: path.dirname(maps), name: 'sample', buildDir: build, designFile: design, now: new Date('2026-12-06T12:34:56.000Z') });
  for (const folder of [path.join(maps, 'sample'), path.join(maps, 'latest')]) {
    assert.equal(fs.readFileSync(path.join(folder, 'C&C_Peniswar.mix'), 'utf8'), 'map-data');
    assert.equal(fs.readFileSync(path.join(folder, 'build-log.txt'), 'utf8'), 'build log');
    assert.equal(fs.readFileSync(path.join(folder, 'sample.design.json'), 'utf8'), '{"design":true}');
    assert.match(fs.readFileSync(path.join(folder, 'INFO.txt'), 'utf8'), /Name: sample\nUTC: 2026-12-06T12:34:56.000Z/);
  }
  assert.match(fs.readFileSync(path.join(maps, 'latest', 'INFO.txt'), 'utf8'), /Latest: yes/);
  assert.ok(!fs.existsSync(path.join(maps, 'latest', 'old.txt')));
  assert.equal(result.mixSize, Buffer.byteLength('map-data'));
});

test('missing mix publishes nothing and leaves latest untouched', t => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'publish-map-missing-'));
  t.after(() => fs.rmSync(root, { recursive: true, force: true }));
  const maps = path.join(root, 'out', 'maps');
  fs.mkdirSync(path.join(maps, 'latest'), { recursive: true });
  fs.writeFileSync(path.join(maps, 'latest', 'keep.txt'), 'keep');
  const result = publishMap({ outputRoot: path.join(root, 'out'), name: 'missing', buildDir: path.join(root, 'empty'), designFile: path.join(root, 'absent.design.json') });
  assert.equal(result, null);
  assert.ok(!fs.existsSync(path.join(maps, 'missing')));
  assert.equal(fs.readFileSync(path.join(maps, 'latest', 'keep.txt'), 'utf8'), 'keep');
});
