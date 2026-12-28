// preset-view.mjs (7 Dec 2026): pictures of a saved preset, so a person or the local AI can see what was built. One view from
// above the ground, then one for each floor underground with the ceilings left off. The Mac's visual model says what it sees.
//   node preset-view.mjs <preset>          writes ../map-system/preset-views/<preset>.png
import fs from 'node:fs';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { meshes, renderSheet } from './house-view.mjs';
import { drawnMeshes } from './drawn-meshes.mjs';
import { findTexture } from './texture-find.mjs';
import { loadMissionModels } from './mission-models.mjs';

const here = (p) => fileURLToPath(new URL(p, import.meta.url));
const MAC = (process.env.MAP_AI_HOST_11434 ?? 'http://localhost:11434');

// floor heights below ground, deepest last: things more than 2.5 m apart in height are on different floors
export const floorsOf = (preset) => (preset.props ?? []).map((p) => p.up ?? 0).filter((u) => u < -1).sort((a, b) => a - b)
  .reduce((out, u) => (out.length && u - out.at(-1) < 2.5 ? out : [...out, u]), []).reverse();

const turned = (v, at, deg, z) => { const c = Math.cos(deg * Math.PI / 180), s = Math.sin(deg * Math.PI / 180); return v.map(([a, b, h]) => [at[0] + c * a - s * b, at[1] + s * a + c * b, z + h]); };

export function scene(preset) {
  const parts = preset.parts ?? [], out = [];
  const lib = loadMissionModels(parts.map((h) => ({ from: h.from, model: h.model, at: h.offset, yaw: h.yaw ?? 0, solid: true, ...(h.below ? { z: 0, anchor: [0, 0, 0] } : {}) })), here('../game-data'));
  for (const p of lib.placements) {
    const data = lib.files.find((f) => f.name.toLowerCase() === p.stem + '.w3d').data;
    out.push(...meshes(data).map((m) => ({ ...m, v: turned(m.v.map((v) => v.map((x, a) => x - p.anchor[a])), p.at, (p.yaw ?? 0) * 90, p.z ?? 0) })));
  }
  for (const q of preset.props ?? []) {
    const data = fs.readFileSync(here('../game-data/Archive/always/' + q.model + '.w3d')), drawn = drawnMeshes(data), by = new Map(drawn.map((m) => [m.name, m.verts]));
    const lift = -Math.min(...drawn.map((m) => m.min[2]));
    out.push(...meshes(data).filter((m) => by.has(m.name)).map((m) => ({ ...m, v: turned(by.get(m.name), q.offset, q.deg ?? 0, lift + (q.up ?? 0)) })));
  }
  const own = new Map(lib.files.map((f) => [f.name.toLowerCase(), f.data]));
  const texture = (n) => { if (own.has(n)) return Buffer.from(own.get(n)); const f = findTexture(n.replace(/\.(tga|dds)$/, ''), 'M01__Data')?.file; return f ? fs.readFileSync(f) : null; };
  return { out, texture };
}

const part = (list, keep) => list.map((m) => ({ ...m, t: m.t.filter((t) => t.every((i) => m.v[i]) && keep(Math.min(...t.map((i) => m.v[i][2])))) })).filter((m) => m.t.length);

export function view(id) {
  const preset = JSON.parse(fs.readFileSync(here('preset-library/' + id + '.json'), 'utf8').replace(/^﻿/, ''));
  const { out, texture } = scene(preset), floors = floorsOf(preset);
  const r = preset.radius ?? 30, ground = { v: [[-r, -r, -0.05], [r, -r, -0.05], [r, r, -0.05], [-r, r, -0.05]], t: [[0, 1, 2], [0, 2, 3]], names: [], colour: [196, 170, 120], attr: 0 };
  const views = [{ name: 'ground', meshes: [ground, ...part(out, (z) => z > -0.5)] }, ...floors.map((f, i) => ({ name: 'floor ' + (i + 1), meshes: part(out, (z) => z >= f - 0.6 && z < f + 2.5) }))];
  fs.mkdirSync(here('../map-system/preset-views/'), { recursive: true });
  const file = here('../map-system/preset-views/' + id + '.png');
  const drawn = renderSheet(views, texture, file, 900, 640, [255], 1, 1);
  return { file, views: views.map((v) => v.name), missing: drawn.missing };
}

async function look(file, title, floors) {
  try {
    // the Mac is optional: offline or asleep, say so at once instead of waiting
    if (!(await fetch(MAC + '/api/version', { signal: AbortSignal.timeout(4000) })).ok) throw new Error('not there');
    const r = await fetch(MAC + '/api/chat', { method: 'POST', signal: AbortSignal.timeout(600000), body: JSON.stringify({ model: 'qwen3-vl:8b-instruct', stream: false, options: { temperature: 0, num_ctx: 8192 },
      messages: [{ role: 'user', images: [fs.readFileSync(file).toString('base64')], content: 'These pictures show a place built for a game map, meant to be: ' + title + '. ' + (floors ? 'The first picture is above ground, the others are floors underground with ceilings removed. ' : '') + 'In three short sentences: what does it look like, what looks wrong or out of place, and SCORE n/10.' }] }) });
    return (await r.json()).message.content.trim();
  } catch (e) { return 'the Mac did not answer (' + e.message + ')'; }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const id = process.argv[2];
  if (!/^[a-z0-9][a-z0-9-]{0,39}$/.test(id ?? '')) { console.log('usage: node preset-view.mjs <preset>'); process.exit(2); }
  try {
    const r = view(id);
    console.log('picture ' + r.file + ' (' + r.views.join(', ') + ')' + (r.missing.length ? ' missing textures: ' + r.missing.join(' ') : ''));
    console.log('Mac says: ' + await look(r.file, id.replaceAll('-', ' '), r.views.length > 1));
  } catch (e) { console.log('FAILED: ' + e.message); process.exit(1); }
}
