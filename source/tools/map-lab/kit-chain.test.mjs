import test from 'node:test'; import assert from 'node:assert';
import { facts, parse } from './kit-chain.mjs';
import settings from '../local-ai/models.json' with { type: 'json' };

test('facts give counts, sizes, spread and where it was seen', () => {
  const k = { id: 'kit-a', stock: 'STOCK', mapsSeen: 2, context: { where: 'outdoors' }, themes: ['city'], props: [{ model: 'crate', x: 0, y: 0, z: 0 }, { model: 'crate', x: 3, y: 1, z: 0 }] };
  assert.equal(facts(k, { crate: 'wooden box' }, { crate: { size: { w: 1, l: 1, h: 1 } } }), 'kit-a: STOCK; 2 x crate (1x1x1 m) "wooden box"; spread 3 x 1 m, height difference 0 m; seen on 2 map(s), outdoors; themes of those maps: city');
});
test('only well-formed answers about asked kits are kept, once each', () => {
  const good = { id: 'a', verdict: 'keep', score: 4 };
  const out = parse('sure: ' + JSON.stringify([good, good, { id: 'b', verdict: 'maybe', score: 3 }, { id: 'c', verdict: 'keep', score: 9 }, { id: 'zz', verdict: 'keep', score: 1 }]), new Set(['a', 'b', 'c']));
  assert.deepEqual(out, [good]);
  assert.deepEqual(parse('no json here', new Set(['a'])), []);
});

test('single resend checks only disputed answers and preserves unresolved warnings', async () => {
  const { reviewBatch } = await import('./review-chain.mjs');
  for (const key of ['id', 'model', 'texture']) {
    const prompts = [], checks = [], saved = [];
    const answer = (name, note) => ({ [key]: name, note });
    await reviewBatch({
      facts: new Map([['a', 'a: crate'], ['b', 'b: barrel'], ['c', 'c: rock']]),
      instructions: 'Review the facts.', key,
      parse: (text, ids) => JSON.parse(text).filter(row => ids.has(row[key])),
      bridge: async prompt => {
        prompts.push(prompt);
        return JSON.stringify(prompts.length === 1 ?
          [answer('a', 'good'), answer('b', 'wrong'), answer('c', 'wrong')] :
          [answer('a', 'unsolicited'), answer('b', 'fixed'), answer('c', 'wrong')]);
      },
      check: async (fact, row) => {
        checks.push(fact);
        return { contradicts: row.note === 'wrong', reason: 'wrong object' };
      },
      save: (row, meta) => saved.push({ ...row, ...meta }),
    });
    assert.equal(prompts.length, 2);
    assert.match(prompts[1], /Earlier answer:.*\nChecker: wrong object/);
    assert.doesNotMatch(prompts[1], /a: crate/);
    assert.deepEqual(checks, ['a: crate', 'b: barrel', 'c: rock', 'b: barrel', 'c: rock']);
    assert.deepEqual(saved.map(row => row.checked), ['no contradiction found by local AI', 'accepted after a second answer', 'STILL DISPUTED: wrong object']);
    assert.ok(saved.every(row => row.verification === 'unverified' && row.checker === settings.defaults.reviewChecker));
  }
});

test('pipeline prevents a second standalone reviewer and rejects incomplete batches', async () => {
  const { STEPS, cycle, ensureKitReviewerIdle, checkWork } = await import('./run-all.mjs');
  const step = STEPS.find(s => s.cmd?.[0] === 'kit-chain.mjs');
  assert.deepEqual(step.cmd, ['kit-chain.mjs', '--batches', '3']);
  for (const probes of [{ owner: () => 100 }, { owner: () => null, legacy: () => '200' }]) {
    const result = await cycle([{ ...step, before: () => ensureKitReviewerIdle(probes) }], {
      run: () => assert.fail('second kit reviewer started'),
    });
    assert.match(result[step.name].detail, /standalone kit reviewer active/);
  }
  await ensureKitReviewerIdle({ owner: () => null, legacy: () => '' });
  assert.throws(() => checkWork('WORK {"attempted":8,"completed":7,"failed":1}'), /incomplete work/);
});
