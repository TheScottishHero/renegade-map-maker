// walk-gate.mjs (30 Dec 2026, the owner: "do we need to press e to activate it or can you just rush into it and teleport"): a soldier runs into the blue and is there.
// The same trick as the gate for tanks (tank-gate.mjs): the blue is the trigger of a door nobody sees, and opening it is three unseen blocks that jump one after the other,
// up, across and down, and take the soldier along. The ladder of telepads.mjs stays in the map: with E it works as before, also where this cannot (sameWay).
//   he keeps his heading     so he must come out walking AWAY from the other gate, or he runs straight back in: the two gates of a pair may not look the same way (sameWay)
//   both faces work          the trigger reaches 1.3 m to both sides of the blue, the block 2.2 m
//   the game looks every 0.3 s   (doors.cpp, CheckTimer): who runs is through a thin trigger before it looks. And the first jump comes at once (keys), or he is out of the block's reach
//   over the gate            the upper half of the ring stops shots only (cool-telepad.mjs, the mark ^), or his head would hit it on the way up
//   all in one moment        three jumps in the same picture. With time between them he is in the air at 39 m when the game notes where his fall began, and is dead when he lands
//   where he comes out       the last block ends as high as his head, so that he is under it when it goes back
import { linksOf } from './telepads.mjs';
import { skyOver } from './tank-gate.mjs';
export const RULE = { blue: -0.62, see: 1.3, keys: [1, 1, 1], reach: 2.2, half: 1.7, drop: 2.05, over: 6, apart: 6, first: 40 };
export const sameWay = (l) => { const [a, b] = l.pads.map((p) => p.front); return a[0] * b[0] + a[1] * b[1] > 0.5; };
const r3 = (v) => +v.toFixed(3);
export function walkDoors(d) {
  return linksOf(d).flatMap((l, i) => {
    if (sameWay(l)) return []; const [a, b] = l.pads, sky = Math.max(skyOver(d, a.at, b.at) + RULE.over, a.at[2] + 18, b.at[2] + 18);
    return [[a, b], [b, a]].map(([from, to], k) => {
      const f = from.front, s = [-f[1], f[0]], o = from.at, high = sky + RULE.apart * k;
      const frame = (y0, y1, x, z0, z1) => { const p = [[y0, -x], [y1, x]].map(([q, w]) => [f[0] * q + s[0] * w, f[1] * q + s[1] * w]); return { c: [(p[0][0] + p[1][0]) / 2, (p[0][1] + p[1][1]) / 2, (z0 + z1) / 2].map(r3), e: [Math.abs(p[0][0] - p[1][0]) / 2, Math.abs(p[0][1] - p[1][1]) / 2, (z1 - z0) / 2].map(r3) }; }, shift = (q, v) => ({ c: q.c.map((w, j) => r3(w + v[j])), e: q.e });
      // the jump is measured from the blue, so that who touches it stands on the spot in front of the other gate
      const blue = [o[0] + f[0] * RULE.blue, o[1] + f[1] * RULE.blue], up = r3(high - o[2]), across = [r3(to.land[0] - blue[0]), r3(to.land[1] - blue[1])], floor = to.land[2] - 0.12, down = r3(high + 0.5 - floor - RULE.drop), y0 = RULE.blue - RULE.reach, y1 = RULE.blue + RULE.reach, air = frame(y0, y1, RULE.half, 0.45, 3.2);
      return { name: l.name, i: RULE.first + i * 2 + k, model: 'SGATE_AG_' + 'AB'[k] + (i + 1), at: o.map(r3), to: [to.land[0], to.land[1], floor].map(r3), high: r3(high), keys: RULE.keys, blue: [r3(f[0] * RULE.blue), r3(f[1] * RULE.blue), 0], trigger: frame(RULE.blue - RULE.see, RULE.blue + RULE.see, 1.4, 0.7, 2.6),
        blocks: [{ box: frame(y0, y1, RULE.half, 0.2, 3), jump: [0, 0, up] }, { box: shift(air, [0, 0, up]), jump: [...across, 0] }, { box: shift(air, [...across, up]), jump: [0, 0, -down] }] };
    });
  });
}
// ---- the doors of the finished map (readDoors(entries, SOLDIERS) of tank-gate.mjs) against the design. column(x, y): heights of faces solid to a body
export const SOLDIERS = /^SGATE_AG_/i;
export function walkFaults(doors, wanted, column = null) {
  const out = []; if (doors.length !== wanted.length) out.push('the design has ' + wanted.length + ' doors for soldiers, the map ' + doors.length);
  for (const w of wanted) {
    const q = doors.find((o) => o.model.toUpperCase() === w.model), say = (s) => out.push('soldiers\u0027 gate ' + w.name + ' (' + w.model + '): ' + s); if (!q) { say('its door is not in the map'); continue; }
    if (!q.known || !q.hasModel) { say('its door has no ' + (q.known ? 'model' : 'definition')); continue; }
    if (q.locked) say('it is locked'); if (!q.push || !q.defPush || !q.runs) say('it does not push'); if (q.plays.toUpperCase() !== w.model + '.' + w.model) say('it plays ' + q.plays);
    const b = q.blocks; if (b.length !== 3 || b.some((k) => !k.solid || !k.jumps || !k.jump.some(Boolean))) { say('a block of it does not move: the game does not read its recording'); continue; }
    if (new Set(b.map((k) => k.at)).size !== 1) say('its jumps come one after the other: who comes out is hurt as by a fall from the sky');
    const deep = Math.min(q.trigger.e[0], q.trigger.e[1]); if (deep < 1.2) say('its trigger is ' + (deep * 2).toFixed(1) + ' m deep: the game looks every 0.3 s and does not see who runs');
    const move = b.map((k) => k.jump), end = move[0].map((_, k) => q.at[k] + w.blue[k] + move[0][k] + move[1][k] + move[2][k]); if (Math.hypot(end[0] - w.to[0], end[1] - w.to[1]) > 0.3) say('it leads somewhere else');
    if (!column) continue; const body = [[0, 0], [0.4, 0], [-0.4, 0], [0, 0.4], [0, -0.4]], hit = (x, y, lo, hi) => body.some(([i, k]) => column(x + i, y + k).some((z) => z > lo && z < hi)), foot = q.at[2] + 0.6, x0 = q.at[0] + w.blue[0], y0 = q.at[1] + w.blue[1], high = foot + move[0][2];
    if (hit(x0, y0, foot + 0.7, high + 2)) say('something is over the gate: nobody can go up'); if (hit(...end.slice(0, 2), foot + move[0][2] + move[2][2] - 0.3, high + 2)) say('something is over the way out');
    const n = Math.ceil(Math.hypot(move[1][0], move[1][1])); for (let i = 0; i <= n; i++) if (hit(x0 + move[1][0] * i / n, y0 + move[1][1] * i / n, high - 0.5, high + 2)) { say('something stands in the way high up'); break; }
  }
  return [...new Set(out)];
}
