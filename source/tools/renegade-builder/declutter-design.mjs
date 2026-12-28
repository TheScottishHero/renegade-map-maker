// declutter-design.mjs (12 Dec 2026, the owner: brief-built maps failed the .mix placement check - props on top of each other, fires sunk in slopes).
// Usage: node declutter-design.mjs <design-name>        (design in designs/, backup <file>.bak-declutter)
// 1. Runs the existing overlap fixer (check-overlap-objects.mjs --fix) until it makes no more moves.
// 2. Any decoration model that is floating / sunk / uneven, or a prop still overlapping something that cannot move
//    (spawners, towers, buildings), is moved to the nearest spot (rings 2-16 m) where it is grounded and clear.
//    Its mirror twin (x -> -x) gets the same move, so both sides stay fair. If no spot fits, the pair is removed.
// 3. Prints the placement-check result. Exit 0 when clean, 1 when problems remain.
import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { checkPlacement, loadDesignFile, inDefenceRange } from './check-object-placement.mjs';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const name = process.argv[2];
if (!name) { console.log('usage: node declutter-design.mjs <design-name>'); process.exit(2); }
const file = path.join(HERE, 'designs', `${name}.design.json`);
if (!fs.existsSync(file + '.bak-declutter')) fs.copyFileSync(file, file + '.bak-declutter');

// 1. existing fixer until stable
for (let i = 0; i < 6; i++) {
  const r = spawnSync(process.execPath, [path.join(HERE, 'check-overlap-objects.mjs'), name, '--fix'], { cwd: HERE, encoding: 'utf8' });
  const m = (r.stdout || '').match(/(\d+) prop moves/);
  if (!m || +m[1] === 0) break;
}

// 2. targeted moves for what is left
const near = (a, b) => Math.abs(a[0] - b[0]) < 0.6 && Math.abs(a[1] - b[1]) < 0.6;
const findItem = (d, at, label) => {
  for (const k of ['models', 'props']) for (const m of d[k] || []) if (near(m.at, at) && (!label || label.includes(m.model || m.group))) return { list: k, m };
  return null;
};
const problemsAt = (d, at) => checkPlacement(d).filter((p) => near(p.at, at) || (p.other && near(p.other, at)));
let d = loadDesignFile(file), moved = 0, removed = 0;
// 1b. Emplacement guns inside a base defence's range (the Obelisk/AGT/turrets shoot them at load - crashed Faultline, 12 Dec).
//     Move each (GDI-side spawner; its Nod twin is mirrored by the builder) to the nearest spot out of range of every defence
//     and 6 m clear of other spawners; remove it if no spot exists.
{
  const ext = d.extent || { x: 200, y: 150 };
  const clearOfSpawners = (s, at) => (d.spawners || []).every((o) => o === s || Math.hypot(o.at[0] - at[0], o.at[1] - at[1]) >= 6);
  for (const s of [...(d.spawners || [])]) {
    if (/Gun_Emplacement|NOD_.*Emplacement|GDI_.*Emplacement/i.test(s.preset || '')) s.preset = 'CnC_Spawner_Rocket_Emplacement';   // map guns are neutral (the owner, 12 Dec)
    if (!/Emplacement/i.test(s.preset || '')) continue;
    const twin = s.mirror !== false;
    const bad = (at) => inDefenceRange(d, at).length || (twin && inDefenceRange(d, [-at[0], at[1]]).length);
    if (!bad(s.at)) continue;
    let best = null;
    for (let x = -ext.x; x <= (twin ? -3 : ext.x); x += 2.5) for (let y = -ext.y; y <= ext.y; y += 2.5) {
      const at = [x, y];
      if (bad(at) || !clearOfSpawners(s, at)) continue;
      const dd = Math.hypot(x - s.at[0], y - s.at[1]);
      if (!best || dd < best.dd) best = { at, dd };
    }
    if (best) { s.at = best.at; moved++; } else { d.spawners = d.spawners.filter((o) => o !== s); removed++; }
  }
  const sp = JSON.parse(fs.readFileSync(file, 'utf8').replace(/^\uFEFF/, '')); sp.spawners = d.spawners; fs.writeFileSync(file, JSON.stringify(sp, null, 2));
}
// 1c. Opposing base defences in range of each other (13 Dec, Faultline: GDI mini tower at (-30,0) 60 m from its mirrored Nod
//     turret - they fire at load and the game crashed). Pull the turret pair back toward its own base on level ground until clear.
{
  const { heightAt } = await import('./terrain-field.mjs');
  const ext = d.extent || { x: 200, y: 150 };
  const faceOff = () => checkPlacement(d).filter((p) => p.kind === 'defences-face-off');
  for (const t of d.turrets || []) {
    const home = t.slice(), back = t[2] === 'NOD' ? 1 : -1;   // GDI side is west (x < 0); a NOD-only turret backs east
    const mine = (p) => (near(p.at, t) || near(p.other, t) || (!t[2] && (near(p.at, [-t[0], t[1]]) || near(p.other, [-t[0], t[1]]))));
    if (!faceOff().some(mine)) continue;
    let ok = false;
    for (let s = 2.5; s <= 120 && !ok; s += 2.5) {
      const x = home[0] + back * s; if (Math.abs(x) > ext.x - 10) break;
      t[0] = x; t[1] = home[1];
      if (Math.abs(heightAt(d, x, t[1])) > 0.6 || (!t[2] && Math.abs(heightAt(d, -x, t[1])) > 0.6)) continue;
      ok = !faceOff().some(mine);
    }
    if (ok) { moved++; console.log(`${name}: defence moved ${JSON.stringify(home.slice(0, 2))} -> ${JSON.stringify(t.slice(0, 2))} (out of range of the other side)`); }
    else { t[0] = home[0]; t[1] = home[1]; }
  }
  const tu = JSON.parse(fs.readFileSync(file, 'utf8').replace(/^﻿/, '')); tu.turrets = d.turrets; fs.writeFileSync(file, JSON.stringify(tu, null, 2));
}
for (let pass = 0; pass < 20; pass++) {
  const probs = checkPlacement(d).filter((p) => p.kind !== 'pad-gap' && p.at);   // either side; its mirror twin moves with it
  if (!probs.length) break;
  const p = probs[0];
  const it = findItem(d, p.at, p.what);
  if (!it) break;
  const twin = (d[it.list] || []).find((q) => q !== it.m && near(q.at, [-it.m.at[0], it.m.at[1]]));
  const home = it.m.at.slice();
  let ok = false;
  for (let r = 2; r <= 16 && !ok; r += 2) for (let a = 0; a < 360 && !ok; a += 30) {
    const side = home[0] <= 0 ? -1 : 1;
    const at = [side * Math.max(3, Math.abs(Math.round((home[0] + r * Math.cos(a * Math.PI / 180)) * 2) / 2)), Math.round((home[1] + r * Math.sin(a * Math.PI / 180)) * 2) / 2];
    it.m.at = at; if (twin) twin.at = [-at[0], at[1]];
    if (!problemsAt(d, at).length && (!twin || !problemsAt(d, twin.at).length)) ok = true;   // both sides must be clean
  }
  if (ok) moved++;
  else { d[it.list] = d[it.list].filter((q) => q !== it.m && q !== twin); removed++; }
}
const raw = JSON.parse(fs.readFileSync(file, 'utf8').replace(/^﻿/, ''));
raw.models = d.models; raw.props = d.props; raw.spawners = d.spawners;
fs.writeFileSync(file, JSON.stringify(raw, null, 2));
// 4. Props that design-check says block the Tiberium field, a harvester route, the flight line or a building
//    (advisory dressing-clearance - Faultline 12 Dec had rocks and palms in both fields). Dressing only, so the pair is removed.
let cleared = 0;
for (let pass = 0; pass < 3; pass++) {
  const dc = spawnSync(process.execPath, [path.join(HERE, 'design-check.mjs'), file], { cwd: HERE, encoding: 'utf8' });
  const hits = [...((dc.stdout || '') + (dc.stderr || '')).matchAll(/dressing-clearance\] prop (\S+) at \((-?[\d.]+),(-?[\d.]+)\)/g)].map((m) => [+m[2], +m[3]]);
  if (!hits.length) break;
  for (const at of hits) for (const k of ['props', 'models']) {
    const before = (d[k] || []).length;
    d[k] = (d[k] || []).filter((q) => !(near(q.at, at) || near(q.at, [-at[0], at[1]])));
    cleared += before - d[k].length;
  }
  const raw2 = JSON.parse(fs.readFileSync(file, 'utf8').replace(/^\uFEFF/, '')); raw2.models = d.models; raw2.props = d.props; fs.writeFileSync(file, JSON.stringify(raw2, null, 2));
}
if (cleared) console.log(`${name}: ${cleared} dressing prop(s) removed from Tiberium fields / routes / buildings`);
// 5. Dressing that check-models (wrecks on tunnel ramps / routes) or check-visual-placement (rocks on a slope or in a pit) flags:
//    these checks only REPORT in build-maps.ps1, so the tidy step acts on them (12 Dec, Faultline). Dressing pair is removed.
let flaggedOut = 0;
for (const [script, args, re] of [
  ['check-models.mjs', [name], /^(\S+) at \((-?[\d.]+),(-?[\d.]+)\):/gm],
  ['check-visual-placement.mjs', [name], /^\s+(?:prop|model|wreck) (\S+) at \((-?[\d.]+),(-?[\d.]+)\):/gm],
]) {
  const r = spawnSync(process.execPath, [path.join(HERE, script), ...args], { cwd: HERE, encoding: 'utf8' });
  for (const m of ((r.stdout || '') + (r.stderr || '')).matchAll(re)) {
    const at = [+m[2], +m[3]];
    for (const k of ['props', 'models']) { const n0 = (d[k] || []).length; d[k] = (d[k] || []).filter((q) => !(near(q.at, at) || near(q.at, [-at[0], at[1]]))); flaggedOut += n0 - d[k].length; }
  }
  const raw3 = JSON.parse(fs.readFileSync(file, 'utf8').replace(/^\uFEFF/, '')); raw3.models = d.models; raw3.props = d.props; fs.writeFileSync(file, JSON.stringify(raw3, null, 2));
}
if (flaggedOut) console.log(`${name}: ${flaggedOut} dressing object(s) removed (on a tunnel ramp/route, or on a slope/pit)`);
// 6. Slope straight from the terrain generator (13 Dec, Faultline): step 5 reads the LAST build's output, so a first build
//    (or a terrain change, e.g. tunnels now cut) was never cleaned. Dressing on steep ground is removed (with its mirror);
//    spawners (crates, guns, pickups) are moved to the nearest flat spot on the same side, 6 m from other spawners.
{
  const { heightAt } = await import('./terrain-field.mjs');
  const MAX_DEG = 8, R = 1.5;
  const slope = (at) => { const h = (dx, dy) => heightAt(d, at[0] + dx, at[1] + dy); const c = h(0, 0);
    const dz = Math.max(...[[R, 0], [-R, 0], [0, R], [0, -R]].map(([x, y]) => Math.abs(h(x, y) - c))); return Math.atan2(dz, R) * 180 / Math.PI; };
  const steep = (at) => slope(at) > MAX_DEG || slope([-at[0], at[1]]) > MAX_DEG;
  let gone = 0, shifted = 0;
  for (const k of ['props', 'models']) { const n0 = (d[k] || []).length; d[k] = (d[k] || []).filter((q) => !q.at || !steep(q.at)); gone += n0 - d[k].length; }
  const ext = d.extent || { x: 200, y: 150 };
  for (const s of d.spawners || []) {
    if (!s.at || !steep(s.at)) continue;
    const side = s.at[0] <= 0 ? -1 : 1; let best = null;
    for (let r = 2; r <= 30 && !best; r += 2) for (let a = 0; a < 360; a += 20) {
      const at = [Math.round((s.at[0] + r * Math.cos(a * Math.PI / 180)) * 2) / 2, Math.round((s.at[1] + r * Math.sin(a * Math.PI / 180)) * 2) / 2];
      if (Math.sign(at[0] || side) !== side || Math.abs(at[0]) < 3 || Math.abs(at[0]) > ext.x - 8 || Math.abs(at[1]) > ext.y - 8) continue;
      if (steep(at) || inDefenceRange(d, at).length || (d.spawners || []).some((o) => o !== s && Math.hypot(o.at[0] - at[0], o.at[1] - at[1]) < 6)) continue;
      best = at; break;
    }
    if (best) { s.at = best; shifted++; }
  }
  const raw6 = JSON.parse(fs.readFileSync(file, 'utf8').replace(/^﻿/, '')); raw6.models = d.models; raw6.props = d.props; raw6.spawners = d.spawners; fs.writeFileSync(file, JSON.stringify(raw6, null, 2));
  if (gone || shifted) console.log(`${name}: slope check - ${gone} dressing removed, ${shifted} spawner(s) moved to flat ground`);
}
const left = checkPlacement(d);
console.log(`${name}: ${moved} moved, ${removed} pair(s) removed, placement problems left: ${left.length}`);
for (const p of left) console.log('  ' + JSON.stringify(p));
process.exit(left.length ? 1 : 0);
