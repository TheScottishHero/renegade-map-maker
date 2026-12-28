// vary-map.mjs (8 Dec 2026, the owner: "select things at random, I need more variety into these builds"). One number (the seed) picks a
// place type, time of day, the rock arms across the front, the tunnel, what the back cave holds, the high ground to attack from,
// and what fills each side's pockets. A pick that breaks a rule is thrown away and another is made.
//   node vary-map.mjs make <new name> [seed=N] [theme=desert] [time=dusk] [landmarks=a,b or none] [base=<design>]
//   node vary-map.mjs keep <name> ["why"]     node vary-map.mjs bin <name> "why"      (the owner only: later picks lean to what was kept)
// The rules checked on every pick: both bases can be attacked, tunnel mouths level with hill over the tunnel, front closed except
// at the road gate and tunnel, turrets and mission pieces on the ground, high ground off the roads.
import { caveFloor } from './network-map.mjs';
import { slideOf } from './slide.mjs';
import fs from 'node:fs';
import { pathToFileURL } from 'node:url';
import { shape, fits, PLAN } from './base-shape.mjs';
import { THEMES, dress } from './themes.mjs';
import { THINGS, boxOf } from './zones.mjs';
import { siege } from './siege-check.mjs';
import { footing } from './mission-footing.mjs';
import { heightAt } from './terrain-field.mjs';
import { checkPlacement } from './check-object-placement.mjs';
import { atRandom } from './tags.mjs';
import { addLandmark, addWhereFree, landmarkProblems, presets, KINDS, SITES } from './landmarks.mjs';

const here = (p) => new URL(p, import.meta.url);
const readJson = (file, none) => (fs.existsSync(file) ? JSON.parse(fs.readFileSync(file, 'utf8').replace(/^﻿/, '')) : none);
export const BASE = 'mb-round-snow-single-1-1';
const rect = (kind, x0, y0, x1, y1) => ({ kind, min: [x0, y0], max: [x1, y1] });

function random(seed) {
  let a = seed >>> 0;
  return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}

// the front tunnel through the hill: ends of the covered part
// (a shorter one fails the texture join check: the back cave's end walls then make up too much of the tunnel)
export const TUNNELS = { middle: [-190, -130], long: [-198, -130] };
// the cave in the back ridge, by what is in it: [model, x, y]
export const CAVE_HOLDS = {
  tiberium: PLAN.inside,
  bunker: [['dsp_bunkbeds', -350, 112], ['dsp_bunkbeds2', -331, 112], ['dsp_srcrate', -351, 100], ['dsp_llongcrate', -329, 101], ['dsp_genrtr', -340, 113]],
  stores: [['dsp_drumstack1', -350, 112], ['dsp_drumstack1', -331, 113], ['dsp_lrcrate', -351, 101], ['dsp_srcrate', -329, 100], ['dsp_woodpallet', -340, 113], ['dsp_harvytire', -351, 106]],
};
// high ground outside the base to climb and shoot from (written for the west half, so both teams get it)
export const HIGH_GROUND = {
  mounds: {},
  'south ridge': { ridges: [{ path: [[-158, -128], [-146, -96]], r: 22, h: 11 }] },
  'north ridge': { ridges: [{ path: [[-162, 112], [-132, 100]], r: 22, h: 11 }] },
  'tall lookout': { lookouts: [{ c: [-140, -100], r: 8, h: 10, ways: [[-96, -126]] }] },
  'two ridges': { ridges: [{ path: [[-158, -128], [-146, -102]], r: 18, h: 9 }, { path: [[-162, 112], [-132, 100]], r: 18, h: 9 }] },
};
const TENTS = ['tent', 'barracks tent', 'medical tent', 'shed'];
const ONCE = ['water tower', 'campfire', 'medical tent'];

// kept maps make their picks more likely, binned maps less
export function weight(verdicts, key, value) {
  const n = (v) => verdicts.filter((q) => q.verdict === v && q.picks?.[key] === value).length;
  return (1 + n('keep')) / (1 + 2 * n('bin'));
}
function pick(r, verdicts, key, values) {
  const w = values.map((v) => weight(verdicts, key, v));
  let x = r() * w.reduce((a, b) => a + b, 0);
  return values[w.findIndex((q) => (x -= q) < 0)] ?? values[values.length - 1];
}

function plan(r, base, theme, verdicts, want = {}) {
  // drawn first in every case, so a seed gives the same map with or without the asked-for picks
  const drawn = { tunnel: pick(r, verdicts, 'tunnel', Object.keys(TUNNELS)), cave: pick(r, verdicts, 'cave', Object.keys(CAVE_HOLDS)), high: pick(r, verdicts, 'high', Object.keys(HIGH_GROUND)) };
  for (const [key, from] of [['tunnel', TUNNELS], ['cave', CAVE_HOLDS], ['high', HIGH_GROUND]]) if (want[key] && !from[want[key]]) throw new Error('unknown ' + key + ' ' + want[key] + ' (' + Object.keys(from).join(', ') + ')');
  const picks = { tunnel: want.tunnel ?? drawn.tunnel, cave: want.cave ?? drawn.cave, high: want.high ?? drawn.high };
  const jitter = (n) => Math.round((r() * 2 - 1) * n);
  const [from, to] = TUNNELS[picks.tunnel];
  const caves = structuredClone(PLAN.caves);
  caves.halls[0] = rect('cave', from, 24, to, 36);
  caves.mouths[0] = rect('mouth', from - 18, 24, from, 36);
  caves.mouths[1] = rect('mouth', to, 24, to + 18, 36);
  const arms = PLAN.arms.map((a) => ({ path: a.path.map(([x, y], i) => [x + jitter(i === 0 || i === a.path.length - 1 ? 2 : 5), y + jitter(2)]), r: a.r + jitter(2), h: a.h + jitter(2) }));

  // pockets: each side draws its own from what suits the place
  const fill = THEMES[theme].fill;
  const placed = { [-1]: [], [1]: [] };
  const probe = structuredClone(base);
  probe.terrain.network.tunnels = { ...probe.terrain.network.tunnels, halls: [], ramps: [], caves };
  probe.terrain.network.ridges = [...(probe.terrain.network.ridges ?? []), ...arms];
  const box = (name, [x, y]) => { const [[x0, x1], [y0, y1]] = boxOf(THINGS[name]); return [x + x0, x + x1, y + y0, y + y1]; };
  const clash = (a, b) => a[0] < b[1] + 0.5 && a[1] > b[0] - 0.5 && a[2] < b[3] + 0.5 && a[3] > b[2] - 0.5;
  // level for three metres beyond the group too (a bench is longer than its box says), so nothing leans into a bank
  const level = (d, [x0, x1, y0, y1], side) => {
    for (let i = 0; i <= 6; i++) for (let j = 0; j <= 6; j++) {
      const x = x0 - 3 + (x1 - x0 + 6) * i / 6, y = y0 - 3 + (y1 - y0 + 6) * j / 6;
      if (Math.abs(heightAt(d, side * Math.abs(x), y)) > 0.35) return false;
    }
    return true;
  };
  const pockets = PLAN.pockets.map(([centre], i) => {
    const j = [jitter(1), jitter(1)];
    const at = i === 2 ? [centre[0] + 2, centre[1]] : [centre[0] + j[0], centre[1] + j[1]];   // the power plant reaches towards the old third spot
    const names = [-1, 1].map((side) => {
      const pool = (i < 2 ? fill.filter((f) => TENTS.includes(f)) : fill.filter((f) => !TENTS.includes(f) || f === 'shed')).filter((f) => !(ONCE.includes(f) && placed[side].some((p) => p.name === f)));
      // behind the power plant (the third pocket) only the generator: GDI's building reaches into that spot and wider things end up inside it
      const choices = i === 2 ? ['generator'] : pool.length ? pool : ['tent'];
      const used = (f) => placed[side].filter((p) => p.name === f).length;
      // the least used so far first, then chance
      const order = choices.map((f) => ({ f, k: used(f) + r() / weight(verdicts, 'theme ' + theme + ' holds', f) })).sort((a, b) => a.k - b.k).map((q) => q.f);
      const name = order.find((f) => !fits(probe, THINGS[f], at, side) && level(probe, box(f, at), side) && !placed[side].some((p) => clash(p.box, box(f, at))));
      if (name) placed[side].push({ name, box: box(name, at) });
      return name ?? null;
    });
    return [at, ...names];
  }).filter(([, g, n], i) => g && n && !(want.pockets === 'tents' && !TENTS.includes(g)));   // 28 Dec (the owner: "stop randomly just placing objects"): the map maker keeps the tents by the barracks, not the drums and pallets
  return { picks, parts: { caves, arms, pockets, inside: CAVE_HOLDS[picks.cave] } };
}

export const onBank = (d, m) => {
  if (m.pocket || m.landmark || m.under !== undefined || !/^dsp_rock/i.test(m.model)) return false;
  const h = [-3, 0, 3].flatMap((a) => [-3, 0, 3].map((b) => heightAt(d, m.at[0] + a, m.at[1] + b)));
  return Math.max(...h) - Math.min(...h) > 1;
};

// loose rocks, crates and bushes the new shapes have buried or left on a bank are taken away (the same check the build uses)
function tidy(d, base) {
  const around = (m) => [-1.5, 0, 1.5].flatMap((a) => [-1.5, 0, 1.5].map((b) => [m.at[0] + a, m.at[1] + b]));
  const banked = (m) => {
    if (m.pocket || m.landmark || m.under !== undefined || /rock|pine|^VDX|^e_/i.test(m.model)) return false;
    const now = around(m).map((p) => heightAt(d, ...p));
    return Math.max(...now) - Math.min(...now) > 0.3 && around(m).some((p, i) => Math.abs(now[i] - heightAt(base, ...p)) > 0.2);
  };
  const bad = new Set(checkPlacement(d).filter((p) => /floating|sunk|uneven/.test(p.kind)).map((p) => p.what + '@' + p.at));
  // a boulder on a bank goes from both sides, so the teams stay the same
  const buried = new Set(d.models.filter((m) => onBank(d, m)).map((m) => m.model + '@' + Math.abs(m.at[0]) + ',' + m.at[1]));
  d.models = d.models.filter((m) => m.pocket || m.landmark || (!bad.has(m.model + '@' + m.at) && !banked(m) && !buried.has(m.model + '@' + Math.abs(m.at[0]) + ',' + m.at[1])));
}

export function problems(d) {
  const out = [], N = d.terrain.network, h = (x, y) => heightAt(d, x, y);
  const mid = (q) => [(q.min[0] + q.max[0]) / 2, (q.min[1] + q.max[1]) / 2];
  for (const side of [-1, 1]) {
    for (const m of N.tunnels.caves.mouths.filter((q) => !q.window)) { const [x, y] = mid(m); if (Math.abs(h(side * Math.abs(x), y)) > 0.4) out.push('tunnel mouth not level'); }
    for (const c of N.tunnels.caves.halls.filter((q) => !q.open && !q.sunk)) { const [x, y] = mid(c); if (h(side * Math.abs(x), y) <= (c.h ?? N.tunnels.caves.h) + (c.joined ? caveFloor(c, x, y) : 0)) out.push('no hill over a tunnel'); }
  }
  for (let y = -100; y <= 80; y += 4) {
    const closed = [-214, -208, -202, -196, -190].some((x) => h(x + slideOf(d), y) > 4) || d.extra_models.some((m) => /wall|tower/.test(m.model) && m.at[0] < 0 && Math.abs(m.at[0] + 206 - slideOf(d)) < 6 && Math.abs(m.at[1] - y) < 7);
    if (!closed && !(y >= -96 && y <= -70) && !(y >= 22 && y <= 38)) out.push('front open at y ' + y);
  }
  for (const t of d.turrets) if (Math.abs(h(t[0], t[1])) > 0.6) out.push('turret not on level ground');
  for (const k of (N.tracks ?? []).filter((t) => !t.drive)) for (let i = 0; i + 1 < k.path.length; i++) {
    const [ax, ay] = k.path[i], [bx, by] = k.path[i + 1], n = Math.ceil(Math.hypot(bx - ax, by - ay) / 8);
    for (let s = 0; s <= n; s++) if (h(ax + (bx - ax) * s / n, ay + (by - ay) * s / n) > 2.5) out.push('high ground over a road');
  }
  if (footing(d).length) out.push('a mission piece does not stand on the ground');
  out.push(...siege(d).problems);
  return [...new Set(out)];
}

// two or three saved landmarks (landmarks/*.json), or the ones asked for. Ones that do not fit beside each other are skipped.
function landmarksFor(r, design, picks, want, verdicts) {
  const all = presets();
  if (want.landmarks) {
    let d = design;
    const names = want.landmarks === 'none' ? [] : want.landmarks.split(',');
    // the harvest crater has only one place it can go, so it is put down first
    const found = names.map((name) => all.find((p) => p.name === name) ?? (() => { throw new Error('no landmark called ' + name); })());
    const refused = found.filter((p) => p.status === 'no').map((p) => p.name);
    if (refused.length) throw new Error('marked do not use: ' + refused.join(', '));
    const choices = (p) => (KINDS[p.kind].sites ?? Object.keys(SITES)).length;
    for (const p of [...found].sort((a, b) => choices(a) - choices(b))) d = addWhereFree(d, p);
    return { d, names };
  }
  let d = design;
  const names = [], left = all.filter(atRandom), count = 2 + Math.floor(r() * 2);
  while (left.length && names.length < count) {
    const name = pick(r, verdicts, 'landmark', left.map((p) => p.name)), p = left.splice(left.findIndex((q) => q.name === name), 1)[0];
    if (p.kind === 'harvest crater' && !['mounds', 'north ridge'].includes(picks.high)) continue;   // high ground would sit on the harvester's way
    if (names.some((n) => all.find((q) => q.name === n).kind === p.kind)) continue;
    try {
      const next = addLandmark(d, p);
      if (landmarkProblems(next).length) continue;
      d = next; names.push(name);
    } catch { /* it does not fit beside what is there */ }
  }
  return { d, names };
}

export function vary(base, seed, want = {}, verdicts = []) {
  const refused = [];
  for (let attempt = 0; attempt < 12; attempt++) {
    const r = random(seed * 97 + attempt);
    const theme = want.theme ?? pick(r, verdicts, 'theme', Object.keys(THEMES));
    if (!THEMES[theme]) throw new Error('unknown theme ' + theme + ' (' + Object.keys(THEMES).join(', ') + ')');
    const time = want.time ?? pick(r, verdicts, 'time', ['day', 'day', 'day', 'dusk', 'night']);
    const { picks, parts } = plan(r, base, theme, verdicts, want);
    const high = HIGH_GROUND[picks.high];
    const start = structuredClone(base);
    start.terrain.network.lookouts = [...(start.terrain.network.lookouts ?? []), ...structuredClone(high.lookouts ?? [])];
    start.terrain.network.ridges = [...(start.terrain.network.ridges ?? []), ...structuredClone(high.ridges ?? [])];
    // rocks and clutter the new high ground would bury are taken away first
    const clearOf = (m) => !m.at || Math.abs(heightAt(start, ...m.at) - heightAt(base, ...m.at)) < 0.3;
    start.models = (start.models ?? []).filter(clearOf);
    start.props = (start.props ?? []).filter(clearOf);
    const { design } = shape(start, parts);
    // a named harvest crater needs the south clear of high ground, so another high ground is picked
    if ((want.landmarks ?? '').includes('harvest') && !['mounds', 'north ridge'].includes(picks.high)) { refused.push('high ground on the harvester way'); continue; }
    const { d, names } = landmarksFor(r, dress(design, theme, time), picks, want, verdicts);
    tidy(d, base);
    const bad = [...problems(d), ...landmarkProblems(d)];
    if (checkPlacement(d).some((p) => /floating|sunk|uneven/.test(p.kind))) bad.push('something placed floats or is sunk');
    if (bad.length) { refused.push(picks.tunnel + ' tunnel, ' + picks.high + ': ' + bad.slice(0, 3).join(', ')); continue; }
    const holds = parts.pockets.map(([, g, n]) => g + '|' + n);
    d.vary = { seed, attempt, picks: { theme, time, ...picks }, holds, landmarks: names };
    return { design: d, refused };
  }
  throw new Error('no good layout for seed ' + seed + ': ' + refused.slice(0, 4).join('; '));
}

// a verdict on a whole map: its picks, and what stood in its pockets
export function judge(list, design, verdict, why = '') {
  if (!design.vary) throw new Error(design.name + ' was not made by vary-map');
  const holds = [...new Set(design.vary.holds.flatMap((p) => p.split('|')))];
  return [...list.filter((v) => v.map !== design.name), { map: design.name, verdict, why, picks: design.vary.picks },
    ...holds.map((f) => ({ map: design.name, verdict, picks: { ['theme ' + design.vary.picks.theme + ' holds']: f } })),
    ...(design.vary.landmarks ?? []).map((n) => ({ map: design.name, verdict, picks: { landmark: n } }))];
}

export function describe(d) {
  const p = d.vary.picks;
  return p.theme + ' by ' + p.time + ', ' + p.tunnel + ' tunnel, back cave holds ' + p.cave + ', high ground: ' + p.high + '; landmarks: ' + ((d.vary.landmarks ?? []).join(', ') || 'none') + '; pockets (GDI|Nod): ' + d.vary.holds.join(', ');
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const [what, name, ...rest] = process.argv.slice(2);
  const file = (n) => here('designs/' + n + '.design.json'), store = here('map-verdicts.json');
  try {
    if (!['make', 'keep', 'bin'].includes(what) || !/^[a-z0-9][a-z0-9-]{0,39}$/.test(name ?? '')) throw new Error('usage: node vary-map.mjs make <new name> [seed=N] [theme=x] [time=x] [base=x] | keep|bin <name> ["why"]');
    if (what === 'make') {
      if (fs.existsSync(file(name))) throw new Error('design ' + name + ' already exists (use a new name)');
      const want = Object.fromEntries(rest.map((a) => a.split('=')));
      const seed = Number(want.seed ?? Math.floor(Math.random() * 100000));
      const { design, refused } = vary(readJson(file(want.base ?? BASE)), seed, want, readJson(store, []));
      design.name = name;
      design.note = 'vary-map.mjs seed ' + seed;
      fs.writeFileSync(file(name), JSON.stringify(design, null, 1));
      console.log('wrote designs/' + name + '.design.json (seed ' + seed + ', ' + refused.length + ' picks thrown away)');
      console.log(describe(design));
    } else {
      fs.writeFileSync(store, JSON.stringify(judge(readJson(store, []), readJson(file(name)), what, rest.join(' ')), null, 1));
      console.log(what + ': ' + name);
    }
  } catch (e) { console.log('FAILED: ' + e.message); process.exit(1); }
}
