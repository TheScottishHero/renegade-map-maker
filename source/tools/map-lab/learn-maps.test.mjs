import test from 'node:test';
import assert from 'node:assert/strict';
import { lessonChoices, renderLessons, againstTerrain } from './learn-maps.mjs';

test('fake model can select topics but cannot supply lesson wording or claims', async () => {
  let request;
  const topics = await lessonChoices({ props: 10 }, { props: 4 }, async (_url, options) => {
    request = JSON.parse(options.body);
    return { ok: true, json: async () => ({ response: JSON.stringify({ topics: ['placement'] }) }) };
  });
  assert.deepEqual(topics, ['placement']);
  assert.match(request.prompt, /Do not write sentences, claims, numbers/);
  assert.equal(request.format.properties.topics.items.enum.includes('placement'), true);
  const lessons = renderLessons({ map: 'a', props: 10, kinds: {} }, { props: 4, kinds: {} }, topics);
  assert.deepEqual(lessons, [{ topic: 'placement', claims: [{ field: 'props', thisMap: 10, ourMap: 4, text: 'thisMap.props = 10; ourMap.props = 4; this map is higher for props.' }] }]);
});

test('invalid model topics fail closed', async () => {
  await assert.rejects(() => lessonChoices({}, {}, async () => ({ ok: true, json: async () => ({ response: '{"topics":["made-up"]}' }) })), /invalid topic selection/);
});

test('terrain neighbor sampling handles flat ground, a wall edge and missing coverage', () => {
  const p = { x: 0, y: 0 };
  assert.equal(againstTerrain(p, () => 0), false);
  assert.equal(againstTerrain(p, (_x, y) => y > 0 ? 4 : 0), true);
  assert.equal(againstTerrain(p, (_x, _y, mode) => mode === 'bottom' ? 0 : null), null);
  assert.equal(againstTerrain(p, () => null), null);
});
