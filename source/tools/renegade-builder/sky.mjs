// sky.mjs (29 Dec 2026, the owner: "we need cool images"): the sky in our pictures, by the time of day of the map. Only for pictures; the game draws its own.
// Below the horizon the old plain blue stays: there it means a hole in the map, and that must be seen
const mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t), smooth = (t) => t * t * (3 - 2 * t);
const hash = (x, y) => { let h = Math.imul(x, 374761393) ^ Math.imul(y, 668265263); h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
const noise = (x, y) => { const i = Math.floor(x), j = Math.floor(y), u = smooth(x - i), v = smooth(y - j), a = hash(i, j), b = hash(i + 1, j), c = hash(i, j + 1), d = hash(i + 1, j + 1); return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v; };
const cloud = (x, y) => 0.5 * noise(x, y) + 0.27 * noise(x * 2.1 + 9, y * 2.1) + 0.15 * noise(x * 4.3, y * 4.3 + 5) + 0.08 * noise(x * 8.7 + 3, y * 8.7);
//            colours from the horizon up (at height 0, 0.18, 0.7 of the way), colour of the clouds, how much of them
const SKIES = { day: [[[203, 214, 220], [139, 173, 205], [62, 108, 166]], [240, 243, 245], 0.75], dusk: [[[240, 152, 84], [176, 96, 92], [44, 46, 92]], [92, 58, 84], 0.8], night: [[[44, 58, 96], [22, 31, 62], [6, 9, 24]], [40, 50, 82], 0.5] };
export const PLAIN = [150, 180, 210];
export function skyAt(kind, [x, y, z]) {
  const S = SKIES[kind]; if (!S || z < 0) return PLAIN;
  let c = z < 0.18 ? mix(S[0][0], S[0][1], z / 0.18) : mix(S[0][1], S[0][2], Math.min(1, (z - 0.18) / 0.52));
  if (kind === 'night' && z > 0.05) { const a = Math.floor(Math.atan2(y, x) * 420), b = Math.floor(z * 420), h = hash(a, b); if (h > 0.998) { const s = (h - 0.998) / 0.002; c = mix(c, [235, 240, 255], 0.35 + 0.65 * s); } }
  const k = cloud(x / (z + 0.12) * 1.3 + 40, y / (z + 0.12) * 1.3 + 40), t = Math.max(0, Math.min(1, (k - 0.5) / 0.22)) * Math.min(1, z / 0.06) * S[2]; return mix(c, S[1], t);
}
