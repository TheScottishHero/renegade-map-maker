import test from 'node:test'; import assert from 'node:assert/strict'; import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path'; import http from 'node:http';
import { studio, choose, nameOf, kindOf, mixOf } from './window.mjs';
const PNG = Buffer.from('89504e470d0a1a0a0000000d49484452', 'hex');
async function open(run, see) {
  const base = fs.mkdtempSync(path.join(os.tmpdir(), 'window & test-')), game = path.join(base, 'game'); fs.mkdirSync(path.join(game, 'Data'), { recursive: true });
  const picked = { now: '' }, calls = [], { server, key } = studio({ see, base, config: () => ({ gameFolder: game, localAi: { model: picked.now } }), keep: (o) => { if (o.model) picked.now = o.model; if (o.address) picked.address = o.address; }, modelsOf: async () => ({ kind: 'ollama', list: [{ name: 'gemma4:12b', tools: true, sees: true }, { name: 'qwen3:4b', tools: true, sees: false }] }), run: async (args, say, model) => { calls.push(args); picked.used = model; say('line'); return run?.(args, base) ?? { ok: true }; } });
  await new Promise((r) => server.listen(0, '127.0.0.1', r)); const at = 'http://127.0.0.1:' + server.address().port;
  const api = async (a, b = {}, h = { 'x-key': key }) => (await fetch(at + '/api/' + a, { method: 'POST', headers: h, body: JSON.stringify(b) })).json(), done = async (id) => { for (;;) { const j = await api('job', { id }); if (!j.going) return j; await new Promise((r) => setTimeout(r, 5)); } };
  return { picked, base, game, calls, api, at, done, port: server.address().port, close: () => { server.close(); fs.rmSync(base, { recursive: true, force: true }); } };
}
const built = (base, name) => { const d = path.join(base, 'output/maps', name, 'with-base-spawns'); fs.mkdirSync(d, { recursive: true }); fs.writeFileSync(path.join(d, 'C&C_' + name + '.mix'), 'map'); };
test('the window: only its own page may press its buttons', async () => {
  const w = await open(); try {
    assert.equal((await w.api('make', { wish: 'x' }, {})).ok, false); assert.equal(w.calls.length, 0);
    const code = await new Promise((r) => http.get({ host: '127.0.0.1', port: w.port, path: '/', headers: { host: 'evil.example' } }, (a) => { a.resume(); r(a.statusCode); })); assert.equal(code, 403);
    assert.equal((await fetch(w.at + '/picture?name=../../x')).status, 404); assert.equal(mixOf('../x'), null);
  } finally { w.close(); } });
test('the window: a picture goes to ask, a bad file is refused', async () => {
  const w = await open((a, base) => { const n = a.find((x) => x.startsWith('name='))?.slice(5); if (n) built(base, n); return { ok: true, checks: 35, passed: 35 }; }); try {
    w.picked.now = 'gemma4:12b'; assert.match((await w.api('make', { picture: 'data:image/png;base64,' + Buffer.from('hello there').toString('base64') })).why, /not a picture/);
    const s = await w.api('make', { wish: 'a snowy valley; rm -rf', picture: 'data:image/png;base64,' + PNG.toString('base64') }), j = await w.done(s.job), a = w.calls[0];
    assert.equal(a[0], 'ask'); assert.equal(a[1], 'a snowy valley; rm -rf'); assert.ok(fs.existsSync(a[2].slice(8))); assert.equal(j.result.passed, 35); assert.match(j.result.file, /^C&C_/);
    const put = await w.api('install', { name: j.result.name }); assert.equal(put.ok, true); assert.ok(fs.existsSync(path.join(w.game, 'Data', j.result.file)));
    assert.equal((await w.api('install', { name: j.result.name })).ask, true, 'a map that is there is never replaced without asking');
  } finally { w.close(); } });
test('the window: without a model a sentence is built all the same', async () => {
  const w = await open((a) => (a[0] === 'ask' ? { ok: false, why: 'no local model answered' } : { ok: true })); try { const j = await w.done((await w.api('make', { wish: 'a desert mine' })).job); assert.equal(j.result.ok, true); assert.deepEqual(w.calls.map((c) => c[0]), ['ask', 'make']); } finally { w.close(); } });
test('the window: a photo becomes a sentence, not a plan', async () => {
  const w = await open(null, async () => 'desert at dusk with a mine'); try { w.picked.now = 'gemma4:12b'; await w.done((await w.api('make', { wish: 'big', photo: true, picture: PNG.toString('base64') })).job); assert.equal(w.calls[0][1], 'big. Like this picture: desert at dusk with a mine'); assert.ok(!w.calls[0].some((x) => x.startsWith('picture='))); } finally { w.close(); } });
test('the window: the model that is picked builds the map', async () => {
  const w = await open(); try {
    assert.equal((await w.api('state')).model, 'qwen3:4b'); assert.match((await w.api('make', { picture: PNG.toString('base64') })).why, /cannot look at pictures/); assert.equal((await w.api('state')).canGet, true); assert.equal((await w.api('pick', { model: 'nothing' })).ok, false);
    assert.equal((await w.api('pick', { model: 'gemma4:12b' })).model, 'gemma4:12b'); await w.done((await w.api('make', { wish: 'a desert' })).job); assert.equal(w.picked.used, 'gemma4:12b');
    assert.equal(choose([], 'x'), null); assert.equal(choose([{ name: 'a', tools: true }, { name: 'qwen3.5:9b', tools: true }], 'gone'), 'qwen3.5:9b');
  } finally { w.close(); } });
test('the window: settings', async () => {
  const w = await open(); try { assert.equal((await w.api('settings', { address: 'file:///x' })).ok, false); assert.equal((await w.api('settings', { address: 'http://localhost:1234/' })).ok, true); assert.equal(w.picked.address, 'http://localhost:1234'); } finally { w.close(); }
  const { saveSettings, readConfig } = await import('./config.mjs'), d = fs.mkdtempSync(path.join(os.tmpdir(), 'set-')), f = path.join(d, 'c.json'); try { saveSettings({ gameFolder: 'C:\\Games\\R & D', model: 'm' }, f); saveSettings({ address: 'http://x:1' }, f); const c = readConfig(f); assert.equal(c.gameFolder, 'C:/Games/R & D'); assert.deepEqual(c.localAi, { address: 'http://x:1', model: 'm' }); } finally { fs.rmSync(d, { recursive: true }); } });
test('the window: the script of the page can be read, and asks only for things that are there', () => { const h = fs.readFileSync(new URL('./window.html', import.meta.url), 'utf8'), js = h.match(/<script>([\s\S]*)<\/script>/)[1], srv = fs.readFileSync(new URL('./window.mjs', import.meta.url), 'utf8'); new Function(js); for (const [, a] of js.matchAll(/api\('(\w+)'/g)) assert.match(srv, new RegExp('^    ' + a + ': async', 'm'), a); });
test('the window: names and kinds of picture', () => { assert.equal(nameOf('make a snowy valley at night', ['snowyvalley']), 'snowyvalley2'); assert.equal(nameOf('??'), 'mymap'); assert.equal(kindOf(PNG), 'png'); assert.equal(kindOf(Buffer.from('GIF89a......')), null); });
test('START.bat has Windows line ends and stays in plain letters', () => { const t = fs.readFileSync(new URL('../../../START.bat', import.meta.url), 'latin1'); assert.ok(!/[^\r]\n/.test(t)); assert.ok(!/[^\x00-\x7f]/.test(t)); for (const [, l] of t.matchAll(/goto (\w+)/g)) assert.ok(t.includes('\n:' + l + '\r'), l); });
test('the window: a map that is built is shown: pictures, what is in it, Level Editor files', async () => {
  const w = await open((a, base) => { const n = a.find((x) => x.startsWith('name='))?.slice(5), home = (m) => path.join(base, 'output/maps', m); if (a[0] === 'ask') { built(base, n); return { ok: true, name: n }; }
    if (a[0] === 'album') { fs.mkdirSync(path.join(home(a[1]), 'pictures'), { recursive: true }); fs.writeFileSync(path.join(home(a[1]), 'pictures/1.png'), PNG); fs.writeFileSync(path.join(home(a[1]), 'pictures/album.json'), '[{"file":"1.png","shows":"The whole map"}]'); }
    if (a[0] === 'editor') { const t = path.basename(a[1], '.mix'), d = path.join(path.dirname(a[1]), 'level-editor', t, 'Levels'); fs.mkdirSync(d, { recursive: true }); fs.writeFileSync(path.join(d, t + '.lvl'), 'x'); } return { ok: true, report: 'none' }; }); try {
    w.picked.now = 'gemma4:12b'; const r = (await w.done((await w.api('make', { wish: 'a desert mine' })).job)).result; assert.deepEqual(w.calls.map((c) => c[0]), ['ask', 'album', 'read', 'editor']); assert.equal(r.pictures.length, 1); assert.ok(r.lvl.endsWith('.lvl'));
    assert.equal((await fetch(w.at + '/picture?name=' + r.name + '&n=1')).status, 200); assert.equal((await fetch(w.at + '/picture?name=' + r.name + '&n=../../x')).status, 200, 'a wrong number is the first picture, never another file'); assert.equal((await w.api('album', { name: r.name })).pictures[0].shows, 'The whole map');
    assert.match((await w.api('leveleditor', { name: r.name })).why, /no LevelEditor folder/); fs.mkdirSync(path.join(w.game, 'LevelEditor')); assert.equal((await w.api('leveleditor', { name: r.name })).ok, true); const title = path.basename(r.file, '.mix'); assert.ok(fs.existsSync(path.join(w.game, 'LevelEditor', title, 'Levels', title + '.lvl')));
    assert.equal((await w.api('leveleditor', { name: r.name })).ask, true, 'work done by hand is never replaced without asking');
  } finally { w.close(); } });
test('the window: a dropped .mix is copied, opened and taken apart; anything else is refused', async () => {
  const w = await open((a) => ({ ok: true, metres: [1, 1], report: 'none' })), key = async () => (await (await fetch(w.at + '/')).text()).match(/KEY='(\w+)'/)[1]; try {
    const k = await key(), send = async (name, body, h = { 'x-key': k }) => (await fetch(w.at + '/api/drop?name=' + encodeURIComponent(name), { method: 'POST', headers: h, body })).json();
    assert.equal((await send('C&C_X.mix', 'MIX1abc', {})).ok, false); assert.match((await send('C&C_X.mix', 'hello')).why, /not a Renegade map/); assert.ok(!fs.existsSync(path.join(w.base, 'output/opened/x')), 'nothing is left of a refused file');
    const j = await send('..\\..\\C&C_My Map.mix', 'MIX1abc'), r = (await w.done(j.job)).result; assert.equal(r.name, '@my-map'); assert.equal(fs.readFileSync(path.join(w.base, 'output/opened/my-map/C&C_My Map.mix'), 'latin1'), 'MIX1abc'); assert.equal((await w.api('state')).maps[0].name, '@my-map');
    assert.equal((await w.done((await send('C&C_My Map.mix', 'MIX1abc')).job)).result.name, '@my-map2', 'the first one stays');
  } finally { w.close(); } });
test('29 Dec: every land, time and thing to press on the page is a word the map maker reads, and every land has its picture', async () => {
  const { brief } = await import('./expand.mjs'), { namedScenes } = await import('./scene-names.mjs'), h = fs.readFileSync(new URL('./window.html', import.meta.url), 'utf8'), from = (n) => new Function('return ' + h.match(new RegExp('const ' + n + '=(\\[.*\\]);'))[1])(), LANDS = from('LANDS'), TIMES = from('TIMES'), CENTRE = from('CENTRE'), UNDER = from('UNDER'), MORE = from('MORE'), THINGS = [...CENTRE, ...UNDER, ...MORE];
  assert.equal(new Set(LANDS.map(([, , w]) => brief(w, {}).theme)).size, LANDS.length, 'each land is another theme'); for (const [id] of LANDS) assert.ok(fs.existsSync(new URL('../../../pictures/lands/' + id + '.jpg', import.meta.url)), id);
  assert.deepEqual(TIMES.map(([, w]) => brief('a desert ' + w, {}).time), ['day', 'dusk', 'night']); for (const t of THINGS) assert.ok(brief('a green valley by day with ' + t, {}).places.some((p) => p.asked) || namedScenes('a green valley with ' + t).length || brief('a green valley with ' + t, {})[t], t);
  // 29 Dec: the page offered four big places, and a map has room for one in the middle: whatever is pressed together must all be read, and nothing dropped
  const read = (b, t) => b.places.some((p) => p.asked && (p.card === { waterfall: 'water', 'tunnels for soldiers': 'tunnels' }[t.replace(/^an? /, '')] || (CENTRE.includes(t) && p.card === 'bridges') || (UNDER.includes(t) && p.card === 'caves')));
  for (const [, , land] of LANDS) for (const c of CENTRE) for (const u of UNDER) for (const m of ['a waterfall', 'tunnels for soldiers']) { const wish = land + ' at night with ' + c + ', ' + u + ', a fuel station and ' + m, b = brief(wish, {}); assert.equal(b.dropped, undefined, wish); for (const t of [c, u, m]) assert.ok((t === 'a lab' && c === 'a crashed ship') || read(b, t), t + ' in: ' + wish); assert.ok(namedScenes(wish).includes('fuel stop')); }
  // 29 Dec, the owner: "more options": the shape, what stands beside the roads, silos, infantry only. None may change the land or push another choice out
  const { wished } = await import('./structures.mjs'), LAYOUT = from('LAYOUT'), ROADSIDE = from('ROADSIDE'), YARD = from('YARD'), BASES = from('BASES'), heard = (w) => { const b = brief(w, {}); return namedScenes(w).length + wished(w, b.look).length + (b.cards.outposts?.from === 'wish'); };
  for (const [, , land] of LANDS) { const plain = brief(land + ' at night', {}); for (const t of [...LAYOUT, ...ROADSIDE, ...YARD, ...MORE]) { const w = land + ' at night with ' + t, b = brief(w, {}); assert.equal(b.theme, plain.theme, w); assert.equal(b.dropped, undefined, w); if (LAYOUT.includes(t)) assert.ok(b.shape, w); if (ROADSIDE.includes(t) || YARD.includes(t)) assert.ok(heard(w), w); }
    const all = brief(land + ' by day with a castle, an hourglass, a lab, a farm, tiberium silos in the bases, a waterfall and lots of cover, infantry only', {}); assert.equal(all.infantry, true); assert.equal(all.shape, 'hourglass'); assert.equal(all.dropped, undefined); assert.equal(all.theme, plain.theme); assert.equal(all.cards.bridges.pick, 'castle'); }
  assert.deepEqual(BASES.map(([, , w]) => !!brief('a desert, ' + w, {}).infantry), [false, true]);
  assert.match(JSON.stringify(brief('a snowy valley with a castle and a bridge', {}).dropped), /bridge.*castle was taken/); assert.equal(brief('a snowy castle, no bridge', {}).dropped, undefined);
  const w = await open(); try { assert.equal((await fetch(w.at + '/land?name=snow')).headers.get('content-type'), 'image/jpeg'); assert.equal((await fetch(w.at + '/land?name=../../config')).status, 404); } finally { w.close(); }
});
