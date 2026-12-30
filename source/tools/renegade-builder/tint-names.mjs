// tint-names.mjs (26 Dec 2026): a darkened copy of a game model travels in the map under a short name made from the model's own name, so
// every check can say which model it really is. PWT + 6 characters of the model + 2 of the strength.
import fs from 'node:fs';
import path from 'node:path';
import { createHash } from 'node:crypto';
import { fileURLToPath } from 'node:url';
export const DIRS = ['always', 'Always2', 'always3'];
const ARCHIVE = fileURLToPath(new URL('../game-data/Archive/', import.meta.url));
const mark = (model) => createHash('sha1').update(model.toLowerCase()).digest('hex').slice(0, 7).toUpperCase();
export const tintName = (model, factor) => 'PWT' + mark(model) + String(Math.min(99, Math.round(factor * 100))).padStart(2, '0');
let back = null;
export function realName(name) {
  const m = /^PWT([0-9A-F]{7})\d\d$/i.exec(name); if (!m) return name;
  if (!back) { back = new Map(); for (const d of DIRS) { const dir = path.join(ARCHIVE, d); if (fs.existsSync(dir)) for (const f of fs.readdirSync(dir)) if (/\.w3d$/i.test(f)) { const n = f.slice(0, -4), k = mark(n); if (back.has(k) && back.get(k).toLowerCase() !== n.toLowerCase()) throw new Error('two models share a mark: ' + n + ', ' + back.get(k)); back.set(k, n.toUpperCase()); } } }
  return back.get(m[1].toUpperCase()) ?? name;
}
// how bright a loose object is at each hour, to match the ground (themes.mjs LIGHT). Things that shine, burn or smoke keep their own light
export const HOURS = { day: 1, dusk: 0.88, night: 0.5 };
// 26 Dec: moonlight is blue. Dimmed evenly, a tan rock stayed tan on blue-grey ground. The strongest channel stays 1, so nothing gets brighter
export const HUES = { night: [0.64, 0.74, 1] };
export const hueOf = (d) => (d?.hour_light < 1 && HUES[d.look?.time]) || [1, 1, 1];
export const SHINES = /light|lamp|lantern|fire|smoke|glow|torch|e_|tib|screen|signal/i;

// 26 Dec 2026: built pieces (bridges, towers, walls, bunkers) stay out in the dark too. name -> how light. A piece that also stands in a cave
// or a room keeps its own light; a vault is half stairs in the open, half a lit room, so it goes between the two
export function outdoorPieces(design) {
  const f = design.hour_light, out = new Map(); if (!(f < 1)) return out;
  for (const m of design.extra_models ?? []) if (!m.skin) { const n = m.model.toLowerCase(); if (m.under !== undefined || /^(room|screen)-/.test(n)) out.set(n, 1); else if (!out.has(n)) out.set(n, /^vault-/.test(n) ? Math.sqrt(f) : f); }
  for (const [n, v] of out) if (v === 1) out.delete(n); return out;
}
// 27 Dec: a lamp in the dark is lit. A mesh of a built piece whose only pictures are lamp glass or a red warning light keeps its own light at night
// 30 Dec: so are the blue of a ring gate and the waves over it. On a night map they were cut to a third, and the owner saw a gate without any effect
export const GLASS = /^(pwr_emisv_light\d+|pwr_red|19_lava1|ref_win4|l05_stnglss|bluetibeffect|e_beam_noise|w_bluflare)\.tga$/i;
export const isGlass = (pictures) => pictures.length > 0 && pictures.every((t) => GLASS.test(t));
export const glassMesh = (buf, a, b) => isGlass(buf.toString('latin1', a, b).match(/[\w-]+\.tga/gi) ?? []);
// the brightest colour the materials of a model give it, 0 to 255: lit colour and own glow
export function brightest(buf) {
  let top = 0;
  (function walk(p, end) { while (p + 8 <= end) { const id = buf.readUInt32LE(p), raw = buf.readUInt32LE(p + 4), a = p + 8, b = a + (raw & 0x7fffffff);
    if (id === 0 && glassMesh(buf, a, b)) { p = b; continue; }
    if (id === 0x2d && b - a === 32) top = Math.max(top, ...[8, 16].flatMap((o) => [buf[a + o], buf[a + o + 1], buf[a + o + 2]])); else if (raw >>> 31 || id === 0x2a) walk(a, b); p = b; } })(0, buf.length);
  return top;
}
