// map-verify-3d.mjs (7 Dec 2026): writes a 3D model (glTF, one .gltf file) of a built map for any 3D viewer (Windows 3D Viewer, Blender, model-viewer).
// Terrain: the design height grid (heightAt), vertex-coloured by height (blue low, brown high).
// Objects: each static object as a small block at its real height, coloured by grounding (green ok, red floating, blue sunk, amber uneven).
// Textures are NOT included yet (the mix textures need DDS decoding). Heights, positions and grounding are real.
// Usage: node map-verify-3d.mjs <design name> <built mix> <out.gltf> [--cell 8]
import fs from 'node:fs';
import { readMix } from './mix-lib.mjs';
import { listStaticObjects } from './list-static-objects.mjs';
import { auditStatics, isFreeProp } from './audit-level-statics.mjs';
import { loadDesignFile } from './check-object-placement.mjs';
import { heightAt } from './terrain-field.mjs';

const COL = { ok: [0.09, 0.64, 0.29], floating: [0.88, 0.11, 0.28], sunk: [0.15, 0.39, 0.92], uneven: [0.96, 0.62, 0.04] };
const ramp = (t) => [0.2 + 0.7 * t, 0.35 + 0.4 * t, 0.7 - 0.5 * t];   // blue low to brown high

export function buildModel(d, objs, flags, cell = 8) {
  const cols = Math.ceil(2 * d.extent.x / cell) + 1, rows = Math.ceil(2 * d.extent.y / cell) + 1;
  const H = [];
  let lo = Infinity, hi = -Infinity;
  for (let r = 0; r < rows; r++) {
    const row = [];
    for (let c = 0; c < cols; c++) {
      const x = -d.extent.x + c * cell, y = -d.extent.y + r * cell;
      let h = 0; try { const v = heightAt(d, x, y); if (Number.isFinite(v)) h = v; } catch { /* keep 0 */ }
      row.push(h); lo = Math.min(lo, h); hi = Math.max(hi, h);
    }
    H.push(row);
  }
  const span = hi - lo || 1;
  const pos = [], col = [], idx = [];
  for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
    pos.push(-d.extent.x + c * cell, H[r][c], -d.extent.y + r * cell);
    col.push(...ramp((H[r][c] - lo) / span));
  }
  for (let r = 0; r < rows - 1; r++) for (let c = 0; c < cols - 1; c++) {
    const a = r * cols + c, b = a + 1, cc = a + cols, dd = cc + 1;
    idx.push(a, cc, b, b, cc, dd);
  }
  const flagged = new Map(flags.map((f) => [f.offset, f.kind]));
  let blocks = 0;
  for (const o of objs) {
    if (!isFreeProp(o)) continue;
    const kind = flagged.get(o.offset) || 'ok';
    const [cx, cy, cz] = o.at, s = 1.2, top = cz + 2.0;
    const base = pos.length / 3;
    const corners = [[-s, cz, -s], [s, cz, -s], [s, cz, s], [-s, cz, s], [-s, top, -s], [s, top, -s], [s, top, s], [-s, top, s]];
    for (const [x, y, z] of corners) { pos.push(cx + x, y, cy + z); col.push(...COL[kind]); }
    const faces = [0, 1, 2, 0, 2, 3, 4, 6, 5, 4, 7, 6, 0, 4, 5, 0, 5, 1, 2, 6, 7, 2, 7, 3, 1, 5, 6, 1, 6, 2, 0, 3, 7, 0, 7, 4];
    for (const i of faces) idx.push(base + i);
    blocks++;
  }
  return { pos, col, idx, grid: { cols, rows, cell, min: +lo.toFixed(2), max: +hi.toFixed(2) }, blocks };
}

export function toGltf(m) {
  const vCount = m.pos.length / 3, iCount = m.idx.length;
  const posBuf = Buffer.from(new Float32Array(m.pos).buffer), colBuf = Buffer.from(new Float32Array(m.col).buffer), idxBuf = Buffer.from(new Uint32Array(m.idx).buffer);
  const minP = [0, 1, 2].map((k) => Math.min(...m.pos.filter((_, i) => i % 3 === k)));
  const maxP = [0, 1, 2].map((k) => Math.max(...m.pos.filter((_, i) => i % 3 === k)));
  const buffer = Buffer.concat([posBuf, colBuf, idxBuf]);
  return {
    asset: { version: '2.0', generator: 'map-verify-3d.mjs' },
    scene: 0, scenes: [{ nodes: [0] }], nodes: [{ mesh: 0, name: 'built map' }],
    meshes: [{ primitives: [{ attributes: { POSITION: 0, COLOR_0: 1 }, indices: 2, mode: 4 }] }],
    buffers: [{ byteLength: buffer.length, uri: 'data:application/octet-stream;base64,' + buffer.toString('base64') }],
    bufferViews: [
      { buffer: 0, byteOffset: 0, byteLength: posBuf.length, target: 34962 },
      { buffer: 0, byteOffset: posBuf.length, byteLength: colBuf.length, target: 34962 },
      { buffer: 0, byteOffset: posBuf.length + colBuf.length, byteLength: idxBuf.length, target: 34963 },
    ],
    accessors: [
      { bufferView: 0, componentType: 5126, count: vCount, type: 'VEC3', min: minP, max: maxP },
      { bufferView: 1, componentType: 5126, count: vCount, type: 'VEC3' },
      { bufferView: 2, componentType: 5125, count: iCount, type: 'SCALAR' },
    ],
  };
}

if (process.argv[1] && /map-verify-3d\.mjs$/.test(process.argv[1])) {
  const args = process.argv.slice(2);
  const [designName, mixPath, outPath] = args;
  const ci = args.indexOf('--cell'); const cell = ci >= 0 ? Number(args[ci + 1]) : 8;
  if (!outPath) { console.log('Usage: node map-verify-3d.mjs <design> <mix> <out.gltf> [--cell 8]'); process.exit(2); }
  let d; try { d = loadDesignFile(designName); } catch (e) { console.log('CANNOT READ DESIGN: ' + e.message); process.exit(2); }
  const m = readMix(mixPath);
  const lsd = m.entries.find((x) => /\.lsd$/i.test(x.name));
  if (!lsd) { console.log('NO .lsd IN MIX'); process.exit(2); }
  const objs = listStaticObjects(Buffer.from(lsd.data));
  const flags = auditStatics(objs.filter(isFreeProp), d, {});
  const model = buildModel(d, objs, flags, cell);
  fs.writeFileSync(outPath, JSON.stringify(toGltf(model)));
  console.log(`3D MODEL WRITTEN: ${outPath}; terrain ${model.grid.cols}x${model.grid.rows} cells, heights ${model.grid.min} to ${model.grid.max} m; object blocks ${model.blocks}; flagged ${flags.length}`);
}
