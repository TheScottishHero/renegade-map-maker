// object-ground-check.test.mjs (7 Dec 2026): pins the open-ground verdicts (floating, sunk, uneven, ok), the footprint maths and the pad skip.
import test from 'node:test';
import assert from 'node:assert/strict';
import { classify, worldCorners, modelBox, parsePads, inPad, checkOpenGround } from './object-ground-check.mjs';

const flat = (z) => () => z;
const corners = (bottom) => [[0, 0, bottom], [1, 0, bottom], [0, 1, bottom], [1, 1, bottom]];
const I = [1, 0, 0, 0, 1, 0, 0, 0, 1];

test('an object whose bottom is 5 m above flat ground is reported floating', () => {
  const v = classify(corners(5), flat(0));
  assert.equal(v.status, 'floating');
  assert.equal(v.float, 5);
});

test('an object whose bottom is 2 m below flat ground is reported sunk', () => {
  const v = classify(corners(-2), flat(0));
  assert.equal(v.status, 'sunk');
  assert.equal(v.dig, 2);
});

test('an object sitting within the tolerance of flat ground is ok', () => {
  assert.equal(classify(corners(0.05), flat(0)).status, 'ok');
});

test('ground that varies by more than the uneven limit under the footprint is reported uneven', () => {
  const slope = (x) => (x === 0 ? 0 : 3);
  const v = classify(corners(1), slope, { uneven: 1.0 });
  assert.equal(v.status, 'uneven');
  assert.equal(v.range, 3);
});

test('the footprint corners are rotated and moved to the object origin', () => {
  const box = { lo: [-1, -1, 0], hi: [1, 1, 2] };
  const c = worldCorners(box, [10, 20, 3], I);
  assert.equal(Math.min(...c.map((p) => p[2])), 3);
  assert.equal(Math.min(...c.map((p) => p[0])), 9);
  assert.equal(Math.max(...c.map((p) => p[1])), 21);
});

test('a rotated box is measured after rotation: a 90-degree turn swaps x and y extents', () => {
  const R90 = [0, -1, 0, 1, 0, 0, 0, 0, 1];
  const c = worldCorners({ lo: [-3, -1, 0], hi: [3, 1, 1] }, [0, 0, 0], R90);
  assert.equal(Math.max(...c.map((p) => p[0])), 1);
  assert.equal(Math.max(...c.map((p) => p[1])), 3);
});

test('modelBox takes the widest extent over all meshes and returns null for no vertices', () => {
  const b = modelBox([{ min: [0, 0, -1], max: [2, 2, 1] }, { min: [-3, 0, 0], max: [1, 1, 4] }]);
  assert.deepEqual(b.lo, [-3, 0, -1]);
  assert.deepEqual(b.hi, [2, 2, 4]);
  assert.equal(modelBox([]), null);
});

test('objects inside a design pad are not open ground and are skipped', () => {
  const pads = parsePads({ terrain: { flat: [{ key: 'GDI_Refinery', min: [-10, -10], max: [10, 10] }] } });
  assert.equal(inPad(pads, 0, 0), true);
  assert.equal(inPad(pads, 20, 0), false);
  const objs = [{ model: 'DSP_ROCK3', at: [0, 0, 5], rot: I }, { model: 'DSP_ROCK3', at: [50, 0, 5], rot: I }];
  const res = checkOpenGround(objs, { pads, ground: flat(0), boxFor: () => ({ lo: [-1, -1, 0], hi: [1, 1, 2] }), tol: 0.3, uneven: 1 });
  assert.equal(res.skipped.indoor, 1);
  assert.equal(res.checked, 1);
  assert.equal(res.flags.length, 1);
  assert.equal(res.flags[0].at[0], 50);
});

test('pine trunks are left to check-snow-pines and objects with no bounds are counted, not flagged', () => {
  const objs = [{ model: 'PINE_SNO', at: [1, 1, 9], rot: I }, { model: 'MYSTERY', at: [60, 60, 9], rot: I }];
  const res = checkOpenGround(objs, { pads: [], ground: flat(0), boxFor: () => null, tol: 0.3, uneven: 1 });
  assert.equal(res.skipped.pine, 1);
  assert.equal(res.skipped.noBounds, 1);
  assert.equal(res.flags.length, 0);
});

test('building parts are skipped by name, wherever they are', () => {
  const objs = ['MNATR_MCT', 'MNATR_AG_4', 'MPDR_0', 'DSP_PEDISTAL'].map((model, i) => ({ model, at: [i * 20, 0, 0], rot: I }));
  const res = checkOpenGround(objs, { pads: [], ground: flat(8), boxFor: () => ({ lo: [-1, -1, 0], hi: [1, 1, 1] }), tol: 0.3, uneven: 1 });
  assert.equal(res.skipped.buildingPart, 4);
  assert.equal(res.flags.length, 0);
});

test('a prop the design places inside a pad is still checked (airstrip apron rock)', () => {
  const pads = [{ x0: 268, y0: -108, x1: 372, y1: -60 }];
  const objs = [{ model: 'DSP_ROCK1', at: [330, -92, 0.68], rot: I }];
  const res = checkOpenGround(objs, { pads, ground: flat(0), boxFor: () => ({ lo: [-1, -1, -0.01], hi: [1, 1, 3] }), tol: 0.3, uneven: 1, designModels: [{ model: 'dsp_rock1', at: [330, -92] }] });
  assert.equal(res.flags[0].kind, 'floating');
});

test('a rock bedded into a slope, with no gap on the low side, is ok', () => {
  const slope = (x) => (x === 0 ? 0 : 1.2);
  assert.equal(classify(corners(-0.03), slope).status, 'ok');
});

// 7 Dec (the owner photo: pallet crates half buried on a ridge side): only natural things may be bedded into a slope
test('a crate on ground that rises 0.8 m under it is flagged, a rock there is not', () => {
  const slope = (x) => (x < 0 ? 0 : 0.8);
  const run = (model) => checkOpenGround([{ model, at: [0, 0, -0.05], rot: I }], { pads: [], ground: slope, boxFor: () => ({ lo: [-1, -1, 0], hi: [1, 1, 1] }), tol: 0.3, uneven: 1 }).flags;
  assert.equal(run('DSP_PALLETBOX2')[0].kind, 'on a slope');
  assert.deepEqual(run('DSP_ROCK3'), []);
});

test('a crate on level ground is ok', () => {
  assert.deepEqual(checkOpenGround([{ model: 'DSP_PALLETBOX2', at: [0, 0, 0], rot: I }], { pads: [], ground: flat(0), boxFor: () => ({ lo: [-1, -1, 0], hi: [1, 1, 1] }), tol: 0.3, uneven: 1 }).flags, []);
});
