// mission-lift.mjs (7 Dec 2026, the owner: "a program to lift all the structures out of the M0 maps to reuse"): one command, no AI needed.
//   1. whole models in every mission (barn, church, tower ...) that load as static objects
//   2. structures built into the level files (bridges, bunkers, labs, caves, containers ...): parts with the same name that touch
// Every find is checked (textures present, outline) and drawn. Cut structures are written to preset-library/lifted.json, so a design can
// use one by name: extra_models: [{ "from": "M05", "model": "m05-bridge-1", "at": [x, y], "solid": true }]
// Usage: node mission-lift.mjs [--sheets <folder>]     writes preset-library/lifted.json and lifted-catalogue.md
import { readdirSync, readFileSync, writeFileSync, mkdirSync, existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { join } from 'node:path';
import { listMeshes } from './w3d-move.mjs';
import { liftMeshes, loadMissionModels } from './mission-models.mjs';
import { renderSheet } from './house-view.mjs';
import { seeThrough, triangles } from './see-through.mjs';

const here = (p) => fileURLToPath(new URL(p, import.meta.url));
const GAME = here('../game-data');
export const CATEGORIES = [['bridge', /brid/i], ['furniture', /bunk(?!er)|bbed|desk|chair|table/i], ['bunker', /bunker|pillbox/i], ['container', /contain|cargo|crate|ship/i], ['laboratory', /lab(?!el)|resear/i], ['cave', /cave|stalag/i],
  ['tunnel', /tunn/i], ['tower', /tower|silo/i], ['gate-wall', /gate|wall|fence/i], ['house', /hous|barn|hut|shed|shack|cabin|chur|cath|tent|ruin/i], ['vehicle', /truck|jeep|boat|tank|sub$|heli|plane|train|tram/i],
  ['light', /lamp|light|lantern/i], ['dock-pipe', /dock|pier|pipe|tram|rail/i], ['stairs', /stair|ladder|ramp|elev|lift/i]];
export const category = (name) => CATEGORIES.find(([, re]) => re.test(name))?.[0] ?? null;
const SKIP_MODEL = /^(h_|v_|x\d|xg_|vx|sfx|o_bil|f_|lavaball|ev_|l6_fall|l6_floor)|vis|collision|door|_exp|waves|trees|_dam|emis|_lts|missile|rocket|loop|test/i;
const LEVEL = /^(lvl_|l\d\d(_ints)?\.|l4_ext|cht_(ext|int)|l08_.*_lm|terr_|mx0_)/i;

// parts of one name family that are within gap metres of each other form one structure
export function cluster(meshes, gap = 2) {
  const near = (a, b) => [0, 1, 2].every((k) => a.min[k] <= b.max[k] + gap && b.min[k] <= a.max[k] + gap);
  const groups = [];
  for (const m of meshes) {
    const touching = groups.filter((g) => g.some((o) => near(o, m)));
    const merged = [m, ...touching.flat()];
    for (const g of touching) groups.splice(groups.indexOf(g), 1);
    groups.push(merged);
  }
  return groups;
}
const box = (ms) => ({ min: [0, 1, 2].map((a) => Math.min(...ms.map((m) => m.min[a]))), max: [0, 1, 2].map((a) => Math.max(...ms.map((m) => m.max[a]))) });
const sizeOf = (ms) => { const b = box(ms); return [0, 1, 2].map((a) => +(b.max[a] - b.min[a]).toFixed(1)); };
// m2 of drawn surface: a handful of scattered slivers is not a structure
export const surface = (data) => triangles(data).reduce((sum, { v: [a, b, c] }) => { const u = [0, 1, 2].map((k) => b[k] - a[k]), w = [0, 1, 2].map((k) => c[k] - a[k]); return sum + Math.hypot(u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]) / 2; }, 0);

export function lift(sheetDir) {
  const missions = readdirSync(join(GAME, 'mixes')).filter((d) => /^M\d\d__Data$/i.test(d)).map((d) => d.slice(0, 3)).sort();
  const catalogue = {}, models = [], dropped = [], seen = new Set();
  const listFile = here('preset-library/lifted.json');
  for (const from of missions) {
    const dir = join(GAME, 'mixes', from + '__Data'), files = readdirSync(dir).filter((f) => /\.w3d$/i.test(f));
    for (const f of files) {
      const stem = f.slice(0, -4).toLowerCase();
      if (LEVEL.test(f) || SKIP_MODEL.test(stem) || seen.has(stem)) continue;
      try {
        const r = loadMissionModels([{ from, model: stem, at: [0, 0] }], GAME), p = r.placements[0], size = sizeOf(p.meshes);
        const data = r.files.find((x) => x.name.toLowerCase() === stem + '.w3d').data, tris = triangles(data).length;
        if (Math.max(size[0], size[1]) < 4 || Math.max(size[0], size[1]) > 90 || tris < 60) continue;
        seen.add(stem);
        models.push({ from, model: stem, category: category(stem) ?? 'other', size, tris, data });
      } catch (e) { dropped.push(from + ' ' + stem + ': ' + e.message.split(': ').slice(1).join(': ').slice(0, 90)); }
    }
    for (const f of files.filter((x) => LEVEL.test(x)).sort()) {
      const donor = readFileSync(join(dir, f)), families = new Map();
      for (const m of listMeshes(donor)) {
        const family = m.name.replace(/([-_.#~]?\d+)+$/, ''), kind = category(family);
        if (kind) { if (!families.has(family)) families.set(family, { kind, list: [] }); families.get(family).list.push(m); }
      }
      for (const [family, { kind, list }] of families) {
        for (const group of cluster(list)) {
          const size = sizeOf(group), names = group.map((m) => m.name);
          if (Math.max(size[0], size[1]) < 3 || Math.max(size[0], size[1]) > 70 || size[2] < 0.8) continue;
          const shape = kind + ':' + size.map(Math.round).join('x');
          if (seen.has(shape)) continue;
          const n = Object.values(catalogue).filter((c) => c.category === kind && c.from === from).length + 1;
          const stem = (from + '-' + kind.split('-')[0].slice(0, 7) + '-' + n).toLowerCase().slice(0, 15);
          const data = liftMeshes(donor, group, stem), tris = triangles(data).length;
          if (tris < 24 || surface(data) < 15 || new Set(names).size !== names.length) continue;
          seen.add(shape);
          catalogue[from + ':' + stem] = { from, file: f.toLowerCase(), family, category: kind, size, tris, meshes: names, data };
        }
      }
    }
  }
  // keep only cuts that really load in a build (textures resolve), then check walls
  mkdirSync(here('preset-library'), { recursive: true });
  writeFileSync(listFile, JSON.stringify(Object.fromEntries(Object.entries(catalogue).map(([k, { data, ...v }]) => [k, v]))));
  const rows = [];
  for (const [key, c] of Object.entries(catalogue)) {
    try { loadMissionModels([{ from: c.from, model: key.split(':')[1], at: [0, 0] }], GAME); rows.push({ from: c.from, model: key.split(':')[1], ...c }); }
    catch (e) { dropped.push(key + ': ' + e.message.slice(0, 100)); delete catalogue[key]; }
  }
  writeFileSync(listFile, JSON.stringify(Object.fromEntries(Object.entries(catalogue).map(([k, { data, ...v }]) => [k, v])), null, 1));
  const all = [...models, ...rows];
  for (const p of all) p.oneSided = p.tris <= 6000 ? Math.max(...Object.values(seeThrough(triangles(p.data), 1))) : null;
  writeFileSync(here('preset-library/lifted-catalogue.md'), ['# Structures lifted from the missions (made by mission-lift.mjs; do not edit by hand)', '',
    'Use: `extra_models: [{ "from": "<mission>", "model": "<name>", "at": [x, y], "solid": true }]`. "one-sided" = % of side views that look through a wall (over 2 needs outside walls). None of these is approved until seen in game.', '',
    '| category | mission | name | size m (x y z) | triangles | one-sided % | picture |', '|---|---|---|---|---|---|---|',
    ...all.sort((a, b) => a.category.localeCompare(b.category) || a.from.localeCompare(b.from)).map((p, i, list) => {
      const k = list.filter((q) => q.category === p.category).indexOf(p);
      return `| ${p.category} | ${p.from} | ${p.model} | ${p.size.join(' x ')} | ${p.tris} | ${p.oneSided ?? 'not run'} | ${p.category}-${Math.floor(k / 12) + 1} #${(k % 12) + 1} |`;
    }), '', '## Not liftable', '', ...dropped.map((d) => '- ' + d), ''].join('\n'));
  if (sheetDir) {
    mkdirSync(sheetDir, { recursive: true });
    const dds = (from) => (n) => { const f = join(GAME, 'mixes', from + '__Data', n.replaceAll('\\', '_')); return existsSync(f) ? readFileSync(f) : null; };
    for (const kind of new Set(all.map((p) => p.category))) {
      const list = all.filter((p) => p.category === kind);
      for (let s = 0; s * 12 < list.length; s++) renderSheet(list.slice(s * 12, s * 12 + 12).map((p) => ({ name: p.model, data: p.data, from: p.from })), (n) => { for (const from of new Set(list.slice(s * 12, s * 12 + 12).map((p) => p.from))) { const b = dds(from)(n); if (b) return b; } return null; }, join(sheetDir, `${kind}-${s + 1}.png`), 360, 270, [35], 4);
    }
  }
  const count = {}; for (const p of all) count[p.category] = (count[p.category] ?? 0) + 1;
  return { models: models.length, cut: rows.length, dropped: dropped.length, count };
}

if (process.argv[1] && /mission-lift\.mjs$/.test(process.argv[1])) {
  const i = process.argv.indexOf('--sheets');
  console.log(JSON.stringify(lift(i > 0 ? process.argv[i + 1] : here('../map-system/lifted-pictures'))));
}
