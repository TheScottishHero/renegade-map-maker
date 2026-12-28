import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { kitIdentity, mergeGroups, groupRows, placementFits, runVisionBatch, reviewPage } from './kits.mjs';
import { index, below } from './measure-more.mjs';

import { measurementCounts, materialContext, baseHeights } from './measure-more.mjs';
import { checkWork, cycle, STEPS } from './run-all.mjs';
import { checkCounts, checkedBatch, acquireLock, lockOwner, readJournal, appendJournal, atomicWrite, parseModelJson, gameRunning,
  fingerprint, waitWhileGame, guardedCommand } from './pipeline-io.mjs';
import { reusableLesson } from './lesson-claims.mjs';

function temporary(t) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'pipeline-test-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  return dir;
}

const row = (x, extra = {}) => ({ map: 'a', model: 'dsp_gtcrys', kind: 'crystal', stock: true, x, y: 0, z: 0, yaw: 0, size: { w: 1, l: 1, h: 1 }, ...extra });

test('vision batches update selected kits without dropping catalogue or reviews', async t => {
  const out = fs.mkdtempSync(path.join(os.tmpdir(), 'kits-vision-test-'));
  t.after(() => fs.rmSync(out, { recursive: true, force: true }));
  const kits = Array.from({ length: 6 }, (_, i) => ({ id: `k${i}`, label: 'crate', props: [row(i)], ai: { status: 'unasked' }, review: { decision: i === 5 ? 'keep' : 'unreviewed', score: null, note: 'saved owner note' } }));
  fs.writeFileSync(path.join(out, 'kits.json'), JSON.stringify({ schema: 1, verification: 'saved', kits }));
  globalThis.fetch = async () => ({ ok: true, json: async () => ({ response: '{"theme":"snow","note":"white"}', model: 'fixture-vision' }) });
  t.after(() => { delete globalThis.fetch; });
  await runVisionBatch({ out, limit: 2 });
  const saved = JSON.parse(fs.readFileSync(path.join(out, 'kits.json'), 'utf8'));
  assert.equal(saved.kits.length, 6);
  assert.equal(saved.kits.filter(k => k.ai.status === 'answered').length, 2);
  assert.deepEqual(saved.kits[5].review, kits[5].review);
  assert.equal(saved.verification, 'saved');
});

test('review page generation retains unrelated saved pictures', t => {
  const out = fs.mkdtempSync(path.join(os.tmpdir(), 'kits-page-test-'));
  t.after(() => fs.rmSync(out, { recursive: true, force: true }));
  fs.mkdirSync(path.join(out, 'pictures'));
  fs.writeFileSync(path.join(out, 'pictures', 'owner-evidence.png'), 'kept');
  reviewPage({ out, kits: [] });
  assert.equal(fs.readFileSync(path.join(out, 'pictures', 'owner-evidence.png'), 'utf8'), 'kept');
});

test('kit IDs include arrangement, elevation, rotation, and context', () => {
  const a = [row(0), row(2, { model: 'dsp_gtcrys', z: 5, yaw: 20 })];
  const b = [row(0), row(2, { model: 'dsp_gtcrys', z: 0, yaw: 0 })];
  assert.notEqual(kitIdentity(a), kitIdentity(b));
  const groups = groupRows([row(0), row(2, { model: 'crate_a' }), row(20, { map: 'b' }), row(23, { map: 'b', model: 'crate_a' })]);
  assert.notEqual(mergeGroups(groups)[0].id, mergeGroups(groups)[1].id);
  const vertical = groupRows([row(0), row(2, { model: 'crate_a', z: 5 }), row(0, { map: 'b' }), row(2, { map: 'b', model: 'crate_a' })]);
  assert.equal(mergeGroups(vertical).length, 2);
});

test('kit clearance spans elevations, rotates footprints, and rejects unknown bounds', () => {
  const kit = { context: { where: 'outdoors' }, props: [row(0), row(1, { z: 4, size: { w: 1, l: 1, h: 1 } })] };
  assert.equal(placementFits(kit, { where: 'outdoors', headroomM: 2 }), false);
  const turned = { context: { where: 'outdoors' }, props: [row(0, { size: { w: 4, l: 1, h: 1 }, turn: 90 })] };
  assert.equal(placementFits(turned, { where: 'outdoors', widthM: 2, lengthM: 4 }), true);
  assert.equal(placementFits({ ...turned, props: [row(0, { size: null })] }, { where: 'outdoors' }), false);
});

test('floor measurement picks supporting surface below the prop, not one above it', () => {
  const tris = [
    [[0, 0, 2.951], [10, 0, 2.951], [10, 10, 2.951], 'floor'],
    [[0, 0, 4.469], [10, 0, 4.469], [10, 10, 4.469], 'ceiling'],
  ].flatMap(([a, b, c, tex]) => [[a, b, c, tex], [[0, 0, a[2]], c, [0, 10, a[2]], tex]]);
  assert.equal(below(index(tris), { x: 3, y: 4, z: 2.97 }).floorGapM, 0.02);
});

test('pipeline rejects failure lines, partial batches, duplicate answers and unexpected omissions', () => {
  const expected = [{ texture: 'snow' }, { texture: 'grass' }];
  assert.throws(() => checkWork('FAIL breakdown a\nWORK {"attempted":1,"completed":1,"failed":0}'), /failure/);
  assert.throws(() => checkWork('batch 1 answers 0'), /summary/);
  assert.throws(() => checkWork('WORK {"attempted":2,"completed":1,"failed":0}'), /incomplete/);
  assert.throws(() => checkedBatch(expected, [], 'texture', () => true), /incomplete/);
  assert.throws(() => checkedBatch(expected, [expected[0], expected[0]], 'texture', () => true), /duplicate/);
  assert.deepEqual(checkedBatch(expected, expected, 'texture', () => true), expected);
  const known = { ...row(1), map: 'autumn_valley' };
  const unexpected = { ...row(2), map: 'new-map' };
  assert.equal(checkCounts(measurementCounts([known], [], ['autumn_valley'])).exclusions.autumn_valley.count, 1);
  const knownPartial = [{ ...known, model: 'dsp_a', x: 1 }, { ...known, model: 'dsp_b', x: 2 }];
  const knownMeasured = [{ ...knownPartial[0], headroomM: null }];
  assert.equal(checkCounts(measurementCounts(knownPartial, knownMeasured, [])).exclusions.autumn_valley.count, 1);
  assert.throws(() => checkCounts(measurementCounts([unexpected], [], ['new-map'])), /incomplete/);
  assert.throws(() => checkCounts(measurementCounts([{ ...unexpected, x: 3 }], [], [])), /incomplete/);
  assert.throws(() => checkCounts(measurementCounts([row(1), row(2)], [row(1), row(1)], [])), /incomplete/);
});

test('same-size source edits and stale or failed lesson records invalidate reuse', t => {
  const dir = temporary(t);
  const source = path.join(dir, 'map.w3d');
  fs.writeFileSync(source, 'old');
  const before = fs.statSync(source);
  const input = { key: fingerprint([source]), version: '1' };
  const saved = { facts: { props: 12 }, ai: { ideas: [] }, input, rowsKey: 'rows-v1' };
  assert.equal(reusableLesson(saved, input, 'rows-v1'), true);
  fs.writeFileSync(source, 'new');
  fs.utimesSync(source, before.atime, before.mtime);
  assert.equal(reusableLesson(saved, { ...input, key: fingerprint([source]) }, 'rows-v1'), false);
  assert.equal(reusableLesson(saved, input, 'rows-v2'), false);
  assert.equal(reusableLesson({ ...saved, ai: { error: 'timeout' } }, input, 'rows-v1'), false);
  assert.equal(reusableLesson({ ...saved, ai: null }, input, 'rows-v1'), false);
});

test('runner has one live lock owner and recovers an interrupted journal tail', async t => {
  const dir = temporary(t);
  const lock = path.join(dir, 'run-all.lock');
  fs.writeFileSync(lock, String(process.pid));
  const contenders = await Promise.all([acquireLock(lock), acquireLock(lock)]);
  const winners = contenders.filter(Boolean);
  try {
    assert.equal(winners.length, 1);
    assert.equal(await lockOwner(lock), process.pid);
  } finally { for (const release of winners) release(); }
  assert.equal(await lockOwner(lock), null);
  const journal = path.join(dir, 'journal.jsonl');
  fs.writeFileSync(journal, '{"id":1}\n{"id":');
  assert.deepEqual(readJournal(journal), [{ id: 1 }]);
  appendJournal(journal, { id: 2 });
  assert.deepEqual(readJournal(journal), [{ id: 1 }, { id: 2 }]);
  const interrupted = fs.readdirSync(dir).find(f => f.startsWith('journal.jsonl.interrupted-'));
  assert.equal(fs.readFileSync(path.join(dir, interrupted), 'utf8'), '{"id":');
  const report = path.join(dir, 'report.json');
  atomicWrite(report, '{"old":true}');
  atomicWrite(report, '{"new":true}');
  assert.deepEqual(JSON.parse(fs.readFileSync(report)), { new: true });
});

test('STOP during a game wait prevents launch and a game appearing cancels a live child', async () => {
  let stopped = false;
  const result = await cycle([{ name: 'work', cmd: ['never'], check: () => '' }], {
    changed: true, cancelled: () => stopped,
    wait: () => waitWhileGame({ stopped: () => stopped, game: () => true, pause: async () => { stopped = true; } }),
    run: () => assert.fail('child launched after STOP'),
  });
  assert.deepEqual(result, {});
  let polls = 0;
  const child = await guardedCommand(process.execPath, ['-e', 'setInterval(() => {}, 1000)'], {
    stopped: () => false, game: () => ++polls > 2, interval: 50, timeout: 5000,
  });
  assert.equal(child.ok, false);
  assert.match(child.out, /game active/);
});

test('Windows game guard uses PowerShell directly and Mac response parsing retries malformed JSON', () => {
  const calls = [];
  assert.equal(gameRunning({ platform: 'win32', exec: (exe) => {
    calls.push(exe);
    return 'False\r\n';
  } }), false);
  assert.deepEqual(calls, ['powershell.exe']);
  const timeoutCalls = [];
  assert.throws(() => gameRunning({ platform: 'win32', exec: (exe, args, options) => {
    timeoutCalls.push({ exe, args, options });
    const error = Error('spawnSync tasklist ETIMEDOUT');
    error.code = 'ETIMEDOUT';
    throw error;
  } }), /game process status unavailable: spawnSync tasklist ETIMEDOUT/);
  assert.equal(timeoutCalls.length, 1);
  assert.equal(timeoutCalls[0].exe, 'powershell.exe');
  assert.deepEqual(timeoutCalls[0].args, ['-NoProfile', '-Command', '[bool](Get-Process -Name game,game2 -ErrorAction SilentlyContinue)']);
  assert.equal(timeoutCalls[0].options.timeout, 10000);
  assert.deepEqual(parseModelJson('Here is the result: {"theme":"snow"}'), { theme: 'snow' });
  assert.throws(() => parseModelJson('{"theme":'), /JSON|object/);
  assert.throws(() => parseModelJson(''), /empty/);
});

test('statement-scoring game gate detects a game and fails closed on an unreadable process list', async () => {
  const calls = [];
  const game = () => gameRunning({ platform: 'win32', exec: (exe, args, options) => {
    calls.push({ exe, args, options });
    return 'True\r\n';
  } });
  // Stop after the first poll; otherwise the mocked game never ends and the test hangs.
  assert.equal(await waitWhileGame({ stopped: () => calls.length > 0, game, pause: async () => {} }), false);
  assert.deepEqual(calls.map(call => call.exe), ['powershell.exe']);
  assert.deepEqual(calls[0].args, ['-NoProfile', '-Command', '[bool](Get-Process -Name game,game2 -ErrorAction SilentlyContinue)']);
  assert.equal(calls[0].options.timeout, 10000);
  assert.throws(() => gameRunning({ platform: 'win32', exec: () => { throw Error('probe failed'); } }), /game process status unavailable/);
});

test('material coverage separates map-local provenance, catalogue other and vision inference', () => {
  const context = { map: 'lake', local: new Map([['snow', 'snow.dds']]), catalog: new Map([['snow', 'snow'], ['unknown', 'other']]),
    tags: new Map([['lake:snow', { material: 'dirt', model: 'fixture' }], ['snow', { material: 'snow' }]]) };
  const floor = (groundTexture, floorGapM = 0) => materialContext({ groundTexture, floorGapM }, context);
  assert.deepEqual(floor('snow'), { groundMaterial: null, groundMaterialStatus: 'uncatalogued',
    groundTextureSource: { map: 'lake', file: 'snow.dds' },
    groundMaterialInference: { material: 'dirt', model: 'fixture', verification: 'unverified' } });
  assert.equal(floor('unknown').groundMaterialStatus, 'catalogue other');
  assert.equal(floor(null).groundMaterialStatus, 'surface without texture');
  assert.equal(floor(null, null).groundMaterialStatus, 'no surface');
});

test('base height uses sampled supporting ground, rejects roofs, and keeps sub-metre differences', () => {
  const pad = (x, z) => [[[x - 5, -5, z], [x + 5, -5, z], [x + 5, 5, z]], [[x - 5, -5, z], [x + 5, 5, z], [x - 5, 5, z]]];
  const grid = index([...pad(0, 0.61), ...pad(30, 1.03), ...pad(0, 5)]);
  const base = [{ x: 0, y: 0, z: 0.9, team: 'GDI' }, { x: 30, y: 0, z: 0.9, team: 'Nod' }];
  const report = baseHeights(grid, base, () => ({ w: 4, l: 4 }));
  assert.equal(report.baseHeightDifferenceM, 0.42);
  assert.equal(report.baseGround.GDI.measured, 8);
  const incomplete = baseHeights(grid, base, b => b.team === 'GDI' ? null : { w: 4, l: 4 });
  assert.equal(incomplete.baseHeightDifferenceM, null);
  assert.equal(incomplete.baseGround.GDI.missingFootprints, 1);
});

test('the trial kit step follows measurements and rejects an empty rebuild', () => {
  const kitStep = STEPS.find(step => step.cmd?.[0] === 'kits.mjs');
  assert.ok(kitStep);
  assert.ok(STEPS.findIndex(step => step.name === 'measurements') < STEPS.indexOf(kitStep));
  assert.throws(() => kitStep.check('{"kits":0}', Date.now()), /no kits built/);
});
