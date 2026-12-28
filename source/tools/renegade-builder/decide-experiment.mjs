// decide-experiment.mjs (2 Dec 2026, health check): experiments bl1..bl9 ended with an EMPTY rating column, so no decision was ever written and
// the 'texture blending' gate waited for ever. The rating came from maps\<map>\meta.json, which only a person wrote.
// This reads the objective picture checks of every variant run (updateforclaude\research\qa\<run>\picture-checks.md: pictures, flagged, BLACK/SKY/FLAT counts)
// and writes updateforclaude\experiments\<id>-decision.md:  ADOPT <settings>  |  NO CLEAR WINNER (look at <id>-sheet.png once)  |  NO DATA.
// node decide-experiment.mjs <id> [<id> ...] | --all
import { readFileSync, writeFileSync, existsSync, readdirSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..', '..'), EXP = join(ROOT, 'updateforclaude', 'experiments'), QA = join(ROOT, 'updateforclaude', 'research', 'qa');
const ids = process.argv.slice(2).includes('--all') ? readdirSync(EXP).filter((f) => /^[a-z]+\d+\.json$/.test(f)).map((f) => f.replace('.json', '')) : process.argv.slice(2);
// seams: offline texture-seam count of the variant DESIGN (find-texture-seams.mjs, under a second, no game needed)
function seams(design) { const f = join(ROOT, 'tools', 'renegade-builder', 'designs', design + '.design.json'); if (!existsSync(f)) return null; const r = spawnSync(process.execPath, [join(ROOT, 'tools', 'renegade-builder', 'find-texture-seams.mjs'), design], { encoding: 'utf8', timeout: 60000 }), m = /(\d+) seam pairs in (\d+) places/.exec(r.stdout || ''); return m ? { pairs: +m[1], places: +m[2] } : null; }
function score(run) {
  const f = join(QA, run, 'picture-checks.md'); if (!existsSync(f)) return null;
  const t = readFileSync(f, 'utf8'), m = t.match(/pictures:\s*(\d+);\s*flagged:\s*(\d+)/); if (!m) return null;
  const rows = t.split('\n').filter((l) => /^\| (gdi|nod)\\/.test(l)), flags = (k) => rows.filter((l) => new RegExp('\\b' + k + '\\b').test(l.split('|')[7] || '')).length;
  const busy = rows.map((l) => Number(l.split('|')[5])).filter(Number.isFinite), busyAvg = busy.length ? busy.reduce((a, b) => a + b, 0) / busy.length : 0;
  return { pictures: +m[1], flagged: +m[2], black: flags('BLACK'), sky: flags('SKY'), flat: flags('FLAT'), busy: +busyAvg.toFixed(1), ok: +m[1] - +m[2] };
}
for (const id of ids) {
  const fj = join(EXP, id + '.json'); if (!existsSync(fj)) { console.log(id + ': no experiment file'); continue; }
  const e = JSON.parse(readFileSync(fj, 'utf8')), rows = e.variants.map((v) => ({ v, s: score(v.run) }));
  for (const r of rows) r.seam = seams(r.v.design);
  const sm = rows.filter((r) => r.seam), have = rows.filter((r) => r.s && r.s.pictures > 0);
  let verdict, why;
  if (sm.length >= 2 && new Set(sm.map((r) => r.seam.places)).size > 1) {
    const ord = [...sm].sort((a, b) => a.seam.places - b.seam.places || a.seam.pairs - b.seam.pairs), best = ord[0], worst = ord[ord.length - 1];
    if (best.seam.places <= worst.seam.places * 0.8 && ord[1].seam.places > best.seam.places) { verdict = 'ADOPT variant ' + best.v.n + ': ' + JSON.stringify(best.v.settings); why = `texture seams (offline, find-texture-seams.mjs): ${best.seam.places} places against ${worst.seam.places} for the worst variant`; }
    else { verdict = 'NO CLEAR WINNER'; why = `seam places range ${best.seam.places}..${worst.seam.places}; the best is not at least 20 % better than the worst or two variants tie`; }
  } else if (have.length < 2) { verdict = 'NO DATA'; why = `only ${have.length} of ${rows.length} variants have picture checks; re-run the experiment plan (autopilot) before deciding`; }
  else {
    const best = [...have].sort((a, b) => a.s.flagged - b.s.flagged || a.s.sky + a.s.black - (b.s.sky + b.s.black))[0], worst = [...have].sort((a, b) => b.s.flagged - a.s.flagged)[0];
    const gap = worst.s.flagged - best.s.flagged, ties = have.filter((r) => r.s.flagged === best.s.flagged).length;
    if (gap >= 2 && ties === 1 && best.s.flagged / best.s.pictures <= 0.34) { verdict = 'ADOPT variant ' + best.v.n + ': ' + JSON.stringify(best.v.settings); why = `${best.s.flagged} of ${best.s.pictures} pictures flagged against ${worst.s.flagged} for the worst variant`; }
    else { verdict = 'NO CLEAR WINNER'; why = `flag counts differ by ${gap}${ties > 1 ? ' and ' + ties + ' variants tie for best' : ''}; the picture checks cannot tell them apart: look at ${id}-sheet.png once and pick by eye (Claude), or add a measuring check (seam count, floor volume) to the plan`; }
  }
  const md = [`# Experiment ${id} decision (${new Date().toISOString().slice(0, 10)}, automatic from picture checks)`, '', `**${verdict}**`, '', why, '', '| # | settings | seam places | pictures | flagged | BLACK | SKY | FLAT | busy |', '|---|---|---|---|---|---|---|---|---|',
    ...rows.map(({ v, s, seam }) => `| ${v.n} | ${JSON.stringify(v.settings)} | ${seam ? seam.places : '-'} | ${s ? s.pictures : '-'} | ${s ? s.flagged : '-'} | ${s ? s.black : '-'} | ${s ? s.sky : '-'} | ${s ? s.flat : '-'} | ${s ? s.busy : '-'} |`), ''];
  writeFileSync(join(EXP, id + '-decision.auto.md'), md.join('\n')); console.log(id + ': ' + verdict + ' (' + why.slice(0, 90) + ')');
}
