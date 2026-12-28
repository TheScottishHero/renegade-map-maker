// apply-preset.mjs (7 Dec 2026): put saved presets (preset-library/*.json) onto a copy of a design. The placing is all here, so a person,
// Claude, Codex or the local AI gets the SAME map from the same request.
// Sites are searched: flat over the whole disc, clear of pads, tracks, tunnels, Tiberium, non-pine props and earlier presets. Pines in a site are removed.
// Usage: node apply-preset.mjs <base design> <new design> <preset>:<west|east> [...] [--force]
//        node apply-preset.mjs --list
// Exit: 0 written, 1 no site or bad request, 2 usage.
import fs from 'node:fs';
import { openness } from './outline.mjs';
import { createHash } from 'node:crypto';
import { drawnMeshes } from './drawn-meshes.mjs';
import { heightAt } from './terrain-field.mjs';
import { layout } from './network-map.mjs';
import { loadDesignFile } from './check-object-placement.mjs';

const here = new URL('./', import.meta.url);
export const listPresets = () => fs.readdirSync(new URL('preset-library/', here)).filter((f) => f.endsWith('.json') && f !== 'building-models.json' && f !== 'skins.json')
  .map((f) => JSON.parse(fs.readFileSync(new URL('preset-library/' + f, here), 'utf8'))).filter((p) => p.id);
export const skins = () => JSON.parse(fs.readFileSync(new URL('preset-library/skins.json', here), 'utf8'));
export const lockDir = new URL('preset-library/signed/', here);
export const presetHash = (p) => createHash('sha256').update(JSON.stringify(p) + JSON.stringify((p.parts ?? []).map((h) => (h.skin ? skins()[h.skin] : null)))).digest('hex').slice(0, 16);
// how far a prop's lowest point sits below its origin, from the real model, so it stands on the ground
const lift = (model) => +(-Math.min(...drawnMeshes(fs.readFileSync(new URL('../game-data/Archive/always/' + model + '.w3d', here))).map((m) => m.min[2]))).toFixed(3);
const designPath = (n) => new URL('designs/' + n + '.design.json', here);

// 7 Dec: the design's own props. Loose rocks and tank traps on a preset site are removed (a boulder stood inside the bunker yard);
// anything built (bunkers, lamps) is something the site must keep clear of.
export const CLUTTER = /^(ROCK|LRG|HEDGHOG|FOOTBLCK|BARR)$/i;
const rectD = (r, x, y) => Math.hypot(Math.max(r.min[0] - x, 0, x - r.max[0]), Math.max(r.min[1] - y, 0, y - r.max[1]));
const segD = (p, a, b) => { const dx = b[0] - a[0], dy = b[1] - a[1], l = dx * dx + dy * dy, t = l ? Math.max(0, Math.min(1, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / l)) : 0; return Math.hypot(p[0] - a[0] - t * dx, p[1] - a[1] - t * dy); };

export function siteFinder(d, { level = false } = {}) {
  if (!d.terrain?.network) throw new Error('presets need a tunnel-first (terrain.network) design for now');
  const L = layout(d), N = d.terrain.network, ex = d.extent;
  const rects = [...(d.terrain.flat ?? []).filter((f) => !/^site-/.test(f.key || '')), ...L.halls, ...L.caves, ...L.ramps, ...L.mouths, ...L.entrances.flatMap((e) => [e.porch, e.body])];
  const paths = [...(N.tracks ?? []), ...(N.clear ?? []), ...(d.terrain.roads ?? [])].map((t) => t.path).filter(Boolean);
  const points = [...(d.models ?? []).filter((m) => !/pine/i.test(m.model)).map((m) => m.at), ...(d.spawners ?? []).map((s) => s.at)].filter(Boolean);
  points.push(...(d.props ?? []).filter((q) => q.at && !CLUTTER.test(q.group)).map((q) => q.at));
  const tib = [d.tiberium, ...(d.tiberium_fields ?? [])].flat().filter(Boolean).map((t) => (Array.isArray(t) ? t : t.c ?? t.at)).filter(Boolean);
  const clearance = (x, y, taken) => {
    let c = Math.min(ex.x - Math.abs(x) - 46, ex.y - Math.abs(y) - 46);
    // a shaped map: only on its open ground, never dug into the mountain between the roads
    if (N.outline) c = Math.min(c, openness({ ...N.outline, needs: [] }, x, y) + 4);
    for (const px of [x, -x]) {   // tunnels, pads and tracks are mirrored: test both sides
      for (const r of rects) c = Math.min(c, rectD(r, px, y) - 4);
      for (const p of paths) for (let i = 1; i < p.length; i++) c = Math.min(c, segD([px, y], p[i - 1], p[i]) - 10);
      for (const t of tib) c = Math.min(c, Math.hypot(px - t[0], y - t[1]) - 34);
    }
    for (const p of points) c = Math.min(c, Math.hypot(x - p[0], y - p[1]) - 3);
    // 13 Dec: rock mounds, lookouts and ridges are added after levelling, so a levelled site must keep clear of them (mirrored too)
    for (const px of [x, -x]) {
      for (const m of [...(N.rocks ?? []), ...(N.lookouts ?? [])]) if (m.c) c = Math.min(c, Math.hypot(px - m.c[0], y - m.c[1]) - (m.r ?? 5) - 14);
      for (const g of N.ridges ?? []) for (let i = 1; i < (g.path?.length ?? 0); i++) c = Math.min(c, segD([px, y], g.path[i - 1], g.path[i]) - (g.r ?? 10) - 10);
    }
    for (const q of taken) c = Math.min(c, Math.hypot(x - q.c[0], y - q.c[1]) - q.r - 4);
    return c;
  };
  const flatDisc = (cx, cy, r) => {
    let lo = 1e9, hi = -1e9;
    for (let dx = -r; dx <= r; dx += 2) for (let dy = -r; dy <= r; dy += 2) {
      if (Math.hypot(dx, dy) > r) continue;
      const z = heightAt(d, cx + dx, cy + dy); lo = Math.min(lo, z); hi = Math.max(hi, z);
      if (hi - lo > 0.3) return false;
    }
    return true;
  };
  return (side, { radius, minRadius }, taken = []) => {
    let best = null;
    for (let x = 40; x <= ex.x - 60; x += 4) for (let y = -ex.y + 50; y <= ex.y - 50; y += 4) {
      const wx = side * x, c = clearance(wx, y, taken);
      if (c < minRadius || (best && c <= best.r)) continue;
      const r = Math.min(c, radius);
      if (best && r <= best.r) continue;
      // 13 Dec (the owner: "if it's not flat make it flat for it to fit"): level=true keeps the clearest spot and asks for a flat pad
      if (!level && !flatDisc(wx, y, r)) continue;
      best = { c: [wx, y], r, level: level && !flatDisc(wx, y, r) };
    }
    return best;
  };
}

// requests: [{ preset, side: 'west'|'east' }]. d is the plain design (as on disk) and is not changed.
export function applyPresets(d, loaded, requests, { ignoreLocks = false, level = false } = {}) {
  const presets = new Map(listPresets().map((p) => [p.id, p])), find = siteFinder(loaded, { level }), out = structuredClone(d), placed = [];
  const taken = (loaded.terrain?.clear_sites ?? []).filter((q) => q.c).map((q) => ({ c: q.c, r: q.r ?? 14 }));   // never on top of an outpost that is already there
  for (const q of requests) {
    const p = presets.get(q.preset);
    if (!p) throw new Error('unknown preset "' + q.preset + '". Known: ' + [...presets.keys()].join(', '));
    if (q.side !== 'west' && q.side !== 'east') throw new Error('side must be west or east, got "' + q.side + '"');
    const site = find(q.side === 'west' ? -1 : 1, { radius: p.kind === 'lake' ? p.radius : Math.max(p.radius, 30), minRadius: p.minRadius }, taken);
    if (!site) throw new Error('no clear flat site on the ' + q.side + ' side for ' + p.id);
    const lockFile = new URL(p.id + '.json', lockDir);
    if (!ignoreLocks && fs.existsSync(lockFile) && JSON.parse(fs.readFileSync(lockFile, 'utf8')).preset !== presetHash(p)) throw new Error('signed-off preset "' + p.id + '" has been changed since it was approved');
    taken.push(site);
    if (site.level) (out.terrain.flat ??= []).push({ key: 'site-' + p.id + '-' + q.side, min: [+(site.c[0] - site.r - 4).toFixed(1), +(site.c[1] - site.r - 4).toFixed(1)], max: [+(site.c[0] + site.r + 4).toFixed(1), +(site.c[1] + site.r + 4).toFixed(1)], inset: 4 });
    // a lake may also carry parts (7 Dec: a wall round a pond), so it gets both
    if (p.kind === 'lake') (out.terrain.lakes ??= []).push({ c: site.c, r: site.r, depth: Math.min(p.depth, site.r * 0.1) });
    if (p.parts) {
      const s = Math.min(1, site.r / p.radius);
      (out.terrain.clear_sites ??= []).push({ id: p.id, c: site.c, r: site.r });
      (out.extra_models ??= []).push(...p.parts.map((h) => ({ from: h.from, model: h.model, at: [+(site.c[0] + h.offset[0] * s).toFixed(1), +(site.c[1] + h.offset[1] * s).toFixed(1)], yaw: h.yaw, solid: h.solid ?? true, ...(h.skin ? { skin: skins()[h.skin] } : {}) })));
      // z is the height in the world: the ground of the site, plus the floor the thing stands on inside a building (up)
      const floor = p.props?.length || p.parts.some((h) => h.below) ? heightAt(loaded, ...site.c) : 0;
      // below: an underground piece keeps its own origin at the ground of the site instead of being sat on its lowest point
      for (const m of out.extra_models.slice(-p.parts.length).filter((_, i) => p.parts[i].below)) Object.assign(m, { z: +floor.toFixed(3), anchor: [0, 0, 0] });
      out.models.push(...(p.props ?? []).map((q) => ({ model: q.model, at: [+(site.c[0] + q.offset[0] * s).toFixed(2), +(site.c[1] + q.offset[1] * s).toFixed(2)], deg: q.deg, z: +(floor + lift(q.model) + (q.up ?? 0)).toFixed(3), sink: 0, ...(q.up < -1 ? { under: +(floor + q.up).toFixed(3) } : {}) })));   // under: the surface it rests on below ground
    }
    placed.push({ preset: p.id, side: q.side, ...site });
  }
  // mirrored too, so both teams lose the same cover
  if (out.props) out.props = out.props.filter((q) => !(q.at && CLUTTER.test(q.group) && taken.some((s) => Math.hypot(Math.abs(q.at[0]) - Math.abs(s.c[0]), q.at[1] - s.c[1]) < s.r + 3)));
  out.models = (out.models ?? []).filter((m) => !(/pine/i.test(m.model) && taken.some((q) => Math.hypot(m.at[0] - q.c[0], m.at[1] - q.c[1]) < q.r + 3)));
  return { design: out, placed };
}

export function buildDesign(base, name, requests, { force = false } = {}) {
  if (!/^[a-z0-9][a-z0-9-]{0,39}$/.test(name)) throw new Error('design name must be lower case letters, digits and dashes');
  if (!force && fs.existsSync(designPath(name))) throw new Error('design ' + name + ' already exists (use a new name)');
  const d = JSON.parse(fs.readFileSync(designPath(base), 'utf8').replace(/^﻿/, ''));
  const { design, placed } = applyPresets(d, loadDesignFile(base), requests);
  design.name = name;
  design.note = 'Presets on ' + base + ': ' + requests.map((q) => q.preset + ' ' + q.side).join(', ');
  fs.writeFileSync(designPath(name), JSON.stringify(design, null, 1));
  return placed;
}

if (process.argv[1] && /apply-preset\.mjs$/.test(process.argv[1])) {
  const args = process.argv.slice(2).filter((a) => a !== '--force');
  if (args[0] === '--list') { for (const p of listPresets()) console.log(p.id.padEnd(20) + p.title); process.exit(0); }
  const [base, name, ...req] = args;
  if (!base || !name || !req.length) { console.log('USAGE: node apply-preset.mjs <base design> <new design> <preset>:<west|east> [...] [--force]'); process.exit(2); }
  try {
    for (const p of buildDesign(base, name, req.map((r) => ({ preset: r.split(':')[0], side: r.split(':')[1] })), { force: process.argv.includes('--force') }))
      console.log(`placed ${p.preset} on the ${p.side}: centre ${p.c.join(',')} radius ${p.r.toFixed(1)}`);
    console.log('wrote designs/' + name + '.design.json');
  } catch (e) { console.log('FAILED: ' + e.message); process.exit(1); }
}
