// ask-agent.test.mjs (28 Dec 2026): the tools of the model on this computer, and how a wish with refused or doubled names is read.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { toolkit, forgotten, notIn, toolGuide, ROOM } from './ask-agent.mjs';
import { brief, fromWords, dropped, THEMES } from './expand.mjs';
const read = (p) => JSON.parse(fs.readFileSync(new URL('../../../' + p, import.meta.url), 'utf8'));
const kit = (request, make, more = {}) => toolkit({ make, check: async () => ({}), explain: () => ({}), ideas: { ideas: [] }, themes: { 'alpine-pass': 'x' }, shapes: { claw: 'x' }, exists: () => false, ...more }, { request, ...more });
const pass = async (w, o) => ({ ok: true, name: o.name }), fail = async (w, o) => ({ ok: false, name: o.name, tried: [], why: 'none of 4 layouts passed' });

test('nobody is reminded of what the person refused, or of an everyday word', () => {
  for (const [r, w] of [['a desert map without a hospital', 'a desert canyon with a mine'], ['a city map with no castle please', 'a ruined city with a lab'], ['a snow map without an army hospital', 'a snowy pass with a mine'], ['a map with no lake or castle', 'a green valley with a mine'], ['a snow map and keep it simple', 'a snowy pass with a cave'], ['a map like the ones in Generals', 'a desert canyon with a mine'], ['a mess of ruins in a city', 'a ruined city with streets'], ['something to eat your heart out, with signals and cells', 'a desert canyon with a mine']]) assert.deepEqual(forgotten(r, w), [], r);
  assert.deepEqual(forgotten('a farm with a mess hall', 'a farm in a green valley'), ['mess hall']); assert.deepEqual(forgotten('a hill with a signals room', 'a green valley with a farm'), ['signals room']);
});
test('the same thing in other words, another order or as one of many is not forgotten; a missing one is', () => {
  for (const [r, w] of [['a map with a waterfall lake', 'a map with a lake and waterfall'], ['a map with cliff galleries', 'a canyon with a cliff gallery'], ['a map with a cliff gallery', 'a canyon with cliff galleries'], ['a map with a train station', 'a map with a railway station'], ['a crashed ship', 'a desert with a crashed spaceship'], ['castle kitchen', 'a castle with a kitchen']]) assert.deepEqual(forgotten(r, w), [], r);
  assert.deepEqual(forgotten('a map with cliff galleries', 'a canyon with a mine'), ['cliff galleries']); assert.deepEqual(forgotten('a city with a train station', 'a ruined city with streets'), ['train station']); assert.deepEqual(forgotten('a map with a waterfall lake', 'a snowy pass'), ['waterfall lake']);
});
test('the answer names the scenes and rooms that were built and what the person named that is not there', async () => {
  const design = { placed: ['dam-usual @ south of middle', 'track-roadblock @ south'], askedButLeftOut: ['parked bus: found no fitting place'], beside_the_roads: ['stilt cabin'], structures: { caves_and_tunnels: ['hospital ward', 'pump corner'], base: [] } };
  const k = kit('a snow map with a great dam, a hospital, a parked bus and a castle but no temple', async (w, o) => ({ ok: true, name: o.name, design })), r = await k.call('make_map', { wish: 'a snowy pass with a great dam, a hospital, a parked bus and a castle', name: 'x' });
  assert.deepEqual(r.scenes, ['stilt cabin']); assert.deepEqual(r.rooms, ['hospital ward', 'pump corner']); assert.deepEqual(r.leftOut, design.askedButLeftOut); assert.deepEqual([...r.notInThisMap].sort(), ['castle', 'parked bus']);
  assert.deepEqual(notIn('a desert with oil wells', { placed: [] }), [], 'both bases get an oil well by that word');
});
test('only passed maps count, failures have a limit of their own, and a wish that is done is refused once', async () => {
  let n = 0; const k = kit('two maps', async (w, o) => (++n <= 4 ? fail(w, o) : pass(w, o)), { most: 2 }), go = (x) => k.call('make_map', { wish: 'a snowy pass with ' + x, name: 'x' });
  assert.equal((await go('a mine')).ok, false); assert.equal((await go('a cave')).ok, false); assert.equal(n, 4, 'each is tried twice');
  assert.ok((await go('a farm')).ok); const twice = await go('a farm'); assert.match(twice.why, /already made/); assert.equal(n, 5); assert.ok((await go('a farm')).ok, 'refused once only'); assert.match((await go('a bridge')).why, /enough maps/);
  const bad = kit('maps', fail); for (const x of ['mine', 'cave', 'farm']) await bad.call('make_map', { wish: 'a snowy pass with a ' + x, name: 'x' }); assert.match((await bad.call('make_map', { wish: 'a snowy pass with a lab', name: 'x' })).why, /did not pass/); assert.equal(bad.done.length, 3);
});
test('an argument the tool does not know is said to be ignored, and no advice speaks of a seed', async () => {
  const k = kit('a map', pass, { explain: () => ({ ok: false, why: [{ do: 'make it again with another name and seed=20' }], more: 'Make it again with another name and seed=20, and ask for fewer big places' }) });
  const r = await k.call('make_map', { wish: 'a snowy pass with a mine', name: 'x', seed: '20', theme: 'snow', shape: 'claw' }); assert.ok(r.ok); assert.match(r.ignored, /seed/); assert.match(r.ignored, /theme=snow/); assert.doesNotMatch(r.ignored, /claw/);
  assert.equal((await k.call('make_map', { wish: 'a desert canyon with a mine', name: 'y', theme: '' })).ignored, undefined);
  const e = await k.call('explain_failure', { name: 'x' }); assert.doesNotMatch(JSON.stringify(e), /seed/); assert.equal(e.why[0].do, 'make it again with another name'); assert.equal(e.more, 'Make it again with another name, and ask for fewer big places');
});
test('the tools say when to use them, and nobody may call an unplayed map ready to play', async () => {
  const k = kit('a map', pass), says = (n) => JSON.stringify(k.tools.find((t) => t.function.name === n));
  assert.match(says('list_ideas'), /Only when the person named nothing/); assert.match(says('make_map'), /ok true means done/); assert.match(says('finish'), /left out/); assert.match(says('finish'), /nobody has played/);
  await k.call('make_map', { wish: 'a snowy pass with a mine', name: 'x' }); assert.equal((await k.call('finish', { summary: 'x is ready to play.' })).ok, false); assert.equal(k.finished, null); assert.ok((await k.call('finish', { summary: 'x is made. Nobody has played it yet.' })).ok);
});
test('the ideas come one land at a time, and no answer is cut off', async () => {
  const { ideas } = read('presets/ideas.json'), k = kit('', pass, { ideas: { ideas } }), all = await k.call('list_ideas'), size = (x) => JSON.stringify(x).length; let n = 0;
  assert.ok(size(all) < ROOM); assert.ok(!/wish/.test(Object.keys(all).join())); assert.equal(Object.values(all.lands).flat().length, ideas.length);
  for (const land of Object.keys(all.lands)) { const r = await k.call('list_ideas', { land }); assert.ok(size(r) < ROOM, land + ': ' + size(r)); assert.ok(r.ideas.length && r.ideas.every((i) => i.wish && i.shape)); n += r.ideas.length; }
  assert.equal(n, ideas.length); assert.match((await k.call('list_ideas', { land: 'moon' })).next, /no ideas for "moon"/);
});
test('a refused name takes away only that place', () => {
  const pick = (w) => { const c = brief(w).cards; return { tunnels: c.tunnels.pick, bridges: c.bridges.pick }; };
  for (const w of ['a snow map with tunnels but no cliff gallery', 'a desert canyon with tunnels but no cliff gallery']) assert.ok(!['none', 'gallery'].includes(pick(w).tunnels), w);
  assert.deepEqual(pick('a city without a sunken crossing'), { tunnels: 'none', bridges: 'none' }); assert.deepEqual(fromWords('a winding tunnel without a sunken crossing'), { tunnels: 'winding' });
  assert.equal(pick('a desert with a bridge, no canyon crossing').bridges, 'plain'); assert.equal(pick('a castle, no launch pad').bridges, 'castle'); assert.equal(pick('a green valley with a castle and no bridge').bridges, 'castle'); assert.equal(pick('a desert canyon with no bridge').bridges, 'none');
  assert.equal(brief('a map with a tiberium crater, no tiberium grove').cards.tiberium.pick, 'crater');
});
test('of two whole names on one card the lost one is reported', () => {
  assert.deepEqual(dropped('a crashed ship and a radio dish').map((d) => d.kind), ['radio dish']); assert.deepEqual(brief('a twin tunnel and a mountain base').cards.tunnels.dropped, ['twin tunnel']);
  assert.deepEqual(dropped('a crashed ship but no radio dish'), []); assert.deepEqual(dropped('a tiberium crater and a tiberium grove'), [], 'one option has both'); assert.equal(brief('a twin tunnel in the snow').dropped, undefined);
});
test('a theme may have a ground of its own, a ground the person names wins, and other themes have none', () => {
  assert.ok(!('ground' in brief('a snowy pass', { theme: 'alpine-pass' }))); THEMES['test-land'] = { ...THEMES['desert-canyon'], words: [], ground: 'dry hills' };
  try { assert.equal(brief('a map with a mine', { theme: 'test-land' }).ground, 'dry hills'); assert.equal(brief('a red canyon with a mine', { theme: 'test-land' }).ground, 'red canyon'); } finally { delete THEMES['test-land']; }
});
test('ground= given beside the wish wins over the ground of the theme', async () => {
  const { choose } = await import('./realism.mjs'); THEMES['test-land'] = { ...THEMES['desert-canyon'], words: [], ground: 'dry hills' };
  try { assert.equal(choose(brief('a map with a mine', { theme: 'test-land' }), { ground: 'red canyon' }).ground, 'red canyon'); } finally { delete THEMES['test-land']; }
});
test('a model with tools is not shown the typed commands', () => {
  const t = toolGuide(fs.readFileSync(new URL('../../../LOCAL-AI.md', import.meta.url), 'utf8')); assert.match(t, /## 1\. With tools/); assert.match(t, /A good wish/); assert.match(t, /## 5\. Never/); assert.doesNotMatch(t, /node map\.mjs make/); assert.doesNotMatch(t, /seed=20/);
});

test('a model behind an OpenAI-style address is found, gets the tools, and its calls come back the way the program knows them', async () => {
  const http = await import('node:http'), { models, pick, talk, toOpenAI } = await import('./local-model.mjs'), got = [];
  const s = http.createServer((q, r) => { let t = ''; q.on('data', (b) => t += b).on('end', () => { if (q.url === '/v1/models') return r.end('{"data":[{"id":"some-embed"},{"id":"qwen4-35b-a3b"}]}'); if (q.url !== '/v1/chat/completions') { r.statusCode = 404; return r.end('no'); } got.push(JSON.parse(t)); r.end(JSON.stringify({ choices: [{ message: { content: '<think>hm</think>yes', tool_calls: [{ id: 'a1', type: 'function', function: { name: 'finish', arguments: '{"message":"x"}' } }] } }] })); }); });
  await new Promise((d) => s.listen(0, '127.0.0.1', d)); const host = 'http://127.0.0.1:' + s.address().port;
  try {
    assert.equal((await models(host)).kind, 'openai'); assert.equal(await pick('', host), 'qwen4-35b-a3b'); assert.equal(await pick('not-there', host), undefined);
    const m = await talk({ model: 'qwen4-35b-a3b', messages: [{ role: 'user', content: 'go' }], tools: [{ type: 'function' }] }, host); assert.equal(m.content, 'yes'); assert.equal(m.tool_calls[0].function.name, 'finish'); assert.equal(got[0].tools.length, 1);
    const o = toOpenAI([{ role: 'user', content: 'go' }, { role: 'assistant', content: '', tool_calls: [{ function: { name: 'p', arguments: { a: 1 } } }, { function: { name: 'q', arguments: {} } }] }, { role: 'tool', content: '1' }, { role: 'tool', content: '2' }]);
    assert.equal(o[1].tool_calls[0].function.arguments, '{"a":1}'); assert.deepEqual([o[2].tool_call_id, o[3].tool_call_id], o[1].tool_calls.map((c) => c.id));
  } finally { s.close(); }
});

test('a roadside scene that was asked for and is not in the finished map is named: Qwen4 told a person of a fuel stop that was not there', () => {
  const said = 'a snowy pass with a fuel stop, a laboratory in a cave and a bridge', d = { placed: ['cave-tiberium-research-lab-entrance-laboratory @ south', 'bridge-usual @ south'], structures: {} };
  assert.deepEqual(notIn(said, { ...d, beside_the_roads: ['fuel bags', 'dead tank'] }).filter((w) => /fuel/.test(w)), ['fuel stop']); assert.deepEqual(notIn(said, { ...d, beside_the_roads: ['fuel stop'] }).filter((w) => /fuel/.test(w)), []);
});
test('what is missing is written under the words of the model by the program', async () => {
  const { missingIn } = await import('./ask-agent.mjs'); assert.deepEqual(missingIn([{ ok: true, name: 'frostpass', notInThisMap: ['fuel stop'] }, { ok: true, name: 'b', notInThisMap: [] }]), ['Checked by the program: not in frostpass: fuel stop.']);
});
test('a word inside a longer name that is built is not called missing', () => {
  const said = 'a desert with a fuel station and a billboard', d = { placed: [], structures: {} };
  assert.deepEqual(notIn(said, { ...d, beside_the_roads: ['fuel stop'] }), ['billboard']); assert.ok(notIn('a fuel station and a train station', { ...d, beside_the_roads: ['fuel stop'] }).some((w) => /station/.test(w)));
});
