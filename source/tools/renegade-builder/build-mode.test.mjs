import test from 'node:test';
import assert from 'node:assert/strict';
import { library, measure, arrange, problems, freeSpot, turnedBox, PLOT } from './build-mode.mjs';

const box = () => [-2, 2, -1, 1];
const items = new Map([['crate', { single: true, parts: [], props: [{ model: 'dsp_srcrate', offset: [1, 0], deg: 0 }] }]]);

test('two things asked for in one spot end up beside each other, never overlapping or in the way in', () => {
  const built = arrange([{ use: 'crate', x: 0, y: 10 }, { use: 'crate', x: 0, y: 10 }, { use: 'crate', x: 0, y: -20 }], items, box);
  assert.equal(built.placed, 3);
  assert.notDeepEqual(built.props[0].offset, built.props[1].offset);
  assert.ok(Math.abs(built.props[2].offset[0]) >= 2, 'pushed out of the way in');
});

test('turning moves what is inside a set round its middle', () => {
  const built = arrange([{ use: 'crate', x: 10, y: 10, turn: 90 }], items, box);
  assert.deepEqual([built.props[0].offset, built.props[0].deg], [[10, 11], 90]);
  assert.deepEqual(turnedBox([-2, 2, -1, 1], 90), [-1, 1, -2, 2]);
});

test('a row is laid end to end without gaps, and a building asked for on top of it is moved clear', () => {
  const lib = new Map([['fence', { single: true, parts: [], props: [{ model: 'f', offset: [0, 0], deg: 0 }] }], ['hut', { parts: [], props: [{ model: 'h', offset: [0, 0], deg: 0 }] }]]);
  const size = (i) => (i.props[0].model === 'f' ? [-2, 2, 0, 0] : [-3, 3, -3, 3]);
  const built = arrange([{ use: 'fence', x: -20, y: 20, to: [20, 20] }, { use: 'hut', x: 0, y: 20 }], lib, size);
  const at = built.props.filter((p) => p.model === 'f').map((p) => p.offset);
  assert.deepEqual(at.map((p) => p[0]), [-18, -14, -10, -6, -2, 2, 6, 10, 14, 18]);
  const hut = built.props.find((p) => p.model === 'h').offset;
  assert.ok(Math.abs(hut[1] - 20) >= 3, 'the hut stands clear of the fence');
  assert.ok(at.every((p) => p[1] === 20));
  const edge = arrange([{ use: 'fence', x: -PLOT, y: PLOT, to: [PLOT, PLOT] }], lib, (i) => [-2, 2, -0.2, 0.2]);
  assert.ok(edge.props.length > 20 && edge.props.every((p) => p.offset[1] < PLOT), 'a row asked for on the very edge is pulled just inside');
  const up = arrange([{ use: 'fence', x: 30, y: 0, to: [30, 8] }], lib, size);
  assert.deepEqual(up.props.map((p) => [p.offset, p.deg]), [[[30, 2], 90], [[30, 6], 90]]);
});

test('a built set stands only once and there are at most two towers', () => {
  const lib = new Map([['yard', { parts: [], props: [{ model: 'y', offset: [0, 0], deg: 0 }] }], ['gdi-tower', { single: true, parts: [], props: [{ model: 't', offset: [0, 0], deg: 0 }] }]]);
  const built = arrange([{ use: 'yard', x: -20, y: 20 }, { use: 'yard', x: 20, y: 20 }, ...[1, 2, 3].map((i) => ({ use: 'gdi-tower', x: i * 8, y: 0 }))], lib, box);
  assert.deepEqual(built.props.map((p) => p.model).sort(), ['t', 't', 'y']);
});

test('too big to fit is left out, and unknown names are refused', () => {
  assert.equal(freeSpot([-PLOT, PLOT, -PLOT, PLOT], [0, 0], []), null);
  assert.match(problems({ items: [{ use: 'a' }, { use: 'b' }, { use: 'crate' }] }, items)[0], /nothing called a, b/);
});

test('the real library has sets and single things, and a set can be measured', () => {
  const lib = library();
  assert.ok(lib.size > 30 && [...lib.values()].some((i) => i.single));
  const b = measure(lib.get('furnished-house'));
  assert.ok(b[1] - b[0] > 3 && b[3] - b[2] > 3);
});

test('a diamond: lines at 45 degrees run corner to corner and pieces take the same angle', () => {
  const lib = new Map([['fence', { single: true, parts: [{ model: 'fence', offset: [0, 0], yaw: 0 }], props: [] }]]);
  const size = () => [-2, 2, -0.1, 0.1];
  const built = arrange([{ use: 'fence', x: 0, y: -40, to: [40, 0] }, { use: 'fence', x: 40, y: 0, to: [0, 40] }], lib, size);
  assert.deepEqual([...new Set(built.parts.map((p) => p.yaw))], [0.5, 1.5]);
  assert.ok(built.parts.filter((p) => p.yaw === 0.5).every((p) => Math.abs(p.offset[0] - p.offset[1] - 40) < 0.1));
});

test('an angled outline refuses sets that bring their own square walls', () => {
  const lib = new Map([['fence', { single: true, parts: [], props: [] }], ['yard', { parts: [{ model: 'wall-short' }], props: [] }]]);
  const step = { items: [{ use: 'fence', x: 0, y: -40, to: [40, 0] }, { use: 'yard', x: 0, y: 0 }, { use: 'fence', x: 0, y: 0 }] };
  assert.match(problems(step, lib)[0], /yard bring their own square walls/);
  step.items[0].to = [40, -40];
  assert.deepEqual(problems(step, lib), []);
});

test('a gate stands across the way in; anything else is kept out of it', () => {
  const lib = new Map([['wall-gate', { single: true, parts: [], props: [{ model: 'g', offset: [0, 0], deg: 0 }] }]]);
  assert.deepEqual(arrange([{ use: 'wall-gate', x: 0, y: -30 }], lib, () => [-9, 9, -1, 1]).props[0].offset, [0, -30]);
});

test('a line whose length is not a whole number of pieces still reaches both ends', () => {
  const lib = new Map([['wall', { single: true, parts: [{ model: 'wall', offset: [0, 0], yaw: 0 }], props: [] }]]);
  const built = arrange([{ use: 'wall', x: -17, y: 20, to: [8, 20] }], lib, () => [-5, 5, -0.5, 0.5]);
  assert.deepEqual(built.parts.map((p) => p.offset[0]), [-12, -4.5, 3]);
});

test('one ring item draws a hexagon, closed, with the gate in its front side', () => {
  const lib = new Map([['wall', { single: true, parts: [{ model: 'wall', offset: [0, 0], yaw: 0 }], props: [] }], ['wall-gate', { single: true, parts: [{ model: 'wall-gate', offset: [0, 0], yaw: 0 }], props: [] }]]);
  const size = (i) => (i.parts[0].model === 'wall' ? [-5, 5, -0.5, 0.5] : [-9, 9, -1, 1]);
  const built = arrange([{ use: 'wall', sides: 6, x: 0, y: 0, radius: 40 }, { use: 'wall-gate', x: 3, y: 0 }], lib, size);
  const gate = built.parts.find((p) => p.model === 'wall-gate');
  assert.deepEqual(gate.offset, [0, -34.64]);
  const walls = built.parts.filter((p) => p.model === 'wall');
  assert.equal(new Set(walls.map((p) => Math.round(p.yaw * 90))).size, 3, 'three directions: 0, 60 and 120 degrees');
  assert.ok(walls.every((p) => p.yaw >= 0 && p.yaw < 4 && Math.hypot(...p.offset) <= 40));
});

test('a star has ten sides running in and out', () => {
  const lib = new Map([['wall', { single: true, parts: [{ model: 'wall', offset: [0, 0], yaw: 0 }], props: [] }]]);
  const built = arrange([{ use: 'wall', sides: 5, star: true, radius: 40 }], lib, () => [-5, 5, -0.5, 0.5]);
  const far = built.parts.map((p) => Math.hypot(...p.offset));
  assert.ok(Math.max(...far) > 32 && Math.min(...far) < 28);
  assert.ok(new Set(built.parts.map((p) => Math.round(p.yaw * 90))).size >= 8);
});

test('two towers in the whole place, counting the ones that come inside sets', () => {
  const tower = { model: 'gdi-tower', offset: [3, 0], yaw: 0 }, wall = { model: 'wall-short', offset: [-3, 0], yaw: 0 };
  const lib = new Map([['yard', { parts: [wall, tower, tower], props: [] }], ['camp', { parts: [tower, wall], props: [] }], ['gdi-tower', { single: true, parts: [{ ...tower, offset: [0, 0] }], props: [] }]]);
  const built = arrange([{ use: 'yard', x: -20, y: 20 }, { use: 'camp', x: 20, y: 20 }, { use: 'gdi-tower', x: 10, y: -10 }], lib, box);
  assert.equal(built.parts.filter((p) => p.model === 'gdi-tower').length, 2);
  assert.equal(built.parts.filter((p) => p.model === 'wall-short').length, 2);
  assert.match(built.notes.join(' '), /extra tower/);
});

test('a gate standing apart from the walls is reported, a joined one is not', () => {
  const piece = (model) => ({ single: true, parts: [{ model, offset: [0, 0], yaw: 0 }], props: [] });
  const lib = new Map([['wall', piece('wall')], ['wall-gate', piece('wall-gate')]]);
  const size = (i) => (i.parts[0].model === 'wall' ? [-5, 5, -0.5, 0.5] : [-9, 9, -1, 1]);
  assert.deepEqual(arrange([{ use: 'wall', sides: 8, radius: 36 }, { use: 'wall-gate', x: 0, y: -40 }], lib, size).loose, []);
  assert.deepEqual(arrange([{ use: 'wall', x: -30, y: 20, to: [30, 20] }, { use: 'wall-gate', x: 0, y: -30 }], lib, size).loose, ['wall-gate']);
});
