// The local AI looks at drawn pictures of every placed model and every map and says what it sees and where it fits.
// Pictures stay on the local network. The chat bridge (--bridge) gets text only. All answers are unverified.
// Run: node look.mjs models [--limit 20]    node look.mjs maps [--limit 10]    node look.mjs --bridge [--batches 3]    node look.mjs report
// Output: map-lessons/looks/versioned, the append-only recognition journals, and LOOKS-REPORT.md.
import fs from 'node:fs'; import path from 'node:path'; import os from 'node:os'; import { fileURLToPath } from 'node:url';
import { acquireLock, readJournal, appendJournal, checkedBatch, waitWhileGame, guardedFetch, atomicWrite } from './pipeline-io.mjs';
import { createHash } from 'node:crypto';
import settings from '../local-ai/models.json' with { type: 'json' };
import { meshes, textureLoader, textureNames, render } from './render-w3d.mjs';
const stopped = () => fs.existsSync(path.join(HERE, 'STOP'));
import { parseArray, reviewBatch, reviewServices } from './review-chain.mjs';
const HERE = path.dirname(fileURLToPath(import.meta.url)), ROOT = path.resolve(HERE, '../..'), R = path.join(ROOT, 'updateforclaude/research'), L = path.join(R, 'map-lessons'), SRC = path.join(R, 'map-breakdowns'), PICS = path.join(L, 'looks'), ARCH = path.join(ROOT, 'tools/game-data/Archive');
const OLLAMA = 'http://localhost:11434/api/generate';
export const PC_MODEL = settings.defaults.picturePC, MAC_MODEL = settings.defaults.pictureMac;
const MODEL = PC_MODEL;
export const CATEGORIES = ['barrier', 'barrel', 'crate or container', 'dummy or target', 'crystal', 'tree or plant', 'rock', 'wreck or vehicle', 'light', 'sign', 'furniture or equipment', 'pipe or machinery', 'structure', 'other'];
export const THEMES = ['snow', 'desert', 'green', 'rock', 'city', 'industrial', 'indoor', 'volcanic', 'tiberium'];
export const read = f => readJournal(path.join(L, f));
export const add = (f, row) => appendJournal(path.join(L, f), row);
const sleep = (s) => new Promise((r) => setTimeout(r, s * 1000));

// where a model or map picture's files are
export function sources() {
  const arch = fs.readdirSync(ARCH, { withFileTypes: true }).filter((d) => d.isDirectory()).map((d) => path.join(ARCH, d.name)).sort(), maps = new Map();
  for (const dir of [path.join(SRC, 'community'), SRC]) for (const d of fs.readdirSync(dir, { withFileTypes: true }))
    if (d.isDirectory() && d.name !== 'community' && !/mb-frost/i.test(d.name) && fs.existsSync(path.join(dir, d.name, 'files'))) maps.set(d.name.replace(/^c&c_/i, '').toLowerCase(), path.join(dir, d.name, 'files'));
  return { arch, maps, find: (model) => [...arch, ...maps.values()].map((d) => path.join(d, model + '.w3d')).find((p) => fs.existsSync(p)) };
}
// Reproduce the retired heuristic comparison for archived results.
export function score(looks, norms, mapLooks, themes) {
  let setting = 0, settingN = 0, theme = 0, themeN = 0;
  for (const a of looks) {
    const w = norms[a.model]; if (!w || a.setting === 'either') continue;
    const outside = w.where.outdoors || 0; if (outside > 20 && outside < 80) continue;
    settingN++; if ((a.setting === 'outdoors') === outside >= 80) setting++;
  }
  for (const a of mapLooks) { const t = themes[a.map]?.theme; if (!t || !THEMES.includes(t)) continue; themeN++; if (a.theme === t) theme++; }
  return { settingAgree: setting, settingOf: settingN, themeAgree: theme, themeOf: themeN };
}
async function ask(picture, prompt, schema) {
  const res = await guardedFetch(OLLAMA, { method: 'POST', signal: AbortSignal.timeout(240000), headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ model: MODEL, stream: false, format: schema, keep_alive: '2m', options: { temperature: 0, num_predict: 600 }, images: [picture].flat().map((bytes) => bytes.toString('base64')), prompt }) }, stopped);
  if (!res.ok) throw Error('HTTP ' + res.status);
  return JSON.parse((await res.json()).response);
}
const obj = (properties) => ({ type: 'object', required: Object.keys(properties), properties });
const text = { type: 'string' }, pick = (e) => ({ type: 'string', enum: e });
const SETTINGS = ['outdoors', 'indoors', 'either', 'unknown'];
const categoryPatterns = {
  'wreck or vehicle': /\b(?:vehicle|buggy|humvee|apache|helicopter|aircraft|truck|car|motorcycle|armou?red tank)s?\b/i,
  'tree or plant': /\b(?:tree|plant|shrub|bush|fern|cactus)s?\b/i,
  'furniture or equipment': /\b(?:chair|table|desk|bench|furniture)s?\b/i,
};
export const ALTERNATE_PROMPT = ' These are two angles of the same object.';
const ALTERNATE_ANGLE = 5 * Math.PI / 4;
export function recognition(key) {
  if (key === 'map') return {
    prompt: 'This is a top-down terrain overview. Placed objects, secondary terrain and interiors may be absent. Only the background outside the rendered geometry is empty. Grey surfaces inside the terrain can be real features. Give the main visible theme and up to six observable features as evidence. Use unknown if the visible evidence is insufficient. Avoid guesses about unseen layout, objects or materials.',
    format: obj({ theme: pick([...THEMES, 'unknown']), features: { type: 'array', maxItems: 6, items: text } }),
  };
  return {
    prompt: 'Identify the visible object and assign its category first. Use wreck or vehicle for cars, buggies, aircraft and their wrecks; tree or plant for vegetation; furniture or equipment for chairs, tables and similar fixtures; structure for buildings; pipe or machinery for mechanical plant; barrier for objects that block passage. Use the remaining labels literally and choose unknown if ambiguous. Describe visible evidence briefly and give intended suitability: indoors, outdoors, either, or unknown. Do not infer where the object was actually placed.',
    format: obj({ category: pick([...CATEGORIES, 'unknown']), looksLike: text, setting: pick(SETTINGS) }),
  };
}

export function validateAnswer(key, answer) {
  const { properties } = recognition(key).format;
  const clean = {};
  for (const [field, schema] of Object.entries(properties)) {
    const value = answer?.[field];
    if (schema.type === 'array' ? !Array.isArray(value) || value.length > schema.maxItems || value.some((x) => typeof x !== 'string' || !x.trim())
      : typeof value !== 'string' || !value.trim() || (schema.enum && !schema.enum.includes(value))) throw Error('invalid answer field ' + field);
    clean[field] = value;
  }
  if (key === 'model') {
    const candidates = Object.keys(categoryPatterns).filter((c) => categoryPatterns[c].test(clean.looksLike));
    if (candidates.length === 1 && clean.category !== 'unknown' && clean.category !== candidates[0]) {
      clean.category_issue = { reported: clean.category, descriptionSuggests: candidates[0] };
      clean.category = 'unknown';
    }
  }
  if (key === 'map' && !clean.features.length && clean.theme !== 'unknown') {
    clean.theme_issue = { reported: clean.theme, reason: 'no visible evidence supplied' };
    clean.theme = 'unknown';
  }
  return clean;
}

// Primary terrain names checked against the corresponding extracted level data.
const terrainNames = {
  canyon: 'mp_canyon.w3d', city: 'mp_city.w3d', city_flying: 'cityfly_lm.w3d',
  complex: 'mp_complex.w3d', field: 'mp_field.w3d', hourglass: 'mp_hrglas.w3d',
  islands: 'mp_islands_sun.w3d', mesa: 'mp_mesa_lm.w3d', under: 'mp_under.w3d',
  volcano: 'mp_volcano.w3d', walls: 'mp_walls.w3d', walls_flying: 'wallfly_ramp.w3d',
  glacier_flying: 'glaciert2.w3d', glacier_flying_hd: 'mp_glacier_hd.w3d', glacier_flying_u1: 'glaciert1.w3d',
  canyon_rxd: 'mp_canyon_rxd.w3d', complex_hd: 'mp_complex_hd.w3d', crevasse: 'mp_crev_lm001.w3d',
  dethriver_hd: 'mp_dethriver_hd.w3d', deth_river: 'dr01_lm.w3d', islands_complex: 'mp_islecomplx.w3d',
  tomb: 'lscctomb.w3d', under_rxd: 'mp_above.w3d', uphill: 'uphillmsh.w3d', uphill_rxd: 'uphillmsh.w3d',
  volcano_rxd: 'mp_volcano_rxd.w3d', walls_flying_hd: 'mp_wallsfly_hd.w3d',
  land_hd: 'mp_land_hd.w3d', snow_xl: 'mp_snow_xl.w3d', m00_tutorial: 'tut_lm015.w3d',
  m01: 'lvl_01_ext011.w3d', m02: 'l02a.w3d', m03: 'l03.w3d', m05: 'l05.w3d', m07: 'l07.w3d',
  m10: 'l10.w3d', m11: 'l11.w3d',
};
const glacierTextures = { l02_ice: 'm02', l03_pln01: 'm03', l03_pln02: 'm03', l03_pln03: 'm03', shp_wall5: 'm04' };
function textureFallback(s, kind, name) {
  return (tex) => {
    const mission = kind === 'map' && name === 'glacier_flying' && Object.hasOwn(glacierTextures, tex) && s.maps.get(glacierTextures[tex]);
    return mission ? [mission] : [];
  };
}
export function terrainSource(s, name) {
  const file = Object.hasOwn(terrainNames, name) && terrainNames[name];
  const dir = s.maps.get(name);
  if (!file || !dir) return;
  return [dir, ...(name === 'under' ? s.arch : [])].map((d) => path.join(d, file)).find((p) => fs.existsSync(p));
}

export const hash = (value) => createHash('sha256').update(value).digest('hex');
const jsonHash = (value) => hash(JSON.stringify(value));
const RENDERER_VERSION = jsonHash(['render-w3d.mjs', '../renegade-builder/dds-to-png.mjs'].map((p) => hash(fs.readFileSync(path.join(HERE, p)))));
const PROMPT_VERSION = 'picture-recognition-2';
const MANIFESTS = path.join(PICS, 'current');
const pictureID = (key, name) => key + '-' + encodeURIComponent(name);
const manifestFile = (key, name) => path.join(MANIFESTS, pictureID(key, name) + '.json');
export function journalName(key, model = PC_MODEL) {
  return key + '-looks' + (model === MAC_MODEL ? '-mac' : '') + '.jsonl';
}
export function resultKey(picture, model, promptVersion = PROMPT_VERSION) {
  const description = recognition(picture.kind);
  return jsonHash([picture.kind, picture.name, picture.source_hash, picture.image_hash, picture.renderer_version,
    promptVersion, description, picture.kind === 'model' ? [ALTERNATE_PROMPT, ALTERNATE_ANGLE] : null, model]);
}
export function resultRow(picture, model, answer) {
  return {
    ...answer, [picture.kind]: picture.name, model_used: model, verification: 'unverified',
    source_hash: picture.source_hash, renderer_version: picture.renderer_version, prompt_version: PROMPT_VERSION,
    image_hash: picture.image_hash, result_key: resultKey(picture, model),
  };
}
export function readPicture(picture) {
  if (!/^[0-9a-f]{64}$/.test(picture.image_hash ?? '')) throw Error('missing image hash');
  const bytes = fs.readFileSync(path.join(PICS, 'versioned', picture.image_hash + '.png'));
  if (hash(bytes) !== picture.image_hash) throw Error('picture hash mismatch');
  return bytes;
}
export function preparePicture(s, kind, name, alternate = false) {
  const file = kind === 'map' ? terrainSource(s, name) : s.find(name);
  const base = { kind, name, renderer_version: RENDERER_VERSION };
  const manifest = manifestFile(kind, name);
  function save(row) {
    if (!alternate) {
      fs.mkdirSync(MANIFESTS, { recursive: true });
      atomicWrite(manifest, JSON.stringify(row));
    }
    return row;
  }
  if (!file) return save({ ...base, exclusion: kind === 'map' ? 'no verified terrain source' : 'no W3D source' });
  const input = fs.readFileSync(file), tris = meshes(file, input);
  const load = textureLoader([...new Set([path.dirname(file), ...(kind === 'map' ? [s.maps.get(name)] : []), ...s.arch])], textureFallback(s, kind, name));
  for (const tex of new Set(tris.flatMap(textureNames))) load(tex);
  const source_hash = jsonHash([hash(input), [...load.hashes].sort(), [...load.errors].sort()]);
  const options = kind === 'map' ? { top: true, size: 768 } : alternate ? { angle: ALTERNATE_ANGLE } : {};
  const render_key = jsonHash([source_hash, RENDERER_VERSION, options]);
  if (!alternate && fs.existsSync(manifest)) {
    const previous = JSON.parse(fs.readFileSync(manifest, 'utf8'));
    if (previous.render_key === render_key && !previous.exclusion) {
      try { readPicture(previous); return previous; } catch { /* rebuild missing or damaged PNG */ }
    }
  }
  const r = render(tris, load, options), pic = r.png(), image_hash = hash(pic);
  const folder = path.join(PICS, 'versioned');
  fs.mkdirSync(folder, { recursive: true });
  atomicWrite(path.join(folder, image_hash + '.png'), pic);
  const exclusion = r.materialIssues.length ? 'incomplete materials' : r.drawn < 50 ? 'insufficient render geometry' : undefined;
  return save({ ...base, source_hash, image_hash, render_key, exclusion, materialIssues: r.materialIssues });
}

export function currentPictures() {
  if (!fs.existsSync(MANIFESTS)) return [];
  return fs.readdirSync(MANIFESTS).filter((f) => f.endsWith('.json')).sort().map((f) =>
    JSON.parse(fs.readFileSync(path.join(MANIFESTS, f), 'utf8'))).filter((p) => p.renderer_version === RENDERER_VERSION).map((p) => {
    if (p.exclusion) return p;
    try { readPicture(p); return p; }
    catch (e) { return { ...p, exclusion: 'picture unavailable or damaged' }; }
  });
}
export function pictureEligible(picture) {
  return !picture.exclusion && !picture.materialIssues?.length && Boolean(picture.image_hash);
}
export function resultStatuses(rows, pictures, model, key) {
  const active = new Map(pictures.filter((p) => p.kind === key && pictureEligible(p)).map((p) => [p.name, resultKey(p, model)]));
  const seen = new Set();
  return rows.map((row, index) => ({ row, index })).reverse().map(({ row, index }) => {
    const name = row[key];
    const current = Boolean(row.result_key) && row.result_key === active.get(name) && row.model_used === model && row.verification === 'unverified' && !seen.has(name);
    if (current) seen.add(name);
    return { index, name, result_key: row.result_key, status: current ? 'current' : 'superseded', row };
  }).reverse();
}
export function currentResults(key, model, pictures = currentPictures()) {
  return resultStatuses(read(journalName(key, model)), pictures, model, key).filter((x) => x.status === 'current').map((x) => x.row);
}

const REVIEW = path.join(L, 'owner-picture-review');
const LABELS = 'owner-picture-labels.json';
export const SAMPLE = Object.freeze({
  model: Object.freeze(['dsp_table', 'dsp_chair', 'vdx_nod_buggy', 'v_gdi_humvee']),
  map: Object.freeze(['city', 'glacier_flying', 'm00_tutorial']),
});
const escapeHTML = (value) => String(value).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
export function reviewHTML(pictures) {
  const options = (values) => '<option value="">Unlabelled</option>' + values.map((v) => '<option>' + v + '</option>').join('');
  const cards = Object.entries(SAMPLE).flatMap(([kind, names]) => names.map((name) => {
    const p = pictures.find((x) => x.kind === kind && x.name === name);
    const file = p?.image_hash && /^[0-9a-f]{64}$/.test(p.image_hash) ? '../looks/versioned/' + p.image_hash + '.png' : '';
    const excluded = p?.exclusion ?? (!file ? 'picture unavailable' : '');
    return '<article data-kind="' + kind + '" data-name="' + name + '"><h2>' + name + '</h2>'
      + (file ? '<img src="' + file + '" alt="' + name + ' render">' : '')
      + (excluded ? '<p class="warning">Scoring excluded: ' + escapeHTML(excluded) + '</p>' : '')
      + (kind === 'map'
        ? '<label>Acceptable visible themes<select name="theme" multiple size="3">' + options([...THEMES, 'unknown']) + '</select></label>'
        : '<label>Category<select name="category">' + options([...CATEGORIES, 'unknown']) + '</select></label>'
          + '<label>Intended suitability<select name="setting">' + options(SETTINGS) + '</select></label>'
          + '<label>Observed placement (optional)<input name="placement"></label>')
      + '</article>';
  })).join('');
  return `<!doctype html><html lang="en"><meta charset="utf-8"><title>Owner picture labels</title>
<style>body{font:15px system-ui;margin:24px auto;padding:0 16px;max-width:1100px;background:#f5f4ef;color:#20231f}main{display:grid;grid-template-columns:repeat(auto-fit,minmax(215px,1fr));gap:12px}article{background:white;padding:12px;border:1px solid #ccc}h2{font-size:16px;margin:0 0 8px}img{display:block;width:100%;aspect-ratio:1;object-fit:contain}label{display:block;margin-top:9px}select,input{display:block;width:100%;box-sizing:border-box}.warning{color:#8a3700}@media print{body{margin:0;font-size:9pt}main{grid-template-columns:repeat(4,1fr)}img{max-height:30mm}article{break-inside:avoid}button{display:none}}</style>
<h1>Owner picture labels</h1><p>Label what you recognise. For maps, select every acceptable visible theme. Use unknown when the picture gives too little evidence. Label intended suitability separately from observed placement.</p>
<main>${cards}</main><p><button id="save">Save owner labels</button> Place the saved JSON beside this page, then run <code>node tools/map-lab/look.mjs report</code>.</p>
<script>document.querySelector('#save').onclick = () => {
  const labels = {model:{},map:{}};
  for (const card of document.querySelectorAll('article')) {
    const {kind,name} = card.dataset;
    const fields = Object.fromEntries([...card.querySelectorAll('select,input')].map(el => [el.name,
      el.multiple ? [...el.selectedOptions].map(option => option.value).filter(Boolean) : el.value.trim()]));
    labels[kind][name] = fields;
  }
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([JSON.stringify(labels,null,2)],{type:'application/json'}));
  a.download = '${LABELS}'; a.click();
};</script></html>`;
}
async function writeReview() {
  const s = sources();
  const pictures = [];
  for (const [kind, names] of Object.entries(SAMPLE)) {
    const release = await acquireLock(path.join(L, journalName(kind)));
    if (!release) throw Error('picture output already has a writer');
    try {
      for (const name of names) pictures.push(preparePicture(s, kind, name));
    } finally { release(); }
  }
  fs.mkdirSync(REVIEW, { recursive: true });
  atomicWrite(path.join(REVIEW, 'REVIEW.html'), reviewHTML(pictures));
  console.log(JSON.stringify(pictures.map(({ kind, name, exclusion, materialIssues }) => ({ kind, name, exclusion, materialIssues }))));
}

export function ownerAccuracy(kind, field, labels, rows, pictures) {
  const classes = field === 'theme' ? [...THEMES, 'unknown'] : field === 'category' ? [...CATEGORIES, 'unknown'] : SETTINGS;
  const predictions = new Map(rows.map((r) => [r[kind], r[field]]));
  const metrics = Object.fromEntries(classes.map((c) => [c, { tp: 0, fp: 0, fn: 0 }]));
  const confusion = {};
  let labelled = 0, correct = 0, covered = 0, excluded = 0;
  for (const name of SAMPLE[kind]) {
    const raw = labels[kind]?.[name]?.[field];
    const expected = [...new Set([raw].flat().filter((c) => classes.includes(c)))].sort();
    if (!expected.length) continue;
    if (!pictures.some((p) => p.kind === kind && p.name === name && pictureEligible(p))) { excluded++; continue; }
    labelled++;
    const predicted = predictions.get(name) ?? 'no result';
    if (predicted !== 'unknown' && predicted !== 'no result') covered++;
    if (expected.includes(predicted)) correct++;
    const group = confusion[expected.join(' / ')] ??= {};
    group[predicted] = (group[predicted] ?? 0) + 1;
    for (const c of classes) {
      const positive = expected.includes(c), predictedClass = predicted === c;
      if (positive && predictedClass) metrics[c].tp++;
      else if (positive) metrics[c].fn++;
      else if (predictedClass) metrics[c].fp++;
    }
  }
  const perClass = Object.fromEntries(Object.entries(metrics).filter(([, m]) => m.tp + m.fp + m.fn).map(([c, m]) => [c, {
    ...m, precision: m.tp + m.fp ? m.tp / (m.tp + m.fp) : null, recall: m.tp + m.fn ? m.tp / (m.tp + m.fn) : null,
    f1: 2 * m.tp / (2 * m.tp + m.fp + m.fn),
  }]));
  const f1s = Object.values(perClass).map((m) => m.f1);
  return { labelled, excluded, correct, covered, accuracy: labelled ? correct / labelled : null,
    coverage: labelled ? covered / labelled : null, macroF1: f1s.length ? f1s.reduce((a, b) => a + b, 0) / f1s.length : null, perClass, confusion };
}

function writeReport() {
  const pictures = currentPictures(), labelFile = path.join(REVIEW, LABELS);
  const labels = fs.existsSync(labelFile) ? JSON.parse(fs.readFileSync(labelFile, 'utf8')) : {};
  const metrics = {}, history = {};
  for (const model of [PC_MODEL, MAC_MODEL]) {
    const fields = [['model', 'category'], ['model', 'setting'], ['map', 'theme']];
    metrics[model] = Object.fromEntries(fields.map(([kind, field]) => [field, ownerAccuracy(kind, field, labels, currentResults(kind, model, pictures), pictures)]));
    for (const kind of ['model', 'map']) {
      const file = journalName(kind, model);
      history[file] = resultStatuses(read(file), pictures, model, kind).map(({ row, ...status }) => status);
    }
  }
  atomicWrite(path.join(L, 'LOOKS-RESULT-STATUS.json'), JSON.stringify(history, null, 2));
  const fmt = (v) => v === null ? 'unmeasured' : (100 * v).toFixed(1) + '%';
  const sections = Object.entries(metrics).flatMap(([model, fields]) => [
    '## ' + model,
    ...Object.entries(fields).flatMap(([field, m]) => [
      '### ' + field,
      `Accuracy ${fmt(m.accuracy)} (${m.correct}/${m.labelled}). Coverage ${fmt(m.coverage)} (${m.covered}/${m.labelled}). Macro-F1 ${fmt(m.macroF1)}. Labelled pictures excluded for render quality or availability ${m.excluded}.`,
      ...Object.entries(m.perClass).map(([c, v]) => `- ${c} — precision ${fmt(v.precision)}, recall ${fmt(v.recall)}, F1 ${fmt(v.f1)}`),
      ...Object.entries(m.confusion).map(([c, v]) => `- Owner ${c} → ${Object.entries(v).map(([p, n]) => p + ' (' + n + ')').join(', ')}`),
    ]),
  ]);
  atomicWrite(path.join(L, 'LOOKS-REPORT.md'), ['# Owner picture accuracy',
    fs.existsSync(labelFile) ? 'Fixed sample. Any owner-accepted theme is correct. Per-class metrics treat each acceptable theme as a positive.' : 'Owner labels pending. Accuracy is unmeasured.',
    'This seven-item sample was selected around the picture review. Results describe this sample. Each terrain family contributes one map.',
    'Original journals are retained. LOOKS-RESULT-STATUS.json marks every journal row by zero-based index.',
    ...sections, '## Current render exclusions',
    ...pictures.filter((p) => p.exclusion).map((p) => `- ${p.kind} ${p.name} — ${p.exclusion}${p.materialIssues?.length ? ' — ' + p.materialIssues.map((i) => i.texture + ' (' + i.meshes.join(', ') + '): ' + i.reason).join('; ') : ''}`),
    '## Superseded heuristic comparisons',
    'The Sol review recorded 30/51 agreement with measured placement and 8/30 agreement with texture-derived themes. These are historical agreement figures.',
  ].join('\n\n') + '\n');
  console.log(JSON.stringify({ metrics, history: Object.fromEntries(Object.entries(history).map(([f, rows]) => [f, rows.filter((r) => r.status === 'superseded').length])) }));
}

async function main() {
  const args = process.argv.slice(2), mode = args[0], num = (k, d) => (args.includes(k) ? +args[args.indexOf(k) + 1] : d);
  try { os.setPriority(os.constants.priority.PRIORITY_BELOW_NORMAL); } catch {}
  fs.mkdirSync(PICS, { recursive: true });
  const journal = { models: 'model-looks.jsonl', maps: 'map-looks.jsonl', '--bridge': 'model-uses-bridge.jsonl' }[mode];
  const release = journal ? await acquireLock(path.join(L, journal)) : () => {};
  if (!release) throw Error('picture output already has a writer');
  try {
    if (mode === 'models' || mode === 'maps') {
      const s = sources(), key = mode === 'models' ? 'model' : 'map', out = journalName(key);
      const counts = {};
      for (const r of read('dataset-props-measured.jsonl')) counts[r.model] = (counts[r.model] || 0) + 1;
      const todo = args.includes('--sample') ? SAMPLE[key]
        : key === 'model' ? Object.keys(counts).sort((a, b) => counts[b] - counts[a]) : [...s.maps.keys()].sort();
      const saved = new Set(read(out).filter((r) => r.verification === 'unverified').map((r) => r.result_key));
      let completed = 0, attempted = 0, failed = 0;
      const exclusions = {};
      for (const name of todo) {
        if (completed >= num('--limit', 1e9) || stopped()) break;
        if (!await waitWhileGame({ stopped })) break;
        attempted++;
        try {
          const picture = preparePicture(s, key, name);
          if (picture.exclusion) {
            exclusions[name] = { count: 1, reason: picture.exclusion, materialIssues: picture.materialIssues };
            continue;
          }
          if (saved.has(resultKey(picture, MODEL))) { attempted--; continue; }
          const description = recognition(key);
          let answer = validateAnswer(key, await ask(readPicture(picture), description.prompt, description.format));
          if (key === 'model' && answer.category === 'unknown') {
            const alternate = preparePicture(s, key, name, true);
            if (pictureEligible(alternate) && alternate.source_hash === picture.source_hash) {
              const verdict = validateAnswer(key, await ask([readPicture(picture), readPicture(alternate)], description.prompt + ALTERNATE_PROMPT, description.format));
              answer = { ...verdict, initial_category: answer.category, alternate_image_hash: alternate.image_hash, initial_category_issue: answer.category_issue };
            }
          }
          add(out, resultRow(picture, MODEL, answer)); completed++;
        } catch (e) { failed++; console.log('fail', name, e.message.slice(0, 150)); }
      }
      console.log('WORK ' + JSON.stringify({ attempted, completed, failed, exclusions }));
      console.log(`looked at ${completed}, failed ${failed}, excluded ${Object.keys(exclusions).length}, total ${read(out).length}`);
    } else if (mode === '--bridge') {
      const done = new Set(read('model-uses-bridge.jsonl').map((r) => r.recognition_key)), todo = currentResults('model', MODEL).filter((r) => r.category !== 'unknown' && !done.has(r.result_key));
      let norms = {}; try { norms = JSON.parse(fs.readFileSync(path.join(L, 'model-norms.json'), 'utf8')); } catch {}
      const services = reviewServices({ root: ROOT, prefix: 'modeluse', stopped,
        examples: 'Flag explicit factual contradictions about the model. Allow new placement and theme suggestions.' });
      let attempted = 0, completed = 0;
      const instructions = 'Objects from a 2002 war game map editor. For each line, how would a map maker use it? Reply ONLY with a JSON array of {"model","themes":[from ' + THEMES.join('/') + '],"group":"kit it belongs to, max 4 words","with":["up to 3 things to place beside it"],"note":"max 12 words, what would make it look wrong"}.\n';
      for (let b = 0; b < num('--batches', 3) && b * 20 < todo.length && !stopped(); b++) {
        if (!await waitWhileGame({ stopped })) break;
        const set = todo.slice(b * 20, b * 20 + 20);
        const facts = new Map(set.map((r) => { const s = norms[r.model]?.size; return [r.model, `${r.model}: looks like ${r.looksLike} (${r.category})${s ? `, ${s.w} x ${s.l} x ${s.h} m` : ''}`]; }));
        attempted += set.length;
        try {
          await reviewBatch({
            ...services, facts, instructions, key: 'model',
            parse: (text, ids) => checkedBatch(set.filter(r => ids.has(r.model)), parseArray(text), 'model',
              x => Array.isArray(x.themes) && Array.isArray(x.with) && typeof x.group === 'string' && typeof x.note === 'string'),
            save(answer, meta) {
              add('model-uses-bridge.jsonl', { ...answer, ...meta, recognition_key: set.find(r => r.model === answer.model).result_key });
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
      console.log('models with uses', read('model-uses-bridge.jsonl').length);
    } else if (mode === 'review') {
      await writeReview();
    } else if (mode === 'report') {
      writeReport();
    } else console.log('usage: node look.mjs models|maps|--bridge|review|report');
  } finally { release(); }
}
if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) await main();
