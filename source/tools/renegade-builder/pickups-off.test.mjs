import test from 'node:test';
import assert from 'node:assert/strict';
import { switchOff } from './pickups-off.mjs';

// a spawner variables chunk: micro 1 node id, micro 6 enabled
const record = (node) => {
  const body = Buffer.from([1, 4, 0, 0, 0, 0, 6, 1, 1]);
  body.writeUInt32LE(node, 2);
  const head = Buffer.alloc(8); head.writeUInt32LE(0x3c7f88ce, 0); head.writeUInt32LE(body.length, 4);
  return Buffer.concat([head, body]);
};

test('only the named spawners are switched off, and the file keeps its size', () => {
  const ldd = Buffer.concat([record(11), record(22)]);
  const r = switchOff(ldd, [22]);
  assert.equal(r.off, 1);
  assert.equal(r.data.length, ldd.length);
  assert.deepEqual([r.data[16], r.data[ldd.length - 1]], [1, 0]);
});

test('a spawner that cannot be found is an error', () => {
  assert.throws(() => switchOff(record(11), [99]), /99/);
});
