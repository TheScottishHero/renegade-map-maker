// compose.mjs (7 Dec 2026, the owner: "put things together with the Mac visual AI and see what it can build them as").
// gpt-oss picks parts from the library and where they stand, the code stops them overlapping and draws the group, the Mac says what it
// sees and scores it, gpt-oss has one more go with that advice, and the better one is stored as a preset.
//   node compose.mjs ideas ["farm yard" "village street" ...]     the AIs build from ideas
//   node compose.mjs see <id> <id> [...]                          you pick the parts, the Mac says what they make
//   node compose.mjs keep <build name>                            into preset-library, ready for apply-preset.mjs
import { readFileSync, writeFileSync, existsSync, mkdirSync } from 'node:fs';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { join } from 'node:path';
import { load } from './asset-library.mjs';
import { layout, yawFor, SLOTS } from './layouts.mjs';
import { loadMissionModels } from './mission-models.mjs';
import { walkIn, solidTris } from './walk-in.mjs';
import { build } from './catalogue-night.mjs';
import { meshes, renderSheet } from './house-view.mjs';
import { findTexture } from './texture-find.mjs';
import { tgaAsDds } from './catalogue-data.mjs';

const here = (p) => fileURLToPath(new URL(p, import.meta.url));
const SHARE = '//the-server/ai files/Renegade/asset-review';
const MAC = (process.env.MAP_AI_HOST_11434 ?? 'http://localhost:11434');
const PC = process.env.OLLAMA_HOST ? 'http://' + process.env.OLLAMA_HOST.replace(/^https?:\/\//, '') : 'http://127.0.0.1:11434';
const IDEAS = ['farm yard', 'village street', 'army outpost with cover', 'ruins to fight through', 'crash site among rocks', 'walled courtyard'];

// what belongs in a place (7 Dec, the owner: nothing random or out of place). Loose fragments never stand on their own.
const BELONGS = {
  farm: /barn|shed|house|cabin|fence|bench|gate|hay/i,
  village: /house|church|cabin|shed|wall|gate|arch|bench/i,
  outpost: /tower|wall|barricade|barrier|wire|bunker|outpost|sandbag/i,
  ruins: /ruin|arch|stone wall|concrete wall/i,
  crash: /helicopter|wreck|destroyed|rock|outcrop/i,
  courtyard: /wall|gate|arch|bench|tower/i,
};
const FRAGMENT = /wall section|segment|barricade|trench|platform|walkway|fragment|panel|post|missile|rocket|path|texture|stairs/i;
export function belonging(idea, objects) {
  const kind = Object.keys(BELONGS).find((k) => idea.toLowerCase().includes(k));
  return Object.fromEntries(Object.entries(objects).filter(([, o]) => !FRAGMENT.test(o.title) && (!kind || BELONGS[kind].test(o.title))));
}

const turn = (yaw) => [[1, 0], [0, 1], [-1, 0], [0, -1]][yaw];
export const footprint = (size, yaw) => (yaw % 2 ? [size[1], size[0]] : [size[0], size[1]]);

// push things apart until nothing stands inside anything else (2 m to walk between)
export function separate(parts, gap = 2) {
  const out = parts.map((p) => ({ ...p }));
  for (let round = 0; round < 200; round++) {
    let moved = false;
    for (let i = 0; i < out.length; i++) for (let j = i + 1; j < out.length; j++) {
      const a = out[i], b = out[j], A = footprint(a.size, a.yaw), B = footprint(b.size, b.yaw);
      const over = [0, 1].map((k) => (A[k] + B[k]) / 2 + gap - Math.abs(b.at[k] - a.at[k]));
      if (over[0] <= 0.01 || over[1] <= 0.01) continue;
      const k = over[0] < over[1] ? 0 : 1, way = b.at[k] >= a.at[k] ? 1 : -1;
      a.at = a.at.slice(); b.at = b.at.slice();
      a.at[k] -= way * over[k] / 2; b.at[k] += way * over[k] / 2;
      moved = true;
    }
    if (!moved) break;
  }
  return out;
}

// a part's meshes moved to its place, standing on the ground, turned the way the map builder turns it
export function placed(data, at, yaw) {
  const all = meshes(data).filter((m) => !(m.attr & 0x1000)), P = all.flatMap((m) => m.v);
  const lo = [0, 1, 2].map((a) => Math.min(...P.map((p) => p[a]))), hi = [0, 1, 2].map((a) => Math.max(...P.map((p) => p[a])));
  const [c, s] = turn(yaw);
  return all.map((m) => ({ ...m, v: m.v.map((p) => { const x = p[0] - (lo[0] + hi[0]) / 2, y = p[1] - (lo[1] + hi[1]) / 2; return [at[0] + c * x - s * y, at[1] + s * x + c * y, p[2] - lo[2]]; }) }));
}

const ground = (r) => ({ attr: 0, names: [], colour: [120, 108, 86], v: [[-r, -r, -0.05], [r, -r, -0.05], [r, r, -0.05], [-r, r, -0.05]], t: [[0, 1, 2], [0, 2, 3]] });

const shapes = new Map();
// a part's model data, its size, and which way its door points (null if it has none)
function shape(ref, rows) {
  const name = ref.id ?? ref.prop ?? ref.from + ':' + ref.model;
  if (!shapes.has(name)) {
    let data;
    if (ref.id) data = build({ ...rows.get(ref.id) });
    else if (ref.prop) data = readFileSync(here('../game-data/Archive/always/' + ref.prop + '.w3d'));
    else {
      const r = loadMissionModels([{ from: ref.from, model: ref.model, at: [0, 0], solid: true }], here('../game-data'));
      data = r.files.find((f) => f.name.toLowerCase() === r.placements[0].stem + '.w3d').data;
    }
    const P = meshes(data).filter((m) => !(m.attr & 0x1000)).flatMap((m) => m.v);
    const box = [0, 1, 2].map((a) => [Math.min(...P.map((p) => p[a])), Math.max(...P.map((p) => p[a]))]);
    let door = null;
    if (ref.id || /house/.test(ref.model ?? '')) {
      const w = walkIn(solidTris(data), box[2][0]);
      const d = [0, 1].map((a) => w.doorAt.reduce((s, p) => s + p[a], 0) / (w.doorAt.length || 1) - (box[a][0] + box[a][1]) / 2);
      if (w.doorAt.length && Math.hypot(...d) > 1) door = Math.atan2(d[1], d[0]) * 180 / Math.PI;
    }
    shapes.set(name, { data, size: box.map(([lo, hi]) => +(hi - lo).toFixed(1)), door });
  }
  return shapes.get(name);
}

// the rule layout, with each building turned so its door faces the way the layout asks
function arranged(kind, objects, rows, variant) {
  return layout(kind, objects, variant).map((p) => {
    const s = shape(p.ref, rows);
    return { ...p.ref, at: p.at, yaw: p.yaw ?? yawFor(s.door, p.face), size: s.size };
  });
}

function draw(parts, rows, file) {
  const all = parts.flatMap((p) => placed(shape(p.id ? { id: p.id } : p.prop ? { prop: p.prop } : { from: p.from, model: p.model }, rows).data, p.at, p.yaw));
  const reach = Math.max(...parts.map((p) => Math.hypot(...p.at) + Math.hypot(p.size[0], p.size[1]) / 2));
  const texture = (name) => {
    const f = findTexture(name, 'M01__Data')?.file;
    return !f ? null : /\.tga$/i.test(f) ? tgaAsDds(readFileSync(f)) : readFileSync(f);
  };
  renderSheet([{ name: 'scene', meshes: [ground(reach * 0.8), ...all] }], texture, file, 640, 440, [35, 215], 2, 0.6);
}

async function chat(host, model, content, extra = {}) {
  const { images, ...rest } = extra;
  const r = await fetch(host + '/api/chat', { method: 'POST', signal: AbortSignal.timeout(600000), body: JSON.stringify({ model, stream: false, options: { temperature: 0.4, num_ctx: 8192 }, messages: [{ role: 'user', content, ...(images ? { images } : {}) }], ...rest }) });
  const j = await r.json();
  if (!j.message?.content) throw new Error(String(j.error || 'no answer').slice(0, 200));
  return j.message.content.trim();
}

export const score = (reply) => Math.min(10, +(reply.match(/SCORE\W*(\d+)/i)?.[1] ?? 0));

// only parts that exist, at most 7, kept within 40 m of the middle
export function readPlan(reply, objects) {
  const j = JSON.parse(reply.slice(reply.indexOf('{'), reply.lastIndexOf('}') + 1));
  const near = (v) => Math.max(-40, Math.min(40, Number(v) || 0));
  const parts = (j.parts ?? []).filter((p) => objects[p.id]).slice(0, 7).map((p) => ({ id: p.id, at: [near(p.x), near(p.y)], yaw: ((Math.round(p.yaw) || 0) % 4 + 4) % 4, size: objects[p.id].size }));
  if (parts.length < 2) throw new Error('plan has under two known parts');
  return parts;
}

const plan = async (host, idea, objects, advice) => readPlan(await chat(host, 'gpt-oss:20b',
  `Build "${idea}" for a game map from these parts. Pick 5 to 7 (a part may be used more than once), keep them within 20 m of the middle, give each x and y in metres (middle is 0,0) and yaw 0-3 quarter turns. Everything must make sense where it stands: walls and fences join end to end in straight lines around the edge, benches sit beside a wall or house, buildings face a shared open space with room to walk and fight. Reply with JSON only: {"parts":[{"id":"","x":0,"y":0,"yaw":0}]}\n`
  + Object.entries(objects).map(([id, o]) => `${id} | ${o.title} | ${o.size.join('x')} m`).join('\n')
  + (advice ? '\nA viewer saw your last attempt and said: ' + advice.slice(0, 500) + '\nImprove it.' : ''), { format: 'json', think: 'low' }), objects);

const look = (file, idea) => chat(MAC, 'gemma4:12b',
  `Two views of a group of objects from the game Command and Conquer Renegade, placed on flat ground. What does the group look like it is${idea ? ` (it was meant to be: ${idea})` : ''}? Name one thing that looks wrong or missing. End with SCORE n/10 for how good it would be to play around.`,
  { images: [readFileSync(file).toString('base64')], think: false });

function context() {
  const review = existsSync(SHARE) ? SHARE : here('../map-system/asset-review');
  const list = readFileSync(join(review, 'results.jsonl'), 'utf8').split('\n').filter(Boolean).map((l) => JSON.parse(l));
  const { objects } = load(list, (r) => JSON.parse(readFileSync(join(review, r.preset), 'utf8')));
  // things small enough to stand beside each other
  const usable = Object.fromEntries(Object.entries(objects).filter(([, o]) => o.ready === true && Math.max(o.size[0], o.size[1]) <= 30 && o.size[2] >= 1 && !/_int|int_lm/.test(o.name)));   // building insides are not outdoor pieces
  mkdirSync(join(review, 'builds'), { recursive: true });
  mkdirSync(here('asset-library'), { recursive: true });
  return { review, objects: usable, rows: new Map(list.map((r) => [r.id, r])) };
}

const STORE = here('asset-library/builds.json');
const stored = () => (existsSync(STORE) ? JSON.parse(readFileSync(STORE, 'utf8')) : {});
function store(name, idea, parts, objects, saw) {
  const all = stored(), mid = [0, 1].map((k) => (Math.min(...parts.map((p) => p.at[k])) + Math.max(...parts.map((p) => p.at[k]))) / 2);
  const radius = Math.ceil(Math.max(...parts.map((p) => Math.hypot(p.at[0] - mid[0], p.at[1] - mid[1]) + Math.hypot(p.size[0], p.size[1]) / 2))) + 2;
  const loose = parts.filter((p) => p.prop).map((p) => ({ model: p.prop, offset: [0, 1].map((k) => +(p.at[k] - mid[k]).toFixed(1)), deg: p.yaw * 90 }));
  const list = parts.filter((p) => !p.prop).map((p) => ({ ...(p.id ? objects[p.id].preset.parts[0] : { from: p.from, model: p.model }), offset: [0, 1].map((k) => +(p.at[k] - mid[k]).toFixed(1)), yaw: p.yaw }));
  all[name] = { idea, saw, score: score(saw), preset: { id: name, kind: 'buildings', title: idea || name, tags: ['built-by-local-ai'], radius, minRadius: radius, parts: list, props: loose }, lifted: parts.map((p) => objects[p.id]?.lifted).filter(Boolean) };
  writeFileSync(STORE, JSON.stringify(all, null, 1) + '\n');
}

async function main([command, ...args]) {
  if (command === 'keep') {
    const made = stored()[args[0]];
    if (!made) throw new Error('no build called ' + args[0]);
    const folder = here('preset-library'), liftedFile = join(folder, 'lifted.json'), lifted = JSON.parse(readFileSync(liftedFile, 'utf8'));
    if (existsSync(join(folder, args[0] + '.json'))) throw new Error(args[0] + ': preset already exists');
    for (const { key, ...entry } of made.lifted) lifted[key] = entry;
    writeFileSync(join(folder, args[0] + '.json'), JSON.stringify(made.preset, null, 1) + '\n');
    writeFileSync(liftedFile, JSON.stringify(lifted, null, 1));
    return console.log('kept: node apply-preset.mjs <base> <new> ' + args[0] + ':west');
  }
  if (command !== 'ideas' && command !== 'see') { console.log('usage: node compose.mjs ideas [names] | see <id> <id> | keep <name>'); process.exit(2); }
  const { review, objects, rows } = context();
  console.log(Object.keys(objects).length + ' parts to build with');
  if (command === 'see') {
    const unknown = args.filter((id) => !objects[id]);
    if (unknown.length) throw new Error('not a ready part: ' + unknown.join(' '));
    const parts = separate(args.map((id, i) => ({ id, at: [i * 0.1, 0], yaw: 0, size: objects[id].size })));
    const name = 'picked-' + Object.keys(stored()).length, file = join(review, 'builds', name + '.png');
    draw(parts, rows, file);
    const saw = await look(file);
    store(name, '', parts, objects, saw);
    return console.log(name + ' ' + file + '\n' + saw);
  }
  const host = await fetch(PC + '/api/version', { signal: AbortSignal.timeout(4000) }).then((r) => (r.ok ? PC : MAC)).catch(() => MAC);
  for (const idea of args.length ? args : IDEAS) {
    const name = 'ai-' + idea.toLowerCase().replace(/[^a-z0-9]+/g, '-');
    try {
      let best = null, advice = '';
      const kind = Object.keys(SLOTS).find((k) => idea.toLowerCase().includes(k));
      for (const go of [1, 2]) {
        const parts = kind ? arranged(kind, objects, rows, go - 1) : separate(await plan(host, idea, belonging(idea, objects), advice));
        const file = join(review, 'builds', name + '-' + go + '.png');
        draw(parts, rows, file);
        advice = await look(file, idea);
        console.log(idea, 'go ' + go, 'score ' + score(advice), file);
        if (!best || score(advice) > score(best.saw)) best = { parts, saw: advice, file };
      }
      store(name, idea, best.parts, objects, best.saw);
      writeFileSync(join(review, 'builds', name + '.png'), readFileSync(best.file));
    } catch (e) { console.log(idea + ': ' + e.message.slice(0, 150)); }
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) await main(process.argv.slice(2));
