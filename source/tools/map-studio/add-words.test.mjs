import test from 'node:test'; import assert from 'node:assert/strict'; import { itemsIn, newName, placeIn } from './add-words.mjs';
test('what people write, and what is meant', () => {
  const one = (t, o) => itemsIn(t, o).items; assert.deepEqual(one('add 2 guard towers and a rep pad next to the war factory'), [{ kind: 'tower', count: 2, wish: {} }, { kind: 'pad', wish: { near: 'factory' } }]); assert.deepEqual(one('between the power plant and the refinery add a silo')[0].wish, { between: ['power plant', 'refinery'] });
  assert.deepEqual(one('put a turret by the obelisk'), [{ kind: 'tower', count: 1, wish: { near: 'defence' } }]); assert.deepEqual(one('add a silo at 12,-190')[0].wish, { at: [12, -190] }); assert.equal(one('add a guard tower next to the advanced guard tower').length, 1);
  for (const t of ['add helicopters to C&C_Silo2', 'the turrets are ugly', 'swap the buildings for flying', 'a snow map']) assert.equal(one(t).length, 0, t); assert.match(itemsIn('take the silo out').why ?? itemsIn('remove the silo').why, /not take them out/);
});
test('a place in words, and a free name', () => {
  assert.deepEqual(placeIn('refinery'), { near: 'refinery' }); assert.deepEqual(placeIn('power plant, refinery'), { between: ['power plant', 'refinery'] }); assert.deepEqual(placeIn('beside the hand of nod'), { near: 'barracks' }); assert.deepEqual(placeIn('-7.5,193'), { at: [-7.5, 193] }); assert.deepEqual(placeIn(''), {}); assert.equal(placeIn('the moon'), null);
  assert.equal(newName('C&C_HourglassPad3', [{ kind: 'silo' }], () => false), 'hourglasspadsilo'); assert.equal(newName('C&C_Field.mix', [{ kind: 'pad' }], (n) => n === 'fieldpad'), 'fieldpad2');
});
