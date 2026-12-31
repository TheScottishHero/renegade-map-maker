import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { CARD, VAULTS, ITEMS, LOOT, RESPAWN, addVaults, doorStatics, spawnerDefs, addSpawnerDefs, vaultSpawners, openSpot, worldOf, footprintOf } from './vaults.mjs';
import { FLOOR, DOOR_Y, ROOM } from './vault-pieces.mjs';
import { basePiece } from './base-pieces.mjs';
import { triangles } from './ground-cut.mjs';
import { heightAt } from './terrain-field.mjs';
import { judge } from './vault-check.mjs';

const base = JSON.parse(fs.readFileSync(new URL('designs/mb-round-snow-single-1-1.design.json', import.meta.url), 'utf8').replace(/^﻿/, ''));
const d = addVaults(base, 3);
const kids = (b, s, e) => { const o = []; let p = s; while (p + 8 <= e) { const t = b.readUInt32LE(p), raw = b.readUInt32LE(p + 4), sz = raw & 0x7fffffff; if (p + 8 + sz > e) break; o.push({ t, p, ds: p + 8, de: p + 8 + sz }); p += 8 + sz; } return o; };

// fill the air from the middle of the room in 0.2 m cubes: how far can someone get?
function reaches(piece, doorShut) {
  const S = 0.2, lo = [-8, -1, -5.5], n = [80, 145, 36], solid = new Uint8Array(n[0] * n[1] * n[2]);
  const cell = (p) => p.map((v, a) => Math.floor((v - lo[a]) / S)), key = ([i, j, k]) => i + n[0] * (j + n[1] * k);
  const mark = (p) => { const c = cell(p); if (c.every((v, a) => v >= 0 && v < n[a])) solid[key(c)] = 1; };
  for (const { v: [a, b, c] } of triangles(basePiece(piece, piece))) {
    const steps = Math.ceil(Math.max(Math.hypot(...b.map((x, i) => x - a[i])), Math.hypot(...c.map((x, i) => x - a[i]))) / (S / 3)) + 1;
    for (let i = 0; i <= steps; i++) for (let j = 0; i + j <= steps; j++) mark(a.map((x, k) => x + (b[k] - x) * i / steps + (c[k] - x) * j / steps));
  }
  if (doorShut) for (let x = -1.55; x <= 1.55; x += S / 3) for (let z = FLOOR; z <= FLOOR + 2.5; z += S / 3) mark([x, DOOR_Y, z]);
  const start = cell([0, 20, FLOOR + 1]), todo = [start], seen = new Uint8Array(solid.length);
  seen[key(start)] = 1;
  while (todo.length) {
    const c = todo.pop();
    if (lo[2] + c[2] * S > 0.5) return true;    // out above the ground
    for (let a = 0; a < 3; a++) for (const s of [-1, 1]) {
      const q = [...c]; q[a] += s;
      if (q[a] < 0 || q[a] >= n[a] || seen[key(q)] || solid[key(q)]) continue;
      seen[key(q)] = 1; todo.push(q);
    }
  }
  return false;
}

test('the locked door is the only way into each bunker', () => {
  for (const colour of Object.keys(VAULTS)) {
    assert.equal(reaches('vault-' + colour, true), false, colour + ' has a gap round the door');
    assert.equal(reaches('vault-' + colour, false), true, colour + ' cannot be walked into');
  }
});

test('three bunkers on the middle line, level ground over them, no overlap', () => {
  assert.deepEqual(d.vaults.list.map((q) => q.colour), ['green', 'yellow', 'red']);
  const spans = d.vaults.list.map((q) => footprintOf({ at: q.at, yaw: q.yaw }));
  for (const q of d.vaults.list) { assert.equal(q.at[0], 0); assert.ok(Math.abs(heightAt(d, 0, q.at[1] + (q.yaw === 2 ? -20 : 20))) <= 0.3); }
  for (const [i, a] of spans.entries()) for (const b of spans.slice(i + 1)) assert.ok(a.max[1] <= b.min[1] || b.max[1] <= a.min[1]);
});

test('each door is the game door locked to its own card, with its own object number', () => {
  const doors = doorStatics(d.vaults);
  assert.deepEqual(doors.map((q) => q.name), ['DR_1', 'DR_2', 'DR_3']);
  const lock = (raw) => { const i = raw.indexOf(Buffer.from([0x36, 0x12, 0x31, 0x10])); return raw.readUInt32LE(i + 10); };
  assert.deepEqual(doors.map((q) => lock(q.raw)), [1, 2, 3]);
  const ids = doors.map((q) => q.raw.readUInt32LE(q.raw.indexOf(Buffer.from([0x95, 0x2f, 0xdc, 0x00])) + 10));
  assert.equal(new Set(ids).size, 3);
});

test('our spawner definitions: things after five minutes, cards after three to five, the right thing in each', () => {
  const defs = spawnerDefs();
  assert.deepEqual(defs.map((q) => q.key), ['card-green', 'card-yellow', 'card-red', 'volt', 'ramjet', 'railgun', 'ion-rifle', 'nuke-beacon', 'ion-beacon', 'crate']);
  const empty = (t, body) => { const h = Buffer.alloc(8); h.writeUInt32LE(t, 0); h.writeUInt32LE((body.length | 0x80000000) >>> 0, 4); return Buffer.concat([h, body]); };
  const out = addSpawnerDefs(empty(0x101, empty(0x101, Buffer.alloc(0))));
  const mgr = kids(out, 0, out.length)[0], list = kids(out, mgr.ds, mgr.de)[0], recs = kids(out, list.ds, list.de);
  assert.equal(recs.length, defs.length);
  recs.forEach((r, i) => {
    const body = kids(out, r.ds, r.de).find((k) => k.t === 0x100101), vars = kids(out, body.ds, body.de).find((k) => k.t === 0x3c704877);
    const pool = [], other = {};
    for (let q = vars.ds; q < vars.de; q += 2 + out[q + 1]) { if (out[q] === 1) pool.push(out.readUInt32LE(q + 2)); else other[out[q]] = out.subarray(q + 2, q + 2 + out[q + 1]); }
    assert.deepEqual(pool, defs[i].pool);
    const card = defs[i].key.startsWith('card-'); assert.equal(other[5].readFloatLE(0), card ? CARD.respawn : RESPAWN);
    assert.equal(other[8].readFloatLE(0), card ? CARD.vary : 0);
  });
  assert.equal(ITEMS['card-green'], 81950037);
});

test('every bunker holds the weapons, both beacons and three crates; each card has random spots outside the bases', () => {
  const items = vaultSpawners(d.vaults, () => 0), defs = new Map(spawnerDefs().map((q) => [q.id, q.key]));
  for (const q of d.vaults.list) {
    const r = footprintOf({ at: q.at, yaw: q.yaw });
    const inside = items.filter((s) => s.pos[2] < -3 && s.pos[1] > r.min[1] && s.pos[1] < r.max[1]).map((s) => defs.get(s.preset)).sort();
    assert.deepEqual(inside, LOOT.map((l) => l[0]).sort());
  }
  for (const colour of Object.keys(VAULTS)) {
    const spots = d.vaults.cards[colour];
    assert.equal(spots.length, 6);
    assert.equal(spots.filter(([x]) => x < 0).length, 3, 'as many on each team side');
    for (const p of spots) { assert.ok(Math.abs(p[0]) <= 190, 'not in a base'); assert.ok(openSpot(d, p), colour + ' card spot ' + p); }
  }
  for (const q of d.vaults.list) for (const p of d.vaults.cards[q.colour]) assert.ok(Math.hypot(p[0] - q.at[0], p[1] - q.at[1]) >= 60, q.colour + ' card lies beside its own door');
  assert.ok(CARD.respawn - CARD.vary / 2 >= 180 && CARD.respawn + CARD.vary / 2 <= 300);
  assert.notDeepEqual(addVaults(base, 4).vaults.cards, d.vaults.cards);
});

test('things in the rooms are inside the walls', () => {
  for (const [colour, v] of Object.entries(VAULTS)) for (const [model, x, y] of v.inside) {
    assert.ok(Math.abs(x) < ROOM.half && y > ROOM.from && y < ROOM.to, colour + ' ' + model);
    for (const [key, lx, ly] of LOOT) assert.ok(Math.hypot(x - lx, y - ly) > 1.2, colour + ' ' + model + ' on top of ' + key);
  }
  assert.deepEqual(worldOf({ at: [0, 10], yaw: 2 }, 1, 2), [-1, 8]);
});

test('the finished map check knows a wrong door, a card near its own door and a prize outside', () => {
  const v = d.vaults, doors = () => v.list.map((q) => ({ name: VAULTS[q.colour].door, at: [...worldOf(q, 0, DOOR_Y), q.ground + FLOOR] })), all = () => vaultSpawners(v, () => 0).map((s) => ({ id: s.preset, at: s.pos, first: s.first ?? 0, points: s.points.map((p) => [...p]) })), says = (a, b) => judge(v, a, b, { height: () => 0 }).bad.join(' | ');
  assert.equal(says(doors(), all()), '');
  const swapped = doors(); [swapped[0].name, swapped[1].name] = [swapped[1].name, swapped[0].name]; assert.match(says(swapped, all()), /which another card opens/); assert.match(says(doors().slice(1), all()), /0 doors in its doorway/);
  const id = (k) => spawnerDefs().find((q) => q.key === k).id, near = all(), g = v.list.find((q) => q.colour === 'green'); near.find((s) => s.id === id('card-green')).points[0] = [g.at[0] + 9, g.at[1], 0.3]; assert.match(says(doors(), near), /m from the door it opens/);
  const out = all(); out.find((s) => s.id === id('railgun')).points = [[g.at[0], g.at[1] - 5, 0.3]]; assert.match(says(doors(), out), /"railgun" lie behind the door/); const air = all(); air.find((s) => s.id === id('card-red')).points[0][2] = 6; assert.match(says(doors(), air), /off the ground/);
});
