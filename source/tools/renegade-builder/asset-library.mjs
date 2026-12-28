// asset-library.mjs (7 Dec 2026, the owner: get the data into code so the pictures can go; a tool to load it, work out what to do with it
// and build presets we can store and use; local AI does it). Reads the night run's folder, writes asset-library/*.json: data only.
// The pictures are for looking and tagging; nothing here needs them again.
//   node asset-library.mjs build [--review <folder>] [--no-ai]     load the night's data, sort it (local AI), store it
//   node asset-library.mjs find <words...>                          e.g. find tower nod
//   node asset-library.mjs install <id or category> [...]           make ready presets for apply-preset.mjs
//   node asset-library.mjs kit <name> <id> <id> [...]               several things side by side as one preset
import { readFileSync, writeFileSync, existsSync, mkdirSync } from 'node:fs';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { join } from 'node:path';

const here = (p) => fileURLToPath(new URL(p, import.meta.url));
const STORE = here('asset-library'), PRESETS = here('preset-library');
const SHARE = '//the-server/ai files/Renegade/asset-review';
const MAC = (process.env.MAP_AI_HOST_11434 ?? 'http://localhost:11434');
const PC = process.env.OLLAMA_HOST ? 'http://' + process.env.OLLAMA_HOST.replace(/^https?:\/\//, '') : 'http://127.0.0.1:11434';

export const CHOICES = {
  category: ['building', 'tower', 'bunker', 'wall', 'barrier', 'bridge', 'tunnel', 'cave', 'vehicle', 'prop', 'light', 'sign', 'rock', 'plant', 'tiberium', 'water', 'ground', 'interior', 'other'],
  side: ['gdi', 'nod', 'either'],
  theme: ['snow', 'desert', 'grass', 'town', 'base', 'lab', 'any'],
  place: ['ground', 'on-wall', 'underground', 'skyline', 'water-edge'],
};

const json = (file, fallback) => (existsSync(file) ? JSON.parse(readFileSync(file, 'utf8')) : fallback);
const save = (file, value) => writeFileSync(file, JSON.stringify(value, null, 1) + '\n');

// without a model: first matching word in the tags and title
export function sortByRule(o) {
  const text = [...(o.tags ?? []), o.title ?? '', o.name ?? ''].join(' ').toLowerCase();
  const has = (list, fallback) => list.find((w) => w !== 'any' && w !== 'either' && w !== 'other' && new RegExp('\\b' + w).test(text)) ?? fallback;
  return { category: has(CHOICES.category, 'other'), side: has(CHOICES.side, 'either'), theme: has(CHOICES.theme, 'any'), place: has(CHOICES.place, 'ground') };
}

// a model answer is only taken where it uses the allowed words
export const checked = (answer, rule) => Object.fromEntries(Object.entries(CHOICES).map(([k, allowed]) => [k, allowed.includes(answer?.[k]) ? answer[k] : rule[k]]));

export function ready(row, preset) {
  if (!preset) return 'no preset: ' + (row.facts?.problems?.join(', ') || row.notLoadable || (row.kind === 'prop' ? 'archive prop, placed by the map design' : 'not placeable'));
  if (row.facts?.problems?.includes('players can get stuck')) return 'players can get stuck';
  if (!row.tags?.sure) return 'unsure what it is';
  return true;
}

// rows of the night run -> the stored library. readPreset gives the preset file's content for a row.
export function load(rows, readPreset, previous = {}) {
  const latest = [...new Map(rows.map((r) => [r.id, r])).values()];
  const objects = {}, textures = {};
  for (const r of latest) {
    if (r.error || r.retry || r.dupOf || !r.facts) continue;
    const words = { title: r.tags?.title ?? r.name, use: r.tags?.use ?? '', tags: r.tags?.tags ?? [] };
    if (r.kind === 'texture') {
      textures[r.name.toLowerCase()] = { from: r.from, ...words, width: r.facts.width, height: r.facts.height, format: r.facts.format, colour: r.facts.colour, lighting: words.tags.includes('lightmap'), usedBy: [], pairedWith: [], copies: [] };
      continue;
    }
    const made = r.preset ? readPreset(r) : null;
    const old = previous[r.id];
    const o = {
      name: r.name, from: r.from, kind: r.kind, ...words, size: r.facts.size, tris: r.facts.tris, textures: r.facts.textures,
      borrowed: r.facts.borrowed ?? {}, problems: r.facts.problems ?? [], ladders: r.facts.ladders ?? null,
      meshes: r.meshes ?? null, ready: ready(r, made), preset: made?.preset ?? null, lifted: made?.lifted ?? null, copies: [],
    };
    objects[r.id] = { ...o, ...(old?.sorted === 'ai' ? { category: old.category, side: old.side, theme: old.theme, place: old.place, sorted: 'ai' } : { ...sortByRule(o), sorted: 'rule' }) };
  }
  const textureIds = new Map(latest.filter((r) => r.kind === 'texture' && !r.dupOf).map((r) => [r.id, r.name.toLowerCase()]));
  for (const r of latest.filter((x) => x.dupOf)) {
    if (objects[r.dupOf]) objects[r.dupOf].copies.push(r.id);
    else if (textureIds.has(r.dupOf)) textures[textureIds.get(r.dupOf)]?.copies.push(r.id);
  }
  // textures worn by the same object belong together
  for (const [id, o] of Object.entries(objects)) {
    const worn = [...new Set((o.textures ?? []).map((t) => t.toLowerCase()))];
    for (const t of worn) {
      textures[t] ??= { from: o.from, title: t, use: '', tags: [], usedBy: [], pairedWith: [], copies: [] };
      textures[t].usedBy.push(id);
      textures[t].pairedWith.push(...worn.filter((x) => x !== t));
    }
  }
  for (const t of Object.values(textures)) {
    const count = new Map();
    for (const x of t.pairedWith) count.set(x, (count.get(x) ?? 0) + 1);
    t.pairedWith = [...count].sort((a, b) => b[1] - a[1]).slice(0, 8).map(([x]) => x);
  }
  return { objects, textures };
}

async function askModel(host, list) {
  const ask = 'Sort game assets for a map builder. For every id reply with category, side, theme and place, using only these words: ' + JSON.stringify(CHOICES)
    + '\nReply with JSON only: {"<id>":{"category":"","side":"","theme":"","place":""}}\n'
    + list.map(([id, o]) => `${id} | ${o.title} | ${o.tags.join(' ')} | ${o.size?.join('x')} m | ${o.textures?.slice(0, 5).join(' ')}`).join('\n');
  const r = await fetch(host + '/api/chat', { method: 'POST', signal: AbortSignal.timeout(600000), body: JSON.stringify({ model: 'gpt-oss:20b', stream: false, format: 'json', think: 'low', options: { temperature: 0, num_ctx: 8192 }, messages: [{ role: 'user', content: ask }] }) });
  return JSON.parse((await r.json()).message.content);
}

export async function sortWithAI(objects, ask, done = () => {}) {
  const todo = Object.entries(objects).filter(([, o]) => o.sorted !== 'ai');
  let misses = 0;
  for (let i = 0; i < todo.length && misses < 3; i += 20) {
    const group = todo.slice(i, i + 20);
    try {
      const answers = await ask(group);
      for (const [id, o] of group) if (answers[id]) Object.assign(o, checked(answers[id], o), { sorted: 'ai' });
      misses = 0;
      done();
    } catch (e) { misses++; console.log('sorting: ' + e.message.slice(0, 80)); }
  }
}

async function buildStore(review, useAI) {
  const rows = readFileSync(join(review, 'results.jsonl'), 'utf8').split('\n').filter(Boolean).map((l) => JSON.parse(l));
  mkdirSync(STORE, { recursive: true });
  const lib = load(rows, (r) => json(join(review, r.preset), null), json(join(STORE, 'objects.json'), {}));
  const write = () => { save(join(STORE, 'objects.json'), lib.objects); save(join(STORE, 'textures.json'), lib.textures); };
  write();
  for (const name of ['sounds', 'effects']) { const data = json(join(review, 'data', name + '.json'), null); if (data) save(join(STORE, name + '.json'), data); }
  if (useAI) {
    const host = await fetch(PC + '/api/version', { signal: AbortSignal.timeout(4000) }).then((r) => (r.ok ? PC : MAC)).catch(() => MAC);
    await sortWithAI(lib.objects, (group) => askModel(host, group), write);
    write();
  }
  const all = Object.values(lib.objects), by = {};
  for (const o of all) { by[o.category] ??= [0, 0]; by[o.category][0]++; if (o.ready === true) by[o.category][1]++; }
  writeFileSync(join(STORE, 'SUMMARY.md'), ['# Asset library', '', `${all.length} objects, ${Object.keys(lib.textures).length} textures. Data only, no pictures.`, '', '| category | objects | ready presets |', '|---|---|---|', ...Object.entries(by).sort().map(([k, [n, r]]) => `| ${k} | ${n} | ${r} |`), ''].join('\n'));
  console.log(all.length + ' objects, ' + all.filter((o) => o.ready === true).length + ' ready, stored in ' + STORE);
}

export function find(objects, words) {
  return Object.entries(objects).filter(([id, o]) => {
    const text = [id, o.title, o.use, ...o.tags, o.category, o.side, o.theme, o.place, o.ready === true ? 'ready' : ''].join(' ').toLowerCase();
    return words.every((w) => text.includes(w.toLowerCase()));
  });
}

export function install(objects, wanted, folder = PRESETS) {
  const chosen = Object.entries(objects).filter(([id, o]) => o.ready === true && (wanted.includes(id) || wanted.includes(o.category)));
  const liftedFile = join(folder, 'lifted.json'), lifted = json(liftedFile, {}), made = [];
  for (const [, o] of chosen) {
    const file = join(folder, o.preset.id + '.json');
    if (existsSync(file)) continue;   // never write over a preset already there
    save(file, o.preset);
    if (o.lifted) { const { key, ...entry } = o.lifted; lifted[key] = entry; }
    made.push(o.preset.id);
  }
  writeFileSync(liftedFile, JSON.stringify(lifted, null, 1));
  return made;
}

// parts laid in a row along x, 2 m apart, centred
export function kit(objects, name, ids) {
  const list = ids.map((id) => { const o = objects[id]; if (!o?.preset) throw new Error(id + ': no preset'); return o; });
  const total = list.reduce((s, o) => s + o.size[0], 0) + 2 * (list.length - 1);
  let x = -total / 2;
  const parts = list.map((o) => { const at = +(x + o.size[0] / 2).toFixed(1); x += o.size[0] + 2; return { ...o.preset.parts[0], offset: [at, 0] }; });
  const radius = Math.ceil(Math.hypot(total, Math.max(...list.map((o) => o.size[1]))) / 2) + 2;
  return { preset: { id: name, kind: 'buildings', title: name, tags: [...new Set(list.flatMap((o) => o.tags))], radius, minRadius: radius, parts }, lifted: list.map((o) => o.lifted).filter(Boolean) };
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const [command, ...args] = process.argv.slice(2);
  const objects = () => json(join(STORE, 'objects.json'), {});
  if (command === 'build') {
    const review = args.includes('--review') ? args[args.indexOf('--review') + 1] : existsSync(SHARE) ? SHARE : here('../map-system/asset-review');
    await buildStore(review, !args.includes('--no-ai'));
  } else if (command === 'find') {
    for (const [id, o] of find(objects(), args)) console.log([id, o.category, o.side, o.theme, o.ready === true ? 'ready' : o.ready, o.title].join(' | '));
  } else if (command === 'install') {
    console.log(install(objects(), args).join('\n') || 'nothing new to install');
  } else if (command === 'kit') {
    const made = kit(objects(), args[0], args.slice(1)), liftedFile = join(PRESETS, 'lifted.json'), lifted = json(liftedFile, {});
    if (existsSync(join(PRESETS, args[0] + '.json'))) throw new Error(args[0] + ': preset already exists');
    for (const { key, ...entry } of made.lifted) lifted[key] = entry;
    save(join(PRESETS, args[0] + '.json'), made.preset);
    writeFileSync(liftedFile, JSON.stringify(lifted, null, 1));
    console.log('preset ' + args[0] + ' stored: node apply-preset.mjs <base> <new> ' + args[0] + ':west');
  } else { console.log('usage: node asset-library.mjs build | find <words> | install <id or category> | kit <name> <ids>'); process.exit(2); }
}
