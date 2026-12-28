import { KIT_ROOT } from './kit-root.mjs';
// texture-calm-stats.mjs (25 Nov 2026): how "easy on the eyes" is a texture? Decodes the game's DDS files (DXT1/3/5, or plain 24/32-bit) and measures, on the top mip:
// mean colour, brightness, contrast (std dev of luminance), saturation, and "streakiness" (how much of the contrast is large blocks vs fine grain).
// Calm ground = low contrast, low-medium saturation, no strong light/dark streaks. Strong ones are better as cliffs.
// Usage: node texture-calm-stats.mjs [out.json]   (candidates: desert-allowed sand/dirt/rock textures + metal-like textures from theme-db.json)
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
const CAT = (KIT_ROOT + '/tools/game-data/catalog/'), ARC = (KIT_ROOT + '/tools/game-data/Archive/always/');
const tdb = JSON.parse(readFileSync(CAT + 'theme-db.json', 'utf8').replace(/^\uFEFF/, ''));
const names = Object.entries(tdb.textures).filter(([n, v]) => (v.allowed.includes('desert') && ['sand', 'dirt', 'rock'].includes(v.material)) || v.material === 'metal' || /ti_mtl|atr_metal|cht_steel|dsp_metal|16-panel|pwr_con-panel|gdi_trim|pwr_base|hpad|gd_top|lv8_(flr|xflr|hall)/.test(n)).map(([n]) => n);
const c565 = (v) => [((v >> 11) & 31) * 255 / 31, ((v >> 5) & 63) * 255 / 63, (v & 31) * 255 / 31];
function decode(buf) {   // returns {w,h,px: Float32Array rgb} of the top mip, or null
  if (buf.toString('latin1', 0, 4) !== 'DDS ') return null; const h = buf.readUInt32LE(12), w = buf.readUInt32LE(16), fcc = buf.toString('latin1', 84, 88), bits = buf.readUInt32LE(88), off = 128;
  const px = new Float32Array(w * h * 3);
  if (fcc === 'DXT1' || fcc === 'DXT3' || fcc === 'DXT5') { const bs = fcc === 'DXT1' ? 8 : 16; let p = off;
    for (let by = 0; by < h; by += 4) for (let bx = 0; bx < w; bx += 4) { const q = p + (bs === 16 ? 8 : 0), c0 = buf.readUInt16LE(q), c1 = buf.readUInt16LE(q + 2), a = c565(c0), b = c565(c1), pal = c0 > c1 || bs === 16 ? [a, b, a.map((v, i) => (2 * v + b[i]) / 3), a.map((v, i) => (v + 2 * b[i]) / 3)] : [a, b, a.map((v, i) => (v + b[i]) / 2), [0, 0, 0]]; const idx = buf.readUInt32LE(q + 4);
      for (let k = 0; k < 16; k++) { const x = bx + (k & 3), y = by + (k >> 2); if (x < w && y < h) { const c = pal[(idx >> (2 * k)) & 3], o = (y * w + x) * 3; px[o] = c[0]; px[o + 1] = c[1]; px[o + 2] = c[2]; } } p += bs; } return { w, h, px }; }
  if (!fcc.trim() && (bits === 24 || bits === 32)) { const bpp = bits / 8; for (let i = 0; i < w * h; i++) { const o = off + i * bpp; px[i * 3] = buf[o + 2]; px[i * 3 + 1] = buf[o + 1]; px[i * 3 + 2] = buf[o]; } return { w, h, px }; }
  return null; }
const lum = (px, i) => 0.299 * px[i * 3] + 0.587 * px[i * 3 + 1] + 0.114 * px[i * 3 + 2];
const rows = [];
for (const n of names) { const f = ARC + n.replace(/\.tga$/i, '.dds'); if (!existsSync(f)) continue; let d; try { d = decode(readFileSync(f)); } catch { continue; } if (!d) continue;
  const N = d.w * d.h; let sm = 0, ss = 0, sat = 0, R = 0, G = 0, B = 0; const L = new Float32Array(N);
  for (let i = 0; i < N; i++) { L[i] = lum(d.px, i); sm += L[i]; const r = d.px[i * 3], g = d.px[i * 3 + 1], b = d.px[i * 3 + 2], mx = Math.max(r, g, b), mn = Math.min(r, g, b); sat += mx ? (mx - mn) / mx : 0; R += r; G += g; B += b; }
  const mean = sm / N; for (let i = 0; i < N; i++) ss += (L[i] - mean) ** 2; const sd = Math.sqrt(ss / N);
  // streakiness: std dev of the 16x16-block means (large-scale light/dark patches) relative to the overall contrast
  const B16 = 16, bw = Math.floor(d.w / B16), bh = Math.floor(d.h / B16); const bm = []; for (let by = 0; by < B16; by++) for (let bx = 0; bx < B16; bx++) { let s = 0, c = 0; for (let y = by * bh; y < (by + 1) * bh; y++) for (let x = bx * bw; x < (bx + 1) * bw; x++) { s += L[y * d.w + x]; c++; } bm.push(s / c); }
  const bmm = bm.reduce((a, b) => a + b, 0) / bm.length, bsd = Math.sqrt(bm.reduce((a, b) => a + (b - bmm) ** 2, 0) / bm.length);
  rows.push({ name: n, material: tdb.textures[n].material, colour: tdb.textures[n].colour, size: d.w + 'x' + d.h, bright: Math.round(mean), contrast: Math.round(sd), patch: Math.round(bsd), sat: +(sat / N).toFixed(2), rgb: [R, G, B].map((v) => Math.round(v / N)).join(',') }); }
rows.sort((a, b) => a.material.localeCompare(b.material) || a.contrast - b.contrast);
writeFileSync(process.argv[2] || (KIT_ROOT + '/updateforclaude/research/texture-calm-stats.json'), JSON.stringify(rows, null, 1));
for (const r of rows) console.log(`${r.name.padEnd(20)} ${r.material.padEnd(6)} ${String(r.colour).padEnd(11)} ${r.size.padEnd(8)} bright ${String(r.bright).padStart(3)} contrast ${String(r.contrast).padStart(2)} patch ${String(r.patch).padStart(2)} sat ${r.sat} rgb ${r.rgb}`);
