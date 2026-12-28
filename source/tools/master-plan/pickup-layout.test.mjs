import { test } from 'node:test';
import assert from 'node:assert/strict';
import { pickupAssignments, placedPickupsFromLevel } from './pickup-layout.mjs';

test('five points mirrored into ten positions refuse fourteen live template pickups', () => {
  const positions = Array.from({ length: 5 }, (_, i) => [-100 + i * 20, i * 20]).flatMap(([x, y]) => [[x, y], [-x, y]]);
  const names = Array.from({ length: 14 }, (_, i) => `MP_Weapon_${i}_Spawner`);
  assert.throws(() => pickupAssignments(positions, names), /pickup stacking: 10 positions for 14 live pickups/);
});

test('ten design positions assign ten distinct pickup spawners', () => {
  const positions = Array.from({ length: 10 }, (_, i) => [i * 20, 0]);
  const names = Array.from({ length: 10 }, (_, i) => `MP_Weapon_${i}_Spawner`);
  const assignments = pickupAssignments(positions, names);
  assert.equal(assignments.length, 10);
  assert.equal(new Set(assignments.map((a) => a.name)).size, 10);
  assert.equal(new Set(assignments.map((a) => a.position.join(','))).size, 10);
});

test('placed pickup positions are read from the LDD spawner transforms', () => {
  const body = Buffer.alloc(2 + 4 + 2 + 48);
  let p = 0;
  body[p++] = 1; body[p++] = 4; body.writeUInt32LE(77, p); p += 4;
  body[p++] = 2; body[p++] = 48;
  body.writeFloatLE(12, p + 12); body.writeFloatLE(34, p + 28);
  const file = Buffer.alloc(8 + body.length);
  file.writeUInt32LE(0x3c7f88ce, 0); file.writeUInt32LE(body.length, 4); body.copy(file, 8);
  assert.deepEqual(placedPickupsFromLevel(file, [77]), [[12, 34]]);
});
