import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { goBuild, loadConfig, parseArgs, skippedPadSiloGates, PAD_SILO_GATES } from './go-build.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
test('the newcomer command locks rules, order, install name and user-neutral paths', () => {
  const c = loadConfig(root);
  assert.equal(c.installName, 'C&C_Peniswar.mix');
  assert.deepEqual(c.steps, ['recipe','make','check','redo','build','tests','results']);
  assert.ok(!JSON.stringify(c.paths).match(/[A-Z]:\\Users\\/i));
});
test('stage flag parsing defaults to production and accepts only explicit dev', () => {
  assert.deepEqual(parseArgs(['--prompt','snow']), { prompt:'snow', name:undefined, stage:'prod' });
  assert.deepEqual(parseArgs(['--prompt','snow','--name','trial','--stage','dev']), { prompt:'snow', name:'trial', stage:'dev' });
  assert.throws(() => parseArgs(['--prompt','snow','--stage','test']), /must be prod or dev/);
});
test('only dev skips the five repair pad and silo gates', () => {
  assert.deepEqual(PAD_SILO_GATES, ['controller-wiring','collision-footprint','footprint-flatness','overlap-clearance','vehicle-approach']);
  assert.deepEqual(skippedPadSiloGates(), []);
  assert.deepEqual(skippedPadSiloGates('prod'), []);
  assert.deepEqual(skippedPadSiloGates('dev'), PAD_SILO_GATES);
});
test('invalid prompt returns stable machine-readable error without creating files', async () => {
  const result = await goBuild({ prompt: '', name: 'bad', root });
  assert.equal(result.code, 'INVALID_PROMPT'); assert.equal(result.stage, 'input'); assert.equal(result.ok, false);
});
test('unsupported prompt fails before recipe or build output', async t => {
  const fixture = fs.mkdtempSync(path.join(os.tmpdir(), 'go-build-')); t.after(() => fs.rmSync(fixture, { recursive: true, force: true }));
  fs.mkdirSync(path.join(fixture, 'tools/renegade-builder'), { recursive: true });
  fs.copyFileSync(path.join(root, 'tools/renegade-builder/go-build.config.json'), path.join(fixture, 'tools/renegade-builder/go-build.config.json'));
  fs.mkdirSync(path.join(fixture, 'bible/core'), { recursive: true }); fs.copyFileSync(path.join(root, 'bible/core/MAP-DESIGN-RULES.md'), path.join(fixture, 'bible/core/MAP-DESIGN-RULES.md'));
  const result = await goBuild({ prompt: 'a desert map', name: 'unsupported', root: fixture });
  assert.equal(result.code, 'RECIPE_UNSUPPORTED');
  assert.ok(!fs.existsSync(path.join(fixture, 'tools/renegade-builder/recipes')));
});
test('supported prompt reaches the single offline build-maps route', async t => {
  const fixture = fs.mkdtempSync(path.join(os.tmpdir(), 'go-route-')); t.after(() => fs.rmSync(fixture, { recursive: true, force: true }));
  fs.mkdirSync(path.join(fixture, 'tools/renegade-builder'), { recursive: true }); fs.mkdirSync(path.join(fixture, 'bible/core'), { recursive: true });
  fs.copyFileSync(path.join(root, 'tools/renegade-builder/go-build.config.json'), path.join(fixture, 'tools/renegade-builder/go-build.config.json'));
  fs.copyFileSync(path.join(root, 'bible/core/MAP-DESIGN-RULES.md'), path.join(fixture, 'bible/core/MAP-DESIGN-RULES.md'));
  const calls = [];
  const name = `dry-${Date.now()}`;
  const result = await goBuild({ prompt: 'A snowy mirrored pass', name, root: fixture, run: async (...args) => {
    calls.push(args);
    if (String(args[0]).endsWith('build-maps.ps1')) {
      assert.ok(args[1].includes('-Offline'));
      const out = path.join(fixture, 'tools/map-system/out', `mb-${name}-1-v1`);
      fs.mkdirSync(out, { recursive: true }); fs.writeFileSync(path.join(out, 'C&C_Peniswar.mix'), 'fixture'); fs.writeFileSync(path.join(out, 'build-log.txt'), 'fixture build');
      const design = path.join(fixture, 'tools/renegade-builder/designs', `mb-${name}-1.design.json`);
      fs.mkdirSync(path.dirname(design), { recursive: true }); fs.writeFileSync(design, '{}');
    }
    return { output: 'PASS' };
  } });
  assert.equal(result.code, 'BUILT');
  assert.equal(result.stage, 'build');
  assert.equal(result.buildStage, 'prod');
  assert.equal(path.resolve(result.published.latest), path.join(fixture, 'tools/map-system/out/maps/latest'));
  assert.equal(calls.length, 4);
  assert.ok(String(calls[3][0]).endsWith('build-maps.ps1'));
  assert.equal(result.attempts[0].result, 'PASS');
});
test('dev stage routes to dev/out, skips only pad and silo gates, and does not publish', async t => {
  const fixture = fs.mkdtempSync(path.join(os.tmpdir(), 'go-dev-route-')); t.after(() => fs.rmSync(fixture, { recursive: true, force: true }));
  fs.mkdirSync(path.join(fixture, 'tools/renegade-builder'), { recursive: true }); fs.mkdirSync(path.join(fixture, 'bible/core'), { recursive: true });
  fs.copyFileSync(path.join(root, 'tools/renegade-builder/go-build.config.json'), path.join(fixture, 'tools/renegade-builder/go-build.config.json'));
  fs.copyFileSync(path.join(root, 'bible/core/MAP-DESIGN-RULES.md'), path.join(fixture, 'bible/core/MAP-DESIGN-RULES.md'));
  const name = `dev-${Date.now()}`;
  const result = await goBuild({ prompt:'snow dev trial', name, stage:'dev', root:fixture, run:async (script,args=[]) => {
    if (String(script).endsWith('build-maps.ps1')) {
      assert.ok(args.includes('-Offline')); assert.deepEqual(args.slice(-2), ['-OutputRoot','../map-system/dev/out']);
      const out=path.join(fixture,'tools/map-system/dev/out',`mb-${name}-1-v1`); fs.mkdirSync(out,{recursive:true});
      fs.writeFileSync(path.join(out,'C&C_Peniswar.mix'),'fixture'); fs.writeFileSync(path.join(out,'build-log.txt'),'dev fixture');
    }
    return {output:'PASS'};
  }});
  assert.equal(result.code,'BUILT'); assert.equal(result.buildStage,'dev'); assert.equal(result.published,null);
  assert.equal(result.gateStatus,'gates-skipped-dev'); assert.equal(result.skippedGates.length,5);
  assert.ok(fs.existsSync(path.join(fixture,'tools/map-system/dev/out',`mb-${name}-1-v1/dev-stage.json`)));
  assert.ok(!fs.existsSync(path.join(fixture,'tools/map-system/out/maps/latest')));
});
test('retry uses a new recipe slug after a failed maker preserves its report', async t => {
  const fixture = fs.mkdtempSync(path.join(os.tmpdir(), 'go-retry-')); t.after(() => fs.rmSync(fixture, { recursive: true, force: true }));
  fs.mkdirSync(path.join(fixture, 'tools/renegade-builder'), { recursive: true }); fs.mkdirSync(path.join(fixture, 'bible/core'), { recursive: true });
  fs.copyFileSync(path.join(root, 'tools/renegade-builder/go-build.config.json'), path.join(fixture, 'tools/renegade-builder/go-build.config.json'));
  fs.copyFileSync(path.join(root, 'bible/core/MAP-DESIGN-RULES.md'), path.join(fixture, 'bible/core/MAP-DESIGN-RULES.md'));
  const calls = [];
  const result = await goBuild({ prompt: 'snow pass', name: 'retrycase', root: fixture, run: async (_script, args) => {
    calls.push(args[0]);
    if (calls.length === 1) throw Object.assign(new Error('all seeds failed'), { code: 'COMMAND_FAILED' });
    return { output: 'PASS' };
  } });
  assert.equal(result.code, 'BUILD_OUTPUT_MISSING');
  assert.ok(fs.existsSync(path.join(fixture, 'tools/renegade-builder/recipes/retrycase-redo1.json')));
});
test('locked rule edits are rejected before commands run', t => {
  const fixture = fs.mkdtempSync(path.join(os.tmpdir(), 'go-lock-')); t.after(() => fs.rmSync(fixture, { recursive: true, force: true }));
  fs.mkdirSync(path.join(fixture, 'tools/renegade-builder'), { recursive: true }); fs.mkdirSync(path.join(fixture, 'bible/core'), { recursive: true });
  fs.copyFileSync(path.join(root, 'tools/renegade-builder/go-build.config.json'), path.join(fixture, 'tools/renegade-builder/go-build.config.json'));
  fs.writeFileSync(path.join(fixture, 'bible/core/MAP-DESIGN-RULES.md'), 'changed');
  assert.throws(() => loadConfig(fixture), e => e.code === 'LOCK_MISMATCH');
});
test('the rules lock accepts checkout line endings and rejects an appended rule', t => {
  const fixture = fs.mkdtempSync(path.join(os.tmpdir(), 'go-lock-eol-'));
  t.after(() => fs.rmSync(fixture, { recursive: true, force: true }));
  const configPath = 'tools/renegade-builder/go-build.config.json';
  fs.mkdirSync(path.dirname(path.join(fixture, configPath)), { recursive: true });
  fs.copyFileSync(path.join(root, configPath), path.join(fixture, configPath));
  const { ruleFile, ruleSha256 } = loadConfig(root);
  const rules = fs.readFileSync(path.join(root, ruleFile), 'utf8').replace(/\r\n/g, '\n');
  const fixtureRules = path.join(fixture, ruleFile);
  fs.mkdirSync(path.dirname(fixtureRules), { recursive: true });
  for (const contents of [rules, rules.replace(/\n/g, '\r\n')]) {
    fs.writeFileSync(fixtureRules, contents);
    assert.equal(loadConfig(fixture).ruleSha256, ruleSha256);
  }
  fs.appendFileSync(fixtureRules, '\r\n## New trial rule\r\n');
  assert.throws(() => loadConfig(fixture), e => e.code === 'LOCK_MISMATCH');
});
test('a clean snow prompt reaches the same fail-closed build stop after passing design checks', async () => {
  const name = `dry-${Date.now()}`;
  const result = await goBuild({ prompt: 'snow pass', name, root,
    run: async script => ({ output: script.endsWith('map-maker.mjs') ? 'Report: recorded\n' : script.endsWith('check-map-rules.mjs') ? 'RULES OK' : '=> 0 errors' }) });
  assert.equal(result.code, 'BUILD_OUTPUT_MISSING');
  assert.equal(result.attempts[0].result, 'PASS');
});
