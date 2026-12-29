// ion-storms.mjs (29 Dec 2026): when a map gets an ion storm, and where it strikes. How it works in the game: ../renegade-builder/ion-storm.mjs
import { openness } from '../renegade-builder/outline.mjs';
import { RULE as STORM } from '../renegade-builder/ion-storm.mjs';
import { ground, inBase } from './teleporters.mjs';
export { strikesIn, wantsStorm } from './storm-words.mjs';

export const RULE = { base: 18, gun: 20, gate: 20, apart: 24, cliff: 6 };

// half of the points on each side, as in a mirror, far from each other. Never in a base, never on a gun, never where somebody steps out of a gate
export function addStorm(design, count = 20) {
  const d = structuredClone(design), N = d.terrain?.network, no = (why) => ({ design, report: { made: 0, why } }); if (!N?.outline) return no('this kind of map (streets) has no open ground for the strikes yet');
  const g = ground(d), W = d.extent.x, H = d.extent.y, half = count / 2, shy = [...(d.turrets ?? []).map((t) => [t.at ?? t, RULE.gun]), ...(d.extra_models ?? []).filter((m) => m.teleporter).map((m) => [m.at, m.model === 'rl-tankgate' ? RULE.gate + 14 : RULE.gate])], free = [];
  for (let x = -W + 16; x <= -13; x += 4) for (let y = -H + 14; y <= H - 14; y += 4) {
    if (inBase(x, y, RULE.base) || openness(N.outline, x, y) < RULE.cliff || g.wet(x, y) || g.shut.some((q) => [x, -x].some((v) => v > q[0] && v < q[1]) && y > q[2] && y < q[3]) || shy.some(([p, r]) => [x, -x].some((v) => Math.hypot(v - p[0], y - p[1]) < r))) continue; free.push([x, y]);
  }
  if (!free.length) return no('no open ground outside the bases'); const at = [free.reduce((a, p) => (Math.hypot(p[0] + 40, p[1]) < Math.hypot(a[0] + 40, a[1]) ? p : a))];
  while (at.length < half) { let best = null, far = RULE.apart; for (const p of free) { const m = Math.min(...at.map((q) => Math.hypot(p[0] - q[0], p[1] - q[1]))); if (m > far) { far = m; best = p; } } if (!best) break; at.push(best); }
  // the order of the first round: neither side by side nor always the same side first
  const all = at.flatMap(([x, y]) => [[x, y], [-x, y]]), n = all.length, step = [7, 9, 11, 13, 3].find((s) => { let a = s, b = n; while (b) [a, b] = [b, a % b]; return a === 1; }) ?? 1;
  d.ion_storm = all.map((p, i) => ({ at: p, wait: STORM.first + STORM.apart * ((i * step) % n) }));
  return { design: d, report: { made: n, every: STORM.apart, says: 'an ion storm: ' + n + ' places outside the bases, a strike about every ' + (STORM.apart + 3) + ' seconds. The beam gathers for 10 seconds, then it hurts every soldier and vehicle within ' + STORM.reach + ' m, of both teams. Base buildings are not hurt' } };
}
