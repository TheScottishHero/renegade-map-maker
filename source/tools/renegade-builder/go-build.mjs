import fs from 'node:fs';
import path from 'node:path';
import { createHash, randomUUID } from 'node:crypto';
import { spawnSync } from 'node:child_process';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { publishMap } from './publish-map.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const CONFIG = path.join(ROOT, 'tools/renegade-builder/go-build.config.json');
const sha = value => createHash('sha256').update(value).digest('hex');
const slugOK = value => /^[a-z0-9][a-z0-9-]{0,39}$/.test(value);
export function loadConfig(root = ROOT) {
  const c = JSON.parse(fs.readFileSync(path.join(root, 'tools/renegade-builder/go-build.config.json'), 'utf8'));
  const rules = fs.readFileSync(path.join(root, c.ruleFile), 'utf8').replace(/\r\n/g, '\n');
  if (c.workflowVersion !== 1 || c.installName !== 'C&C_Peniswar.mix' ||
      JSON.stringify(c.steps) !== JSON.stringify(['recipe','make','check','redo','build','tests','results']) || sha(rules) !== c.ruleSha256)
    throw Object.assign(new Error('workflow config or locked map rules changed'), { code: 'LOCK_MISMATCH', stage: 'config' });
  return c;
}
function fail(code, stage, message, extra = {}) { return { ok: false, code, stage, message, ...extra }; }
function command(script, args, cwd, accept) {
  // .ps1 scripts run under PowerShell; everything else under node.
  const [exe, exeArgs] = script.endsWith('.ps1')
    ? ['powershell', ['-NoProfile', '-ExecutionPolicy', 'Bypass', '-File', script, ...args]]
    : [process.execPath, [script, ...args]];
  const r = spawnSync(exe, exeArgs, { cwd, encoding: 'utf8', windowsHide: true, timeout: 1800000, maxBuffer: 64 * 1024 * 1024 });
  const output = String(r.stdout || '') + String(r.stderr || '');
  if (r.error || r.status !== 0 || (accept && !accept(output))) throw Object.assign(new Error(output.slice(-1800) || r.error?.message || `exit ${r.status}`), { code: 'COMMAND_FAILED', output, exit: r.status });
  return { exit: r.status, output: output.slice(-5000) };
}
export const PAD_SILO_GATES = Object.freeze(['controller-wiring', 'collision-footprint', 'footprint-flatness', 'overlap-clearance', 'vehicle-approach']);
export function parseArgs(args = []) {
  let prompt, name, stage = 'prod';
  for (let i = 0; i < args.length; i++) {
    if (args[i] === '--prompt') prompt = args[++i];
    else if (args[i] === '--name') name = args[++i];
    else if (args[i] === '--stage') { stage = args[++i]; if (!['prod','dev'].includes(stage)) throw new Error('--stage must be prod or dev'); }
    else throw new Error('Use --prompt text [--name lowercase-slug] [--stage dev]');
  }
  return { prompt, name, stage };
}
export function skippedPadSiloGates(stage = 'prod') { return stage === 'dev' ? [...PAD_SILO_GATES] : []; }
export async function goBuild({ prompt, name, stage = 'prod', root = ROOT, run = command, now = Date.now } = {}) {
  const started = now(); let phase = 'input', attempts = [], design;
  try {
    if (typeof prompt !== 'string' || !prompt.trim() || prompt.length > 3000) throw Object.assign(new Error('prompt must contain 1 to 3000 characters'), { code: 'INVALID_PROMPT' });
    const normalized = prompt.toLowerCase();
    if (!['prod','dev'].includes(stage)) throw Object.assign(new Error('stage must be prod or dev'), { code: 'INVALID_STAGE' });
    const config = loadConfig(root), builder = path.join(root, config.paths.builder);
    const runName = name ?? `go-${new Date(started).toISOString().replace(/[-:.TZ]/g, '').slice(0, 14)}-${randomUUID().slice(0, 6)}`;
    if (!slugOK(runName)) throw Object.assign(new Error('name must be a unique lowercase slug'), { code: 'INVALID_NAME' });
    const recipes = path.join(builder, 'recipes'), designs = path.join(builder, 'designs'), outputs = path.resolve(root, config.paths.output);
    const buildOutputRoot = stage === 'dev' ? path.join(root, 'tools/map-system/dev/out') : outputs;
    const recipeReport = path.join(recipes, `${runName}-prompt.report.md`);
    const recipe = path.join(recipes, `${runName}-prompt-${sha(prompt).slice(0, 8)}.json`);
    const report = path.join(recipes, `${runName}.report.md`), resultDir = path.join(root, config.paths.results);
    const resultPath = path.join(resultDir, `${runName}.json`);
    if (!/snow|snowy|frost|winter/.test(normalized)) throw Object.assign(new Error('current locked recipe supports snow theme only'), { code: 'RECIPE_UNSUPPORTED' });
    const priorPrompt = fs.existsSync(recipe) ? JSON.parse(fs.readFileSync(recipe, 'utf8')) : null;
    if (priorPrompt && (priorPrompt.promptHash !== sha(prompt) || priorPrompt.runName !== runName))
      throw Object.assign(new Error(`recipe input exists with different content; choose another name: ${recipe}`), { code: 'OUTPUT_EXISTS' });
    if (fs.existsSync(recipeReport) || fs.existsSync(path.join(buildOutputRoot, runName)))
      throw Object.assign(new Error(`output exists; choose another name: ${recipeReport}`), { code: 'OUTPUT_EXISTS' });
    if (fs.existsSync(resultPath)) {
      const oldResult = JSON.parse(fs.readFileSync(resultPath, 'utf8'));
      if (oldResult.code !== 'OUTPUT_EXISTS' && oldResult.code !== 'CANDIDATES_FAILED' && oldResult.code !== 'CHECK_FAILED')
        throw Object.assign(new Error(`result exists; choose another name: ${resultPath}`), { code: 'OUTPUT_EXISTS' });
    }
    phase = 'recipe';
    fs.mkdirSync(recipes, { recursive: true }); fs.mkdirSync(designs, { recursive: true }); fs.mkdirSync(resultDir, { recursive: true });
    const recipeData = { name: runName, theme: 'snow', symmetry: 'mirrored', hills: 2, tunnels: 'few', trees: 'normal', seed: Number.parseInt(sha(prompt + runName).slice(0, 7), 16), options: { backDoor: false, extraTowers: false, ...( /(?:no\s+base\s+defences?|base\s+no\s+defences?)/.test(normalized) ? { baseDefences: 'none' } : {} ) } };
    const promptRecipe = { ...recipeData, promptHash: sha(prompt), runName };
    fs.writeFileSync(recipe, JSON.stringify(promptRecipe, null, 2) + '\n', { flag: priorPrompt ? 'w' : 'wx' });
    for (let i = 0; i < 3; i++) {
      phase = i ? 'redo' : 'make';
      const current = { ...recipeData, name: `${runName}${i ? `-redo${i}` : ''}`, seed: recipeData.seed + i * 31 };
      const rp = path.join(recipes, `${current.name}.json`);
      fs.writeFileSync(rp, JSON.stringify(current, null, 2) + '\n', { flag: 'wx' });
      try {
        const maker = await run(path.join(builder, 'map-maker.mjs'), ['make', rp, '--seeds', '3'], builder);
        if (!fs.existsSync(path.join(recipes, `${current.name}.report.md`))) {
          const details = String(maker?.output ?? '');
          if (/All seeds failed|Commonest failure/.test(details)) throw Object.assign(new Error(details.slice(-1200)), { code: 'CANDIDATES_FAILED' });
        }
        design = path.join(designs, `mb-${current.name}-1.design.json`);
        phase = 'check';
        await run(path.join(builder, 'check-map-rules.mjs'), [path.basename(design, '.design.json')], builder, s => /RULES OK/.test(s));
        await run(path.join(builder, 'design-check.mjs'), [design], builder, s => /=> 0 errors/.test(s));
        attempts.push({ attempt: i + 1, design, result: 'PASS' });
        // The build route is ollama-package/work/build-maps.ps1 (BUILD-FLOW step 4). It writes only to
        // the selected stage output root and runs the package, audit, surface, chunk, script, spawn,
        // tunnel and metrics checks itself. It never installs into the game folder.
        phase = 'build';
        const buildName = path.basename(design, '.design.json');
        const ps = path.join(root, 'ollama-package', 'work', 'build-maps.ps1');
        const stageArgs = stage === 'dev' ? ['-OutputRoot', '../map-system/dev/out'] : [];
        const built = await run(ps, ['-Version', 'v1', '-Names', buildName, '-Offline', ...stageArgs], builder);
        const mix = path.join(buildOutputRoot, `${buildName}-v1`, 'C&C_Peniswar.mix');
        if (!fs.existsSync(mix)) throw Object.assign(new Error('build produced no C&C_Peniswar.mix; see build-log.txt in the build folder\n' + String(built?.output ?? '').slice(-1200)), { code: 'BUILD_OUTPUT_MISSING' });
        const gatesSkipped = skippedPadSiloGates(stage);
        if (stage === 'dev') fs.writeFileSync(path.join(path.dirname(mix), 'dev-stage.json'), JSON.stringify({ stage, build: runName, gateStatus: 'gates-skipped-dev', skippedGates: gatesSkipped }, null, 2) + '\n', { flag: 'wx' });
        const published = stage === 'dev' ? null : publishMap({ outputRoot: outputs, name: runName, buildDir: path.dirname(mix), designFile: design, now: new Date(now()) });
        attempts.push({ attempt: i + 1, design, result: 'BUILT', mix });
        return { ok: true, code: 'BUILT', stage: 'build', buildStage: stage, gateStatus: stage === 'dev' ? 'gates-skipped-dev' : 'enforced', skippedGates: gatesSkipped, message: 'Offline build and checks finished. Gameplay remains unverified; the game was not launched.', mix, design, published, attempts, elapsedMs: now() - started };
      } catch (e) {
        if (phase === 'build') { e.attempts = attempts; e.stage = 'build'; if (!e.code) e.code = 'BUILD_FAILED'; throw e; }  // a build failure is not a candidate failure: stop and log it
        attempts.push({ attempt: i + 1, design, result: 'FAIL', error: e.message });
      }
    }
    throw Object.assign(new Error('three candidates failed locked checks; see attempt errors'), { code: 'CHECK_FAILED', attempts });
  } catch (e) {
    const r = fail(e.code || 'PIPELINE_FAILED', e.stage || phase, e.message, { attempts: e.attempts || attempts, design, elapsedMs: now() - started });
    try { const c = loadConfig(root), dir = path.join(root, c.paths.results); fs.mkdirSync(dir, { recursive: true }); saveResult(dir, name && slugOK(name) ? name : ("invalid-" + Date.now()), r); } catch {}
    return r;
  }
}
function saveResult(dir, name, result) {
  fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(path.join(dir, `${name}.json`), JSON.stringify(result, null, 2) + '\n', { flag: 'wx' });
  fs.writeFileSync(path.join(dir, `${name}.md`), `# ${name}\n\n${result.ok ? 'Offline build and tests passed.' : `${result.code}: ${result.message}`}\n\nGameplay remains unverified; the game was not launched.\n` , { flag: 'wx' });
  fs.appendFileSync(path.join(dir, 'learning.jsonl'), JSON.stringify({ at: new Date().toISOString(), run: name, ok: result.ok, code: result.code, stage: result.stage, errors: (result.attempts || []).filter(x => x.result === 'FAIL').map(x => x.error) }) + '\n');
}
export async function main(args = process.argv.slice(2)) {
  let parsed;
  try { parsed = parseArgs(args); } catch (e) { console.log(JSON.stringify(fail('USAGE', 'input', e.message))); return 2; }
  const result = await goBuild(parsed); console.log(JSON.stringify(result)); return result.ok ? 0 : 1;
}
if (process.argv[1] && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href) main().then(code => { process.exitCode = code; });
