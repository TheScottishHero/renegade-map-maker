// frame-gaps.mjs (8 Dec 2026, the owner: "there shouldn't be one at all. Enforce this rule"). Round a cave's frame there is no
// open space: every spot inside the rock arch and outside the frame's own clear opening has rock or timber across it.
import { portals, openingTop, OPENING } from './cave-portal.mjs';
import { STOCK_TIMBER, PLANS } from './entrance-frames.mjs';

const covers = (y, z, t) => {
  const side = (a, b) => (b[1] - a[1]) * (z - a[2]) - (b[2] - a[2]) * (y - a[1]);
  const d = [side(t[0], t[1]), side(t[1], t[2]), side(t[2], t[0])];
  return d.every((v) => v >= -1e-6) || d.every((v) => v <= 1e-6);
};

// the open spots [dy, z] round a frame; none for a bare mouth, which has no frame
export function frameGaps(front = STOCK_TIMBER) {
  if (!PLANS[front.style]?.texture) return [];
  const tris = [], hall = { min: [-30, -14], max: [30, 14], h: 11, arch: 6.5, portal: true, dress: 'mine', front };
  portals([hall], { add: (group, passes, t) => tris.push(t), roof: () => 11, rock: 'rock.tga' });
  const across = tris.filter((t) => t.every((p) => p[0] < -26) && Math.max(...t.map((p) => p[0])) - Math.min(...t.map((p) => p[0])) < 1);
  const gaps = [];
  for (let dy = -OPENING.half + 0.2; dy < OPENING.half; dy += 0.3) for (let z = 0.2; z < openingTop(dy) - 0.2; z += 0.3) {
    if (z < front.height && Math.abs(dy) < front.width / 2 - (front.lean ?? 0) * (z / front.height)) continue;
    if (!across.some((t) => covers(dy, z, t))) gaps.push([+dy.toFixed(1), +z.toFixed(1)]);
  }
  return gaps;
}
