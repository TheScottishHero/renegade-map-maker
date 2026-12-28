// local-preset-ai.mjs (7 Dec 2026): the local AI builds with presets from a plain request. The model only CHOOSES (which presets, which side,
// or which buildings make a new preset); apply-preset.mjs and make-preset.mjs do all placing and checking, so results match any other caller.
// Usage: node local-preset-ai.mjs "<request>" [--model gpt-oss:20b] [--name new-design] [--base design] [--dry] [--build]
// OLLAMA_HOST_URL overrides the address (default: this PC's Ollama).
// Exit: 0 done, 1 the plan or the build was refused, 2 usage or no Ollama.
import fs from 'node:fs';
import { spawnSync } from 'node:child_process';
import { listPresets, buildDesign, skins } from './apply-preset.mjs';
import { buildingModels, planPreset, savePreset } from './make-preset.mjs';

// Guards against slips seen in testing (7 Dec): a plan that drops half the request, and a map name copied from the example or already used.
export function missingSide(request, plan) {
  return [['west', 'left'], ['east', 'right']].find(([side, alias]) => new RegExp(`\\b(${side}|${alias})\\b`, 'i').test(request) && !plan.place?.some((p) => p.side === side))?.[0] ?? null;
}
export function freshName(name) {
  const clean = /^[a-z0-9][a-z0-9-]{0,34}$/.test(name ?? '') && name !== 'short-lower-case-name' ? name : 'preset-map';
  let out = clean;
  for (let i = 2; fs.existsSync(new URL('designs/' + out + '.design.json', import.meta.url)); i++) out = clean + '-' + i;
  return out;
}

// the normal build flow, then every map check
export function buildAndCheck(design) {
  const run = (cmd, a) => spawnSync(cmd, a, { cwd: new URL('./', import.meta.url), encoding: 'utf8', timeout: 900000, maxBuffer: 1e8 });
  const b = run('powershell', ['-NoProfile', '-ExecutionPolicy', 'Bypass', '-File', '../../ollama-package/work/build-maps.ps1', '-Version', 'r1', '-Names', design, '-Offline']);
  const mix = '../map-system/out/' + design + '-r1/C&C_Peniswar.mix';
  const NL = String.fromCharCode(10);
  if (!fs.existsSync(new URL(mix, import.meta.url))) { console.log('BUILD FAILED' + NL + (b.stdout + b.stderr).split(NL).slice(-15).join(NL)); return 1; }
  const c = run(process.execPath, ['run-map-checks.mjs', design, mix, '--out', '../map-system/out/' + design + '-r1/map-checks.json']);
  console.log('BUILT ' + mix + NL + c.stdout.trim());
  return c.status ?? 1;
}

const HOST = process.env.OLLAMA_HOST_URL || 'http://localhost:11434';
const SCHEMA = { type: 'object', required: ['action'], properties: {
  action: { type: 'string', enum: ['build', 'create'] },
  name: { type: 'string' }, place: { type: 'array', items: { type: 'object', required: ['preset', 'side'], properties: { preset: { type: 'string' }, side: { type: 'string', enum: ['west', 'east'] } } } },
  id: { type: 'string' }, title: { type: 'string' }, models: { type: 'array', items: { type: 'string' } } } };

export const prompt = (request) => `You turn a map request into a plan. Reply with JSON only.
Saved presets (use these ids exactly):
${listPresets().map((p) => `- ${p.id}: ${p.title}`).join('\n')}
Building models for making a NEW preset (use these names exactly):
${buildingModels().map((m) => `- ${m.model}: ${m.what}`).join('\n')}
Wall looks for building models (optional, written model@look, e.g. cabin001@stone): ${Object.keys(skins()).join(', ')}
If the request is to put things on the map: {"action":"build","name":"short-lower-case-name","place":[{"preset":"<id>","side":"west|east"}]}
Keep the order the request mentions things in. Place only what is asked for.
If the request is to make or save a new group of buildings: {"action":"create","id":"short-lower-case-id","title":"short title","models":["<model>", ...]}
Request: ${request}`;

export async function askModel(model, request) {
  const post = (path, body) => fetch(HOST + path, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body), signal: AbortSignal.timeout(600000) });
  const info = await (await post('/api/show', { model })).json();
  const res = await post('/api/chat', { model, stream: false, format: SCHEMA, options: { temperature: 0 }, keep_alive: '2m', messages: [{ role: 'user', content: prompt(request) }], ...(info.capabilities?.includes('thinking') ? { think: false } : {}) });
  if (!res.ok) throw new Error('Ollama ' + res.status + ': ' + (await res.text()).slice(0, 200));
  return JSON.parse((await res.json()).message.content);
}

export function runPlan(plan, { base = 'mb-round-snow-single-1-1', name, dry = false, request = '' } = {}) {
  if (plan.action === 'create') {
    const preset = planPreset(plan.id, plan.title || plan.id, plan.models ?? []);
    if (!dry) savePreset(preset);
    return { saved: preset.id, buildings: preset.parts.map((p) => p.model), radius: preset.radius };
  }
  if (plan.action !== 'build' || !plan.place?.length) throw new Error('plan has nothing to build');
  const side = missingSide(request, plan);
  if (side) throw new Error('the plan places nothing on the ' + side + ' side although the request mentions it');
  const design = name ?? freshName(plan.name);
  if (dry) return { design, place: plan.place };
  return { design, placed: buildDesign(base, design, plan.place) };
}

if (process.argv[1] && /local-preset-ai\.mjs$/.test(process.argv[1])) {
  const args = process.argv.slice(2), opt = (k) => { const i = args.indexOf(k); return i < 0 ? undefined : args.splice(i, 2)[1]; };
  const model = opt('--model') ?? 'gpt-oss:20b', name = opt('--name'), base = opt('--base'), dry = args.includes('--dry'), build = args.includes('--build');
  const request = args.filter((a) => a !== '--dry' && a !== '--build').join(' ');
  if (!request) { console.log('USAGE: node local-preset-ai.mjs "<request>" [--model m] [--name new-design] [--base design] [--dry]'); process.exit(2); }
  let result, why = '';
  // a refused plan is asked for once more, with the reason (7 Dec: gpt-oss dropped the second item once)
  for (let attempt = 1; !result; attempt++) {
    let plan;
    const t0 = Date.now();
    try { plan = await askModel(model, request + why); } catch (e) { console.log('LOCAL AI FAILED: ' + e.message); process.exit(2); }
    console.log(`${model} plan (${Math.round((Date.now() - t0) / 1000)} s): ${JSON.stringify(plan)}`);
    try { result = runPlan(plan, { ...(base && { base }), name, dry, request }); console.log('RESULT: ' + JSON.stringify(result)); } catch (e) {
      console.log('REFUSED: ' + e.message);
      if (attempt >= 3) process.exit(1);
      why = '\nYour last plan was refused: ' + e.message + '. The "place" list must contain one entry for EVERY thing in the request.';
    }
  }
  if (build && !dry && result.design) process.exit(buildAndCheck(result.design));
}
