// outline-join.mjs (8 Dec 2026, the owner, on the diamond camp: "the towers should be at the side, the walls connect to the
// towers, not the towers inside. The entrance should connect to this too").
// Works on the wall and fence lines of a layout before the pieces are laid:
//   the gate sits in the front of the outline and the walls end at its two sides
//   a tower stands on a side corner and the walls run into it (a tower asked for in the middle stays in the middle)
const r2 = (v) => +v.toFixed(2);
const TUCK = 3.5;      // a wall ends this far from a tower's middle, which is inside the tower
const NEAR = 6;        // a wall end this close to a corner belongs to it

export function join(asked, isTower, widthOf, filler = null) {
  const lines = asked.filter((w) => Array.isArray(w.to)).map((w) => ({ use: w.use, a: [Number(w.x) || 0, Number(w.y) || 0], b: [Number(w.to[0]) || 0, Number(w.to[1]) || 0] }));
  if (lines.length < 3) return asked;
  const ends = lines.flatMap((l) => [l.a, l.b]);
  const mid = [0, 1].map((k) => (Math.min(...ends.map((p) => p[k])) + Math.max(...ends.map((p) => p[k]))) / 2);
  const half = (Math.max(...ends.map((p) => p[0])) - Math.min(...ends.map((p) => p[0]))) / 2;
  let walls = lines;
  const rest = asked.filter((w) => !Array.isArray(w.to));

  const gate = rest.find((w) => /gate/.test(w.use));
  let door = null;
  if (gate) {
    const wide = widthOf(gate.use) / 2 - 0.5, lo = mid[0] - wide, hi = mid[0] + wide, met = [];
    walls = walls.flatMap((l) => {
      if ((l.a[1] + l.b[1]) / 2 >= mid[1]) return [l];
      // keep the parts of a front line that lie outside the gateway, each starting at the gate
      const [p, q] = l.a[0] <= l.b[0] ? [l.a, l.b] : [l.b, l.a];
      const at = (x) => [x, r2(p[1] + (q[1] - p[1]) * (q[0] === p[0] ? 0 : (x - p[0]) / (q[0] - p[0])))];
      if (q[0] <= lo || p[0] >= hi) return [l];
      const out = [];
      if (p[0] < lo) { const e = at(lo); met.push(e[1]); out.push({ use: l.use, a: e, b: p, door: true }); }
      if (q[0] > hi) { const e = at(hi); met.push(e[1]); out.push({ use: l.use, a: e, b: q, door: true }); }
      if (!out.length) met.push(at(mid[0])[1]);
      return out;
    });
    // a short bit of high wall is built from half pieces, so the corner stays where it was and meets the gate's side
    const long = (l) => Math.hypot(l.b[0] - l.a[0], l.b[1] - l.a[1]);
    if (filler) walls = walls.flatMap((l) => (l.door && l.use === 'wall-short' && long(l) < widthOf(l.use) ? (long(l) < 0.8 ? [] : [{ ...l, use: filler }]) : [l]));
    // otherwise a bit shorter than one piece would poke past its corner: run the next wall straight to the gate instead
    for (const bit of walls.filter((l) => l.door && l.use !== filler && long(l) < widthOf(l.use))) {
      const next = walls.find((l) => l !== bit && [l.a, l.b].some((p) => Math.hypot(p[0] - bit.b[0], p[1] - bit.b[1]) < 1));
      if (!next) continue;
      const far = Math.hypot(next.a[0] - bit.b[0], next.a[1] - bit.b[1]) < 1 ? next.b : next.a;
      walls = walls.filter((l) => l !== bit).map((l) => (l === next ? { use: l.use, a: bit.a, b: far } : l));
    }
    const y = met.length ? met.reduce((s, v) => s + v, 0) / met.length : Math.min(...ends.map((p) => p[1]));
    door = { ...gate, x: r2(mid[0]), y: r2(y), turn: 0, fixed: true };
  }

  const taken = [], posts = new Map();
  for (const tower of rest.filter((w) => isTower(w.use))) {
    if (posts.size >= 2 || Math.hypot(tower.x - mid[0], tower.y - mid[1]) < half * 0.35) continue;
    let side = tower.x < mid[0] ? -1 : 1;
    if (taken.includes(side)) side = -side;
    taken.push(side);
    const edge = side * Math.max(...ends.map((p) => side * p[0]));
    const corner = ends.filter((p) => Math.abs(p[0] - edge) < 1).sort((p, q) => Math.abs(p[1] - tower.y) - Math.abs(q[1] - tower.y))[0];
    posts.set(tower, { ...tower, x: r2(corner[0]), y: r2(corner[1]), turn: side < 0 ? 0 : 180, fixed: true });
    walls = walls.map((l) => {
      for (const [end, other] of [['a', 'b'], ['b', 'a']]) {
        const near = Math.hypot(l[end][0] - corner[0], l[end][1] - corner[1]);
        const long = Math.hypot(l[other][0] - corner[0], l[other][1] - corner[1]);
        if (near < NEAR && long > TUCK) l = { ...l, [end]: [0, 1].map((k) => r2(corner[k] + (l[other][k] - corner[k]) * TUCK / long)) };
      }
      return l;
    });
  }

  return [
    ...rest.map((w) => (w === gate ? door : posts.get(w) ?? w)),
    ...walls.map((l) => ({ use: l.use, x: l.a[0], y: l.a[1], to: l.b, ...(gate ? { joined: true } : {}) })),
  ];
}
