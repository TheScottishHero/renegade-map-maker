// Cross-check what learn-maps.mjs produced.
//  positions: measured props of our own map against the design file that built it (ground truth).
//  statements: a SECOND local model judges each AI sentence against the same measurements.
//  compare: rule-based comparisons computed by script (cannot disagree with the numbers).
// Run: node verify-lessons.mjs positions | statements [limit] | compare
import fs from 'node:fs'; import path from 'node:path'; import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';
import { measuredClaims } from './lesson-claims.mjs';
import { atomicWrite, guardedFetch, isStopped, waitWhileGame } from './pipeline-io.mjs';
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..'), L = path.join(ROOT, 'updateforclaude/research/map-lessons');
const OURS = 'ours_mb-labfps', OLLAMA = 'http://localhost:11434/api/generate', JUDGE = 'gpt-oss:20b';
const read = (f) => JSON.parse(fs.readFileSync(f, 'utf8'));
const require = createRequire(import.meta.url);
const maps = () => fs.readdirSync(L).filter((f) => f.endsWith('.json') && f !== 'ACCURACY.json').map((f) => read(path.join(L, f))).filter((d) => d.facts); // other json files (themes) live here too
const stopped = () => isStopped(path.dirname(fileURLToPath(import.meta.url)));
const mode = process.argv[2];
export function completeVerdicts(claims, verdicts) {
  const valid = new Set(['supported', 'contradicted', 'not shown by the numbers']);
  return claims.map((claim, i) => ({ claim, verdict: valid.has(verdicts?.[i]) ? verdicts[i] : 'not shown by the numbers', valid: valid.has(verdicts?.[i]) }));
}

if (mode === 'positions') {
  const design = read(path.join(ROOT, 'tools/renegade-builder/designs/mb-labfps.design.json')).models;
  const rows = fs.readFileSync(path.join(L, 'rows', OURS + '.props.jsonl'), 'utf8').trim().split('\n').map((l) => JSON.parse(l));
  const wanted = design.filter((d) => /^(dsp|vdx|o_|pine|tree|rock)/i.test(d.model || '')), used = new Set(), missing = {};
  let found = 0, yawOk = 0;
  for (const d of wanted) {
    const i = rows.findIndex((r, j) => !used.has(j) && r.model === d.model.toLowerCase() && Math.hypot(r.x - d.at[0], r.y - d.at[1]) < 0.75);
    if (i < 0) { missing[d.model] = (missing[d.model] || 0) + 1; continue; }
    used.add(i); found++; if (Math.abs(((rows[i].yaw - (d.deg || 0)) % 360 + 540) % 360 - 180) <= 3) yawOk++;
  }
  console.log(JSON.stringify({ designProps: wanted.length, measuredProps: rows.length, positionMatchPct: +(100 * found / wanted.length).toFixed(1), turnMatchPct: +(100 * yawOk / Math.max(found, 1)).toFixed(1), missing, extraMeasured: rows.length - used.size }, null, 1));
}

if (mode === 'statements') {
  const all = maps(), ours = all.find((d) => d.facts.map === OURS).facts, limit = +process.argv[3] || 999;
  const strip = ({ buildings, ...f }) => f;
  const tally = { supported: 0, contradicted: 0, 'not shown by the numbers': 0 }, wrong = [], judgeFailures = [];
  let n = 0;
  const selected = all.filter(d => d.facts.map !== OURS && (d.input?.lessonVersion === 2 || d.lessons)).slice(0, limit);
  const suggestions = selected.reduce((sum, d) => sum + (d.lessons?.reduce((n, lesson) => n + (lesson.claims?.length || 0), 0) ?? 0), 0);
  for (const d of selected) {
    const claims = (d.lessons?.flatMap(lesson => lesson.claims || []) || measuredClaims(d.facts, ours)).map(claim => claim.text);
    if (!claims.length) continue;
    if (!await waitWhileGame({ stopped })) { process.exitCode = 1; break; }
    const schema = { type: 'object', required: ['verdicts'], properties: { verdicts: { type: 'array', items: { type: 'string', enum: Object.keys(tally) } } } };
    const prompt = 'Check each numbered sentence ONLY against the measurements. "supported": the numbers show it. "contradicted": the numbers show the opposite. "not shown by the numbers": anything else. One verdict per sentence, in order. The sentences are generated deterministically from these two maps; do not treat a named field as an asserted direction unless its values and words agree.\n' + JSON.stringify({ thisMap: strip(d.facts), ourMap: strip(ours) }) + '\n' + claims.map((c, i) => `${i + 1}. ${c}`).join('\n');
    try {
      const res = await guardedFetch(OLLAMA, { method: 'POST', signal: AbortSignal.timeout(300000), headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ model: JUDGE, stream: false, format: schema, think: 'low', keep_alive: '2m', options: { temperature: 0, num_predict: 2500, num_ctx: 8192 }, prompt }) }, stopped);
      if (!res.ok) throw Error('judge HTTP ' + res.status);
      const v = JSON.parse((await res.json()).response).verdicts, completed = completeVerdicts(claims, v);
      if (!Array.isArray(v) || v.length !== claims.length || completed.some(x => !x.valid)) judgeFailures.push({ map: d.facts.map, expected: claims.length, received: Array.isArray(v) ? v.length : 0 });
      for (const x of completed) { tally[x.verdict]++; n++; if (x.verdict !== 'supported') wrong.push({ map: d.facts.map, verdict: x.verdict, text: x.claim }); }
    } catch (e) { judgeFailures.push({ map: d.facts.map, expected: claims.length, received: 0, error: e.message.slice(0, 100) }); for (const claim of claims) { tally['not shown by the numbers']++; n++; wrong.push({ map: d.facts.map, verdict: 'not shown by the numbers', text: claim }); } console.log('judge failed for', d.facts.map, e.message.slice(0, 100)); }
  }
  const out = { judge: JUDGE, writer: 'qwen3:14b (topic selection only)', scope: 'lessonVersion 2 maps only', mapsScored: selected.length, sentences: n, priorAIClaimsNowMeasured: suggestions, tally, judgeFailures, supportedPct: +(100 * tally.supported / Math.max(n, 1)).toFixed(1), note: 'same judge and supported / sentences calculation; old and new lesson formats are not mixed; judge is also an AI, not ground truth', wrong };
  const accuracy = path.join(L, 'ACCURACY.json');
  const legacy = path.join(L, 'ACCURACY-legacy.json');
  if (stopped()) process.exit(1);
  if (fs.existsSync(accuracy) && !fs.existsSync(legacy)) atomicWrite(legacy, fs.readFileSync(accuracy));
  if (fs.existsSync(accuracy) && !fs.existsSync(legacy) && !Object.hasOwn(read(accuracy), 'suggestionsUnscored')) atomicWrite(legacy, fs.readFileSync(accuracy));
  atomicWrite(path.join(L, 'ACCURACY.json'), JSON.stringify(out, null, 1));
  console.log(JSON.stringify({ ...out, wrong: wrong.slice(0, 6) }, null, 1));
}

if (mode === 'compare') {
  const all = maps(), ours = all.find((d) => d.facts.map === OURS).facts;
  const TEXT = { againstPct: ['beside slopes, walls or edges', '%', 15], medianMetresToBase: ['from the nearest base building', ' m', 20], medianGroup: ['props per group', '', 2], turnedPct: ['turned off square', '%', 20] };
  const findings = {};
  for (const d of all) {
    if (d.facts.map === OURS) continue;
    for (const [kind, k] of Object.entries(d.facts.kinds)) {
      const o = ours.kinds[kind]; if (!o || k.count < 5 || o.count < 5) continue; // fewer than 5 is not a pattern
      for (const [m, [label, unit, step]] of Object.entries(TEXT)) {
        if (k[m] === null || o[m] === null || Math.abs(k[m] - o[m]) < step) continue;
        const key = `${kind}: ${label} is ${k[m] > o[m] ? 'higher' : 'lower'} than ours`;
        (findings[key] ??= []).push(`${d.facts.map} ${k[m]}${unit} (ours ${o[m]}${unit})`);
      }
    }
  }
  const rows = Object.entries(findings).sort((a, b) => b[1].length - a[1].length);
  atomicWrite(path.join(L, 'CHECKED-FINDINGS.md'), `# Checked differences from our trial map\n\nComputed by script from ${all.length - 1} maps. Only kinds with 5 or more props on both. Measured from files; not played.\n\n${rows.map(([k, v]) => `## ${k} (${v.length} maps)\n${v.slice(0, 6).map((x) => '- ' + x).join('\n')}`).join('\n\n')}\n`);
  console.log(rows.slice(0, 10).map(([k, v]) => `${v.length} maps | ${k}`).join('\n'));
}

if (mode === 'buildings') {
  const buildings = fs.readFileSync(path.join(L, 'rows', OURS + '.buildings.jsonl'), 'utf8').trim().split('\n').filter(Boolean).map(JSON.parse);
  const footprints = JSON.parse((await import('node:child_process')).spawnSync(process.execPath, [path.join(ROOT, 'tools/renegade-builder/design-check.mjs'), path.join(ROOT, 'tools/renegade-builder/designs/mb-labfps.design.json'), '--footprints'], { encoding: 'utf8' }).stdout);
  const aliases = { gdi_refinery: 'mgref', gdi_power_plant: 'mgpwr', gdi_barracks: 'mgbar', gdi_war_factory: 'mgwep', gdi_advanced_guard_tower: 'mgagd', nod_refinery: 'mnref', nod_power_plant: 'mnpwr', hand_of_nod: 'mnhnd', nod_airstrip: 'mnatr', nod_obelisk: 'mnobl' };
  const expected = new Map(footprints.map(b => [aliases[b.key.toLowerCase()], b]));
  let matched = 0, missing = 0, displaced = 0;
  for (const [model, box] of expected) {
    const row = buildings.find(b => b.building === model);
    if (!row) { missing++; continue; }
    if (row.x < box.min[0] - 1 || row.x > box.max[0] + 1 || row.y < box.min[1] - 1 || row.y > box.max[1] + 1) displaced++; else matched++;
  }
  console.log(JSON.stringify({ expected: expected.size, measured: buildings.length, matched, missing, displaced, pass: missing === 0 && displaced === 0 && buildings.length === expected.size }, null, 1));
}

if (mode === 'catalog') {
  const catalog = require(path.join(ROOT, 'tools/game-data/catalog/model-catalog.json'));
  const names = new Set(catalog.map(row => String(row.name || row.model || row.Model || '').toLowerCase()).filter(Boolean));
  const stockModels = new Set(fs.readdirSync(path.join(ROOT, 'tools/game-data/Archive/always')).filter(f => /\.w3d$/i.test(f)).map(f => f.slice(0, -4).toLowerCase()));
  const checked = maps().filter(d => !d.facts.map.startsWith('ours')).map(d => ({ map: d.facts.map, listed: (d.facts.stockModels || []).map(([model]) => model), missing: (d.facts.stockModels || []).map(([model]) => model).filter(model => !stockModels.has(model)) }));
  const sample = checked.find(row => row.map === 'volcano') || checked[0];
  const listedMatchesCatalog = sample ? sample.listed.filter(model => names.has(model)).length : 0;
  const entries = require(path.join(ROOT, 'tools/game-data/catalog/model-catalog.json'));
  const catalogNames = new Set(entries.map(row => String(row.name || row.model || row.Model || '').toLowerCase()).filter(Boolean));
  console.log(JSON.stringify({ map: sample?.map || null, stockModels: sample?.listed.length || 0, missingFromStockArchive: sample?.missing || [], listedMatchesCatalog, catalogModels: catalogNames.size, pass: Boolean(sample && sample.missing.length === 0 && listedMatchesCatalog === sample.listed.length) }, null, 1));
}
