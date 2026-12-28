import test from 'node:test';
import assert from 'node:assert/strict';
import { CATALOGUE, place, faults, prompt, unreachable } from './room-lab.mjs';
import { scene } from './preset-view.mjs';
import { basePiece } from './base-pieces.mjs';

const { units } = CATALOGUE;
const bounds = (preset) => { const v = scene(preset).out.flatMap((m) => m.v); return [0, 1, 2].map((a) => [Math.min(...v.map((p) => p[a])), Math.max(...v.map((p) => p[a]))]); };

// every group alone against the back wall of a big room: it stays in its own space, and nothing hangs in the air
for (const [name, u] of Object.entries(units)) test('the ' + name + ' group is sound', () => {
  const spec = { size: [16, 12], units: [{ unit: name, wall: 'back' }] };
  const made = place(spec);
  assert.deepEqual(made.missed, []);
  const [x0, x1, y0, y1] = made.placed[0].box;
  const things = [...made.parts.slice(1).map((p) => bounds({ parts: [p] })), ...made.props.map((p) => bounds({ props: [p] }))];
  for (const b of things) {
    assert.ok(b[0][0] >= x0 - 0.15 && b[0][1] <= x1 + 0.15 && b[1][0] >= y0 - 0.15 && b[1][1] <= y1 + 0.15, 'sticks out of its space: ' + JSON.stringify(b) + ' in ' + JSON.stringify(made.placed[0].box));
    if (b[2][0] > 0.2) assert.ok(things.some((o) => o !== b && Math.abs(o[2][1] - b[2][0]) <= 0.2 && o[0][0] <= b[0][0] + 0.2 && o[0][1] >= b[0][1] - 0.2 && o[1][0] <= b[1][0] + 0.2 && o[1][1] >= b[1][1] - 0.2), 'floating at ' + b[2][0].toFixed(2));
  }
});

const LAB = { type: 'research', size: [14, 10], units: [{ unit: 'tib-machine', wall: 'back' }, { unit: 'screen-green', wall: 'back' }, { unit: 'monitor-desk', wall: 'left' }, { unit: 'workstation', wall: 'right' }, { unit: 'tib-samples', wall: 'right' }] };

test('a research lab is accepted, saved parts can be written for the game', () => {
  assert.deepEqual(faults(LAB), []);
  for (const p of place(LAB).parts) assert.ok(basePiece(p.model, 'pwr_test'), p.model);
});

test('silly rooms are refused with a reason', () => {
  assert.match(faults({ ...LAB, units: [...LAB.units, { unit: 'bunk', wall: 'left' }] }).join(), /does not belong/);
  assert.match(faults({ ...LAB, units: LAB.units.filter((u) => !u.unit.startsWith('tib-')) }).join(), /needs tib/);
  assert.match(faults({ ...LAB, size: [8, 7], units: [...LAB.units, { unit: 'tib-tank', wall: 'back' }, { unit: 'tib-tank', wall: 'back' }] }).join(), /did not fit/);
  assert.match(faults({ type: 'ballroom' }).join(), /type must be/);
});

test('the doorway stays clear and a shut-off group is noticed', () => {
  const made = place(LAB);
  for (const p of made.placed) assert.ok(!(p.box[0] < 1.9 && p.box[1] > -1.9 && p.box[2] < -5 + 2.4), p.unit + ' in the doorway');
  assert.deepEqual(unreachable({ size: [10, 10] }, [{ unit: 'fence', box: [-5, 5, -1, 0] }, { unit: 'behind', box: [-1, 1, 3, 5] }]), ['behind']);
});

test('what the owner liked and binned reaches the next prompt', () => {
  const text = prompt('a lab', [{ verdict: 'keep', spec: LAB }, { verdict: 'bin', why: 'the sofa faced the wall' }]);
  assert.match(text, /liked/);
  assert.match(text, /sofa faced the wall/);
});

// 8 Dec: the model reply is only read when it carries "action", so the prompt must ask for it
test('the prompt asks for a reply the model driver can read', async () => {
  const { readStep } = await import('./ai-build.mjs');
  const shown = /{"action".*}/.exec(prompt('a lab', []))[0].replace('"..."', '"research"').replace('[width,depth]', '[10,8]');
  assert.equal(readStep(shown)?.action, 'room');
});

// 8 Dec: a game model name holds 15 characters; a longer room name stopped the room being drawn or packed
test('the biggest room of every type can be loaded as a game model', () => {
  for (const type of Object.keys(CATALOGUE.types)) {
    const shell = place({ type, size: [16, 12], units: [] }).parts[0];
    assert.ok(shell.model.length <= 15, shell.model);
    assert.ok(scene({ parts: [shell] }).out.length, shell.model);
  }
});

// 8 Dec: the model asked for a bookshelf in the middle and got a bookshelf standing in the middle of the room
test('only a table stands in the middle', () => {
  const [shelf] = place({ size: [12, 10], units: [{ unit: 'shelves', wall: 'middle' }] }).placed;
  assert.ok(shelf.box[0] < -5.9 || shelf.box[1] > 5.9 || shelf.box[3] > 4.9, JSON.stringify(shelf.box));
});
