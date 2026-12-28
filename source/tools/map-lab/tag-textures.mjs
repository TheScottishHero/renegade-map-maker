// What does each game texture look like and where could it go? Stage 1: the PC's local VISION model looks at the picture.
// Stage 2 (--bridge): the chat bridge gets text only (name, description, how the game uses it) and suggests themes and places.
// Everything the AI says is unverified. Pictures never leave the local network.
// Run: node tag-textures.mjs --limit 12      node tag-textures.mjs      node tag-textures.mjs --bridge --batches 3
// Stop: file STOP here. Pauses while the game runs.
import fs from 'node:fs'; import path from 'node:path'; import os from 'node:os'; import { fileURLToPath } from 'node:url';
import { acquireLock, readJournal, appendJournal, checkedBatch, waitWhileGame, guardedFetch } from './pipeline-io.mjs';
import { decodeDDS, png } from '../renegade-builder/dds-to-png.mjs';
import { parseArray, reviewBatch, reviewServices } from './review-chain.mjs';
import settings from '../local-ai/models.json' with { type: 'json' };
const HERE = path.dirname(fileURLToPath(import.meta.url)), ROOT = path.resolve(HERE, '../..'), L = path.join(ROOT, 'updateforclaude/research/map-lessons');
const ARCH = path.join(ROOT, 'tools/game-data/Archive'), OLLAMA = process.argv.includes('--mac') ? 'http://localhost:11434/api/generate' : 'http://localhost:11434/api/generate', MODEL = process.argv.includes('--mac') ? settings.defaults.textureMac : settings.defaults.texturePC;
const MATERIALS = ['rock', 'water', 'sand', 'snow', 'dirt', 'concrete', 'road', 'metal', 'grass', 'tiberium', 'wood', 'foliage', 'glass', 'sign', 'light', 'other'];
const OUT = path.join(L, args0('--out') ?? 'texture-tags.jsonl'), BR = path.join(L, 'texture-uses-bridge.jsonl');
const args = process.argv.slice(2), num = (k, d) => (args.includes(k) ? +args[args.indexOf(k) + 1] : d);
const THEMES = ['winter', 'desert', 'grass', 'rock', 'city', 'industrial', 'volcanic', 'indoor', 'tiberium'], PLACES = ['ground', 'road', 'wall', 'cliff', 'roof', 'tunnel', 'indoor floor', 'indoor wall', 'water', 'object detail', 'sign or light'];
function args0(k) { const a = process.argv; return a.includes(k) ? a[a.indexOf(k) + 1] : null; }
const read = readJournal;
const sleep = (s) => new Promise((r) => setTimeout(r, s * 1000));
const stopped = () => fs.existsSync(path.join(HERE, 'STOP'));
try { os.setPriority(os.constants.priority.PRIORITY_BELOW_NORMAL); } catch {}
fs.mkdirSync(L, { recursive: true });
const catalog = JSON.parse(fs.readFileSync(path.join(ROOT, 'tools/game-data/catalog/texture-catalog.json'), 'utf8'));

const release = await acquireLock(args.includes('--bridge') ? BR : OUT);
if (!release) throw Error('texture output already has a writer');
try {
  if (!args.includes('--bridge')) {
    const dirs = fs.readdirSync(ARCH, { withFileTypes: true }).filter((d) => d.isDirectory()).map((d) => path.join(ARCH, d.name));
    const done = new Set(read(OUT).map(r => (r.map ? r.map + ':' : '') + r.texture)), schema = { type: 'object', required: ['looksLike', 'material', 'themes', 'places'], properties: { looksLike: { type: 'string' }, material: { type: 'string', enum: MATERIALS }, themes: { type: 'array', maxItems: 3, items: { type: 'string', enum: THEMES } }, places: { type: 'array', maxItems: 3, items: { type: 'string', enum: PLACES } } } };
    const coverageFile = path.join(L, 'ground-material-coverage.json');
    const local = fs.existsSync(coverageFile) ? JSON.parse(fs.readFileSync(coverageFile, 'utf8')).localTextures : {};
    const packaged = Object.entries(local).flatMap(([map, rows]) => rows.map(r => ({ ...r, map })));
    const exclusions = {};
    let n = 0, attempted = 0, failed = 0, max = num('--limit', 1e9);
    for (const e of [...packaged, ...[...catalog].sort((a, b) => (b.m2 || 0) - (a.m2 || 0))]) {
      if (n >= max || stopped()) break;
      const id = (e.map ? e.map + ':' : '') + e.texture;
      if (done.has(id)) continue;
      attempted++;
      const f = e.map ? path.join(ROOT, 'updateforclaude/research/map-breakdowns', e.source) : dirs.map((d) => path.join(d, e.texture.toLowerCase().replace(/\.(tga|dds)$/, '') + '.dds')).find((p) => fs.existsSync(p));
      if (!f || !fs.existsSync(f) || !/\.dds$/i.test(f)) {
        exclusions[id] = { count: 1, reason: 'no decodable DDS source' };
        continue;
      }
      if (!await waitWhileGame({ stopped })) break;
      try {
        const im = decodeDDS(fs.readFileSync(f)), S = 256, rgb = Buffer.alloc(S * S * 3);
        for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) { const q = (Math.floor((y * im.h) / S) * im.w + Math.floor((x * im.w) / S)) * 3; im.rgb.copy(rgb, (y * S + x) * 3, q, q + 3); }
        const res = await guardedFetch(OLLAMA, { method: 'POST', signal: AbortSignal.timeout(240000), headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ model: MODEL, stream: false, format: schema, keep_alive: '2m', options: { temperature: 0, num_predict: 300 }, images: [png(S, S, rgb).toString('base64')],
          prompt: 'This is one surface texture from a 2002 war game. Say in a short phrase what material or thing it looks like, then pick the themes and places it would suit. ' + (args.includes('--no-name') ? 'Judge only the picture.' : `The game file name is "${e.texture}" (a hint: sno=snow, mnt=mountain rock, snd=sand, drt=dirt, grs=grass, flr=floor). It is used mostly as: ${Object.entries(e.used_as || {}).sort((x, y) => y[1] - x[1]).slice(0, 2).map((x) => x[0]).join(', ')}.`) }) }, stopped);
        if (!res.ok) throw Error('HTTP ' + res.status);
        const a = JSON.parse((await res.json()).response); if (!MATERIALS.includes(a.material) || typeof a.looksLike !== 'string' || !Array.isArray(a.themes) || !Array.isArray(a.places)) throw Error('invalid tag');
        a.themes = [...new Set(a.themes)]; a.places = [...new Set(a.places)];
        appendJournal(OUT, { texture: e.texture, map: e.map, textureSource: e.source, ...a, gameMaterial: e.material, gameTheme: e.theme, usedAs: e.used_as, usedIn: Object.keys(e.used_in || {}), model: MODEL, verification: 'unverified' }); n++; done.add(id);
      } catch (err) { failed++; console.log('fail', e.texture, err.message.slice(0, 100)); }
    }
    console.log('WORK ' + JSON.stringify({ attempted, completed: n, failed, exclusions }));
    const rows = read(OUT); console.log('tagged this run', n, 'total', rows.length);
    const known = rows.filter((r) => r.gameMaterial && r.gameMaterial !== 'other');
    console.log('material agrees with the game catalogue:', known.filter((r) => r.material === r.gameMaterial).length, 'of', known.length);
    if (max < 20) for (const r of rows.slice(-max)) console.log(`${r.texture} | game: ${r.gameMaterial} | AI: ${r.looksLike} | ${r.themes} | ${r.places}`);
  } else {
    const done = new Set(read(BR).map((r) => r.texture)), todo = read(OUT).filter((r) => !r.map && !done.has(r.texture)), max = num('--batches', 1e9);
    const services = reviewServices({ root: ROOT, prefix: 'textureuse', stopped,
      examples: 'Flag explicit factual contradictions about the texture. Allow new placement and theme suggestions.' });
    let attempted = 0, completed = 0;
    const instructions = 'Textures from a 2002 war game map editor. For each line: where could a map maker use it? Reply ONLY with a JSON array of {"texture","themes":[from ' + THEMES.join('/') + '],"places":[from ' + PLACES.join('/') + '],"note":"max 12 words, what would make it look wrong"}.\n';
    for (let b = 0; b < max && b * 20 < todo.length && !stopped(); b++) {
      if (!await waitWhileGame({ stopped })) break;
      const set = todo.slice(b * 20, b * 20 + 20);
      const facts = new Map(set.map((r) => [r.texture, `${r.texture}: looks like ${r.looksLike}; game uses it as ${Object.entries(r.usedAs || {}).sort((a, c) => c[1] - a[1]).slice(0, 3).map((x) => x[0]).join(', ') || 'unknown'}`]));
      attempted += set.length;
      try {
        await reviewBatch({
          ...services, facts, instructions, key: 'texture',
          parse: (text, ids) => checkedBatch(set.filter(r => ids.has(r.texture)), parseArray(text), 'texture',
            x => Array.isArray(x.themes) && Array.isArray(x.places) && typeof x.note === 'string'),
          save(answer, meta) {
            appendJournal(BR, { ...answer, ...meta });
            completed++;
          },
        });
      } catch (e) {
        console.log('batch', b + 1, 'failed:', e.message);
        break;
      }
      await sleep(5);
    }
    console.log('WORK ' + JSON.stringify({ attempted, completed, failed: attempted - completed }));
  }
} finally { release(); }
