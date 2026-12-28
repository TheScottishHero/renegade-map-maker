// rock-stacks.mjs (8 Dec 2026, the owner's desert canyon pictures, "things like this"): big free-standing rocks you drive and fight
// between. N.stacks [{ c, r, h }] describes the west half; the east half is its mirror image. Each rock is faceted and uneven,
// leans a little, and each face is lit by the way it looks, so the shape reads. About 1.4 x r wide at the foot.
const SIDES = 11, LEVELS = [[0, 1.2], [0.16, 1.0], [0.42, 1.02], [0.66, 0.8], [0.86, 0.72], [1, 0.44]];
const SUN = [-0.45, -0.5, 0.74];
const chance = (a, b) => { const v = Math.sin(a * 12.9898 + b * 78.233) * 43758.5453; return v - Math.floor(v); };

export const reach = (r) => r * 1.38;   // the furthest any part of a rock stands from its middle, near the ground

export function stackRings({ c, r, h }, ground = 0) {
  const seed = c[0] * 7.1 + c[1] * 3.3;
  return LEVELS.map(([up, wide], k) => {
    const lean = [(chance(seed, k) - 0.5) * 0.24 * r * up, (chance(seed, k + 40) - 0.5) * 0.24 * r * up];
    return Array.from({ length: SIDES }, (_, i) => {
      const a = 2 * Math.PI * (i + 0.35 * (chance(seed + k, i) - 0.5)) / SIDES;
      const out = r * wide * (0.85 + 0.3 * chance(seed + i * 5.7, k));
      const rise = k && k < LEVELS.length - 1 ? 0.07 * h * (chance(seed + i, k * 9) - 0.5) : 0;
      return [c[0] + lean[0] + out * Math.cos(a), c[1] + lean[1] + out * Math.sin(a), ground + (k ? up * h + rise : -0.6)];
    });
  });
}

export function rockStacks(stacks, { add, tex, heightAt }) {
  const unit = (v) => { const l = Math.hypot(...v) || 1; return v.map((x) => x / l); };
  for (const side of [-1, 1]) for (const k of stacks) {
    if (side > 0 && k.c[0] === 0) continue;
    const rings = stackRings(k, heightAt(...k.c)), peak = rings.at(-1);
    const flip = (p) => [+(side < 0 ? p[0] : -p[0]).toFixed(3), +p[1].toFixed(3), +p[2].toFixed(3)];
    const mid = flip([peak.reduce((s, p) => s + p[0], 0) / SIDES, peak.reduce((s, p) => s + p[1], 0) / SIDES, heightAt(...k.c) + k.h * 1.04]);
    const axis = [side < 0 ? k.c[0] : -k.c[0], k.c[1]];
    const face = (pts) => {
      const [a, b, c] = pts, u = [0, 1, 2].map((i) => b[i] - a[i]), v = [0, 1, 2].map((i) => c[i] - a[i]);
      let n = unit([u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]]);
      const out = [(a[0] + b[0] + c[0]) / 3 - axis[0], (a[1] + b[1] + c[1]) / 3 - axis[1], 0.2];
      if (n[0] * out[0] + n[1] * out[1] + n[2] * out[2] < 0) n = n.map((x) => -x);
      const light = Math.max(0.55, Math.min(1, 0.68 + 0.36 * (n[0] * SUN[0] + n[1] * SUN[1] + n[2] * SUN[2])));
      // the picture is laid on the face the way the face looks: down onto the flat tops, sideways onto the walls
      const uv = Math.abs(n[2]) > 0.7 ? (p) => [p[0] / 14, p[1] / 14] : Math.abs(n[0]) > Math.abs(n[1]) ? (p) => [p[1] / 14, p[2] / 12] : (p) => [p[0] / 14, p[2] / 12];
      add('RK', [{ tex, uv }], pts, n, () => light);
    };
    for (let l = 0; l + 1 < rings.length; l++) for (let i = 0; i < SIDES; i++) {
      const j = (i + 1) % SIDES, [a, b, c, d] = [rings[l][i], rings[l][j], rings[l + 1][j], rings[l + 1][i]].map(flip);
      face([a, b, c]); face([a, c, d]);
    }
    for (let i = 0; i < SIDES; i++) face([flip(peak[i]), flip(peak[(i + 1) % SIDES]), mid]);
  }
}
