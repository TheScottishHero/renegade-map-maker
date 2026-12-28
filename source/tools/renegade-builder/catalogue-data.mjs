// catalogue-data.mjs (7 Dec 2026): everything catalogue-night records that needs no AI: mesh-by-mesh facts, duplicate fingerprints,
// ladder points, a ready preset per object, texture facts, every sound, every effect emitter, and placed sounds and light fittings.
import { readFileSync, readdirSync, writeFileSync, existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { join } from 'node:path';
import { createHash } from 'node:crypto';
import { listMeshes } from './w3d-move.mjs';
import { meshes as drawable } from './house-view.mjs';
import { ladderRecords } from './ldd-ladders.mjs';
import { soundObjects } from './lsd-sounds.mjs';
import { readStatics } from './lsd-statics-survey.mjs';
import { readMix } from './mix-lib.mjs';
import { decodeDDS } from './dds-to-png.mjs';

const here = (p) => fileURLToPath(new URL(p, import.meta.url));
const ARCHIVE = ['always', 'Always2', 'always3'].map((d) => here('../game-data/Archive/' + d));
const DISK = here('../../InstallDisk/Data/');
const sha = (b) => createHash('sha1').update(b).digest('hex').slice(0, 16);
const round = (v) => Math.round(v * 100) / 100;
const kids = (b, s, e) => { const out = []; for (let p = s; p + 8 <= e;) { const t = b.readUInt32LE(p), n = b.readUInt32LE(p + 4) & 0x7fffffff; out.push({ t, s: p + 8, e: Math.min(e, p + 8 + n) }); p += 8 + n; } return out; };

const bounds = (points) => [0, 1, 2].map((a) => [Math.min(...points.map((p) => p[a])), Math.max(...points.map((p) => p[a]))]);

export function meshFacts(data) {
  const attr = new Map(listMeshes(data).map((m) => [m.name, m]));
  return drawable(data).map((m) => {
    const box = bounds(m.v);
    return { name: attr.size === 1 ? [...attr.keys()][0] : undefined, tris: m.t.length, textures: m.names, hidden: !!(m.attr & 0x1000), twoSided: !!(m.attr & 0x2000), size: box.map(([lo, hi]) => round(hi - lo)) };
  });
}

// same shape and same textures = the same thing, wherever it sits
export function fingerprint(data) {
  const all = drawable(data), P = all.flatMap((m) => m.v), lo = bounds(P).map(([l]) => l);
  const points = P.map((p) => p.map((v, a) => Math.round((v - lo[a]) * 10)).join(',')).sort();
  return sha(points.join(';') + '|' + [...new Set(all.flatMap((m) => m.names.map((n) => n.toLowerCase())))].sort().join(','));
}

const ladderCache = new Map();
const missionLadders = (from) => { if (!ladderCache.has(from)) { let r = []; try { r = ladderRecords(from); } catch { r = []; } ladderCache.set(from, r); } return ladderCache.get(from); };

// climb objects for a ladder: bottom at the foot, top straight above, facing the wall (same rule as design-gen ladderObjects)
export function climbPoints(base, out, height) {
  const f = [-out[0], -out[1]], at = [base[0] + out[0] * 0.8, base[1] + out[1] * 0.8];
  const T = (z) => [f[0], -f[1], 0, at[0], f[1], f[0], 0, at[1], 0, 0, 1, z];
  return [{ preset: 959, transform: T(base[2]) }, { preset: 960, transform: T(base[2] + height) }];
}

// the mission's own climb points inside this object; if it shows a ladder and has none, points worked out from the ladder (to be checked)
export function ladders(item, data) {
  const all = drawable(data), box = bounds(all.flatMap((m) => m.v));
  const own = missionLadders(item.from).filter((r) => [0, 1, 2].every((a) => r.transform[3 + a * 4] > box[a][0] - 1 && r.transform[3 + a * 4] < box[a][1] + 1));
  const visible = all.filter((m) => m.names.some((n) => /ladd?e?r/i.test(n)));
  if (own.length) return { visible: visible.length > 0, from: 'mission', points: own };
  if (!visible.length) return null;
  const v = bounds(visible.flatMap((m) => m.v)), thin = v[0][1] - v[0][0] < v[1][1] - v[1][0] ? 0 : 1, mid = (a) => (v[a][0] + v[a][1]) / 2;
  const out = [0, 0]; out[thin] = mid(thin) >= (box[thin][0] + box[thin][1]) / 2 ? 1 : -1;
  const height = Math.max(1.4, Math.min(6.4, v[2][1] - v[2][0] - 0.9));
  return { visible: true, from: 'worked out, check in game', points: climbPoints([mid(0), mid(1), v[2][0]], out, height) };
}

// a preset in the shape apply-preset reads. Mission textures travel with the model, so walls arrive textured.
export function presetFor(item, facts, tags) {
  const model = item.kind === 'cut' ? item.id.split(':')[1] : item.name;
  const radius = Math.ceil(Math.hypot(facts.size[0], facts.size[1]) / 2) + 2;
  const climb = facts.ladders?.from?.startsWith('worked') ? facts.ladders.points : undefined;
  return {
    preset: { id: (item.from + '-' + model).toLowerCase().replace(/[^a-z0-9-]+/g, '-'), kind: 'buildings', title: tags?.title || item.name, tags: tags?.tags ?? [], radius, minRadius: radius, parts: [{ from: item.from, model, offset: [0, 0], yaw: 0 }] },
    lifted: item.kind === 'cut' ? { key: item.from + ':' + model, from: item.from, file: item.file.split(/[\\/]/).pop().toLowerCase(), meshes: item.meshes, ...(climb ? { ladders: climb } : {}) } : null,
  };
}

export function textureFacts(file) {
  const raw = readFileSync(file), { w, h, rgb } = decodeDDS(raw), sum = [0, 0, 0];
  for (let i = 0; i < rgb.length; i++) sum[i % 3] += rgb[i];
  return { width: w, height: h, format: raw.toString('latin1', 84, 88).replace(/\0/g, '') || 'raw', colour: sum.map((v) => Math.round(v / (w * h))), hash: sha(raw) };
}

export function wavFacts(buffer) {
  if (buffer.toString('latin1', 0, 4) !== 'RIFF') return null;
  let rate = 0, bytes = 0, channels = 0, length = 0;
  for (let p = 12; p + 8 <= buffer.length;) {
    const id = buffer.toString('latin1', p, p + 4), n = buffer.readUInt32LE(p + 4);
    if (id === 'fmt ') { channels = buffer.readUInt16LE(p + 10); rate = buffer.readUInt32LE(p + 12); bytes = buffer.readUInt32LE(p + 16); }
    if (id === 'data') length = Math.min(n, buffer.length - p - 8);
    p += 8 + n + (n & 1);
  }
  return { seconds: bytes ? round(length / bytes) : 0, rate, channels };
}

export function soundList() {
  const seen = new Map(), out = [];
  for (const dir of ARCHIVE) for (const f of readdirSync(dir).filter((x) => /\.(wav|mp3)$/i.test(x))) {
    const data = readFileSync(join(dir, f)), hash = sha(data);
    if (seen.has(hash)) { seen.get(hash).alsoCalled.push(f); continue; }
    const row = { name: f, hash, bytes: data.length, ...(wavFacts(data) ?? {}), alsoCalled: [] };
    seen.set(hash, row); out.push(row);
  }
  return out;
}

// particle effects: W3D emitter chunks 0x500 (name in 0x501, picture in 0x503)
export function effectList(folders) {
  const out = new Map(), text = (b, s, n) => b.toString('latin1', s, s + n).split('\0')[0];
  for (const dir of folders) for (const f of readdirSync(dir).filter((x) => /\.w3d$/i.test(x))) {
    const b = readFileSync(join(dir, f));
    for (const top of kids(b, 0, b.length).filter((c) => c.t === 0x500)) {
      const e = { file: f, name: '', picture: '' };
      for (const c of kids(b, top.s, top.e)) { if (c.t === 0x501) e.name = text(b, c.s + 4, 16); if (c.t === 0x503) e.picture = text(b, c.s, 260).split(/[\\/]/).pop(); }
      if (!out.has(f + e.name)) out.set(f + e.name, e);
    }
  }
  return [...out.values()];
}

// what each mission places: sounds with position and reach, light fittings, and how often every static object is used
export function missionPlacements(mission) {
  const file = DISK + mission + '.mix';
  if (!existsSync(file)) return null;
  const lsd = readMix(file).entries.find((x) => /\.lsd$/i.test(x.name))?.data;
  if (!lsd) return null;
  const at = (t) => [t[3], t[7], t[11]].map(round);
  let statics = []; try { statics = readStatics(lsd); } catch { statics = []; }
  return {
    sounds: soundObjects(lsd).map((s) => ({ name: s.name, at: s.pos?.map(round), reach: s.radius })),
    lights: statics.filter((s) => /light|lamp|lantern|glow|beacon|flare/i.test(s.name)).map((s) => ({ name: s.name, at: at(s.t) })),
    objects: statics.map((s) => ({ name: s.name, at: at(s.t) })),
  };
}

export const save = (file, value) => writeFileSync(file, JSON.stringify(value, null, 1));

// some base building textures only exist as .tga: hand the picture drawer a plain 32-bit DDS made from it
export function tgaAsDds(t) {
  const type = t[2], w = t.readUInt16LE(12), h = t.readUInt16LE(14), size = t[16] / 8, topDown = !!(t[17] & 0x20);
  if (![2, 3, 10].includes(type) || ![1, 2, 3, 4].includes(size)) return null;
  const pixels = Buffer.alloc(w * h * 4);
  let p = 18 + t[0], n = 0;
  const put = (at) => { const y = Math.floor(n / w), o = ((topDown ? y : h - 1 - y) * w + (n % w)) * 4; let bgr = [t[at], t[at + 1], t[at + 2]];
    if (size === 1) bgr = [t[at], t[at], t[at]];
    if (size === 2) { const v = t.readUInt16LE(at); bgr = [v & 31, (v >> 5) & 31, (v >> 10) & 31].map((c) => (c << 3) | (c >> 2)); }
    pixels[o] = bgr[0]; pixels[o + 1] = bgr[1]; pixels[o + 2] = bgr[2]; pixels[o + 3] = 255; n++; };
  while (n < w * h && p < t.length) {
    if (type !== 10) { put(p); p += size; continue; }
    const head = t[p++], count = (head & 127) + 1;
    for (let i = 0; i < count && n < w * h; i++) { put(p); if (!(head & 128)) p += size; }
    if (head & 128) p += size;
  }
  const head = Buffer.alloc(128);
  head.write('DDS ', 0, 'latin1'); head.writeUInt32LE(h, 12); head.writeUInt32LE(w, 16); head.writeUInt32LE(32, 88);
  return Buffer.concat([head, pixels]);
}
