// outline.mjs (25 Dec 2026, the owner: "the maps make sense, they don't need to be squares or rectangles ... c shapes w shapes l m").
// terrain.network.outline = { run, strokes: [{ path, r }], needs: [{ min, max, r }] }, west half, mirrored. The ground is open inside a
// stroke or a needed place, and climbs into mountain over `run` metres outside. Designs without an outline keep the old straight edge.
const seg = (path, x, y) => {
  let best = 1e9, near = Infinity;
  for (let i = 0; i < Math.max(1, path.length - 1); i++) {
    const [ax, ay] = path[i], [bx, by] = path[i + 1] ?? path[i], l = (bx - ax) ** 2 + (by - ay) ** 2, t = l ? Math.max(0, Math.min(1, ((x - ax) * (bx - ax) + (y - ay) * (by - ay)) / l)) : 0;
    const dx = x - ax - (bx - ax) * t, dy = y - ay - (by - ay) * t, sq = dx * dx + dy * dy;
    if (sq <= near) { best = Math.min(best, Math.hypot(dx, dy)); near = sq * 1.000000001 + 1e-300; }
  }
  return best;
};
// metres inside the open ground; below 0 is mountain. wobble(x, y) gives 0..1 and makes the edge natural
export function openness(o, x, y, wobble = () => 0.5) {
  if (x > 0 && o.east) o = o.east;   // a half with its own shape
  const ax = -Math.abs(x); let e = -1e9;
  for (const s of o.strokes ?? []) e = Math.max(e, s.r - seg(s.path, ax, y));
  e += (o.wobble ?? 22) * (wobble(ax, y) - 0.5);
  // 27 Dec: nor is the middle of a tank road. The wobble took up to 5 m off each side of a 9 m road, and two tanks could not pass (tank-study.mjs)
  if (o.core) for (const s of o.strokes ?? []) if (s.r >= 8) e = Math.max(e, Math.min(s.r, o.core) - seg(s.path, ax, y));
  // a place that must stay open is never cut into by the wobble, only widened here and there, so a base has no ruler-straight walls
  const wide = o.needs?.length ? 18 * Math.max(0, wobble(ax + 60, y - 40) - 0.5) : 0;
  // (27 Dec: opening it further, for less square bases, made sealed pockets behind the base wall. The walls themselves are uneven now: N.wild)
  for (const n of o.needs ?? []) e = Math.max(e, (n.r ?? 0) + wide - Math.hypot(Math.max(n.min[0] - ax, 0, ax - n.max[0]), Math.max(n.min[1] - y, 0, y - n.max[1])));
  return e;
}
export const nearest = seg;
