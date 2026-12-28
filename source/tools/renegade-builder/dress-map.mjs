// dress-map.mjs (13 Dec 2026, the owner: brief-made tunnels are "really bland, repetitive and boring"; use the cool tunnels,
// places and objects we built and learned). One stage that every brief map goes through after the terrain is made:
//   1. every cave hall and tunnel hall gets a cave-dress style (mine / tiberium / military), varied hall by hall,
//      chosen from the theme. network-map.mjs then fits them out (lights, supports, pipes, props, fallen rock).
//   2. a matched pair of places from preset-library (same place west and east, so it stays fair), chosen from the
//      theme's list by seed; a place that has no clear flat site is skipped and the next one tried.
//   3. the three key card bunkers (vaults.mjs), when the design does not have them yet.
// Usage: node dress-map.mjs <design> [--theme desert] [--seed N] [--places 2] [--no-vaults] [--no-places]
// Writes the design in place (backup <file>.bak-dress the first time). Exit 0 ok, 2 usage.
import fs from 'node:fs';
import { fileURLToPath, pathToFileURL } from 'node:url';
import path from 'node:path';
import { applyPresets, listPresets } from './apply-preset.mjs';
import { addVaults } from './vaults.mjs';
import { STYLES } from './cave-dress.mjs';
import { presets as landmarkPresets, addWhereFree, landmarkProblems } from './landmarks.mjs';
import { checkPlacement } from './check-object-placement.mjs';

const HERE = path.dirname(fileURLToPath(import.meta.url));

// Which cave styles and which places suit each theme (first match wins; any theme not listed uses "default").
export const THEME_DRESS = {
  desert:  { caves: ['mine', 'tiberium', 'military'], tunnels: ['timber', 'military', 'mine'],
             places: ['ai-army-outpost', 'ai-fuel-depot', 'ai-bunker-command', 'ai-checkpoint', 'ai-ammo-dump', 'ai-motor-pool', 'ai-new-mine', 'ai-prison-outpost', 'ai-yard-hexagon-fort'] },
  snow:    { caves: ['mine', 'military', 'tiberium'], tunnels: ['military', 'timber'],
             places: ['ai-army-outpost', 'ai-bunker-command', 'ai-lumber-camp', 'ai-sawmill', 'ai-checkpoint', 'ai-pl-7', 'ai-fuel-depot'] },
  city:    { caves: ['military', 'tiberium'], tunnels: ['military'],
             places: ['ai-bombed-corner', 'ai-new-hospital', 'ai-own-choice-2', 'ai-checkpoint', 'ai-motor-pool'] },
  default: { caves: ['mine', 'military', 'tiberium'], tunnels: ['timber', 'military', 'mine'],
             places: ['ai-army-outpost', 'ai-farm-yard', 'ai-checkpoint', 'ai-fuel-depot', 'ai-bunker-command', 'ai-pl-14'] },
};

// Everything applyPresets added on the west (models, extra models, the levelled pad, the clear site) gets a mirrored east copy.
// Buildings turn half a turn (yaw quarter turns + 2) so their front still faces the middle of the map.
export function mirrorNew(before, after) {
  // the whole outpost is turned half round as one piece about the middle of its site, so furniture stays inside its rooms
  const sites = (after.terrain.clear_sites ?? []).slice((before.terrain.clear_sites ?? []).length).filter((q) => q.c);
  const spot = ({ at: [x, y] }) => {
    const far = (q) => Math.hypot(q.c[0] - x, q.c[1] - y), q = sites.toSorted((a, b) => far(a) - far(b))[0];
    return q ? [+(-x).toFixed(3), +(2 * q.c[1] - y).toFixed(3)] : [-x, y];   // half a turn about (cx, cy), then moved to (-cx, cy)
  };
  const add = (k, f) => { const a = before[k] ?? [], b = after[k] ?? []; after[k] = [...b, ...b.slice(a.length).map(f)]; };
  add('models', (m) => ({ ...m, at: spot(m), ...(m.deg != null ? { deg: (m.deg + 180) % 360 } : {}) }));
  add('extra_models', (m) => ({ ...m, at: spot(m), ...(m.yaw != null ? { yaw: (m.yaw + 2) % 4 } : {}) }));
  const t0 = before.terrain, t1 = after.terrain;
  for (const k of ['flat', 'clear_sites']) {
    const a = t0[k] ?? [], b = t1[k] ?? [];
    t1[k] = [...b, ...b.slice(a.length).map((f) => f.min ? { ...f, key: (f.key || '').replace(/-west$/, '-east'), min: [-f.max[0], f.min[1]], max: [-f.min[0], f.max[1]] }
      : { ...f, c: [-f.c[0], f.c[1]] })];
  }
}
const rng = (seed) => { let s = (seed >>> 0) || 1; return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296); };

export function dressMap(design, { theme, seed = 1, places = 2, landmarks = 2, vaults = true, log = () => {} } = {}) {
  let d = structuredClone(design);
  const T = THEME_DRESS[theme || d.theme] || THEME_DRESS.default, r = rng(seed);
  const report = { styles: [], places: [], landmarks: [], vaults: false, skipped: [] };
  // 1. cave and tunnel hall styles, rotated from a seeded start so neighbouring halls differ
  const N = d.terrain?.network?.tunnels;
  if (N) {
    const pick = (list, i, off) => list[(off + i) % list.length];
    const oc = Math.floor(r() * T.caves.length), ot = Math.floor(r() * T.tunnels.length);
    (N.caves?.halls || []).forEach((h, i) => { if (!h.dress) h.dress = pick(T.caves, i, oc); report.styles.push('cave:' + h.dress); });
    (N.halls || []).forEach((h, i) => { if (!h.dress) h.dress = pick(T.tunnels, i, ot); report.styles.push('tunnel:' + h.dress); });
    for (const h of [...(N.caves?.halls || []), ...(N.halls || [])]) if (h.dress && !STYLES[h.dress]) throw new Error('unknown cave style ' + h.dress);
  }
  // 2. places: same preset both sides; try the theme list in seeded order until `places` pairs fit
  if (places > 0) {
    const known = new Set(listPresets().map((p) => p.id));
    const order = T.places.filter((id) => known.has(id)).map((id) => [r(), id]).sort((a, b) => a[0] - b[0]).map((x) => x[1]);
    for (const id of order) {
      if (report.places.length >= places) break;
      try {
        // West only, then the east is an exact mirror (same site, same pad, so both teams get the same place and ground).
        let next;
        try { ({ design: next } = applyPresets(d, d, [{ preset: id, side: 'west' }])); }
        catch { ({ design: next } = applyPresets(d, d, [{ preset: id, side: 'west' }], { level: true })); }   // level a site (the owner 13 Dec)
        mirrorNew(d, next);
        d = next; report.places.push(id); log('place ' + id + ' west + mirrored east');
      } catch (e) { report.skipped.push(id + ': ' + e.message.slice(0, 80)); }
    }
  }
  // 2b. landmarks from landmarks/ (mirrored by landmarks.mjs): seeded order, desert prefers craters/spills;
  // kept only when no new flat/defence/tunnel rule breaks.
  if (landmarks > 0 && d.terrain?.network) {
    const fav = (theme || d.theme) === 'desert' ? /crater|spill|pipeline|ruined|silo/ : /./;
    const all = landmarkPresets().map((p) => [r() - (fav.test(p.kind + ' ' + p.name) ? 0.5 : 0), p]).sort((a, b) => a[0] - b[0]).map((x) => x[1]);
    const rule = (x) => checkPlacement(x).filter((q) => ['base-not-flat', 'defences-face-off', 'legacy-tunnels'].includes(q.kind)).length;
    for (const p of all) {
      if (report.landmarks.length >= landmarks) break;
      try { const next = addWhereFree(d, p); if (rule(next) > rule(d) || landmarkProblems(next).length) continue; d = next; report.landmarks.push(p.name); log('landmark ' + p.name); }
      catch { /* no room for this one */ }
    }
  }
  // 3. key card bunkers
  if (vaults && !d.vaults) {
    try { d = addVaults(d, seed); report.vaults = true; } catch (e) { report.skipped.push('vaults: ' + e.message.slice(0, 80)); }
  }
  d.dressed = { by: 'dress-map.mjs', theme: theme || d.theme || 'default', seed, ...report };
  return { design: d, report };
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const a = process.argv.slice(2), name = a[0];
  if (!name) { console.log('usage: node dress-map.mjs <design> [--theme desert] [--seed N] [--places 2] [--no-vaults] [--no-places]'); process.exit(2); }
  const opt = (k, dflt) => { const i = a.indexOf(k); return i >= 0 ? a[i + 1] : dflt; };
  const file = path.join(HERE, 'designs', name + '.design.json');
  if (!fs.existsSync(file + '.bak-dress')) fs.copyFileSync(file, file + '.bak-dress');
  const d0 = JSON.parse(fs.readFileSync(file, 'utf8').replace(/^﻿/, ''));
  const { design, report } = dressMap(d0, { theme: opt('--theme'), seed: +opt('--seed', 1), places: a.includes('--no-places') ? 0 : +opt('--places', 2), vaults: !a.includes('--no-vaults'), landmarks: a.includes('--no-landmarks') ? 0 : +opt('--landmarks', 2), log: console.log });
  fs.writeFileSync(file, JSON.stringify(design, null, 1));
  console.log(`${name}: dressed - halls ${report.styles.join(', ') || 'none'}; places ${report.places.join(', ') || 'none'}; landmarks ${report.landmarks.join(', ') || 'none'}; key card bunkers ${report.vaults ? 'yes' : 'no'}`);
  for (const s of report.skipped) console.log('  skipped ' + s);
}
