// entrance-frames.mjs (8 Dec 2026): the frame that stands in a cave mouth, after the game's own maps (entrances/plans.json),
// and the lamps on it. Used by cave-portal.mjs and entrance-lab.mjs.
import fs from 'node:fs';

export const PLANS = JSON.parse(fs.readFileSync(new URL('entrances/plans.json', import.meta.url), 'utf8')).styles;
export const LAMP = 'pwr_emisv_light01.tga';
export const STOCK_TIMBER = { style: 'timber', width: 11.4, height: 5.4, post: 0.75, lean: 0.8, lamps: 'none' };

// x: where the frame stands; my: the middle of the mouth. spec: { style, width (clear, at the ground), height (clear), post, lean, lamps }
export function frame(add, x, inward, my, spec) {
  const plan = PLANS[spec.style];
  if (!plan?.texture) return;
  const quad = (tex, pts, want, uv, shine) => {
    const p = pts.map((q) => q.map((v) => +v.toFixed(3)));
    add('CG', [{ tex, uv }], [p[0], p[1], p[2]], want, () => shine);
    add('CG', [{ tex, uv }], [p[0], p[2], p[3]], want, () => shine);
  };
  // a beam between two points of the face [dy, z], w wide, depth D each way from at
  const beam = (tex, a, b, w, at, D, bright) => {
    const len = Math.hypot(b[0] - a[0], b[1] - a[1]), dir = [(b[0] - a[0]) / len, (b[1] - a[1]) / len], n = [(-dir[1] * w) / 2, (dir[0] * w) / 2];
    const ring = [[a[0] + n[0], a[1] + n[1]], [b[0] + n[0], b[1] + n[1]], [b[0] - n[0], b[1] - n[1]], [a[0] - n[0], a[1] - n[1]]];
    const put = (p, d) => [at + d, my + p[0], p[1]];
    // the picture runs along the beam: u counts along it, v across it and through it
    const uv = (p) => [((p[1] - my) * dir[0] + p[2] * dir[1]) / 4, (-(p[1] - my) * dir[1] + p[2] * dir[0] + p[0] - at) / 2];
    for (const d of [-D, D]) quad(tex, ring.map((p) => put(p, d)), [Math.sign(d), 0, 0], uv, bright);
    for (let i = 0; i < 4; i++) {
      const p = ring[i], q = ring[(i + 1) % 4], mid = [(p[0] + q[0]) / 2 - (a[0] + b[0]) / 2, (p[1] + q[1]) / 2 - (a[1] + b[1]) / 2];
      quad(tex, [put(p, -D), put(q, -D), put(q, D), put(p, D)], [0, mid[0], mid[1]], uv, bright * 0.82);
    }
  };
  const { width, height, post, lean = 0 } = spec, D = spec.style === 'concrete' ? 0.6 : 0.35;
  const course = spec.style === 'concrete' ? Math.max(1, post * 0.8) : post + 0.05;
  const foot = width / 2 + post / 2, head = foot - lean, top = height + course / 2;
  for (const way of [-1, 1]) beam(plan.texture, [way * foot, -0.1], [way * head, top], post, x, D, 0.9);
  beam(plan.texture, [-head - post / 2, top], [head + post / 2, top], course, x, D + 0.04, 0.9);
  const sides = spec.lamps === 'both' ? [-1, 1] : spec.lamps === 'one' ? [1] : [];
  for (const way of sides) {
    // a lamp on the outer face of a post, near its head
    const z = height - 0.9, dy = way * (foot - lean * (z / top));
    beam(LAMP, [dy, z], [dy, z + 0.55], Math.min(0.45, post * 0.8), x - inward * (D + 0.14), 0.14, 1);
  }
}
