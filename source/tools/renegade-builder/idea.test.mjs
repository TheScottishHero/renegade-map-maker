import test from 'node:test';
import assert from 'node:assert/strict';
import { make, picture, slug, quick } from './idea.mjs';

const deck = { x: [0, 8], y: [-3, 3], z: [0, 3], look: 'concrete' };
const ramp = { x: [-8, 0], y: [-1.5, 1.5], z: [0, 3], up: '+x', look: 'concrete' };

test('a refused design is sent back with the reason and the second try is saved', async () => {
  const replies = [{ action: 'shape', title: 'Look Out!', parts: [{ ...deck, x: [0, 90] }] }, { action: 'shape', title: 'Look Out!', parts: [deck, ramp] }], seen = [];
  const r = await make('a lookout', async (talk) => { seen.push(talk.at(-1).content); return replies.shift(); }, async () => ({ kind: 'k', site: 'north' }), () => {});
  assert.equal(r.tries, 2);
  assert.match(seen[1], /refused: part 1/);
  assert.match(r.name, /^ai-look-out/);
  assert.match(picture(r.recipe), /<polygon/);
  assert.equal(slug('!!!'), 'ai-shape');
});

test('the model is asked with thinking off, and other calls are left alone', async () => {
  const sent = [];
  const send = async (url, options) => { sent.push(options); };
  await quick('http://x/v1/chat/completions', { body: '{"model":"m"}' }, send);
  await quick('http://x/health', {}, send);
  assert.equal(JSON.parse(sent[0].body).chat_template_kwargs.enable_thinking, false);
  assert.equal(sent[1].body, undefined);
});
