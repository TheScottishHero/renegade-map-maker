// run-tests.mjs: the builder's own tests in parallel parts, one line per failure. Full output goes to a log file.
//   node run-tests.mjs [parts=4] [only=<text in file name>]
import fs from 'node:fs';
import path from 'node:path';
import { spawn, spawnSync } from 'node:child_process';
import { fileURLToPath, pathToFileURL } from 'node:url';
// every builder and QA test of a folder, in one plain run (run-tests.test.mjs holds this to its word)
export function runBuilderTests({ cwd = fileURLToPath(new URL('.', import.meta.url)), stdio = 'inherit' } = {}) {
  const env = { ...process.env }; delete env.NODE_TEST_CONTEXT;   // the child starts its own runner, even when called from a test
  return spawnSync(process.execPath, ['--test', '*.test.mjs', 'qa/*.test.mjs'], { cwd, env, stdio, encoding: 'utf8' });
}
if (process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url) {
const here = path.dirname(fileURLToPath(import.meta.url)), arg = (k, v) => process.argv.find((a) => a.startsWith(k + '='))?.slice(k.length + 1) ?? v;
const parts = Number(arg('parts', 4)), only = arg('only', ''), logs = path.join(here, '../../../logs');
fs.mkdirSync(logs, { recursive: true });
const files = fs.readdirSync(here).filter((f) => f.endsWith('.test.mjs') && f.includes(only)).sort();
const env = { ...process.env }; for (const k of ['RENEGADE_KIT', 'MAPBUILDER_PROJECT', 'MAPBUILDER_HOME', 'RENEGADE_DATA']) delete env[k];   // never the live kit
const started = Date.now();
const run = (list, n) => new Promise((done) => {
  if (!list.length) return done('');
  const c = spawn(process.execPath, ['--test', '--test-concurrency=1', '--test-timeout=240000', '--test-reporter=tap', ...list], { cwd: here, env }); let out = '';
  c.stdout.on('data', (b) => { out += b; }); c.stderr.on('data', (b) => { out += b; });
  c.on('close', () => { fs.writeFileSync(path.join(logs, 'tests-' + n + '.tap'), out); done(out); });
});
const outs = await Promise.all(Array.from({ length: parts }, (_, i) => run(files.filter((_, k) => k % parts === i), i)));
const sum = (k) => outs.reduce((s, o) => s + Number(new RegExp('^# ' + k + ' (\\d+)', 'm').exec(o)?.[1] ?? 0), 0);
const bad = outs.flatMap((o) => [...o.matchAll(/^not ok \d+ - (.*)[\s\S]*?(?=^(?:ok|not ok|# tests|1\.\.))/gm)].map((m) => ({ test: m[1], where: /location: '.*?([\w.-]+\.mjs:\d+)/.exec(m[0])?.[1], why: /error: (?:\|-\s*)?'?([^\n]*(?:\n\s+[^\n]+)?)/.exec(m[0])?.[1]?.replace(/\s+/g, ' ').slice(0, 220) })));
console.log(JSON.stringify({ files: files.length, tests: sum('tests'), pass: sum('pass'), fail: sum('fail') + sum('cancelled'), skipped: sum('skipped'), seconds: Math.round((Date.now() - started) / 1000), failures: bad }, null, 1));
process.exitCode = bad.length ? 1 : 0;
}
