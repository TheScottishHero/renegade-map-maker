// progress.mjs (2 Dec 2026, kit 0.2.0, Claude): writes MapBuilder/PROGRESS.md, the running to-do list the owner reads.
// Reads 00-kit/roadmap.json (every task in order). Items with "auto" take their status from the map job's stage result
// (jobs/<map>/stages/<stage>.json): PASS = done, real FAIL = doing, thin pass = "basic" (runs, needs real checks). Newly finished items are logged.
// Runs at the end of every mapbuilder.mjs run and hourly from package-export.ps1. Usage: node progress.mjs
import { readFileSync, writeFileSync, existsSync, appendFileSync } from 'node:fs';
const MB = (process.env.MAPBUILDER_HOME || '//the-server/YourDrive/MapBuilder').replace(/\\/g, '/').replace(/\/?$/, '/');
const cp = (...c) => String.fromCodePoint(...c), BOM = new RegExp('^' + cp(0xFEFF));   // char codes keep this file plain ASCII (PowerShell edits garble non-ASCII)
const rd = (f, d) => existsSync(f) ? JSON.parse(readFileSync(f, 'utf8').replace(BOM, '')) : d;
const R = rd(MB + '00-kit/roadmap.json'), J = MB + 'jobs/' + R.map + '/stages/', ICON = { done: cp(0x2705), basic: cp(0x1F7E1), doing: cp(0x1F527), todo: cp(0x2B1C), later: cp(0x1F4A4) };
const LEGEND = `${ICON.done} done ${ICON.basic} runs but basic check only ${ICON.doing} in progress ${ICON.todo} to do ${ICON.later} later`;
const prev = rd(MB + '00-kit/progress-state.json', {}), now = {}, newlyDone = [];
let rows = [], count = { done: 0, basic: 0, doing: 0, todo: 0, later: 0 };
for (const p of R.parts) {
  rows.push(`\n## ${p.part}\n\n| | # | task | who | status |\n|---|---|---|---|---|`);
  for (const it of p.items) {
    let st = it.status || 'todo', info = it.note || '';
    if (it.auto) { const r = rd(J + it.auto + '.json', null);
      if (!r) { st = 'todo'; info = 'not run yet'; }
      else if (r.pass) { st = r.thin ? 'basic' : 'done'; info = `score ${r.score}${r.thin ? ', basic check only' : ''}`; }
      else if (r.score === 0) { st = 'todo'; info = r.checks.map((c) => c.name).join('; '); }
      else { st = 'doing'; info = `score ${r.score}: ` + r.checks.filter((c) => !c.pass).map((c) => c.name).join('; '); } }
    now[it.id] = st; if (st === 'done' && prev[it.id] && prev[it.id] !== 'done') newlyDone.push(`${it.id} ${it.task}`);
    count[st]++; rows.push(`| ${ICON[st]} | ${it.id} | ${it.task} | ${it.who} | ${st}${info ? ' (' + info + ')' : ''} |`);
  } }
const total = Object.values(count).reduce((a, b) => a + b, 0), active = total - count.later;
const stamp = new Date().toISOString().slice(0, 16).replace('T', ' ');
const oldLog = existsSync(MB + '00-kit/progress-log.md') ? readFileSync(MB + '00-kit/progress-log.md', 'utf8') : '';
newlyDone.splice(0, newlyDone.length, ...newlyDone.filter((d) => !oldLog.includes('DONE ' + d)));   // never log the same finish twice
if (newlyDone.length) appendFileSync(MB + '00-kit/progress-log.md', newlyDone.map((d) => `- ${stamp} DONE ${d}\n`).join(''));
const log = existsSync(MB + '00-kit/progress-log.md') ? readFileSync(MB + '00-kit/progress-log.md', 'utf8').trim().split('\n').slice(-10).reverse().join('\n') : '';
writeFileSync(MB + 'PROGRESS.md', `# MapBuilder progress (updated ${stamp})\n\n**${count.done} of ${active} tasks done** (${Math.round(100 * count.done / active)}%), ${count.basic} running with basic checks only, ${count.doing} in progress, ${count.todo} to do, ${count.later} for later.\nTest map: ${R.map}. ${LEGEND}\n` + rows.join('\n') + `\n\n## Recently finished\n${log || '(nothing yet)'}\n`);
writeFileSync(MB + '00-kit/progress-state.json', JSON.stringify(now, null, 2));
console.log(`PROGRESS: ${count.done}/${active} done (${Math.round(100 * count.done / active)}%), ${count.doing} in progress${newlyDone.length ? ', newly done: ' + newlyDone.join(', ') : ''}`);
