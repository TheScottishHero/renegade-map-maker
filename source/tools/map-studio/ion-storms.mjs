// ion-storms.mjs (29 Dec 2026): when a map gets an ion storm, and where it strikes. How it works in the game: ../renegade-builder/ion-storm.mjs
import { openness } from '../renegade-builder/outline.mjs';
import { LONG, RULE as STORM } from '../renegade-builder/ion-storm.mjs';
import { ground, inBase } from './teleporters.mjs';
export { strikesIn, wantsStorm } from './storm-words.mjs';

import { dice, scatter, waves } from './waves.mjs';

export const WAVE = { size: 5, pause: 35 };
export const RULE = { base: 18, gun: 20, gate: 20, apart: 24, cliff: 6, rain: 32 };

// half of the points on each side, as in a mirror, far from each other. Never in a base, never on a gun, never where somebody steps out of a gate
export function addStorm(design, count = 20, wave) {
  const d = structuredClone(design), N = d.terrain?.network, no = (why) => ({ design, report: { made: 0, why } }); if (!N?.outline) return no('this kind of map (streets) has no open ground for the strikes yet');
  const g = ground(d), W = d.extent.x, H = d.extent.y, half = Math.max(count, wave === undefined ? 0 : Math.min(40, 3 * wave)) / 2, shy = [...(d.turrets ?? []).map((t) => [Array.isArray(t) ? t : t.at, RULE.gun]), ...(d.extra_models ?? []).filter((m) => m.teleporter).map((m) => [m.at, m.model === 'rl-tankgate' ? RULE.gate + 14 : RULE.gate]), ...(d.rocket_rain ?? []).map((p) => [p.at, RULE.rain]), ...(d.sky_strikes ?? []).map((p) => [p.at, RULE.rain])], free = [];
  for (let x = -W + 16; x <= -13; x += 4) for (let y = -H + 14; y <= H - 14; y += 4) {
    if (inBase(x, y, RULE.base) || openness(N.outline, x, y) < RULE.cliff || g.wet(x, y) || g.shut.some((q) => [x, -x].some((v) => v > q[0] && v < q[1]) && y > q[2] && y < q[3]) || g.things.some((q) => [x, -x].some((v) => v > q[0] - 1.5 && v < q[1] + 1.5) && y > q[2] - 1.5 && y < q[3] + 1.5) || shy.some(([p, r]) => [x, -x].some((v) => Math.hypot(v - p[0], y - p[1]) < r))) continue; free.push([x, y]);
  }
  if (!free.length) return no('no open ground outside the bases'); const roll = dice('ion storm ' + d.name + W + H), at = scatter(free, half, RULE.apart, roll), all = at.flatMap(([x, y]) => [[x, y], [-x, y]]), n = all.length, size = Math.min(wave ?? WAVE.size, n);
  const when = waves(n, size, { first: STORM.first, pause: size === 1 ? STORM.apart + 3 : WAVE.pause, film: LONG }, roll); d.ion_storm = all.map((p, i) => ({ at: p, ...when[i] }));
  return { design: d, report: { made: n, every: size === 1 ? STORM.apart + 3 : WAVE.pause, wave: size, says: 'an ion storm: ' + n + ' random places outside the bases, ' + (size === 1 ? 'one strike about every ' + (STORM.apart + 3) : 'in waves of ' + size + ', one shortly after the other, a wave about every ' + WAVE.pause) + ' seconds. The beam gathers for 10 seconds, then it hurts every soldier and vehicle within ' + STORM.reach + ' m, of both teams. Base buildings are not hurt' } };
}
