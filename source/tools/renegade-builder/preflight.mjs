// preflight.mjs (3 Dec 2026, the owner: a verification check before working, and make sure the files really move).
// Usage: node preflight.mjs                    check only; exit 1 when something that blocks work fails
//        node preflight.mjs --sync             also copy changed builder scripts to the share package (verified by hash)
//        node preflight.mjs --deliver <map>    also put the latest build of <map> in the share play-test folder (verified; old copy kept)
import { copyFileSync, existsSync, mkdirSync, readFileSync, readdirSync, renameSync, rmSync, statfsSync, writeFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const HERE = fileURLToPath(new URL('./', import.meta.url)), SHARE = '//the-server/YourDrive/MapBuilder/';
const ENGINE = SHARE + 'engine/renegade-builder/', PLAY = SHARE + 'zz-playtest/';
const hash = (f) => createHash('sha256').update(readFileSync(f)).digest('hex');
// copy, then read back; a half-written or wrong file never takes the real name
export function verifiedCopy(from, to, tries = 3) {
  const want = hash(from), part = to + '.part';
  for (let n = 1; n <= tries; n++) {
    try {
      copyFileSync(from, part);
      if (hash(part) !== want) throw new Error('copy differs from source');
      renameSync(part, to);
      return want;
    } catch (error) {
      rmSync(part, { force: true });
      if (n === tries) throw new Error(`${to}: ${error.message} (after ${tries} tries)`);
    }
  }
}
const builderFiles = (dir) => readdirSync(dir).filter((f) => /\.(mjs|json|ps1)$/.test(f) && !/\.(bak|test)[.-]/.test(f));
export function drift(from, to) {
  const stages = existsSync(from + 'stages/') ? builderFiles(from + 'stages/').map((f) => 'stages/' + f) : [];
  return [...builderFiles(from), ...stages].filter((f) => !existsSync(to + f) || hash(to + f) !== hash(from + f));
}

async function main() {
  const args = process.argv.slice(2), results = [];
  const add = (level, name, detail = '') => results.push({ level, name, detail });
  const check = (name, fn, level = 'FAIL') => { try { add('ok', name, fn() || ''); } catch (error) { add(level, name, error.message.slice(0, 200)); } };

  check('share can be written and read back', () => {
    const f = PLAY + `.preflight-${process.pid}`, text = String(Date.now());
    writeFileSync(f, text);
    try { if (readFileSync(f, 'utf8') !== text) throw new Error('read back differs'); } finally { rmSync(f, { force: true }); }
  });
  check('share stage list is readable', () => {
    const list = JSON.parse(readFileSync(SHARE + '00-kit/stages.json', 'utf8').replace(/^\uFEFF/, ''));
    if (!list.order?.some((s) => s.name === 'build')) throw new Error('no build stage in stages.json');
    return list.kit;
  });
  check('PC disk has room (10 GB)', () => {
    const s = statfsSync('C:/'), gb = Math.round(s.bavail * s.bsize / 1e9);
    if (gb < 10) throw new Error(gb + ' GB free');
    return gb + ' GB free';
  });
  check('test queue is not stopped', () => { if (existsSync(HERE + '../../ollama-package/work/plans/STOP')) throw new Error('plans/STOP exists'); });
  check('test queue is not paused', () => { if (existsSync(HERE + '../../ollama-package/work/plans/PAUSE')) throw new Error('plans/PAUSE exists: no game tests start'); }, 'warn');
  check('no game already open', () => {
    const out = execFileSync('tasklist', ['/FI', 'IMAGENAME eq game2.exe', '/NH'], { encoding: 'utf8' });
    if (/game2\.exe/i.test(out)) throw new Error('game2.exe is running: a test launch would close it');
  }, 'warn');
  for (const [name, url] of [['Hub answers', 'http://127.0.0.1:8790/api/health'], ['PC local AI answers', 'http://localhost:11434/api/tags'], ['Mac local AI answers', 'http://localhost:11434/api/tags']]) {
    try { const r = await fetch(url, { signal: AbortSignal.timeout(8000) }); add(r.ok ? 'ok' : 'warn', name); } catch (error) { add('warn', name, error.message); }
  }

  if (args.includes('--sync')) check('share package updated from the PC', () => {
    const files = drift(HERE, ENGINE);
    for (const f of files) verifiedCopy(HERE + f, ENGINE + f);
    return `${files.length} file(s) copied and verified`;
  });
  else check('share package matches the PC scripts', () => {
    const files = drift(HERE, ENGINE);
    if (files.length) throw new Error(`${files.length} differ: ${files.slice(0, 4).join(', ')} (run with --sync)`);
  }, 'warn');

  const at = args.indexOf('--deliver');
  if (at >= 0) check('play-test map delivered', () => {
    const map = args[at + 1];
    if (!/^[a-z0-9-]+$/i.test(map || '')) throw new Error('give a map name');
    const job = SHARE + `jobs/${map}/`, build = JSON.parse(readFileSync(job + 'build.json', 'utf8'));
    const stage = JSON.parse(readFileSync(job + 'stages/build.json', 'utf8'));
    if (!stage.pass) throw new Error('last build stage failed: not delivering');
    if (!existsSync(build.mix)) throw new Error('built mix is missing: ' + build.mix);
    const dir = PLAY + `${map}-for-mac/`, target = dir + 'C&C_Peniswar.mix';   // only name proven to start in game
    mkdirSync(dir, { recursive: true });
    if (existsSync(target) && hash(target) === hash(build.mix)) return `already up to date (${build.tag})`;
    if (existsSync(target)) { const old = dir + `previous-${Date.now()}/`; mkdirSync(old); renameSync(target, old + 'C&C_Peniswar.mix'); }
    const sum = verifiedCopy(build.mix, target);
    writeFileSync(dir + 'DELIVERED.txt', `${map} build ${build.tag}, copied ${new Date().toISOString()}\nsha256 ${sum}\n`);
    return `${build.tag} copied and verified`;
  });

  for (const r of results) console.log(`${r.level.padEnd(4)} ${r.name}${r.detail ? ': ' + r.detail : ''}`);
  const failed = results.filter((r) => r.level === 'FAIL').length;
  console.log(failed ? `PREFLIGHT FAILED (${failed})` : `PREFLIGHT OK (${results.filter((r) => r.level === 'warn').length} warnings)`);
  process.exitCode = failed ? 1 : 0;
}
if (process.argv[1]?.endsWith('preflight.mjs')) await main();
