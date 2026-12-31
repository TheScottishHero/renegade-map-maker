// object-ground-check.mjs (7 Dec 2026): ground check for OPEN-GROUND props in a BUILT map, using each model's real W3D mesh bounds.
// Covers every static object (rocks, blocks, barrels, fences, lanes, presets...) except:
//   - pine trunks (PINE_*): checked by check-snow-pines.mjs
//   - non-design objects inside a design pad (terrain.flat): buildings, base interiors, barns. Those are not open ground.
// Method: the model's bounding box (from W3D vertices, rotated by the object's 3x3 rotation, moved to its origin) gives the
// lowest point (bottom) and the footprint. Built terrain (top surface) is sampled at the footprint corners.
//   floating: bottom sits above the highest ground under the footprint by more than --tol
//   sunk:     bottom sits below the lowest ground under the footprint by more than --tol
//   uneven:   ground under the footprint varies by more than --uneven AND the bottom shows a gap on the low side
// Building parts (by name) are skipped; props the design places are checked even inside a pad.
// Usage: node object-ground-check.mjs <built mix> <design name> [--tol 0.3] [--uneven 1.0] [--json out.json]
// Exit: 0 PASS, 1 FAIL (flags listed), 2 cannot read input.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { readMix } from './mix-lib.mjs';
import { listStaticObjects } from './list-static-objects.mjs';
import { drawnMeshes } from './drawn-meshes.mjs';
import { loadGround } from './ground-height.mjs';
import { loadDesignFile } from './check-object-placement.mjs';
import { worldOf } from './vaults.mjs'; import { DOOR_Y } from './vault-pieces.mjs';
import { underEntry, allUnder, missionPiece } from './under-props.mjs';

const here = path.dirname(fileURLToPath(import.meta.url));
const ASSET_DIR = path.join(here, '..', 'game-data', 'Archive', 'always');

// Design pads (terrain.flat) are stored as {key, min:[x,y], max:[x,y]}. Objects inside a pad are indoor/base and skipped.
export function parsePads(d) {
  return (d.terrain?.flat || [])
    .filter((p) => Array.isArray(p.min) && Array.isArray(p.max))
    .map((p) => ({ key: p.key, x0: p.min[0], y0: p.min[1], x1: p.max[0], y1: p.max[1] }));
}

export function inPad(pads, x, y) {
  return pads.some((p) => x >= p.x0 && x <= p.x1 && y >= p.y0 && y <= p.y1);
}

// Model-space bounding box from the W3D meshes. Returns null when the file has no vertices.
export function modelBox(meshes) {
  const lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9];
  for (const m of meshes) for (let a = 0; a < 3; a++) { lo[a] = Math.min(lo[a], m.min[a]); hi[a] = Math.max(hi[a], m.max[a]); }
  return lo.some((v) => v > 1e8) ? null : { lo, hi };
}

// The 8 corners of the box in world space. rot is the object's row-major 3x3 rotation, at its world origin.
export function worldCorners(box, at, rot) {
  const out = [];
  for (const x of [box.lo[0], box.hi[0]]) for (const y of [box.lo[1], box.hi[1]]) for (const z of [box.lo[2], box.hi[2]]) {
    const v = [x, y, z];
    out.push([0, 1, 2].map((r) => rot[r * 3] * v[0] + rot[r * 3 + 1] * v[1] + rot[r * 3 + 2] * v[2] + at[r]));
  }
  return out;
}

// corners: world corners; ground(x, y) -> top ground height or null. Returns the verdict and the numbers behind it.
export function classify(corners, ground, opts = {}) {
  const tol = opts.tol ?? 0.3, unevenTol = opts.uneven ?? 1.0;
  const bottom = Math.min(...corners.map((c) => c[2]));
  const samples = corners.map((c) => ground(c[0], c[1])).filter((z) => Number.isFinite(z));
  if (!samples.length) return { status: 'no-ground', bottom: +bottom.toFixed(2) };
  const gmin = Math.min(...samples), gmax = Math.max(...samples);
  const r = { bottom: +bottom.toFixed(2), gmin: +gmin.toFixed(2), gmax: +gmax.toFixed(2) };
  if (bottom - gmax > tol) return { status: 'floating', float: +(bottom - gmax).toFixed(2), ...r };
  if (gmin - bottom > tol) return { status: 'sunk', dig: +(gmin - bottom).toFixed(2), ...r };
  if (gmax - gmin > unevenTol && bottom - gmin > tol) return { status: 'uneven', range: +(gmax - gmin).toFixed(2), ...r };
  return { status: 'ok', ...r };
}

// Asset bytes for a model: the mix's own copy first, then the game's Archive/always folder.
export function assetBuffer(model, mix) {
  const e = mix.entries.find((x) => x.name.toUpperCase() === model.toUpperCase() + '.W3D');
  if (e) return Buffer.from(e.data);
  const p = path.join(ASSET_DIR, model.toLowerCase() + '.w3d');
  return fs.existsSync(p) ? fs.readFileSync(p) : null;
}

// Building aggregates, terminals, doors and fittings (the names building-package.mjs treats as part of a building).
export const BUILDING_PART = /^(M[NG](PWR|REF|HND|ATR|OBL|BAR|WEP|AGD|SIL)(_|$)|MPDR_|MPGDR_|DSP_PEDISTAL|REF_TIB_DUMP|WEP#|PWS[0-9A-F]{8}$)/i;   // PWS = mission pieces, checked by mission-footing.mjs

export const NATURAL = /^(DSP_ROCK|PINE|FERN|DSP_TROPIC|DSP_(LARGE|SMALL|DEAD)_(BUSH|DEAD)|DSP_[A-Z]*_?TIB$|DSP_[LM]TIB)/i;   // rocks, plants and crystals may be bedded into a slope

export function checkOpenGround(objs, { pads, ground, boxFor, tol, uneven, designModels = [], pieces = {}, doors = [] }) {
  const flags = [], skipped = { pine: 0, indoor: 0, buildingPart: 0, noBounds: 0 };
  // A prop the design itself places is open ground even when it stands inside a pad (e.g. the airstrip apron).
  const designed = (o) => designModels.some((m) => m.model?.toUpperCase() === o.model.toUpperCase() && Math.hypot(m.at[0] - o.at[0], m.at[1] - o.at[1]) < 1);
  let checked = 0;
  for (const o of objs) {
    if (/^PINE/i.test(o.model)) { skipped.pine++; continue; }
    if (BUILDING_PART.test(o.model)) { skipped.buildingPart++; continue; }
    if (inPad(pads, o.at[0], o.at[1]) && !designed(o)) { skipped.indoor++; continue; }
    if (/^DR_[123]$/i.test(o.model) && doors.some((d) => Math.hypot(d[0] - o.at[0], d[1] - o.at[1]) < 1)) { skipped.lockedDoor = (skipped.lockedDoor ?? 0) + 1; continue; }   // the door of a keycard room stands under ground: vault-check.mjs tests it
    if (missionPiece(pieces, o.model)) { skipped.missionPiece = (skipped.missionPiece ?? 0) + 1; continue; }
    const box = boxFor(o.model);
    if (!box) { skipped.noBounds++; continue; }
    checked++;
    const u = underEntry(designModels, o.model, o.at);
    const v = classify(worldCorners(box, o.at, o.rot), u ? () => u.under : ground, { tol, uneven });
    if (v.status !== 'ok') flags.push({ kind: v.status, what: o.model, at: o.at, ...v });
    // 7 Dec: crates, benches and other made things need level ground; only rocks and trees may be bedded into a slope
    else if (!NATURAL.test(o.model) && v.gmax - v.gmin > 0.35) flags.push({ kind: 'on a slope', what: o.model, at: o.at, ...v });
  }
  return { checked, flags, skipped };
}

if (process.argv[1] && /object-ground-check\.mjs$/.test(process.argv[1])) {
  const args = process.argv.slice(2);
  const arg = (k) => { const i = args.indexOf(k); return i >= 0 ? args[i + 1] : null; };
  if (!args[0] || !args[1]) { console.log('USAGE: node object-ground-check.mjs <built mix> <design name> [--tol 0.3] [--uneven 1.0] [--json out.json]'); process.exit(2); }
  const tol = Number(arg('--tol') ?? 0.3), uneven = Number(arg('--uneven') ?? 1.0);
  let m, d;
  try { m = readMix(args[0]); d = loadDesignFile(args[1]); } catch (e) { console.log('CANNOT READ INPUT: ' + e.message); process.exit(2); }
  const lsd = m.entries.find((e) => /\.lsd$/i.test(e.name));
  const terrain = m.entries.find((e) => /^c&c_.*\.w3d$/i.test(e.name));
  if (!lsd || !terrain) { console.log('MIX HAS NO .lsd OR TERRAIN'); process.exit(2); }
  const objs = listStaticObjects(Buffer.from(lsd.data));
  const groundObj = loadGround(Buffer.from(terrain.data));
  const ground = (x, y) => groundObj.height(x, y, 'top');
  const cache = new Map();
  const boxFor = (model) => {
    const key = model.toUpperCase();
    if (!cache.has(key)) {
      const buf = assetBuffer(model, m);
      cache.set(key, buf ? modelBox(drawnMeshes(buf)) : null);
    }
    return cache.get(key);
  };
  const res = checkOpenGround(objs, { pads: parsePads(d), ground, boxFor, tol, uneven, designModels: allUnder(d), pieces: d, doors: (d.vaults?.list ?? []).map((q) => worldOf(q, 0, DOOR_Y)) });
  console.log(`OPEN-GROUND OBJECTS CHECKED: ${res.checked} of ${objs.length} (skipped: pines ${res.skipped.pine}, inside pads ${res.skipped.indoor}, building parts ${res.skipped.buildingPart}, no model bounds ${res.skipped.noBounds})`);
  console.log(res.flags.length ? `OPEN-GROUND FLAGS: ${res.flags.length}` : 'OPEN-GROUND FLAGS: none');
  for (const f of res.flags) console.log('  ' + JSON.stringify(f));
  if (arg('--json')) fs.writeFileSync(arg('--json'), JSON.stringify(res, null, 2));
  process.exit(res.flags.length ? 1 : 0);
}
