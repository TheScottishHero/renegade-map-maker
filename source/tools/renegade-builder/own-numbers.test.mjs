// copies of one stock part get numbers of their own, or the players see the wrong door open
import test from 'node:test';
import assert from 'node:assert/strict';
import { COPY_IDS, chunk, ownNumbers, valueAt } from './lsd-gen.mjs';
import { sharedNumbers } from './own-numbers-check.mjs';
const rec = (n) => { const b = Buffer.alloc(6); b[0] = 7; b[1] = 4; b.writeUInt32LE(n, 2); return chunk(0x770101, [chunk(0x660055, b)], true); }, of = (r) => r.readUInt32LE(valueAt(r, 0x660055, 7));
test('the first keeps its number, copies get new ones, plain records are left alone', () => {
  const l = [{ name: 'a', raw: rec(5) }, { name: 'plain' }, { name: 'b', raw: rec(5) }, { name: 'c', raw: rec(5) }, { name: 'd', raw: rec(COPY_IDS) }], out = ownNumbers(l);
  assert.deepEqual([out[0], out[2], out[3], out[4]].map((e) => of(e.raw)), [5, COPY_IDS + 1, COPY_IDS + 2, COPY_IDS]); assert.equal(out[1], l[1]); assert.equal(of(l[2].raw), 5, 'the record that was handed in stays as it was');
  assert.equal(sharedNumbers(l.filter((e) => e.raw)).length, 1); assert.equal(sharedNumbers(out.filter((e) => e.raw)).length, 0);
});
