// copies of one stock part get numbers of their own, or the players see the wrong door open
import test from 'node:test';
import assert from 'node:assert/strict';
import { COPY_IDS, chunk, ownNumbers, valueAt } from './lsd-gen.mjs';
import { doubles, sharedNumbers } from './own-numbers-check.mjs'; import { fixNumbers } from './own-numbers-fix.mjs';
const rec = (n) => { const b = Buffer.alloc(6); b[0] = 7; b[1] = 4; b.writeUInt32LE(n, 2); return chunk(0x770101, [chunk(0x660055, b)], true); }, of = (r) => r.readUInt32LE(valueAt(r, 0x660055, 7));
test('the first keeps its number, copies get new ones, plain records are left alone', () => {
  const l = [{ name: 'a', raw: rec(5) }, { name: 'plain' }, { name: 'b', raw: rec(5) }, { name: 'c', raw: rec(5) }, { name: 'd', raw: rec(COPY_IDS) }], out = ownNumbers(l);
  assert.deepEqual([out[0], out[2], out[3], out[4]].map((e) => of(e.raw)), [5, COPY_IDS + 1, COPY_IDS + 2, COPY_IDS]); assert.equal(out[1], l[1]); assert.equal(of(l[2].raw), 5, 'the record that was handed in stays as it was');
  assert.equal(sharedNumbers(l.filter((e) => e.raw)).length, 1); assert.equal(sharedNumbers(out.filter((e) => e.raw)).length, 0);
});
// 30 Dec: silos and tank gates had the numbers of the base turrets, and the game stopped while loading: "Object ID collision found, unable to continue"
const micro = (id, d) => Buffer.concat([Buffer.from([id, d.length]), d]), u32 = (n) => { const b = Buffer.alloc(4); b.writeUInt32LE(n); return b; };
const part = (cls, name, n) => chunk(0x770101, [chunk(cls, [chunk(0x660055, micro(7, u32(n))), chunk(0x555040, Buffer.concat([micro(1, Buffer.from(name + '\0')), micro(2, Buffer.alloc(48))]))], true)], true);
const map = (parts, objects) => [{ name: 'a.lsd', data: chunk(0x20001, [chunk(0x20002, [chunk(0x770100, parts, true)], true)], true) }, { name: 'a.ldd', data: Buffer.concat(objects.map((n) => chunk(0x364ca02f, micro(3, u32(n))))) }];
test('a silo with the number of a turret is found and gets its own; plain ground does not count', () => {
  const m = map([part(0x20109, 'ROCK', 1700001), part(0x20a03, 'SILO', 1700001), part(0x20a03, 'SILO', 1700001), part(0x20a00, 'GATE', 1700002), part(0x20a00, 'DOOR', 9)], [1700001, 1700002, 1700003]);
  assert.deepEqual(doubles(m).map((d) => d.l.length).sort(), [2, 3]); const { entries, changed } = fixNumbers(m); assert.equal(changed, 3); assert.equal(doubles(entries).length, 0);
  assert.equal(entries[1].data.equals(m[1].data), true, 'game objects keep their numbers'); assert.equal(entries[0].data.length, m[0].data.length); assert.equal(doubles(m).length, 2, 'the map handed in stays as it was'); assert.equal(fixNumbers(entries).changed, 0);
});
test('numbers of copies lie outside every range the builder gives to objects', () => { for (const taken of [1700001, 1760001, 1800001, 1890001, 1895001]) assert.ok(COPY_IDS > taken + 9999); });
