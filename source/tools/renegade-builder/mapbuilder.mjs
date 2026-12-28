// mapbuilder.mjs (2 Dec 2026): MapBuilder MASTER, kit 0.2.0-dev. Owned by Claude/Codex; the local AI runs it but never edits it.
// It only walks the stage list in \\the-server\YourDrive\MapBuilder\00-kit\stages.json and calls each stage's script
// (contract in stages/_lib.mjs). To add, drop or reorder a stage, edit stages.json; no code change needed.
// Usage: node mapbuilder.mjs <map> [--from-design <design>] [--only <stage>] [--from <stage>] [--no-build] [--list]
import { execFileSync } from 'node:child_process';
import { readFileSync, writeFileSync, existsSync, mkdirSync, copyFileSync, renameSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { signoff } from './batch-evidence.mjs';
import { buildFirst } from './stage-order.mjs';
if (process.argv[2] === 'signoff') {
  const target = process.argv[3];
  if (!target) { console.error('usage: node mapbuilder.mjs signoff <stage|check|all>'); process.exit(2); }
  let result;
  try { result = signoff(target); } catch (error) { result = { pass: false, reason: error.message }; }
  console.log(`${result.pass ? 'SIGNED OFF' : 'NOT SIGNED OFF'} ${target}: ${result.reason}`);
  process.exit(result.pass ? 0 : 1);
}
// RB = the folder this master sits in (PC copy or package engine/renegade-builder); MB = MapBuilder home (env MAPBUILDER_HOME)
const RB = fileURLToPath(new URL('./', import.meta.url)).replace(/\\/g, '/'), MB = (process.env.MAPBUILDER_HOME || '//the-server/YourDrive/MapBuilder').replace(/\\/g, '/').replace(/\/?$/, '/');
const offline = process.env.MAPBUILDER_OFFLINE === '1';
if (offline && (!process.env.MAPBUILDER_HOME || MB.startsWith('//'))) throw new Error('Offline MapBuilder requires a local MAPBUILDER_HOME');
const a = process.argv.slice(2), map = a[0], opt = (k) => { const i = a.indexOf(k); return i > 0 ? a[i + 1] : null; };
process.on('uncaughtException', error => {
  console.error(`MapBuilder ${map ?? '(no map)'} failed: ${error.message}`);
  process.exitCode = 2;
});
// --pipeline <name> runs 00-kit/<name>.json instead of stages.json (e.g. knowledge: learn > extract > tag > catalog)
const PIPE = opt('--pipeline') || 'stages'; if (!/^[a-z0-9-]+$/i.test(PIPE)) process.exit(2);
const LIST = JSON.parse(readFileSync(MB + `00-kit/${PIPE}.json`, 'utf8').replace(/^\uFEFF/, '')), KIT = LIST.kit;
LIST.order = buildFirst(LIST.order);   // stages that judge the built map always run after build
if (a.includes('--list')) { LIST.order.forEach((s, i) => console.log(`${i + 1}. ${s.name.padEnd(10)} ${s.script.padEnd(22)} ${s.owner || ''} ${s.what || ''}`)); process.exit(0); }
if (!/^[a-z0-9-]+$/i.test(map || '')) { console.log('usage: node mapbuilder.mjs <map> [--from-design d] [--only stage] [--from stage] [--no-build] [--list]'); process.exit(2); }
const J = MB + 'jobs/' + map + '/', DF = `${RB}designs/mb-${map}.design.json`; mkdirSync(J + 'stages', { recursive: true });
if (opt('--from-design')) {
  const source = opt('--from-design');
  if (!/^[a-z0-9-]+$/i.test(source)) throw new Error('Invalid source design name');
  if (existsSync(DF)) copyFileSync(DF, DF + '.bak-import-' + Date.now());
  copyFileSync(`${RB}designs/${source}.design.json`, DF);
}
if (!existsSync(DF)) { console.log(`no design ${DF}: pass --from-design <design>`); process.exit(2); }
const only = opt('--only'), from = opt('--from'), fwd = a.filter((x) => x === '--no-build'); let started = !from;
for (const selection of [only, from]) {
  if (selection && !LIST.order.some(stage => stage.name === selection && !stage.off)) throw new Error('Unknown stage: ' + selection);
}
for (const s of LIST.order) {
  if (s.off) continue; if (!started && s.name === from) started = true; if (!started || (only && s.name !== only)) continue;
  const t0 = Date.now(); let o = '', childError;
  const backup = /(?:^|[-/])fix(?:[-.]|$)/.test(s.script) ? DF + '.bak-stage-' + t0 : null;
  if (backup) copyFileSync(DF, backup);
  try {
    o = execFileSync(process.execPath, [RB + s.script, map, ...fwd], { cwd: RB, encoding: 'utf8', timeout: 1800000, maxBuffer: 128e6, windowsHide: true });
  } catch (error) {
    childError = error;
    o = String(error.stdout || '');
  }
  const line = o.split('\n').find(l => l.startsWith('STAGE_RESULT '));
  let r;
  try {
    r = JSON.parse(line.slice(13));
    if (!r || !Array.isArray(r.checks) || !r.checks.length ||
        r.checks.some(check => typeof check?.name !== 'string' || typeof check.pass !== 'boolean') ||
        (r.score !== undefined && (!Number.isFinite(r.score) || r.score < 0 || r.score > 100))) {
      throw new Error('invalid stage result');
    }
    // The tunnel stage returns 2 with a complete receipt when a geometry check fails.
    if (childError && !(s.script === 'stages/tunnels.mjs' && childError.status === 2 &&
        !childError.stderr?.trim() && r.checks.some(check => !check.pass))) throw childError;
  } catch {
    const name = childError?.code === 'ETIMEDOUT' ? 'stage timed out'
      : childError ? 'stage exited with an error' : 'stage script gave no STAGE_RESULT';
    const detail = String(childError?.stderr || childError?.message || o).trim().slice(-600);
    r = { checks: [{ name, pass: false, line: detail }], executionFailed: true };
  }
  if (r.skip) { console.log(`${s.name.padEnd(12)} skipped (last result kept)`); continue; }
  const score = r.score ?? Math.round(100 * r.checks.filter((c) => c.pass).length / Math.max(1, r.checks.length));
  const st = { stage: s.name, script: s.script, kit: KIT, map, score, pass: score >= (s.pass_score ?? 95) && r.checks.every((c) => c.pass), thin: !!r.thin, checks: r.checks, seconds: Math.round((Date.now() - t0) / 1000), at: new Date().toISOString() };
  st.executionFailed = !!r.executionFailed || r.checks.some(check => check.name === 'stage tool failed');
  const receipt = J + 'stages/' + s.name + '.json';
  const previous = backup && existsSync(receipt) ? JSON.parse(readFileSync(receipt, 'utf8')) : null;
  if (backup && (st.executionFailed || !st.pass || (previous && score < previous.score))) {
    copyFileSync(backup, DF + '.restore');
    renameSync(DF + '.restore', DF);
    st.pass = false;
    st.checks.push({ name: 'fix rolled back', pass: false });
  }
  writeFileSync(receipt, JSON.stringify(st, null, 2));
  console.log(`${s.name.padEnd(12)} ${String(score).padStart(3)}  ${st.pass ? 'PASS' : 'FAIL'}${st.thin ? ' (thin)' : ''}  ${r.checks.filter((c) => !c.pass).map((c) => c.name).join('; ')}`);
}
// summary always covers every stage's latest result, so a partial re-run (--only/--from) still gives the full picture
const res = LIST.order.filter((s) => !s.off).map((s) => existsSync(J + 'stages/' + s.name + '.json') ? JSON.parse(readFileSync(J + 'stages/' + s.name + '.json', 'utf8')) : { stage: s.name, score: 0, pass: false, checks: [{ name: 'not run yet', pass: false }] });
const built = existsSync(J + 'build.json') ? JSON.parse(readFileSync(J + 'build.json', 'utf8')) : null;
const sum = `# ${map}: MapBuilder (kit ${KIT}, ${new Date().toISOString().slice(0, 16).replace('T', ' ')})\n\n| stage | score | result | thin | failed checks |\n|---|---|---|---|---|\n` + res.map((s) => `| ${s.stage} | ${s.score} | ${s.pass ? 'PASS' : 'FAIL'} | ${s.thin ? 'thin' : ''} | ${s.checks.filter((c) => !c.pass).map((c) => `${c.name} (${c.value ?? ''})`).join('; ')} |`).join('\n') + `\n\nOverall: ${Math.round(res.reduce((t, x) => t + x.score, 0) / res.length)} / 100, ${res.filter((s) => s.pass).length}/${res.length} stages pass.${built ? ` Build: ${built.out}` : ''}\n`;
const SUM = PIPE === 'stages' ? 'summary.md' : `${PIPE}-summary.md`; writeFileSync(J + SUM, sum);
// export only from the map stage list, and only when it has stages and every one passed (an all-off list must never export)
// the exported map is the proper one: with-base-spawns build (all base team spawns), renamed INSIDE the archive to C&C_<CODE> (map-rename.mjs)
if (!offline && PIPE === 'stages' && res.length > 0 && built && existsSync(built.mix) && res.every((s) => s.pass)) {
  const { renameMix, codeFor } = await import('./map-rename.mjs'); const brief = existsSync(J + 'brief.json') ? JSON.parse(readFileSync(J + 'brief.json', 'utf8')) : {}, code = codeFor(map, brief.code);
  const src = existsSync(built.out + '/with-base-spawns/C&C_Peniswar.mix') ? built.out + '/with-base-spawns/C&C_Peniswar.mix' : built.mix, E = MB + '99-export/' + map + '/'; mkdirSync(E + 'pictures', { recursive: true });
  const r = renameMix(src, code, `${E}C&C_${code}.mix`);
  writeFileSync(E + 'README.md', `# ${map}: C&C_${code}.mix\n\nKit ${KIT}. Copy C&C_${code}.mix into the game Data folder and pick ${'C&C_' + code} in the map list. The name is patched inside the archive; never rename the file by hand.\nBase spawns: ${src.includes('with-base-spawns') ? 'yes' : 'NO (build had no with-base-spawns copy)'}. Rename check: ${r.ok ? 'OK' : 'FAILED'}.\n\n` + sum); console.log(`EXPORTED ${E}C&C_${code}.mix (${r.ok ? 'OK' : 'FAILED CHECK'})`); }
console.log(`summary: ${J}${SUM}`);
if (res.some(stage => stage.executionFailed)) process.exitCode = 1;
// keep the running to-do list (PROGRESS.md) current after every run
if (!offline) try { execFileSync(process.execPath, [RB + 'progress.mjs'], { cwd: RB, encoding: 'utf8', windowsHide: true, timeout: 60000 }); } catch { }
