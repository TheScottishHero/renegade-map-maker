// base-shape.mjs (8 Dec 2026, the owner: terrain round the bases so they are not so open, tunnels into the side of the terrain like
// Under and Volcano, tents and stores in the dead space, the same entrances and defences for GDI and Nod).
//   node base-shape.mjs <flat-or-ridged base design> <new design name>
// The ground is written for the west half and mirrored by network-map.mjs, so both teams get the same ways in. Walls and towers
// are mirrored here. What stands in the pockets may differ a little between the two teams.
// No tunnel goes below the ground: each is a level cave with a hill over it, which is why nothing hangs out under the map.
import fs from 'node:fs';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { heightAt } from './terrain-field.mjs';
import { THINGS, boxOf } from './zones.mjs';
import { drawnMeshes } from './drawn-meshes.mjs';

const here = (p) => fileURLToPath(new URL(p, import.meta.url));
const rect = (kind, x0, y0, x1, y1) => ({ kind, min: [x0, y0], max: [x1, y1] });

// west half. 1: a drive-through hill in the front of the base. 2: a Tiberium cave dug into the back ridge.
const CAVES = {
  h: 6,
  halls: [rect('cave', -190, 24, -130, 36), rect('cave', -344, 72, -336, 96), rect('cave', -354, 96, -326, 116)],
  mouths: [rect('mouth', -208, 24, -190, 36), rect('mouth', -130, 24, -112, 36), rect('mouth', -344, 58, -336, 72)],
};
// vary-map.mjs hands shape() its own versions of these
export const MOUTHS = [[-190, 30], [-130, 30], [-340, 72]];
// rock arms across the front; the gap left on the road is the main way in
const ARMS = [
  { path: [[-222, 90], [-206, 72], [-200, 50]], r: 18, h: 10 },
  { path: [[-198, 12], [-205, -14], [-206, -44]], r: 16, h: 10 },
  { path: [[-222, -102], [-204, -118]], r: 15, h: 9 },
];
// 25 Dec 2026, the owner: the base defences are the same on both sides: Nod an Obelisk and 2 turrets, GDI an
// Advanced Guard Tower and 2 guard towers. GDI used to have two towers more
const TURRETS = [[-180, -12], [-226, -78]];
// the road gate: a tower each side of the road, wall running from each into the rock
const GATE = [
  { from: 'M06', model: 'gdi-tower', at: [-206, -64], yaw: 0 },
  { from: 'M06', model: 'gdi-tower', at: [-206, -102], yaw: 0 },
  { from: 'M01', model: 'wall-short', at: [-206, -54], yaw: 1, z: 0 },
  { from: 'M01', model: 'wall-short', at: [-206, -112], yaw: 1, z: 0 },
];
// what fills the dead space, beside what it belongs to: [centre, GDI's, Nod's]
const POCKETS = [
  [[-249, 52], 'barracks tent', 'barracks tent'], [[-236, 52], 'tent', 'tent'],          // by the barracks
  [[-342, 36], 'generator', 'generator'], [[-343, 22], 'drum stack', 'drums'],          // behind the power plant
  [[-342, 6], 'tyres', 'drum stack'], [[-342, -10], 'drum stack', 'tyres'],           // by the vehicle works
  [[-292, 18], 'pallets', 'crates'],                                                    // stores
  [[-232, -22], 'sandbags', 'sandbags'], [[-232, 22], 'ammo', 'ammo'],                  // behind the front rock, by the defence
];
const CRYSTALS = [['dsp_ltibquad', -350, 112], ['dsp_mtibtriple', -331, 113], ['dsp_mtibtriple', -352, 101], ['dsp_mtibtriple', -329, 100], ['dsp_ltibquad', -340, 114], ['dsp_ltibquad', -351, 107], ['dsp_ltibquad', -329, 108]];

const lift = (model) => +(-Math.min(...drawnMeshes(fs.readFileSync(here('../game-data/Archive/always/' + model + '.w3d'))).map((m) => m.min[2]))).toFixed(3);
const mirrorPart = (p, side) => ({ ...p, at: [side * Math.abs(p.at[0]), p.at[1]], yaw: side < 0 ? p.yaw : ((/tower/.test(p.model) ? 6 : 4) - p.yaw) % 4 });

// does a group of things fit here: flat ground, off every building pad
export function fits(d, group, [cx, cy], side) {
  const [[x0, x1], [y0, y1]] = boxOf(group);
  for (let x = cx + x0; x <= cx + x1 + 0.01; x += (x1 - x0) / 4) for (let y = cy + y0; y <= cy + y1 + 0.01; y += (y1 - y0) / 4) {
    const wx = side * Math.abs(x);
    if (Math.abs(heightAt(d, wx, y)) > 0.35) return 'not flat';
    const pad = d.terrain.flat.find((f) => !/tib|spawn/.test(f.key) && wx > f.min[0] - 1 && wx < f.max[0] + 1 && y > f.min[1] - 1 && y < f.max[1] + 1);
    if (pad) return 'on ' + pad.key;
  }
  return null;
}

export const PLAN = { caves: CAVES, arms: ARMS, pockets: POCKETS, inside: CRYSTALS };

export function shape(base, plan = {}) {
  const { caves, arms, pockets, inside } = { ...PLAN, ...plan };
  const d = structuredClone(base), N = d.terrain.network;
  if (!N) throw new Error('needs a tunnel-first (terrain.network) design');
  N.tunnels.halls = []; N.tunnels.ramps = [];
  N.tunnels.caves = structuredClone(caves);
  // level ground under the gate towers (the old south ridge ran into one)
  N.clear = [...(N.clear ?? []), ...GATE.filter((g) => /tower/.test(g.model)).map((g) => ({ path: [g.at, g.at], w: 18 }))];
  N.ridges = [...(N.ridges ?? []), ...structuredClone(arms)];
  N.rocks = (N.rocks ?? []).filter((k) => !arms.some((a) => a.path.some((p) => Math.hypot(p[0] - k.c[0], p[1] - k.c[1]) < 30)));
  d.turrets = structuredClone(TURRETS);

  // anything loose that the new rock or a doorway has swallowed is taken away
  const moved = (m) => !m.at || Math.abs(heightAt(d, ...m.at) - heightAt(base, ...m.at)) < 0.3;
  const doorway = (m) => [...caves.mouths, ...caves.halls].some((r) => Math.abs(m.at[0]) > -r.max[0] - 3 && Math.abs(m.at[0]) < -r.min[0] + 3 && m.at[1] > r.min[1] - 3 && m.at[1] < r.max[1] + 3);
  const keep = (m) => !m.at || (moved(m) && !doorway(m) && !GATE.some((g) => Math.hypot(Math.abs(m.at[0]) + g.at[0], m.at[1] - g.at[1]) < 8));
  // the old map had boulders inside Nod's airstrip building, which reaches further than its pad
  d.models = (d.models ?? []).filter(keep).filter((m) => !(/rock/i.test(m.model) && m.at[0] > 268 && m.at[0] < 372 && m.at[1] > -112 && m.at[1] < -36));
  d.props = (d.props ?? []).filter(keep);

  // loose rocks and trees where a pocket goes are taken away too
  d.models = d.models.filter((m) => !(/rock|pine/i.test(m.model) && pockets.some(([c, a, b]) => { const box = boxOf(THINGS[m.at[0] < 0 ? a : b]); const r = Math.hypot(box[0][1] - box[0][0], box[1][1] - box[1][0]) / 2 + 4; return Math.hypot(Math.abs(m.at[0]) + c[0], m.at[1] - c[1]) < r; })));

  d.extra_models = [...(d.extra_models ?? [])];
  const skipped = [];
  for (const side of [-1, 1]) {
    for (const g of GATE) d.extra_models.push({ ...mirrorPart(g, side), solid: true, ...(/tower/.test(g.model) && side < 0 ? { skin: { 'ref_nodlogo.tga': 'ref_gdilogo.tga' } } : {}) });
    for (const [centre, gdi, nod] of pockets) {
      const name = side < 0 ? gdi : nod, group = THINGS[name], why = fits(d, group, centre, side);
      if (why) { skipped.push(name + ' at ' + [side * Math.abs(centre[0]), centre[1]] + ': ' + why); continue; }
      const at = (offset) => [+(side * (Math.abs(centre[0]) - offset[0])).toFixed(2), +(centre[1] + offset[1]).toFixed(2)];
      for (const p of group.parts ?? []) d.extra_models.push({ from: p.from, model: p.model, at: at(p.offset), yaw: p.yaw, solid: true });
      for (const q of group.props ?? []) d.models.push({ model: q.model, at: at(q.offset), deg: side < 0 ? q.deg : (360 - q.deg) % 360, z: lift(q.model), sink: 0, pocket: true });
    }
    for (const [model, x, y] of inside) d.models.push({ model, at: [side * Math.abs(x), y], deg: (Math.abs(x * 37 + y * 11)) % 360, z: lift(model), sink: 0, under: 0 });
  }
  return { design: d, skipped };
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const [from, name] = process.argv.slice(2);
  const file = (n) => here('designs/' + n + '.design.json');
  try {
    if (!from || !/^[a-z0-9][a-z0-9-]{0,39}$/.test(name ?? '')) throw new Error('usage: node base-shape.mjs <base design> <new design name>');
    if (fs.existsSync(file(name))) throw new Error('design ' + name + ' already exists (use a new name)');
    const { design, skipped } = shape(JSON.parse(fs.readFileSync(file(from), 'utf8').replace(/^﻿/, '')));
    design.name = name;
    design.note = 'base-shape.mjs on ' + from;
    fs.writeFileSync(file(name), JSON.stringify(design, null, 1));
    console.log('wrote designs/' + name + '.design.json' + (skipped.length ? '; did not fit: ' + skipped.join(', ') : ''));
  } catch (e) { console.log('FAILED: ' + e.message); process.exit(1); }
}
