import test from 'node:test';
import assert from 'node:assert/strict';
import { groups, parseReply, merge, question, waitMs, USES, logRows, LOG_HEAD } from './texture-pick.mjs';

const names = Array.from({ length: 20 }, (_, i) => `t${i}.tga`);

test('every texture is shown the asked number of times, never twice on one sheet', () => {
  const g = groups(names, 6, 3);
  for (const n of names) assert.ok(g.filter((s) => s.includes(n)).length >= 3, n);
  for (const s of g) { assert.equal(s.length, 6); assert.equal(new Set(s).size, 6); }
});

test('a reply is read even with the relay\'s opening line; made-up numbers are refused', () => {
  assert.deepEqual(parseReply('Unverified: six tiles.\n```json\n{"ranking":[3,1,2],"bad":[2]}\n```', 3), { ranking: [3, 1, 2], bad: [2] });
  assert.equal(parseReply('{"ranking":[3,1,9],"bad":[]}', 3), null);
  assert.equal(parseReply('{"ranking":[1,1,2],"bad":[]}', 3), null);
  assert.equal(parseReply('You have reached your usage limit', 3), null);
});

test('picks become one score per texture: 1 always best, 0 always worst', () => {
  const data = merge([
    { sheet: ['a', 'b', 'c'], reply: { ranking: [1, 2, 3], bad: [3] } },
    { sheet: ['c', 'a', 'b'], reply: { ranking: [2, 3, 1], bad: [1] } },
  ]);
  assert.deepEqual(data.map((d) => [d.texture, d.score, d.seen, d.bad]), [['a', 1, 2, 0], ['b', 0.5, 2, 0], ['c', 0, 2, 2]]);
});

test('where a texture belongs is kept and counted; a word outside the list is dropped', () => {
  const reply = parseReply('{"ranking":[2,1],"bad":[],"belongs":["base-wall","cliff-edge"]}', 2);
  assert.deepEqual(reply.belongs, ['base-wall', 'cliff-edge']);
  assert.equal(parseReply('{"ranking":[2,1],"bad":[],"belongs":["roof","cliff-edge"]}', 2).belongs, undefined);
  assert.deepEqual(merge([{ sheet: ['a', 'b'], reply }, { sheet: ['a', 'b'], reply }]).find((d) => d.texture === 'a').belongs, { 'base-wall': 2 });
});

test('every question carries the game brief and says what the texture is for on which map', () => {
  for (const use of Object.keys(USES)) {
    const q = question(use, 6);
    assert.ok(q.includes('Renegade') && q.includes('I have a snow map') && q.includes(USES[use].ask), use);
  }
});

test('the queue stays within the allowance: 50 in an hour, 150 in three hours', () => {
  const now = 10 * 3600e3, spread = (n, ago) => Array.from({ length: n }, (_, i) => now - ago + i);
  assert.equal(waitMs(spread(49, 1000), now), 0);
  assert.equal(waitMs(spread(50, 1000), now), 3600e3 - 1000);
  assert.equal(waitMs([...spread(50, 9000e3), ...spread(50, 5000e3), ...spread(49, 1000)], now), 0);
  assert.equal(waitMs([...spread(50, 9000e3), ...spread(50, 8000e3), ...spread(50, 5000e3)], now), 3 * 3600e3 - 9000e3);
});

test('the log keeps every tile: which texture, on which base, and what was said', () => {
  const rows = logRows('road', 'sheet-001', ['a.tga', 'b.tga'], { ranking: [2, 1], bad: [1], belongs: ['base-wall', 'base-road'] }, 'codex');
  assert.equal(LOG_HEAD, 'job,map,base_texture,sheet,tile,texture,rank,of,bad,belongs,judge');
  assert.deepEqual(rows, ['road,snow,l02_snow.tga,sheet-001,1,a.tga,2,2,1,base-wall,codex', 'road,snow,l02_snow.tga,sheet-001,2,b.tga,1,2,0,base-road,codex']);
});
