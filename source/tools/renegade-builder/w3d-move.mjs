// w3d-move.mjs - move meshes inside a W3D terrain buffer IN PLACE (the file size never changes).
// A mesh's position lives in four places; all four are patched so collision and drawing stay consistent:
//   MESH_HEADER3 (0x1F)  bounding box min (+76), max (+88), sphere centre (+100)
//   VERTICES (0x02)      3 floats per vertex
//   TRIANGLES (0x20)     32-byte records; plane distance (float at +28) = old + normal . t
//   AABTREE (0x90) > NODES (0x93)  32-byte nodes: min(3f) max(3f) front u32 back u32 -> min and max moved
// Translation only (no rotation yet).
//
// Library:
//   listMeshes(buf) -> [{ name, container, ds, de, min, max, centre, size }]
//   translateMesh(buf, mesh, dx, dy, dz)    patches buf in place
const MESH = 0x0, HEADER = 0x1f, VERTS = 0x02, TRIS = 0x20, AABTREE = 0x90, AAB_NODES = 0x93;

function children(buf, start, end, fn) {
  let p = start;
  while (p + 8 <= end) {
    const type = buf.readUInt32LE(p), raw = buf.readUInt32LE(p + 4), size = raw & 0x7fffffff, cont = (raw & 0x80000000) !== 0, ds = p + 8, de = ds + size;
    if (de > end) break;
    fn({ type, cont, ds, de, p });
    p = de;
  }
}

export function listMeshes(buf) {
  const out = [];
  function walk(start, end) {
    children(buf, start, end, (c) => {
      if (c.type === MESH && c.cont) {
        const m = { name: '', container: '', ds: c.ds, de: c.de, min: [1e9, 1e9, 1e9], max: [-1e9, -1e9, -1e9] };
        children(buf, c.ds, c.de, (k) => {
          if (k.type === HEADER && !k.cont) { m.name = buf.toString('latin1', k.ds + 8, k.ds + 24).replace(/\0.*$/, ''); m.container = buf.toString('latin1', k.ds + 24, k.ds + 40).replace(/\0.*$/, ''); }
          if (k.type === VERTS && !k.cont) for (let q = k.ds; q + 12 <= k.de; q += 12) for (let a = 0; a < 3; a++) { const v = buf.readFloatLE(q + a * 4); if (v < m.min[a]) m.min[a] = v; if (v > m.max[a]) m.max[a] = v; }
        });
        m.centre = m.min.map((v, i) => (v + m.max[i]) / 2);
        m.size = m.min.map((v, i) => m.max[i] - v);
        out.push(m);
      } else if (c.cont) walk(c.ds, c.de);
    });
  }
  walk(0, buf.length);
  return out;
}

export function translateMesh(buf, mesh, dx, dy, dz) {
  const t = [dx, dy, dz];
  let patched = { header: 0, verts: 0, tris: 0, nodes: 0 };
  children(buf, mesh.ds, mesh.de, (k) => {
    if (k.type === HEADER && !k.cont) {
      if (k.de - k.ds < 116) throw new Error(`mesh ${mesh.name}: header too short`);
      for (const off of [76, 88, 100]) for (let a = 0; a < 3; a++) buf.writeFloatLE(buf.readFloatLE(k.ds + off + a * 4) + t[a], k.ds + off + a * 4);
      patched.header++;
    } else if (k.type === VERTS && !k.cont) {
      for (let q = k.ds; q + 12 <= k.de; q += 12) { for (let a = 0; a < 3; a++) buf.writeFloatLE(buf.readFloatLE(q + a * 4) + t[a], q + a * 4); patched.verts++; }
    } else if (k.type === TRIS && !k.cont) {
      for (let q = k.ds; q + 32 <= k.de; q += 32) {
        const nx = buf.readFloatLE(q + 16), ny = buf.readFloatLE(q + 20), nz = buf.readFloatLE(q + 24);
        buf.writeFloatLE(buf.readFloatLE(q + 28) + nx * dx + ny * dy + nz * dz, q + 28);
        patched.tris++;
      }
    } else if (k.type === AABTREE) {   // a container even when the file does not set the container flag (stock files often don't)
      children(buf, k.ds, k.de, (n) => {
        if (n.type === AAB_NODES && !n.cont) {
          for (let q = n.ds; q + 32 <= n.de; q += 32) { for (let a = 0; a < 6; a++) buf.writeFloatLE(buf.readFloatLE(q + a * 4) + t[a % 3], q + a * 4); patched.nodes++; }
        }
      });
    }
  });
  return patched;
}

// Quarter-turn rotation about Z (yawK x 90 degrees) then translation, in place on a mesh container [ds, de).
// Used to place a building model (enc_*.w3d) into a terrain. Proper rotation, so triangle winding is kept.
const QYAW = [(x, y) => [x, y], (x, y) => [-y, x], (x, y) => [-x, -y], (x, y) => [y, -x]];
export function placeMeshZ(buf, ds, de, yawK, tx, ty, tz) {
  const R = QYAW[((yawK % 4) + 4) % 4];
  let mn = [1e9, 1e9, 1e9], mx = [-1e9, -1e9, -1e9], header = null;
  const t = [tx, ty, tz];
  children(buf, ds, de, (k) => {
    if (k.type === HEADER && !k.cont) header = k;
    else if (k.type === VERTS && !k.cont) {
      for (let q = k.ds; q + 12 <= k.de; q += 12) {
        const [rx, ry] = R(buf.readFloatLE(q), buf.readFloatLE(q + 4));
        const v = [rx + tx, ry + ty, buf.readFloatLE(q + 8) + tz];
        for (let a = 0; a < 3; a++) { buf.writeFloatLE(v[a], q + a * 4); if (v[a] < mn[a]) mn[a] = v[a]; if (v[a] > mx[a]) mx[a] = v[a]; }
      }
    } else if (k.type === 0x03 && !k.cont) {
      for (let q = k.ds; q + 12 <= k.de; q += 12) { const [rx, ry] = R(buf.readFloatLE(q), buf.readFloatLE(q + 4)); buf.writeFloatLE(rx, q); buf.writeFloatLE(ry, q + 4); }
    } else if (k.type === TRIS && !k.cont) {
      for (let q = k.ds; q + 32 <= k.de; q += 32) {
        const [nx, ny] = R(buf.readFloatLE(q + 16), buf.readFloatLE(q + 20)); const nz = buf.readFloatLE(q + 24);
        buf.writeFloatLE(nx, q + 16); buf.writeFloatLE(ny, q + 20);
        buf.writeFloatLE(buf.readFloatLE(q + 28) + nx * tx + ny * ty + nz * tz, q + 28);
      }
    } else if (k.type === AABTREE) {
      children(buf, k.ds, k.de, (n) => {
        if (n.type !== AAB_NODES || n.cont) return;
        for (let q = n.ds; q + 32 <= n.de; q += 32) {
          const a = [buf.readFloatLE(q), buf.readFloatLE(q + 4), buf.readFloatLE(q + 8)], b = [buf.readFloatLE(q + 12), buf.readFloatLE(q + 16), buf.readFloatLE(q + 20)];
          const c1 = R(a[0], a[1]), c2 = R(b[0], b[1]);
          const lo = [Math.min(c1[0], c2[0]) + tx, Math.min(c1[1], c2[1]) + ty, a[2] + tz], hi = [Math.max(c1[0], c2[0]) + tx, Math.max(c1[1], c2[1]) + ty, b[2] + tz];
          for (let i = 0; i < 3; i++) { buf.writeFloatLE(lo[i], q + i * 4); buf.writeFloatLE(hi[i], q + 12 + i * 4); }
        }
      });
    }
  });
  if (header && mn[0] < 1e8) {
    for (let a = 0; a < 3; a++) { buf.writeFloatLE(mn[a], header.ds + 76 + a * 4); buf.writeFloatLE(mx[a], header.ds + 88 + a * 4); }
    const [sx, sy] = R(buf.readFloatLE(header.ds + 100), buf.readFloatLE(header.ds + 104));
    buf.writeFloatLE(sx + tx, header.ds + 100); buf.writeFloatLE(sy + ty, header.ds + 104); buf.writeFloatLE(buf.readFloatLE(header.ds + 108) + tz, header.ds + 108);
  }
}

// Set the MESH_HEADER3 attribute word of a mesh container [ds, de). Collision type bits (low byte):
// 0x10 physical, 0x20 projectile, 0x40 vis, 0x80 camera. Stock terrain ground uses 0xb0 (physical + projectile + camera).
export function setMeshAttributes(buf, ds, de, value) {
  let old = null;
  children(buf, ds, de, (k) => { if (k.type === HEADER && !k.cont) { old = buf.readUInt32LE(k.ds + 4); buf.writeUInt32LE(value >>> 0, k.ds + 4); } });
  return old;
}

// General rigid placement of a mesh container [ds, de): p' = M p + t, where M is a 3x3 rotation (rows). Used for building shells that must be
// tilted (some models are authored standing on an end) as well as turned. Rewrites vertices, vertex normals, face normals and plane distances,
// collision tree boxes (eight corners re-bounded) and the header box and sphere centre.
export function placeMeshMatrix(buf, ds, de, M, t) {
  const mul = (x, y, z) => [M[0][0] * x + M[0][1] * y + M[0][2] * z, M[1][0] * x + M[1][1] * y + M[1][2] * z, M[2][0] * x + M[2][1] * y + M[2][2] * z];
  let mn = [1e9, 1e9, 1e9], mx = [-1e9, -1e9, -1e9], header = null;
  children(buf, ds, de, (k) => {
    if (k.type === HEADER && !k.cont) header = k;
    else if (k.type === VERTS && !k.cont) {
      for (let q = k.ds; q + 12 <= k.de; q += 12) {
        const r = mul(buf.readFloatLE(q), buf.readFloatLE(q + 4), buf.readFloatLE(q + 8));
        for (let a = 0; a < 3; a++) { const v = r[a] + t[a]; buf.writeFloatLE(v, q + a * 4); if (v < mn[a]) mn[a] = v; if (v > mx[a]) mx[a] = v; }
      }
    } else if (k.type === 0x03 && !k.cont) {
      for (let q = k.ds; q + 12 <= k.de; q += 12) { const r = mul(buf.readFloatLE(q), buf.readFloatLE(q + 4), buf.readFloatLE(q + 8)); for (let a = 0; a < 3; a++) buf.writeFloatLE(r[a], q + a * 4); }
    } else if (k.type === TRIS && !k.cont) {
      for (let q = k.ds; q + 32 <= k.de; q += 32) {
        const n = mul(buf.readFloatLE(q + 16), buf.readFloatLE(q + 20), buf.readFloatLE(q + 24));
        for (let a = 0; a < 3; a++) buf.writeFloatLE(n[a], q + 16 + a * 4);
        buf.writeFloatLE(buf.readFloatLE(q + 28) + n[0] * t[0] + n[1] * t[1] + n[2] * t[2], q + 28);
      }
    } else if (k.type === AABTREE) {
      children(buf, k.ds, k.de, (nn) => {
        if (nn.type !== AAB_NODES || nn.cont) return;
        for (let q = nn.ds; q + 32 <= nn.de; q += 32) {
          const a = [buf.readFloatLE(q), buf.readFloatLE(q + 4), buf.readFloatLE(q + 8)], b = [buf.readFloatLE(q + 12), buf.readFloatLE(q + 16), buf.readFloatLE(q + 20)];
          const lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9];
          for (let c = 0; c < 8; c++) { const r = mul(c & 1 ? b[0] : a[0], c & 2 ? b[1] : a[1], c & 4 ? b[2] : a[2]); for (let i = 0; i < 3; i++) { const v = r[i] + t[i]; if (v < lo[i]) lo[i] = v; if (v > hi[i]) hi[i] = v; } }
          for (let i = 0; i < 3; i++) { buf.writeFloatLE(lo[i], q + i * 4); buf.writeFloatLE(hi[i], q + 12 + i * 4); }
        }
      });
    }
  });
  if (header && mn[0] < 1e8) {
    for (let a = 0; a < 3; a++) { buf.writeFloatLE(mn[a], header.ds + 76 + a * 4); buf.writeFloatLE(mx[a], header.ds + 88 + a * 4); }
    const r = mul(buf.readFloatLE(header.ds + 100), buf.readFloatLE(header.ds + 104), buf.readFloatLE(header.ds + 108));
    for (let a = 0; a < 3; a++) buf.writeFloatLE(r[a] + t[a], header.ds + 100 + a * 4);
  }
}
