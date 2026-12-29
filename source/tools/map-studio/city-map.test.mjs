// 28 Dec 2026: whole cities, small bases, the new buildings, the map reader. Everything here is made in memory: no map is built.
import test from 'node:test'; import assert from 'node:assert/strict'; import fs from 'node:fs';
import { cityDesign, PLANS, planOf, BLOCK_NAMES, pieceFor, powerUps } from './city-map.mjs';
import { ALL, wished } from './structures.mjs';
import { basePiece } from '../renegade-builder/base-pieces.mjs'; import { solidTris, walkIn } from '../renegade-builder/walk-in.mjs';
import { REAL_PIECES, isReal } from '../renegade-builder/real-pieces.mjs'; import { RECIPES, RECIPE_PIECES } from '../renegade-builder/furniture.mjs'; import { CENTRE } from '../renegade-builder/cool-centre.mjs'; import { AVENUE } from '../renegade-builder/cool-avenue.mjs';
import { unseen, folded, onlySeen } from '../renegade-builder/unseen-faces.mjs'; import { solids } from '../renegade-builder/move-check.mjs'; import { isSmall, missingFrom, ownUsed } from '../renegade-builder/small-base.mjs';
import { homesOf, strayStarts } from '../renegade-builder/check-spawns.mjs'; import { kindOfSpawner, findMap } from './read-map.mjs';
const d = cityDesign('grand theft', 'test-city');
test('every city has all blocks on both sides, of a known kind, with buildings that exist', () => {
  for (const [n, c] of Object.keys(PLANS.cities).map((k) => [k, planOf(k)])) for (const side of ['west', 'east']) { assert.deepEqual(Object.keys(c[side]).sort(), [...BLOCK_NAMES].sort(), n + ' ' + side); for (const b of Object.values(c[side])) for (const s of b.shops ?? []) assert.ok(isReal(pieceFor(s)), s); }
  assert.throws(() => cityDesign('no such city', 'x'), /There is: /); assert.throws(() => pieceFor('no such shop'), /no building called/);
});
test('the city has small bases, a crane and bulldozers on both sides, cars to drive and equal guns', () => {
  assert.ok(isSmall(d)); assert.equal(missingFrom(d).length, 4); const side = (s, re, l = d.extra_models, k = 'model') => l.filter((m) => m.at[0] * s > 0 && re.test(m[k])).length;
  for (const re of [/^rl-crane$/, /^rl-bulldozer$/, /^rl-hoteltower$/]) for (const s of [-1, 1]) assert.ok(side(s, re) >= 1, re + ' ' + s);
  assert.equal(d.turrets.length, 2); assert.ok(d.spawners.filter((s) => /^City_(Sedan|Pickup|Truck)$/.test(s.preset)).length >= 10); assert.ok(ownUsed(d).length >= 5);
});
test('players start in the buildings of their own base and nowhere else', () => {
  const homes = homesOf(d), at = (preset, p) => strayStarts([{ preset, at: p, spawnPoints: [] }], homes).length; assert.equal(homes.length, 6); assert.deepEqual(d.spawn_inside, { GDI: 'GDI_Barracks', Nod: 'Hand_of_Nod' });
  for (const h of homes) { const mid = [(h.min[0] + h.max[0]) / 2, (h.min[1] + h.max[1]) / 2, 1]; assert.equal(at(h.team + ' Spawner', mid), 0, h.key); assert.equal(at((h.team === 'GDI' ? 'Nod' : 'GDI') + ' Spawner', mid), 1, h.key + ', the other team'); }
  const shop = d.extra_models.find((m) => m.model === 'rl-bakery').at; for (const p of [[-373, 6], [-100, 0], shop]) assert.equal(at('GDI Spawner', [...p, 1]), 1, 'outside: ' + p);
});
test('power-ups: the same for both teams, each with places in shops and in the street, none inside a wall', () => {
  const ups = d.spawners.filter((s) => /^City_(Supplies|Weapons|Surprise)$/.test(s.preset)), of = (s) => ups.filter((u) => u.at[0] * s > 0).map((u) => u.preset).sort(); assert.ok(of(-1).length >= 10); assert.deepEqual(of(-1), of(1));
  for (const u of ups) { assert.equal(u.points.length, 3); for (const p of u.points) assert.equal(Math.sign(p[0]), Math.sign(u.at[0]), 'its places are all on one side'); }
  // a street corner must be free of everything
  const body = solids(d); for (const u of ups) for (const [x, y] of [u.points[0], u.points[2]]) assert.ok(!body.some((s) => x > s.min[0] && x < s.max[0] && y > s.min[1] && y < s.max[1]), 'something stands at ' + [x, y]);
});
test('the new buildings: a name of 15 letters at most, a room to walk into, no place to be caught', () => {
  for (const n of [...Object.keys(CENTRE), ...Object.keys(AVENUE), ...Object.keys(RECIPE_PIECES)]) { assert.ok(n.length <= 15, n); const w = walkIn(solidTris(Buffer.from(basePiece(n, n))), 0); assert.equal(w.trapM2, 0, n + ' ' + w.trapAt); if (RECIPE_PIECES[n]) assert.ok(w.insideM2 > 20, n + ' ' + w.insideM2); }
});
test('the walking test still sees a real hole', () => {
  const box = (x0, x1, y0, y1, z0, z1) => { const p = [[x0, y0, z0], [x1, y0, z0], [x1, y1, z0], [x0, y1, z0], [x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1]]; return [[0, 2, 1], [0, 3, 2], [4, 5, 6], [4, 6, 7], [0, 1, 5], [0, 5, 4], [1, 2, 6], [1, 6, 5], [2, 3, 7], [2, 7, 6], [3, 0, 4], [3, 4, 7]].map((t) => t.map((i) => p[i])); };
  // a floor 1.8 m up with steps to it, a shaft in the middle and a roof over all
  const steps = [0, 1, 2, 3, 4].flatMap((k) => box(-7 + k * 0.8, -6.2 + k * 0.8, -2, 2, -0.3, 0.36 * (k + 1))), floor = [box(-3, -1, -3, 3, -0.3, 1.8), box(1, 3, -3, 3, -0.3, 1.8), box(-1, 1, -3, -1, -0.3, 1.8), box(-1, 1, 1, 3, -0.3, 1.8)].flat(), roof = box(-3, 3, -3, 3, 4.5, 4.7);
  assert.ok(walkIn([...steps, ...floor, ...roof], 0).trapM2 >= 2); assert.equal(walkIn([...steps, ...floor, ...box(-1, 1, -1, 1, -0.3, 1.8), ...roof], 0).trapM2, 0);
});
test('one building for each wish, by its own name', () => { const names = Object.keys(PLANS.cities).length && Object.keys(RECIPES); assert.ok(names.length >= 54); for (const n of names) assert.deepEqual(wished('a city with a ' + n), [n]); });
test('faces nobody can see are left out, the rest stays', () => {
  const q = (z, up) => { const p = [[0, 0, z], [1, 0, z], [1, 1, z], [0, 1, z]]; return { tex: 'a.tga', c: up ? p : p.reverse() }; };
  assert.deepEqual([...unseen([q(1, true), q(1.003, false), q(2, true)])].sort(), [0, 1], 'they touch'); assert.equal(unseen([q(1, true), q(1.01, false)]).size, 0, 'a slit of 1 cm shows'); assert.equal(unseen([q(1, true), q(1.5, false)]).size, 0);
  assert.equal(folded([{ tex: 'ref_red.tga', c: [[0, 0, 0], [9, 0, 0], [9, 9, 0]] }, { tex: 'pwr_red.tga', c: [[0, 0, 0], [1, 0, 0], [1, 1, 0]] }]).get('pwr_red.tga'), 'ref_red.tga');
  let n = 0; onlySeen((s) => { s.face('a.tga', q(1, true).c, []); s.face('a.tga', q(1.003, false).c, []); s.face('a.tga', q(2, true).c, []); })({ face: () => { n++; } }); assert.equal(n, 1);
});
test('the reader knows what a spawner brings', () => {
  for (const [p, k] of Object.entries({ 'GDI Spawner': 'players start', City_Sedan: 'vehicles', City_Pickup: 'vehicles', Own_Nod_Harvester: 'harvesters', City_Weapons: 'power-ups that change', 'MP_Health+100_Spawner': 'health and armour', CnC_Spawner_Rocket_Emplacement: 'guns to man', CnC_Spawner_Crate: 'crates' })) assert.equal(kindOfSpawner(p), k, p);
  assert.throws(() => findMap('no-such-map-anywhere'), /no map called/);
});
