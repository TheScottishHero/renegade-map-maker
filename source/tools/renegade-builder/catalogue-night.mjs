// catalogue-night.mjs (7 Dec 2026, the owner: "do this to every texture and object we have on the m0 maps, overnight, and we quickly review").
// Unattended and resumable. For every mission (M*) object and texture it: lifts it, tests it (textures present, see-through walls,
// can a player get in or get stuck), draws it, has the Mac's picture model say what it is, has gpt-oss:20b
// turn that into tags and a use, and writes a review page. Unsure ones go to chat bridge first, then a list for Codex or Claude.
//   node catalogue-night.mjs [--hours 10] [--limit n] [--no-bridge] [--out <folder>]
//   node catalogue-night.mjs apply <verdicts.json>      keeps from the review page go into the libraries the builder reads
// Stop it: put a file called STOP in the output folder. Nothing here edits a map or the game.
import { readdirSync, readFileSync, writeFileSync, appendFileSync, existsSync, mkdirSync, rmSync } from 'node:fs';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { join } from 'node:path';
import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { listMeshes, setMeshAttributes } from './w3d-move.mjs';
import { liftMeshes, loadMissionModels } from './mission-models.mjs';
import { cluster } from './mission-lift.mjs';
import { renderSheet, meshes as drawable } from './house-view.mjs';
import { seeThrough } from './see-through.mjs';
import { triangles } from './ground-cut.mjs';
import { walkIn, solidTris } from './walk-in.mjs';
import { decodeDDS, png } from './dds-to-png.mjs';
import { record, readLog } from './texture-log.mjs';
import * as extra from './catalogue-data.mjs';
import { findTexture } from './texture-find.mjs';

const here = (p) => fileURLToPath(new URL(p, import.meta.url));
const GAME = here('../game-data'), MIXES = join(GAME, 'mixes');
const ARCHIVE = ['always', 'Always2', 'always3'].map((d) => join(GAME, 'Archive', d));
const MAC = (process.env.MAP_AI_HOST_11434 ?? 'http://localhost:11434'), EYES = 'gemma4:12b', THINKER = 'gpt-oss:20b';
const PC = process.env.OLLAMA_HOST ? 'http://' + process.env.OLLAMA_HOST.replace(/^https?:\/\//, '') : 'http://127.0.0.1:11434';
const SKIP = /^(h_|s_|f_|x\d|xg_|vx|sfx|ev_|c_|if_|hud|cin_|l\d+_lightray)|collision|_exp|emis|_lts|loop|test|muzzle|shell|smoke|flame|spark/i;
const LEVEL = /^(lvl_|l\d\d(_ints)?\.|l4_ext|cht_(ext|int)|l08_.*_lm|terr_|mx0_)/i;
const missions = () => {
  const all = readdirSync(MIXES), real = all.filter((d) => /^M\d\d(_Tutorial)?__Data$/i.test(d));
  // a mission only unpacked as backups (M09): take the fullest one
  for (const m of new Set(all.map((d) => d.match(/^(M\d\d)__backup/i)?.[1]).filter(Boolean))) {
    if (!real.some((d) => d.startsWith(m))) real.push(all.filter((d) => d.startsWith(m + '__backup')).sort((a, b) => readdirSync(join(MIXES, b)).length - readdirSync(join(MIXES, a)).length)[0]);
  }
  return real.sort();
};
const hash = (s) => createHash('sha1').update(s).digest('hex').slice(0, 8);

// every thing to look at: whole models, structures cut out of the level files, textures, then the archive's scenery props
export function inventory() {
  const items = [], shapes = new Set(), textures = new Set();
  for (const dir of missions()) {
    const from = dir.split('__')[0].toUpperCase(), files = readdirSync(join(MIXES, dir));
    for (const f of files.filter((x) => /\.w3d$/i.test(x)).sort()) {
      const stem = f.toLowerCase().replace(/\.w3d$/, ''), path = join(MIXES, dir, f);
      if (!LEVEL.test(f)) {
        if (!SKIP.test(stem) && !/_vis|vis_/.test(stem)) items.push({ id: from + ':' + stem, kind: 'model', from, dir, name: stem, file: path });
        continue;
      }
      const families = new Map();
      for (const m of listMeshes(readFileSync(path))) {
        const family = m.name.replace(/([-_.#~]?\d+)+$/, '');
        if (/vis|collision|occlu|water_?fall|sky/i.test(family)) continue;
        if (!families.has(family)) families.set(family, []);
        families.get(family).push(m);
      }
      for (const [family, list] of families) for (const group of cluster(list)) {
        const size = [0, 1, 2].map((a) => Math.max(...group.map((m) => m.max[a])) - Math.min(...group.map((m) => m.min[a])));
        if (Math.max(size[0], size[1]) < 2 || Math.max(size[0], size[1]) > 80 || size[2] < 0.5) continue;
        const key = from + ':' + f + ':' + family + ':' + size.map(Math.round).join('x') + ':' + group[0].name;
        if (shapes.has(key) || new Set(group.map((m) => m.name)).size !== group.length) continue;
        shapes.add(key);
        items.push({ id: from + ':cut-' + hash(key), kind: 'cut', from, dir, name: family, file: path, meshes: group.map((m) => m.name) });
      }
    }
    for (const f of files.filter((x) => /\.dds$/i.test(x) && !/^(hud|if_|font)/i.test(x)).sort()) {
      const name = f.toLowerCase().replace(/\.dds$/, '');
      if (!textures.has(from + name)) { textures.add(from + name); items.push({ id: 'tex:' + from + ':' + name, kind: 'texture', from, dir, name: name + '.tga', file: join(MIXES, dir, f) }); }
    }
  }
  // barbed wire is built into the online maps, not the missions: cut every piece that wears the razor wire picture
  for (const dir of readdirSync(MIXES).filter((d) => /^C&C_[A-Z_]+__Data$/i.test(d)).sort()) {
    const from = dir.split('__')[0].toUpperCase();
    for (const f of readdirSync(join(MIXES, dir)).filter((x) => /^mp_.*.w3d$/i.test(x))) {
      const path = join(MIXES, dir, f), donor = readFileSync(path);
      const wired = listMeshes(donor).filter((m) => donor.toString('latin1', m.ds, m.de).toLowerCase().includes('razorw'));
      for (const group of cluster(wired)) {
        const size = [0, 1, 2].map((a) => Math.max(...group.map((m) => m.max[a])) - Math.min(...group.map((m) => m.min[a])));
        const key = 'wire:' + size.map(Math.round).join('x') + ':' + group.length;
        if (Math.max(size[0], size[1]) > 80 || shapes.has(key) || new Set(group.map((m) => m.name)).size !== group.length) continue;
        shapes.add(key);
        items.push({ id: from + ':cut-' + hash(from + f + group[0].name), kind: 'cut', from, dir, name: 'barbed-wire', file: path, meshes: group.map((m) => m.name) });
      }
    }
  }
  for (const f of readdirSync(ARCHIVE[0]).filter((x) => /^dsp_.*\.w3d$/i.test(x)).sort()) {
    const stem = f.toLowerCase().replace(/\.w3d$/, '');
    items.push({ id: 'ARCHIVE:' + stem, kind: 'prop', from: 'ARCHIVE', dir: null, name: stem, file: join(ARCHIVE[0], f) });
  }
  return items;
}

const stemOf = (item) => (item.kind === 'cut' ? item.id.split(':')[1] : item.name);
export function build(item) {
  if (item.kind === 'prop') return readFileSync(item.file);
  if (item.kind === 'model' && /^M\d\d(_TUTORIAL)?$/.test(item.from) && /__Data$/i.test(item.dir)) {
    try {
      const r = loadMissionModels([{ from: item.from, model: item.name, at: [0, 0], solid: true }], GAME), p = r.placements[0];
      return r.files.find((f) => f.name.toLowerCase() === p.stem + '.w3d').data;
    } catch (e) {
      item.notLoadable = e.message.split(': ').slice(1).join(': ').slice(0, 90);   // animated or odd files: still drawn and tagged
    }
  }
  const donor = readFileSync(item.file), wanted = item.meshes && new Set(item.meshes);
  const data = Buffer.from(liftMeshes(donor, listMeshes(donor).filter((m) => !wanted || wanted.has(m.name)), stemOf(item).slice(0, 15)));
  for (const m of listMeshes(data)) { const old = setMeshAttributes(data, m.ds, m.de, 0xb0); setMeshAttributes(data, m.ds, m.de, old | 0xb0); }
  return data;
}

const texturePath = (dir, name) => findTexture(name, dir)?.file;
const textureData = (dir, name) => {
  const f = texturePath(dir, name);
  return !f ? null : /.tga$/i.test(f) ? extra.tgaAsDds(readFileSync(f)) : readFileSync(f);
};

export function test(item, data) {
  const P = drawable(data).flatMap((m) => m.v), tris = triangles(data);
  if (!P.length || !tris.length) throw new Error('nothing to draw');
  const size = [0, 1, 2].map((a) => +(Math.max(...P.map((p) => p[a])) - Math.min(...P.map((p) => p[a]))).toFixed(1));
  const used = [...new Set(drawable(data).flatMap((m) => m.names))];
  const out = { size, tris: tris.length, textures: used, missing: used.filter((n) => !texturePath(item.dir, n)) };
  out.borrowed = Object.fromEntries(used.map((n) => [n, findTexture(n, item.dir)?.borrowed]).filter(([, from]) => from));
  if (tris.length <= 5000) out.seeThrough = Math.max(...Object.values(seeThrough(tris, Math.max(0.5, Math.max(...size) / 30))));
  if (tris.length <= 3000 && size[2] > 2 && Math.max(size[0], size[1]) > 3 && Math.max(size[0], size[1]) < 40) {
    const w = walkIn(solidTris(data), Math.min(...P.map((p) => p[2])));
    Object.assign(out, { insideM2: w.insideM2, trapM2: w.trapM2 });
  }
  out.meshes = extra.meshFacts(data);
  out.ladders = extra.ladders(item, data);
  out.problems = [out.missing.length && 'missing textures', out.seeThrough > 5 && 'walls see-through from outside', out.trapM2 > 2 && 'players can get stuck', out.ladders?.from?.startsWith('worked') && 'ladder points worked out, check them'].filter(Boolean);
  return out;
}

function draw(item, data, file) {
  if (item.kind === 'texture') {
    const { w, h, rgb } = decodeDDS(readFileSync(item.file)), T = 256, out = Buffer.alloc(T * T * 3);
    for (let y = 0; y < T; y++) for (let x = 0; x < T; x++) rgb.copy(out, (y * T + x) * 3, (Math.floor(y * h / T) * w + Math.floor(x * w / T)) * 3, (Math.floor(y * h / T) * w + Math.floor(x * w / T)) * 3 + 3);
    writeFileSync(file, png(T, T, out));
    return;
  }
  renderSheet([{ name: item.name, data }], (n) => textureData(item.dir, n), file, 400, 320, [35, 215], 2);
}

const QUESTION = 'This is from the 2002 game Command and Conquer Renegade, a mission map asset (an object shown from two sides, or one square surface texture). What do you see, and how could a multiplayer map maker use it? Answer in two short sentences, then SURE or UNSURE.';

async function chat(host, model, content, images, extra = {}) {
  const r = await fetch(host + '/api/chat', { method: 'POST', signal: AbortSignal.timeout(600000), body: JSON.stringify({ model, stream: false, options: { temperature: 0, num_ctx: 8192 }, messages: [{ role: 'user', content, ...(images ? { images } : {}) }], ...extra }) });
  const j = await r.json();
  if (!j.message?.content) throw new Error(String(j.error || 'no answer').slice(0, 200));
  return j.message.content.trim();
}

let bridgeFails = 0;
function askBridge(file, text) {
  const r = spawnSync(process.execPath, ['bridge-image-ask.mjs', '--image', file, '--question', text, '--wait', '180'], { cwd: here('../../ollama-package/bridge'), encoding: 'utf8', windowsHide: true, timeout: 300000 });
  if (r.status !== 0) { bridgeFails++; return null; }
  bridgeFails = 0;
  return r.stdout.replace(/^packet .*$/m, '').trim();
}

const eyes = async (file) => ({ seen: await chat(MAC, EYES, QUESTION, [readFileSync(file).toString('base64')], { think: false }), by: 'Mac ' + EYES });

// The Mac looks at everything. Chat bridge is the first ask when something is unsure (free). One miss and it is left alone for a while,
// so a sleeping relay on the Mac does not stall the night.
function secondOpinion(file, useBridge, n) {
  if (!useBridge || (bridgeFails > 0 && n % 100 !== 0)) return null;
  return askBridge(file, QUESTION);
}

export function readTags(reply) {
  const j = JSON.parse(reply.slice(reply.indexOf('{'), reply.lastIndexOf('}') + 1));
  return {
    title: String(j.title || '').slice(0, 60), use: String(j.use || '').slice(0, 160),
    tags: (Array.isArray(j.tags) ? j.tags : []).map((t) => String(t).toLowerCase().replace(/[^a-z0-9-]+/g, '-').replace(/^-|-$/g, '')).filter(Boolean).slice(0, 8),
    sure: j.sure === true,
  };
}

async function tag(item, facts, seen) {
  const ask = 'Tag one game asset for a map builder. Reply with JSON only: {"title":"plain English name of what it looks like, never the file name","tags":["..."],"use":"one sentence","sure":true|false}. sure is false if the description and the file facts disagree or you cannot tell what it is.\n'
    + 'Useful tags: building, house, tower, bunker, wall, barrier, barbed-wire, bridge, tunnel, cave, vehicle, container, barrel, crate, lamp, sign, logo, lab, base, construction-yard, water, rock, tree, ground-texture, wall-texture, roof-texture, floor-texture, gdi, nod, snow, desert, town, farm.\n'
    + `File facts: mission ${item.from}, name "${item.name}", ${item.kind}` + (facts.size ? `, size ${facts.size.join(' x ')} m, textures ${facts.textures.slice(0, 8).join(' ')}` : '') + '\nDescription from a picture model: ' + seen.slice(0, 600);
  const host = await fetch(PC + '/api/version', { signal: AbortSignal.timeout(4000) }).then((r) => (r.ok ? PC : MAC)).catch(() => MAC);
  return readTags(await chat(host, THINKER, ask, null, { format: 'json', think: 'low' }));
}

export const agrees = (reply) => /^\W*(agree|yes)/i.test(reply);
async function macReview(file, tags) {
  return chat(MAC, EYES, 'A map builder tagged the thing in this picture as "' + tags.title + '" with tags: ' + tags.tags.join(', ') + '. Does that match what you see? Start with AGREE or DISAGREE, then one short reason.', [readFileSync(file).toString('base64')], { think: false });
}

const readResults = (out) => (existsSync(join(out, 'results.jsonl')) ? readFileSync(join(out, 'results.jsonl'), 'utf8').split('\n').filter(Boolean).map((l) => JSON.parse(l)) : []);
const esc = (s) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);

export function reviewPage(out, rows, total) {
  const good = rows.filter((r) => r.picture);
  const card = (r) => `<div class="c ${r.facts?.problems?.length ? 'bad' : ''}" data-id="${esc(r.id)}" data-t="${esc([r.kind, ...(r.tags?.tags ?? []), r.tags?.title, r.name, r.tags?.sure ? '' : 'unsure'].join(' ').toLowerCase())}">
<img loading="lazy" src="${esc(r.picture)}"><b>${esc(r.tags?.title || r.name)}</b> <small>${esc(r.id)}</small><div>${esc(r.tags?.use)}</div>
<small>${esc((r.tags?.tags ?? []).join(', '))}${r.tags?.sure ? '' : ' · UNSURE'}${r.facts?.size ? ' · ' + r.facts.size.join('x') + ' m' : ''}${r.facts?.ladders ? ' · ladder' : ''}${r.review && !agrees(r.review) ? ' · Mac disagrees' : ''}${r.facts?.problems?.length ? ' · ' + esc(r.facts.problems.join(', ')) : ''}</small>
<div><button onclick="vote(this,'keep')">Keep</button> <button onclick="vote(this,'bin')">Bin</button></div></div>`;
  writeFileSync(join(out, 'review.html'), `<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>Mission asset review</title>
<style>body{font:14px sans-serif;background:#222;color:#eee;margin:8px}.g{display:grid;grid-template-columns:repeat(auto-fill,minmax(300px,1fr));gap:8px}.c{background:#333;padding:6px;border:2px solid #333}.bad{border-color:#a55}.keep{border-color:#5c5}.bin{opacity:.35}img{width:100%}button{padding:8px 18px}</style>
<p>${good.length} of ${total} looked at. <input placeholder="filter: tower, wall, unsure, texture" oninput="f(this.value)"> <button onclick="save()">Save my choices</button></p>
<div class="g">${good.map(card).join('\n')}</div>
<script>const K='verdicts',v=JSON.parse(localStorage.getItem(K)||'{}');const paint=(c)=>{c.classList.remove('keep','bin');if(v[c.dataset.id])c.classList.add(v[c.dataset.id])};document.querySelectorAll('.c').forEach(paint);
function vote(b,w){const c=b.closest('.c');v[c.dataset.id]=w;localStorage.setItem(K,JSON.stringify(v));paint(c)}
function f(q){document.querySelectorAll('.c').forEach(c=>c.style.display=c.dataset.t.includes(q.toLowerCase())?'':'none')}
function save(){const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([JSON.stringify(v)]));a.download='verdicts.json';a.click()}</script>`);
  const unsure = good.filter((r) => !r.tags?.sure);
  writeFileSync(join(out, 'unsure.md'), ['# Not sure what these are: ask chat bridge first, then Codex, then Claude', '', ...unsure.map((r) => `- ${r.id} (${r.name}) ${r.picture}: ${String(r.seen).slice(0, 200).replace(/\s+/g, ' ')}`), ''].join('\n'));
}

// keeps go where the builder looks: cuts into preset-library/lifted.json, textures into texture-log.json, all into kept-assets.json
export function apply(verdicts, rows, out) {
  const kept = rows.filter((r) => verdicts[r.id] === 'keep');
  const liftedFile = here('preset-library/lifted.json'), lifted = JSON.parse(readFileSync(liftedFile, 'utf8'));
  const assetFile = here('kept-assets.json'), assets = existsSync(assetFile) ? JSON.parse(readFileSync(assetFile, 'utf8')) : {};
  const log = readLog();
  for (const r of kept) {
    assets[r.id] = { kind: r.kind, from: r.from, name: r.name, title: r.tags?.title, tags: r.tags?.tags, use: r.tags?.use, problems: r.facts?.problems };
    if (r.preset && out) {
      const made = JSON.parse(readFileSync(join(out, r.preset), 'utf8'));
      writeFileSync(here('preset-library/' + made.preset.id + '.json'), JSON.stringify(made.preset, null, 1) + '\n');
      if (made.lifted) { const { key, ...entry } = made.lifted; lifted[key] = entry; }
    }
    if (r.kind === 'texture' && !log.textures[r.name]) record(log, r.name, 'use', r.tags?.tags ?? [], r.tags?.use || r.tags?.title || 'kept on review');
  }
  writeFileSync(liftedFile, JSON.stringify(lifted, null, 1));
  writeFileSync(assetFile, JSON.stringify(assets, null, 1) + '\n');
  writeFileSync(here('texture-log.json'), JSON.stringify(log, null, 1) + '\n');
  return kept.length;
}

// pictures drawn pink (a mesh with no texture, or one not found) are looked at again, so the tags come from a true picture
export const wasPink = (r) => !!(r.picture && r.facts && ((r.facts.missing?.length ?? 0) > 0 || (r.facts.meshes ?? []).some((m) => !m.hidden && !m.textures.length)));

// the data that needs no AI, written first so it is there even if the night is cut short
function collect(out) {
  if (existsSync(join(out, 'data', 'sounds.json'))) return;
  console.log('collecting sounds, effects and placements');
  extra.save(join(out, 'data', 'effects.json'), extra.effectList([...ARCHIVE, ...missions().map((d) => join(MIXES, d))]));
  for (const name of ['M00_Tutorial', 'M01', 'M02', 'M03', 'M04', 'M05', 'M06', 'M07', 'M08', 'M09', 'M10', 'M11', 'M13']) {
    try { const p = extra.missionPlacements(name); if (p) extra.save(join(out, 'data', 'placed-' + name + '.json'), p); } catch (e) { console.log(name + ' placements: ' + e.message); }
  }
  extra.save(join(out, 'data', 'sounds.json'), extra.soundList());
}

// sounds cannot be heard by these models, so gpt-oss tags them from their names, 40 at a time
async function tagSounds(out, end) {
  const file = join(out, 'data', 'sounds.json'), sounds = JSON.parse(readFileSync(file, 'utf8'));
  const host = await fetch(PC + '/api/version', { signal: AbortSignal.timeout(4000) }).then((r) => (r.ok ? PC : MAC)).catch(() => MAC);
  for (let i = 0; i < sounds.length && Date.now() < end && !existsSync(join(out, 'STOP')); i += 40) {
    const group = sounds.slice(i, i + 40).filter((x) => !x.tags);
    if (!group.length) continue;
    try {
      const reply = JSON.parse(await chat(host, THINKER, 'These are sound file names from the game Command and Conquer Renegade. For each give 1 to 4 tags (speech, weapon, vehicle, ambient, door, alarm, footstep, explosion, music, water, wind, machine, animal, interface, unknown). Reply with JSON only, an object from file name to list of tags.\n' + group.map((x) => x.name + ' (' + x.seconds + 's)').join('\n'), null, { format: 'json', think: 'low' }));
      for (const x of group) if (Array.isArray(reply[x.name])) x.tags = reply[x.name].map(String);
      extra.save(file, sounds);
    } catch (e) { console.log('sound tags: ' + e.message.slice(0, 80)); }
  }
}

// which objects use each texture, so a texture can be traced back to real walls, floors and roofs
function summary(out, rows) {
  const uses = {};
  for (const r of rows) for (const t of r.facts?.textures ?? []) (uses[t.toLowerCase()] ??= []).push(r.id);
  extra.save(join(out, 'data', 'texture-used-by.json'), uses);
}

async function run({ out, hours, limit, useBridge }) {
  mkdirSync(join(out, 'pictures'), { recursive: true });
  mkdirSync(join(out, 'presets'), { recursive: true });
  mkdirSync(join(out, 'data'), { recursive: true });
  rmSync(join(out, 'STOP'), { force: true });
  const items = inventory(), done = new Set(latest(readResults(out)).filter((r) => !r.retry).map((r) => r.id)), end = Date.now() + hours * 3600e3;
  console.log(items.length + ' things in the missions, ' + done.size + ' already done');
  collect(out);
  const prints = new Map(latest(readResults(out)).filter((r) => r.print && r.picture && !r.retry).map((r) => [r.print, r.id]));
  let n = 0, silent = 0;
  for (const item of items) {
    if (n >= limit || Date.now() > end || existsSync(join(out, 'STOP'))) break;
    if (done.has(item.id)) continue;
    n++;
    const row = { ...item };
    try {
      const data = item.kind === 'texture' ? null : build(item);
      if (data) {
        // identical to one already done: note it and move on, no pictures or model time
        const print = extra.fingerprint(data);
        if (prints.has(print)) { row.dupOf = prints.get(print); appendFileSync(join(out, 'results.jsonl'), JSON.stringify(row) + '\n'); n--; continue; }
        row.print = print;
        row.facts = test(item, data);
        if (item.notLoadable) { row.notLoadable = item.notLoadable; row.facts.problems.push('picture only: the builder cannot place it yet'); }
      } else {
        row.facts = extra.textureFacts(item.file);
        if (prints.has(row.facts.hash)) { row.dupOf = prints.get(row.facts.hash); appendFileSync(join(out, 'results.jsonl'), JSON.stringify(row) + '\n'); n--; continue; }
        row.print = row.facts.hash;
      }
      const picture = 'pictures/' + item.id.replace(/[^\w-]+/g, '_') + '.png';
      draw(item, data, join(out, picture));
      row.picture = picture;
      // baked lighting pictures (name ends +_0, +_1 ...) are kept as lighting data, without spending model time on them
      if (item.kind === 'texture' && item.name.includes('+_')) {
        row.tags = { title: 'baked lighting for ' + item.name.split('+')[0], use: 'light and shadow already painted for that building', tags: ['lighting', 'lightmap'], sure: true };
        prints.set(row.print, item.id);
        appendFileSync(join(out, 'results.jsonl'), JSON.stringify(row) + '\n');
        continue;
      }
      Object.assign(row, await eyes(join(out, picture)));
      row.tags = await tag(item, row.facts ?? {}, row.seen);
      row.review = await macReview(join(out, picture), row.tags);
      if (!agrees(row.review)) row.tags.sure = false;
      if (!row.tags.sure) {
        const advice = secondOpinion(join(out, picture), useBridge, n);
        if (advice) { row.advice = advice; row.tags = await tag(item, row.facts ?? {}, row.seen + ' Second opinion from chat bridge: ' + advice); }
      }
      prints.set(row.print, item.id);
      if (data && !row.facts.missing.length && !item.notLoadable && item.kind !== 'prop') {
        row.preset = 'presets/' + item.id.replace(/[^\w-]+/g, '_') + '.json';
        extra.save(join(out, row.preset), extra.presetFor(item, row.facts, row.tags));
      }
      silent = 0;
    } catch (e) {
      row.error = e.message.slice(0, 200);
      // a model or the network not answering is retried on the next run; a broken asset is not
      if (/fetch|timeout|abort|ECONN|no answer/i.test(row.error)) { row.retry = true; silent++; }
    }
    appendFileSync(join(out, 'results.jsonl'), JSON.stringify(row) + '\n');
    console.log(new Date().toISOString().slice(11, 19), n, item.id, row.error ?? row.tags?.title ?? '');
    if (n % 10 === 0) reviewPage(out, latest(readResults(out)), items.length);
    if (silent >= 5) { console.log('models not answering, waiting 10 minutes'); await new Promise((s) => setTimeout(s, 600000)); silent = 0; }
  }
  if (Date.now() < end && !existsSync(join(out, 'STOP')) && limit === Infinity) await tagSounds(out, end);
  summary(out, latest(readResults(out)));
  reviewPage(out, latest(readResults(out)), items.length);
  console.log('stopped after ' + n + '. Review: ' + join(out, 'review.html'));
}
const latest = (rows) => [...new Map(rows.map((r) => [r.id, r])).values()];

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const args = process.argv.slice(2), opt = (k, d) => (args.includes(k) ? args[args.indexOf(k) + 1] : d);
  // the PC is short of space, so the night's output lives on the server share
  const SHARE = '//the-server/ai files/Renegade';
  const out = opt('--out', existsSync(SHARE) ? SHARE + '/asset-review' : here('../map-system/asset-review'));
  if (args[0] === 'redo-pink') {
    const again = latest(readResults(out)).filter(wasPink);
    for (const r of again) appendFileSync(join(out, 'results.jsonl'), JSON.stringify({ ...r, retry: true }) + String.fromCharCode(10));
    console.log(again.length + ' to look at again');
  } else if (args[0] === 'apply') console.log('kept ' + apply(JSON.parse(readFileSync(args[1], 'utf8')), latest(readResults(out)), out));
  else await run({ out, hours: +opt('--hours', 10), limit: +opt('--limit', Infinity), useBridge: !args.includes('--no-bridge') });
}
