// w3d-orient.mjs - turn a Y-up terrain W3D (as exported by 3ds Max with a Y-up conversion) into the Z-up layout
// the game expects, and optionally drop meshes by name prefix (for example the GUIDE placement helpers).
// Rotation used: (x, y, z) -> (x, z, -y)  (a proper rotation of -90 degrees about X, so triangle winding is kept).
// The Peniswar export has height along NEGATIVE y (bridge crest at y = -34, water at y = +2), so file -y becomes game +z.
// Everything position-dependent is rewritten:
//   vertices; vertex normals (0x03); triangle plane normals (distance is unchanged by a rotation);
//   header bounding box (recomputed from the rotated vertices) and sphere centre;
//   collision tree nodes (0x93): min' = (minx, minz, -maxy), max' = (maxx, maxz, -miny).
// Dropping meshes changes the file size, so only use this on files that are not a stock archive entry.
//
// Usage: node w3d-orient.mjs <in.w3d> <out.w3d> [--drop GUIDE] [--no-rotate]
import { readFileSync, writeFileSync } from 'node:fs';

const HEADER = 0x1f, VERTS = 0x02, NORMALS = 0x03, TRIS = 0x20, AABTREE = 0x90, AAB_NODES = 0x93;

function kids(buf, start, end, fn) {
  let p = start;
  while (p + 8 <= end) {
    const type = buf.readUInt32LE(p), raw = buf.readUInt32LE(p + 4), size = raw & 0x7fffffff, cont = (raw & 0x80000000) !== 0, ds = p + 8, de = ds + size;
    if (de > end) break;
    fn({ type, cont, ds, de, p });
    p = de;
  }
}
const f = (b, o) => b.readFloatLE(o);
const w = (b, o, v) => b.writeFloatLE(v, o);

function rotateMesh(buf, ds, de) {
  let mn = [1e9, 1e9, 1e9], mx = [-1e9, -1e9, -1e9], header = null;
  kids(buf, ds, de, (k) => {
    if (k.type === HEADER && !k.cont) header = k;
    else if (k.type === VERTS && !k.cont) {
      for (let q = k.ds; q + 12 <= k.de; q += 12) {
        const x = f(buf, q), y = f(buf, q + 4), z = f(buf, q + 8);
        const nx = x, ny = z, nz = -y;
        w(buf, q, nx); w(buf, q + 4, ny); w(buf, q + 8, nz);
        mn = [Math.min(mn[0], nx), Math.min(mn[1], ny), Math.min(mn[2], nz)]; mx = [Math.max(mx[0], nx), Math.max(mx[1], ny), Math.max(mx[2], nz)];
      }
    } else if (k.type === NORMALS && !k.cont) {
      for (let q = k.ds; q + 12 <= k.de; q += 12) { const x = f(buf, q), y = f(buf, q + 4), z = f(buf, q + 8); w(buf, q, x); w(buf, q + 4, z); w(buf, q + 8, -y); }
    } else if (k.type === TRIS && !k.cont) {
      for (let q = k.ds; q + 32 <= k.de; q += 32) { const x = f(buf, q + 16), y = f(buf, q + 20), z = f(buf, q + 24); w(buf, q + 16, x); w(buf, q + 20, z); w(buf, q + 24, -y); }
    } else if (k.type === AABTREE) {
      kids(buf, k.ds, k.de, (n) => {
        if (n.type !== AAB_NODES || n.cont) return;
        for (let q = n.ds; q + 32 <= n.de; q += 32) {
          const a = [f(buf, q), f(buf, q + 4), f(buf, q + 8)], b = [f(buf, q + 12), f(buf, q + 16), f(buf, q + 20)];
          const lo = [a[0], a[2], -b[1]], hi = [b[0], b[2], -a[1]];
          for (let i = 0; i < 3; i++) { w(buf, q + i * 4, lo[i]); w(buf, q + 12 + i * 4, hi[i]); }
        }
      });
    }
  });
  if (header && mn[0] < 1e8) {
    for (let a = 0; a < 3; a++) { w(buf, header.ds + 76 + a * 4, mn[a]); w(buf, header.ds + 88 + a * 4, mx[a]); }
    const sx = f(buf, header.ds + 100), sy = f(buf, header.ds + 104), sz = f(buf, header.ds + 108);
    w(buf, header.ds + 100, sx); w(buf, header.ds + 104, sz); w(buf, header.ds + 108, -sy);
  }
}

export function orientTerrain(input, { rotate = true, dropPrefix = null } = {}) {
  const buf = Buffer.from(input);
  const kept = [];
  const report = { meshes: 0, dropped: [], rotated: 0, otherChunks: 0 };
  kids(buf, 0, buf.length, (c) => {
    if (c.type === 0 && c.cont) {
      report.meshes++;
      let name = '';
      kids(buf, c.ds, c.de, (k) => { if (k.type === HEADER && !k.cont) name = buf.toString('latin1', k.ds + 8, k.ds + 24).replace(/\0.*$/, ''); });
      if (dropPrefix && name.toUpperCase().startsWith(dropPrefix.toUpperCase())) { report.dropped.push(name); return; }
      if (rotate) { rotateMesh(buf, c.ds, c.de); report.rotated++; }
    } else report.otherChunks++;
    kept.push(buf.subarray(c.p, c.de));
  });
  return { data: Buffer.concat(kept), report };
}

if (process.argv[1] && process.argv[1].replace(/\\/g, '/').endsWith('w3d-orient.mjs')) {
  const args = process.argv.slice(2);
  const [inFile, outFile] = args;
  if (!inFile || !outFile) { console.error('usage: node w3d-orient.mjs <in.w3d> <out.w3d> [--drop GUIDE] [--no-rotate]'); process.exit(1); }
  const di = args.indexOf('--drop');
  const { data, report } = orientTerrain(readFileSync(inFile), { rotate: !args.includes('--no-rotate'), dropPrefix: di >= 0 ? args[di + 1] : null });
  writeFileSync(outFile, data);
  console.log(`${inFile}: ${report.meshes} meshes, rotated ${report.rotated}, dropped ${report.dropped.length} (${report.dropped.join(', ')}), ${data.length} bytes -> ${outFile}`);
}

// Make the file a model the game can find by its file name. The game builds a terrain as the model named after the .w3d file
// (c&c_peniswar.w3d -> model C&C_PENISWAR). That model is the HLOD chunk (top level 0x700) named C&C_PENISWAR, listing every mesh as
// "C&C_PENISWAR.<mesh>", and every mesh header carries the same container name (stock terrains: MP_UNDER, MP_CANYON).
// This renames the containers, drops the old HLOD and writes a new one listing exactly the meshes in the file.
export function fixModelName(input, modelName) {
  const buf = Buffer.from(input);
  const up = modelName.toUpperCase();
  const parts = []; const meshNames = []; const seen = new Set(); const renamed = []; let hierName = null, oldHlodHeader = null;
  let p = 0;
  while (p + 8 <= buf.length) {
    const type = buf.readUInt32LE(p), size = buf.readUInt32LE(p + 4) & 0x7fffffff, ds = p + 8, de = ds + size;
    if (type === 0x700) {
      kids(buf, ds, de, (k) => { if (k.type === 0x701) oldHlodHeader = Buffer.from(buf.subarray(k.ds, k.de)); });
    } else {
      if (type === 0x100) kids(buf, ds, de, (k) => { if (k.type === 0x101) hierName = buf.toString('latin1', k.ds + 4, k.ds + 20).replace(/\0.*$/, ''); });  // hierarchy header: version u32, then the 16-byte name
      if (type === 0 && (buf.readUInt32LE(p + 4) & 0x80000000)) {
        kids(buf, ds, de, (k) => {
          if (k.type === HEADER && !k.cont) {
            // the engine finds a mesh by its full name, so duplicate names (common when names were cut to 16 characters) must be made unique
            let nm = buf.toString('latin1', k.ds + 8, k.ds + 24).replace(/\0.*$/, '');
            if (seen.has(nm.toUpperCase())) { let n = 2, cand; do { const suf = String(n++); cand = nm.slice(0, 16 - suf.length) + suf; } while (seen.has(cand.toUpperCase())); nm = cand; buf.fill(0, k.ds + 8, k.ds + 24); buf.write(nm, k.ds + 8, 'latin1'); renamed.push(nm); }
            seen.add(nm.toUpperCase());
            meshNames.push(nm);
            buf.fill(0, k.ds + 24, k.ds + 40); buf.write(up, k.ds + 24, 'latin1');
          }
        });
      }
      parts.push(buf.subarray(p, de));
    }
    p = de;
  }
  if (!hierName) throw new Error('no hierarchy chunk in the terrain');
  const mk = (type, body, container = false) => { const h = Buffer.alloc(8); h.writeUInt32LE(type, 0); h.writeUInt32LE((body.length | (container ? 0x80000000 : 0)) >>> 0, 4); return Buffer.concat([h, body]); };
  const header = Buffer.alloc(40); header.writeUInt32LE(0x00010000, 0); header.writeUInt32LE(1, 4); header.write(up, 8, 'latin1'); header.write(hierName, 24, 'latin1');
  const sub = [];
  const arrHead = Buffer.alloc(8); arrHead.writeUInt32LE(meshNames.length, 0); arrHead.writeFloatLE(3.4028234663852886e+38, 4);
  sub.push(mk(0x703, arrHead));
  for (const n of meshNames) { const b = Buffer.alloc(36); b.writeUInt32LE(0, 0); b.write(`${up}.${n}`, 4, 'latin1'); sub.push(mk(0x704, b)); }
  const hlod = mk(0x700, Buffer.concat([mk(0x701, header), mk(0x702, Buffer.concat(sub), true)]), true);
  return { data: Buffer.concat([...parts, hlod]), meshes: meshNames.length, hierName, names: meshNames, renamed };
}
