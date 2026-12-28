import assert from 'node:assert/strict';
import { mkdir, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import { inventory } from './map-inventory.mjs';
import { claim, cli, geometry, merge, run, score } from './map-miner.mjs';
import { readDynamic, readLighting } from './map-miner-levels.mjs';

async function sandbox(t) {
  const dir = await mkdtemp(join(tmpdir(), 'renegade-miner-'));
  t.after(() => rm(dir, { recursive: true, force: true }));
  return dir;
}

test('CLI help and no arguments show usage, while invalid options are one-line errors', async () => {
  for (const args of [[], ['--help'], ['-h']]) {
    const lines = [];
    assert.equal(await cli(args, { log: (value) => lines.push(value), error: (value) => lines.push(value) }), 0);
    assert.match(lines.join('\n'), /run --worker pc\|mac --limit N\|all/);
    assert.match(lines.join('\n'), /merge \[--out path\]/);
    assert.match(lines.join('\n'), /node map-inventory\.mjs/);
  }
  const lines = [];
  assert.equal(await cli(['--bogus'], { log: () => {}, error: (value) => lines.push(value) }), 1);
  assert.equal(lines.length, 1);
  assert.match(lines[0], /^Invalid arguments:/);
});

test('CLI reports missing inventory with the exact inventory command and no stack trace', async () => {
  const out = await sandbox({ after: () => {} });
  const lines = [];
  assert.equal(await cli(['run', '--worker', 'pc', '--limit', '1', '--out', out], {
    log: () => {}, error: (value) => lines.push(value),
  }), 1);
  assert.equal(lines.length, 1);
  assert.match(lines[0], /node tools\/renegade-builder\/map-inventory\.mjs --out/);
  assert.doesNotMatch(lines[0], /ENOENT|stack|Error:/);
});

test('inventory hashes content, separates backup-only groups, and stops on rename indicators', async (t) => {
  const base = await sandbox(t);
  for (const dir of ['maps', 'stock', 'stock-mix', 'Renegade Data/Archive']) await mkdir(join(base, dir), { recursive: true });
  const put = (path, content) => writeFile(join(base, path), content);
  await put('maps/custom.mix', 'MIX1 custom');
  await put('maps/stock-copy.mix', 'MIX1 stock');
  await put('stock-mix/stock.mix', 'MIX1 stock');
  await put('Renegade Data/Archive/dupe.mix', 'MIX1 custom');
  await put('Renegade Data/Archive/only.mix', 'MIX1 other');
  await put('Renegade Data/Archive/save.zip', 'ignored');
  const config = { base, sources: ['maps'], out: join(base, 'out'), stockDir: join(base, 'stock'), stockMix: join(base, 'stock-mix') };
  const result = await inventory(config);
  assert.deepEqual(result.counts, {
    mixPaths: 4, primaryPaths: 2, backupPaths: 2, uniqueHashes: 3,
    duplicatePaths: 1, uniqueCustomMaps: 1, primaryStockNameVariants: 0, primaryStock: 1, backupOnlyHashes: 1,
  });
  assert.deepEqual(result.zipPaths, []);
  await put('maps/custom.mix.locked', '');
  await assert.rejects(inventory(config), /STOP: possible encryption/);
});

test('one worker claims a hash, including when an expired claim is replaced', async (t) => {
  const out = await sandbox(t);
  const hash = 'a'.repeat(64);
  const winners = () => Promise.all(['pc', 'mac'].map((w) => claim(out, hash, w)));
  const first = (await winners()).filter(Boolean);
  assert.equal(first.length, 1);
  await writeFile(join(out, 'claims', hash, '1.json'), '{}');
  const { utimes } = await import('node:fs/promises');
  await utimes(join(out, 'claims', hash, '1.json'), new Date(0), new Date(0));
  assert.deepEqual((await winners()).filter(Boolean).map((r) => r.slot), [2]);
});

test('triangle area and first-pass assignments are measured with source mesh provenance', () => {
  const result = geometry([{ name: 'road', v: [[0, 0, 0], [2, 0, 0], [0, 2, 0], [2, 2, 0]],
    t: [[0, 1, 2], [1, 3, 2]], names: ['asphalt.dds', 'second.tga'], texIds: [0, 1],
    uv: [[0, 0], [1, 0], [0, 1], [1, 1]],
  }]);
  assert.deepEqual(result.textures.map((x) => [x.texture, x.areaM2, x.meshAreasM2.road]), [['asphalt', 2, 2], ['second', 2, 2]]);
  assert.equal(Object.values(result.slopesM2)[0], 4); assert.match(Object.keys(result.slopesM2)[0], /^0-10$/);
  assert.equal(result.stretch.fraction, 0);
  assert.equal(score({ count: 3, apart: 8, wide: 10, deep: 10 }, 0, false).value, 10);
});

test('failed maps consume the limit, remain skipped, and appear in merge output', async (t) => {
  const base = await sandbox(t);
  for (const dir of ['maps', 'stock', 'stock-mix']) await mkdir(join(base, dir));
  const { writeMix } = await import('./mix-lib.mjs');
  writeMix(join(base, 'maps', 'A.mix'), [{ name: 'a.txt', data: Buffer.from('do not execute') }]);
  writeMix(join(base, 'maps', 'Z.mix'), [{ name: 'z.dll', data: Buffer.from('do not execute') }]);
  const out = join(base, 'out');
  await inventory({ base, out, sources: ['maps'], backups: [], stockDir: join(base, 'stock'), stockMix: join(base, 'stock-mix') });
  assert.equal(await run({ out, base, worker: 'pc', limit: 1 }), 1);
  await merge(out);
  const { results } = JSON.parse(await readFile(join(out, 'learnings.json'), 'utf8'));
  assert.deepEqual(results.map((r) => [r.status, r.path]), [['failed', 'maps/Z.mix']]);
  assert.equal(await run({ out, base, worker: 'pc', limit: 1, sha: results[0].sha256 }), 0);
});

test('UV stretch accumulates independently for each candidate mesh kind', () => {
  const road = { name: 'road01', v: [[0, 0, 0], [2, 0, 0], [0, 2, 0]], t: [[0, 1, 2]],
    names: ['asphalt.dds'], uv: [[0, 0], [1, 0], [0, 1]] };
  const wall = { ...road, name: 'wall02', uv: [[0, 0], [10, 0], [0, 1]] };
  const result = geometry([road, wall]);
  assert.equal(result.stretch.fraction, 0.5);
  assert.deepEqual([...result.stretchByKind], [
    ['ROAD', { uvSampleM2: 2, areaM2: 0 }], ['WALL', { uvSampleM2: 2, areaM2: 2 }],
  ]);
});

test('LDD spawner and WLT light transforms preserve their world positions', () => {
  const chunk = (id, payload, container = true) => {
    const header = Buffer.alloc(8);
    header.writeUInt32LE(id);
    header.writeUInt32LE(payload.length + (container ? 0x80000000 : 0), 4);
    return Buffer.concat([header, payload]);
  };
  const matrix = Buffer.alloc(48);
  matrix.writeFloatLE(12, 12);
  matrix.writeFloatLE(-4, 28);
  matrix.writeFloatLE(2.5, 44);
  const record = Buffer.concat([Buffer.from([1, 4, 8, 0, 0, 0, 3, 4, 9, 0, 0, 0, 2, 48]),
    matrix, Buffer.from([7, 48]), matrix]);
  const ldd = chunk(0x3c51c461, chunk(0x40000, chunk(0x36a82ea9, chunk(0x3c7f891d, chunk(0x3c7f88ce, record, false)))));
  assert.deepEqual(readDynamic(ldd, new Map([[9, 'Example']])).spawners,
    [{ node: 8, presetId: 9, preset: 'Example', at: [12, -4, 2.5], spawnPoints: [[12, -4, 2.5]] }]);
  assert.deepEqual(readLighting(chunk(0x800, chunk(0x801, chunk(0x802, matrix, false)))), [{ at: [12, -4, 2.5] }]);
});

test('bad inputs are recorded and skipped without stopping a later valid map', async (t) => {
  const base = await sandbox(t);
  const { open } = await import('node:fs/promises');
  const { hashFile } = await import('./map-inventory.mjs');
  const { maxMixBytes } = await import('./map-miner-audit.mjs');
  const { writeMix } = await import('./mix-lib.mjs');
  const out = join(base, 'out');
  await mkdir(out);
  await writeFile(join(base, 'Z-broken.mix'), 'MIX1 bad offsets');
  await writeFile(join(base, 'Y-empty.mix'), '');
  await writeFile(join(base, 'X-not-a-map.mix'), 'plain text');
  await writeFile(join(base, 'W-non-map.txt'), 'other text');
  const huge = await open(join(base, 'V-huge.mix'), 'w');
  try {
    await huge.write('MIX1');
    await huge.truncate(maxMixBytes + 1);
  } finally {
    await huge.close();
  }
  const block = (id, payload, container = false) => {
    const header = Buffer.alloc(8);
    header.writeUInt32LE(id);
    header.writeUInt32LE(payload.length + (container ? 0x80000000 : 0), 4);
    return Buffer.concat([header, payload]);
  };
  const header = Buffer.alloc(24);
  header.write('ground', 8);
  const vertices = Buffer.alloc(36);
  vertices.writeFloatLE(4, 12);
  vertices.writeFloatLE(4, 28);
  const triangle = Buffer.alloc(32);
  triangle.writeUInt32LE(1, 4);
  triangle.writeUInt32LE(2, 8);
  const model = block(0, Buffer.concat([block(0x1f, header), block(2, vertices), block(0x20, triangle)]), true);
  writeMix(join(base, 'A-valid.mix'), [{ name: 'ground.w3d', data: model }]);
  const maps = [];
  for (const relativePath of ['Z-broken.mix', 'Y-empty.mix', 'X-not-a-map.mix', 'W-non-map.txt', 'V-huge.mix', 'A-valid.mix']) {
    const { sha256 } = await hashFile(join(base, relativePath));
    maps.push({ sha256, eligible: true, classification: 'custom', copies: [{ relativePath }] });
  }
  await writeFile(join(out, 'inventory.json'), JSON.stringify({ maps }));
  const config = { base, out, worker: 'pc', limit: Infinity };
  assert.equal(await run(config), maps.length);
  const expected = [/MIX table offset outside archive/, /unexpected MIX header/, /unexpected MIX header/,
    /Unexpected inventory path/, /128 MiB/, null];
  for (const [i, { sha256 }] of maps.entries()) {
    const record = JSON.parse(await readFile(join(out, 'results', sha256 + '.json'), 'utf8'));
    if (expected[i]) {
      assert.equal(record.status, 'failed');
      assert.match(record.error, expected[i]);
    } else {
      assert.equal(record.status, 'done');
      assert.equal(record.archive[0].meshes[0].triangles, 1);
      assert.deepEqual(record.terrain.size, [4, 4, 0]);
    }
  }
  assert.equal(await run(config), 0);
});

test('waypoint fields round-trip from the builder formats', async () => {
  const { addWaypaths } = await import('./lsd-waypaths.mjs');
  const { readWaypoints } = await import('./map-miner-levels.mjs');
  const wrap = (id, data) => {
    const header = Buffer.alloc(8);
    header.writeUInt32LE(id);
    header.writeUInt32LE(data.length + 0x80000000, 4);
    return Buffer.concat([header, data]);
  };
  const blank = wrap(0x20000, wrap(0x4433221, wrap(0x1060635, Buffer.alloc(0))));
  const source = [[1, 2, 3], [4, 5, 6]];
  const routes = readWaypoints(addWaypaths(blank, [{ points: source, flags: 42 }]).data);
  assert.deepEqual(routes.points.map((p) => p.at), source);
  assert.equal(routes.paths[0].flags, 42);
  assert.deepEqual(routes.paths[0].pointIds, routes.points.map((p) => p.id));
  assert.deepEqual(routes.missingPointIds, []);
});


test('all MIX member tags and per-type counts survive even when map geometry is unusable', async (t) => {
  const base = await sandbox(t);
  const out = join(base, 'out'); await mkdir(out);
  const { writeMix } = await import('./mix-lib.mjs');
  const source = join(base, 'no-geometry.mix');
  writeMix(source, [{ name: 'readme.txt', data: Buffer.from('info') }, { name: 'texture.tga', data: Buffer.alloc(18) }]);
  const { hashFile } = await import('./map-inventory.mjs');
  const { sha256 } = await hashFile(source);
  await writeFile(join(out, 'inventory.json'), JSON.stringify({ maps: [{ sha256, eligible: true, classification: 'custom', copies: [{ relativePath: 'no-geometry.mix' }] }] }));
  await run({ out, base, worker: 'pc', limit: 1 });
  const record = JSON.parse(await readFile(join(out, 'results', sha256 + '.json'), 'utf8'));
  assert.equal(record.status, 'failed');
  assert.deepEqual(record.assets.files.map(f => f.name), ['readme.txt', 'texture.tga']);
  assert.deepEqual(record.assets.countsByType, { tga: 1, txt: 1 });
  assert.equal(record.assets.totalBytes, 22);
});
