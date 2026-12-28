import { KIT_ROOT } from './kit-root.mjs';
// spawn-audit.mjs (2 Dec 2026, kit 0.2.0, Claude): do base team spawns snap onto EVERY building, for ANY map?
// For a build folder (or the newest build of every design with --all), re-runs apply-base-spawns.mjs into a temp file and reads its report:
// each building must be "verified rotation ... spawns added". "SKIPPED" or "no preset" = FAIL. Read-only (temp output is deleted).
// Usage: node spawn-audit.mjs <build folder> | --all [--limit N]     Exit 0 = every building got its spawns.
import { execFileSync } from 'node:child_process';
import { existsSync, readdirSync, statSync, rmSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
const RB = fileURLToPath(new URL('./', import.meta.url)).replace(/\\/g, '/'), ROOT = (process.env.MAPBUILDER_PROJECT || (KIT_ROOT)).replace(/\\/g, '/').replace(/\/?$/, '/'), OUT = ROOT + 'tools/map-system/out/';
const a = process.argv.slice(2), lim = +(a[a.indexOf('--limit') + 1] || 40);
export function audit(dir) {
  const mix = dir + '/C&C_Peniswar.mix', log = dir + '/build-log.txt'; if (!existsSync(mix) || !existsSync(log)) return null;
  const tmp = (process.env.TEMP || 'C:/Windows/Temp').replace(/\\/g, '/') + `/spawn-audit-${process.pid}.mix`; rmSync(tmp, { force: true });
  let o = ''; try { o = execFileSync(process.execPath, [RB + 'apply-base-spawns.mjs', mix, '-', log, tmp], { encoding: 'utf8', timeout: 120000, windowsHide: true }); } catch (e) { o = String(e.stdout || '') + String(e.stderr || ''); } rmSync(tmp, { force: true });
  const lines = o.split(/\r?\n/).filter((l) => /^(GDI|Nod|Hand)_\S+/.test(l)), ok = lines.filter((l) => /spawns added/.test(l)), bad = lines.filter((l) => /SKIPPED|no preset/.test(l));
  return { dir: dir.split('/').pop(), buildings: lines.length, ok: ok.length, bad: bad.map((l) => l.slice(0, 160)), spawns: ok.reduce((s, l) => s + +(l.match(/: (\d+) spawns added/) || [, 0])[1], 0) };
}
if (process.argv[1] && fileURLToPath(import.meta.url).replace(/\\/g, '/') === process.argv[1].replace(/\\/g, '/')) {
  let dirs = [];
  if (a.includes('--all')) { const newest = {}; for (const f of readdirSync(OUT)) { if (!existsSync(OUT + f + '/build-log.txt')) continue; const des = f.replace(/-[a-z0-9]+$/i, ''), t = statSync(OUT + f).mtimeMs; if (!newest[des] || newest[des].t < t) newest[des] = { f, t }; } dirs = Object.values(newest).sort((x, y) => y.t - x.t).slice(0, lim).map((x) => OUT + x.f); }
  else if (a[0]) dirs = [a[0].includes('/') || a[0].includes('\\') ? a[0].replace(/\\/g, '/') : OUT + a[0]];
  else { console.log('usage: node spawn-audit.mjs <build folder> | --all [--limit N]'); process.exit(2); }
  let fails = 0, n = 0;
  for (const d of dirs) { const r = audit(d); if (!r) continue; n++; const pass = r.bad.length === 0 && r.buildings > 0; if (!pass) fails++;
    console.log(`${pass ? 'OK  ' : 'FAIL'} ${r.dir}: ${r.ok}/${r.buildings} buildings, ${r.spawns} spawns${r.bad.length ? ' | ' + r.bad.join(' | ') : ''}`); }
  console.log(`SPAWN AUDIT: ${n - fails}/${n} maps have spawns on every building`); process.exit(fails ? 1 : 0);
}
