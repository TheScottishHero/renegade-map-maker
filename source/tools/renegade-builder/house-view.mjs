// house-view.mjs (7 Dec 2026): draw each building in a BUILT map from outside, with its textures, the way the game culls faces. A texture
// that cannot be found is painted magenta and listed. Usage: node house-view.mjs <built mix> <out.png>
import { skyAt, PLAIN } from './sky.mjs';
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { readMix } from './mix-lib.mjs';
import { decodeDDS, decodeAlpha, png } from './dds-to-png.mjs';
import { drawParticles } from './effects.mjs';
// pictures the game draws with holes in them (other textures keep other things in that channel)
const CUT_OUT = /razorw|chainlink|l07_chain|tibtree|deadbush|pine_green|pine_snow|fern|dsp_bush|branch/i;

const each = (b, s, e, fn) => { for (let p = s; p + 8 <= e;) { const t = b.readUInt32LE(p), r = b.readUInt32LE(p + 4), n = r & 0x7fffffff; if (p + 8 + n > e) break; fn(t, p + 8, p + 8 + n, r >>> 31); p += 8 + n; } };
const text = (b, s, e) => b.toString('latin1', s, e).split('\0')[0];

export function meshes(b) {
  const out = [];
  each(b, 0, b.length, (type, s, e) => {
    if (type !== 0) return;
    const m = { v: [], t: [], names: [], uv: null, face: null, tex: 0 };
    (function walk(a, z) {
      each(b, a, z, (t, p, q, sub) => {
        if (t === 0x1f) { m.attr = b.readUInt32LE(p + 4); m.name = text(b, p + 8, p + 24); }
        if (t === 2 && !m.v.length) for (let i = p; i + 12 <= q; i += 12) m.v.push([0, 4, 8].map((o) => b.readFloatLE(i + o)));
        if (t === 0x20 && !m.t.length) for (let i = p; i + 32 <= q; i += 32) m.t.push([0, 4, 8].map((o) => b.readUInt32LE(i + o)));
        if (t === 0x2d && !m.colour) m.colour = [b[p + 8], b[p + 9], b[p + 10]];   // a mesh with no picture still has a paint colour
        // 28 Dec: glass. One pass whose picture is added to what stands behind it (shader: goes on 1, comes from 1)
        if (t === 0x29) m.blend = Array.from({ length: (q - p) / 16 }, (_, i) => b[p + i * 16 + 3] === 1 && b[p + i * 16 + 7] === 1);
        if (t === 0x29 && !m.cut) m.cut = Array.from({ length: (q - p) / 16 }, (_, i) => b[p + i * 16 + 12] === 1);   // 29 Dec: the game cuts the holes of the picture out (leaves, fences)
        if (t === 0x38) m.passes = (m.passes ?? 0) + 1;
        if (t === 0x3a) (m.sh ??= []).push(b.readUInt32LE(p)); if (t === 0x49) (m.tx ??= []).push(b.readUInt32LE(p)); if (t === 0x4a) { const l = []; for (let i = p; i + 8 <= q; i += 8) l.push([b.readFloatLE(i), b.readFloatLE(i + 4)]); (m.uvs ??= []).push(l); }
        if (t === 0x3a && m.shaderId === undefined) m.shaderId = b.readUInt32LE(p);
        if (t === 0x3b && !m.dcg) { m.dcg = []; for (let i = p; i + 4 <= q; i += 4) m.dcg.push(b[i] / 255); }
        if (t === 0x32) m.names.push(text(b, p, q).toLowerCase());
        if (t === 0x49 && !m.texIds) { m.texIds = []; for (let i = p; i + 4 <= q; i += 4) m.texIds.push(b.readUInt32LE(i)); }   // one id, or one per face
        if (t === 0x4a && !m.uv) { m.uv = []; for (let i = p; i + 8 <= q; i += 8) m.uv.push([b.readFloatLE(i), b.readFloatLE(i + 4)]); }
        if (t === 0x4b && !m.face) { m.face = []; for (let i = p; i + 12 <= q; i += 12) m.face.push([0, 4, 8].map((o) => b.readUInt32LE(i + o))); }
        if (t === 0x25 || t === 0x26) { if (!m.names.length) walk(p, q); return; }
        if (sub || [0x23, 0x24, 0x2a, 0x30, 0x31, 0x38, 0x48].includes(t)) walk(p, q);
      });
    })(s, e);
    if (m.passes === 1 && m.blend?.[m.shaderId ?? 0] && m.uv?.length === m.v.length && m.names.length === 1) m.layers = [{ texture: m.names[0], uvs: m.uv, alpha: m.dcg?.length === m.v.length ? m.dcg : null, add: true }];
    // 29 Dec: light over an opaque picture in several layers, each with its own places (the blue of the ring gate)
    if (m.passes > 1 && !m.blend?.[m.sh?.[0]] && [m.sh, m.tx, m.uvs].every((l) => l?.length === m.passes) && m.sh.slice(1).every((k) => m.blend?.[k]) && m.uvs.every((l) => l.length === m.v.length)) m.layers = m.uvs.map((l, k) => ({ texture: m.names[m.tx[k]], uvs: l, ...(k && { add: true }) }));
    delete m.sh; delete m.tx; delete m.uvs; out.push(m);
  });
  return out;
}

// a packed picture (kind 10: runs of the same colour) is unpacked, one with a colour list (kinds 1 and 9) gets its colours; then it is read like a plain one
function unpackedTGA(b) {
  const kind = b[2], n = b[16] / 8, count = b.readUInt16LE(12) * b.readUInt16LE(14), step = b[24 - 17] / 8, list = 18 + b[0], colours = b.readUInt16LE(5) * (b[1] ? step : 0); let at = list + colours, px = b.subarray(at);
  if (kind >= 9) { px = Buffer.alloc(count * n); for (let o = 0; o < px.length && at < b.length;) { const h = b[at++], c = (h & 127) + 1; if (h & 128) { for (let k = 0; k < c; k++, o += n) b.copy(px, o, at, at + n); at += n; } else { b.copy(px, o, at, at + c * n); at += c * n; o += c * n; } } }
  const head = Buffer.from(b.subarray(0, 18)); head[0] = 0; head[1] = 0; head[2] = 2;
  if (kind === 1 || kind === 9) { if (n !== 1 || step < 3) return b; const out = Buffer.alloc(count * 3); for (let i = 0; i < count; i++) b.copy(out, i * 3, list + px[i] * step, list + px[i] * step + 3); head[16] = 24; return Buffer.concat([head, out]); }
  return Buffer.concat([head, px]);
}
function plainTGA(b) {
  if ([1, 9, 10].includes(b[2])) b = unpackedTGA(b);
  if (b[2] !== 2 || b[16] < 24) return null;
  const w = b.readUInt16LE(12), h = b.readUInt16LE(14), n = b[16] / 8, from = 18 + b[0], down = b[17] & 0x20, rgb = Buffer.alloc(w * h * 3);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const p = from + ((down ? y : h - 1 - y) * w + x) * n, o = (y * w + x) * 3; rgb[o] = b[p + 2]; rgb[o + 1] = b[p + 1]; rgb[o + 2] = b[p]; }
  return { w, h, rgb };
}
export function renderSheet(houses, ownDDS, outPath, W = 640, H = 440, angles = [35, 215], columns = angles.length, rise = 0.25) {
  const missing = new Set(), cache = new Map();
  const archive = ['always', 'Always2', 'always3'].map((d) => fileURLToPath(new URL('../game-data/Archive/' + d + '/', import.meta.url)));
  const texture = (name) => {
    if (!cache.has(name)) {
      const base = name.replace(/\.(tga|dds)$/, ''), own = ownDDS(base + '.dds');
      const file = archive.map((d) => d + base.replaceAll('\\', '_') + '.dds').find(existsSync);
      let im = null;
      try {
        const bytes = own ?? (file ? readFileSync(file) : null);
        im = bytes?.toString('latin1', 0, 4) === 'DDS ' ? decodeDDS(bytes) : null;
        if (im) { if (CUT_OUT.test(name)) im.alpha = decodeAlpha(bytes); im.holes = () => (im.kept ??= im.alpha ?? decodeAlpha(bytes)); }
        const tga = !im && archive.map((d) => d + base + '.tga').find(existsSync); if (tga) im = plainTGA(readFileSync(tga));   // a few game pictures are only there as .tga
      } catch { im = null; }
      if (!im) missing.add(name);
      cache.set(name, im);
    }
    return cache.get(name);
  };
  const cells = houses.length * angles.length, rows = Math.ceil(cells / columns), sheet = Buffer.alloc(W * columns * H * rows * 3);
  houses.forEach((item, row) => {
    const house = { m: item.meshes ?? meshes(item.data) };   // meshes: several things already placed side by side (compose.mjs)
    const P = house.m.flatMap((m) => m.v), lo = [0, 1, 2].map((a) => P.reduce((v, p) => Math.min(v, p[a]), Infinity)), hi = [0, 1, 2].map((a) => P.reduce((v, p) => Math.max(v, p[a]), -Infinity));
    const mid = lo.map((v, i) => (v + hi[i]) / 2), far = Math.max(hi[0] - lo[0], hi[1] - lo[1], (hi[2] - lo[2]) * 1.8) * 1.25;
    angles.forEach((deg, col) => {
      const a = deg * Math.PI / 180, cam = item.eye ?? [mid[0] + Math.cos(a) * far, mid[1] + Math.sin(a) * far, mid[2] + far * rise];
      const unit = (v) => { const l = Math.hypot(...v); return v.map((x) => x / l); }, cross = (u, v) => [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]], dot = (u, v) => u[0] * v[0] + u[1] * v[1] + u[2] * v[2];
      const f = unit((item.look ?? mid).map((v, i) => v - cam[i])), r = unit(cross(f, [0, 0, 1])), u = cross(r, f), F = W * 0.95;
      const depth = new Float64Array(W * H), img = Buffer.alloc(W * H * 3);
      for (let i = 0; i < W * H; i++) img.set(item.sky ? skyAt(item.sky, unit(f.map((v, k) => v + r[k] * (i % W - W / 2) / F - u[k] * (Math.floor(i / W) - H / 2) / F))) : PLAIN, i * 3);
      for (const m of [...house.m].sort((p, q) => !!p.layers?.[0]?.add - !!q.layers?.[0]?.add)) {   // see-through light is drawn last
        if (m.attr & 0x1000) continue;
        
        m.t.forEach((tri, n) => {
          const V = tri.map((i) => m.v[i]); if (V.some((x) => !x)) return;
          const im = m.names.length ? texture(m.names[m.texIds?.[n] ?? m.texIds?.[0] ?? 0] ?? m.names[0]) : null;
          const normal = cross(V[1].map((x, i) => x - V[0][i]), V[2].map((x, i) => x - V[0][i]));
          if (!(m.attr & 0x2000) && dot(normal, cam.map((x, i) => x - V[0][i])) <= 0) return;
          const uv = (m.face?.[n] ?? tri).map((i) => m.uv?.[i] ?? [0, 0]);
          const layers = m.layers?.map((l) => ({ im: texture(l.texture.toLowerCase()), uv: tri.map((i) => l.uvs[i]), a: l.alpha && tri.map((i) => l.alpha[i]), add: l.add }));
          const sheer = !!m.layers?.[0]?.add;
          const light = m.light && tri.map((i) => m.light[i]);
          // 27 Dec 2026: a face with a corner behind the camera is cut where it passes the camera. It used to be left out whole, so big floors and
          // ceilings vanished close up and rooms looked open to the sky
          const away = (x) => dot(x.map((q, i) => q - cam[i]), f), near = 0.1;
          let ring = V.map((p, k) => ({ p, uv: uv[k], lu: layers?.map((l) => l.uv[k]), la: layers?.map((l) => l.a && l.a[k]), li: light && light[k], sh: m.shade && m.shade.uv[tri[k]] }));
          if (V.some((x) => away(x) < near)) {
            const cut = [], mid = (a, b, s) => (Array.isArray(a) ? a.map((v, i) => mid(v, b[i], s)) : typeof a === 'number' ? a + (b - a) * s : a);
            ring.forEach((a, k) => { const b = ring[(k + 1) % 3], da = away(a.p) - near, db = away(b.p) - near; if (da >= 0) cut.push(a); if (da * db < 0) { const s = da / (da - db); cut.push({ p: mid(a.p, b.p, s), uv: mid(a.uv, b.uv, s), lu: mid(a.lu, b.lu, s), la: mid(a.la, b.la, s), li: mid(a.li, b.li, s), sh: mid(a.sh, b.sh, s) }); } });
            if (cut.length < 3) return; ring = cut;
          }
          for (let part = 1; part + 1 < ring.length; part++) {
          const c3 = [ring[0], ring[part], ring[part + 1]]; if (layers) { layers.forEach((l, i) => { l.uv = c3.map((c) => c.lu[i]); if (l.a) l.a = c3.map((c) => c.la[i]); }); }
          const light3 = light && c3.map((c) => c.li);
          const S = c3.map(({ p, uv: q2 }) => { const d = p.map((q, i) => q - cam[i]), z = dot(d, f); return [W / 2 + F * dot(d, r) / z, H / 2 - F * dot(d, u) / z, 1 / z, q2[0] / z, q2[1] / z]; });
          const area = (S[1][0] - S[0][0]) * (S[2][1] - S[0][1]) - (S[2][0] - S[0][0]) * (S[1][1] - S[0][1]); if (Math.abs(area) < 1e-9) continue;
          const holes = m.cut?.[m.shaderId ?? 0] ? im?.holes?.() : im?.alpha && [0, 1].some((k) => Math.max(...uv.map((p) => p[k])) - Math.min(...uv.map((p) => p[k])) > 0.85) ? im.alpha : null;
          for (let y = Math.max(0, Math.floor(Math.min(...S.map((s) => s[1])))); y <= Math.min(H - 1, Math.max(...S.map((s) => s[1]))); y++)
            for (let x = Math.max(0, Math.floor(Math.min(...S.map((s) => s[0])))); x <= Math.min(W - 1, Math.max(...S.map((s) => s[0]))); x++) {
              const w0 = ((S[1][0] - x) * (S[2][1] - y) - (S[2][0] - x) * (S[1][1] - y)) / area, w1 = ((S[2][0] - x) * (S[0][1] - y) - (S[0][0] - x) * (S[2][1] - y)) / area, w2 = 1 - w0 - w1;
              if (w0 < -1e-6 || w1 < -1e-6 || w2 < -1e-6) continue;
              const iz = w0 * S[0][2] + w1 * S[1][2] + w2 * S[2][2]; if (iz <= depth[y * W + x]) continue;
              if (holes) {
                const au = (w0 * S[0][3] + w1 * S[1][3] + w2 * S[2][3]) / iz, av = (w0 * S[0][4] + w1 * S[1][4] + w2 * S[2][4]) / iz;
                if (holes[Math.floor(((1 - av) % 1 + 1) % 1 * im.h) * im.w + Math.floor(((au % 1) + 1) % 1 * im.w)] < 100) continue;   // a hole: what is behind shows
              }
              if (!sheer) depth[y * W + x] = iz;
              let c = m.names.length ? [255, 0, 255] : m.colour ?? [140, 140, 140];
              if (im) {
                const tu = (w0 * S[0][3] + w1 * S[1][3] + w2 * S[2][3]) / iz, tv = (w0 * S[0][4] + w1 * S[1][4] + w2 * S[2][4]) / iz;
                const px = Math.floor(((tu % 1) + 1) % 1 * im.w), py = Math.floor(((1 - tv) % 1 + 1) % 1 * im.h), step = im.rgb.length / (im.w * im.h), o = (py * im.w + px) * step;
                c = [im.rgb[o], im.rgb[o + 1], im.rgb[o + 2]];
              }
              if (layers) {
                const k = [w0 * S[0][2] / iz, w1 * S[1][2] / iz, w2 * S[2][2] / iz], mix = (v) => k[0] * v[0] + k[1] * v[1] + k[2] * v[2];
                const lit = light3 ? [0, 1, 2].map((j) => mix(light3.map((q) => q[j]))) : [1, 1, 1];
                c = sheer ? [...img.subarray((y * W + x) * 3, (y * W + x) * 3 + 3)] : c.map((v, j) => Math.min(255, v * lit[j]));
                for (const l of layers) {
                  if (!l.im) continue;
                  const px = Math.floor(((mix(l.uv.map((p) => p[0])) % 1) + 1) % 1 * l.im.w), py = Math.floor(((1 - mix(l.uv.map((p) => p[1]))) % 1 + 1) % 1 * l.im.h);
                  const o = (py * l.im.w + px) * (l.im.rgb.length / (l.im.w * l.im.h)), a = l.a ? mix(l.a) : 1;
                  c = c.map((v, j) => Math.min(255, l.add ? v + l.im.rgb[o + j] * lit[j] * a : v + (l.im.rgb[o + j] * lit[j] - v) * a));
                }
              }
              if (m.shade && !sheer) { const L = texture(m.shade.names[m.shade.ids[n] ?? m.shade.ids[0]]); if (L) { const k = [w0 * S[0][2] / iz, w1 * S[1][2] / iz, w2 * S[2][2] / iz], q = c3.map((z) => z.sh), uu = k[0] * q[0][0] + k[1] * q[1][0] + k[2] * q[2][0], vv = k[0] * q[0][1] + k[1] * q[1][1] + k[2] * q[2][1], X = Math.max(0, Math.min(L.w - 1, Math.floor(uu * L.w))), Y2 = Math.max(0, Math.min(L.h - 1, Math.floor((1 - vv) * L.h))), o = (Y2 * L.w + X) * (L.rgb.length / (L.w * L.h)); c = c.map((v, j) => v * L.rgb[o + j] / 255); } }
              img.set(c, (y * W + x) * 3);
            }
          }
        });
      }
      // for whoever chooses a camera: how much of the picture is sky, and how much stands right before the lens
      if (item.info) { let sky = 0, close = 0; for (const v of depth) { if (!(v > 0)) sky++; else if (v > 1 / 9) close++; } Object.assign(item.info, { sky: sky / depth.length, close: close / depth.length }); }
      if (item.particles) drawParticles(item.particles, { W, H, F, cam, f, r, u, depth, img, texture });
      const n = row * angles.length + col, cx = n % columns, cy = Math.floor(n / columns);
      for (let y = 0; y < H; y++) img.copy(sheet, ((cy * H + y) * W * columns + cx * W) * 3, y * W * 3, (y + 1) * W * 3);
    });
  });
  writeFileSync(outPath, png(W * columns, H * rows, sheet));
  return { buildings: houses.map((h) => h.name), missing: [...missing] };
}

export function drawBuildings(mixPath, outPath) {
  const mix = readMix(mixPath), shells = /^(AR2-E_|AR4-CABIN|CH-E_)/i;
  const houses = mix.entries.filter((e) => /\.w3d$/i.test(e.name) && !/^c&c_/i.test(e.name)).map((e) => ({ name: e.name, data: Buffer.from(e.data) }))
    .filter((h) => meshes(h.data).some((q) => shells.test(q.name ?? '')));
  return renderSheet(houses, (n) => { const e = mix.entries.find((x) => x.name.toLowerCase() === n); return e ? Buffer.from(e.data) : null; }, outPath);
}

if (process.argv[1] && /house-view\.mjs$/.test(process.argv[1])) {
  const r = drawBuildings(process.argv[2], process.argv[3]);
  console.log('buildings drawn:', r.buildings.join(' '), '| textures not found:', r.missing.length ? r.missing.join(' ') : 'none');
  process.exit(r.missing.length ? 1 : 0);
}
