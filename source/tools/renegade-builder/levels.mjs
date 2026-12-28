// Proposed destination: tools/renegade-builder/levels.mjs.
const list = (items) => items ?? [];
const clamp = (n) => Math.max(0, Math.min(1, n));
const smooth = (n) => { const t = clamp(n); return t * t * (3 - 2 * t); };
const mix = (a, b, w) => a + (b - a) * w;
const reflect = ([x, y]) => [-x, y];

export function levelSpec(d) {
  const t = d.terrain ?? {};
  const plateaus = list(t.plateaus);
  const base = { id: 'ground', z: t.floor_z ?? 0, access: 'tank' };
  const byId = new Map([base, ...plateaus].map((p) => [p.id, p]));
  const ramps = [
    ...plateaus.filter((p) => p.ramp).map((p) => ({ id: p.id + '-ramp', ...p.ramp, end: p.id })),
    ...list(t.ramps),
  ].map((r) => {
    const start = r.start ?? 'ground';
    const end = r.end;
    return { ...r, start, end, access: r.access ?? byId.get(end)?.access ?? 'tank',
      z0: byId.get(start)?.z, z1: byId.get(end)?.z };
  });
  return { plateaus, ramps, overlooks: list(t.overlooks), bridges: list(t.bridges) };
}

// Positive outside the flat top, zero or negative on the flat top.
export function plateauDistance(p, x, y) {
  if (!p.rect) return Math.hypot(x - p.c[0], y - p.c[1]) - p.r;
  const [lo, hi] = p.rect;
  return Math.hypot(Math.max(0, lo[0] - x, x - hi[0]), Math.max(0, lo[1] - y, y - hi[1]));
}

export function routeFrame(from, to) {
  const length = Math.hypot(to[0] - from[0], to[1] - from[1]);
  const ux = (to[0] - from[0]) / length, uy = (to[1] - from[1]) / length;
  return {
    length,
    at: (s, v) => [from[0] + s * ux - v * uy, from[1] + s * uy + v * ux],
    local: (x, y) => [(x - from[0]) * ux + (y - from[1]) * uy,
      -(x - from[0]) * uy + (y - from[1]) * ux],
  };
}

export function levelHeight(spec, x, y, z, cell) {
  for (const p of spec.plateaus) {
    const w = 1 - smooth(plateauDistance(p, x, y) / (p.bank ?? 3 * cell));
    z = mix(z, p.z, w);
  }
  for (const r of spec.ramps) {
    const frame = routeFrame(r.from, r.to);
    const [s, v] = frame.local(x, y);
    const bank = r.bank ?? 3 * cell;
    const distance = Math.hypot(Math.max(0, -s, s - frame.length), Math.max(0, Math.abs(v) - r.w / 2));
    const w = 1 - smooth(distance / bank);
    z = mix(z, mix(r.z0, r.z1, clamp(s / frame.length)), w);
  }
  return z;
}

// Independent solid geometry for low cover and deck surfaces above a lower route.
export function levelMeshes(d) {
  const { overlooks, bridges } = levelSpec(d);
  const spans = [
    ...overlooks.map((o) => ({ ...o, kind: 'LIP', top: o.z + o.h, bottom: o.z - 0.1 })),
    ...bridges.map((b) => ({ ...b, kind: 'DECK', top: b.z, bottom: b.z - b.thickness })),
  ];
  return spans.flatMap((span, i) => {
    const copies = d.terrain.mirror ? [span, { ...span, from: reflect(span.from), to: reflect(span.to) }] : [span];
    return copies.map((s, j) => {
      const f = routeFrame(s.from, s.to), w = s.w / 2;
      const corners = [f.at(0, -w), f.at(f.length, -w), f.at(f.length, w), f.at(0, w)];
      const verts = [], tris = [], uvs = [];
      function quad(points, u, v) {
        const n = verts.length;
        verts.push(...points);
        tris.push([n, n + 1, n + 2], [n, n + 2, n + 3]);
        uvs.push([0, 0], [u / 4, 0], [u / 4, v / 4], [0, v / 4]);
      }
      const lower = corners.map((p) => [...p, s.bottom]);
      const upper = corners.map((p) => [...p, s.top]);
      quad(upper, f.length, s.w);
      quad([...lower].reverse(), f.length, s.w);
      for (let k = 0; k < 4; k++) {
        const next = (k + 1) % 4;
        quad([lower[k], lower[next], upper[next], upper[k]],
          k % 2 ? s.w : f.length, s.top - s.bottom);
      }
      return { name: `PW_${s.kind}${i}_${j}`, verts, tris, uvs, texture: s.texture || 'l01-harddirt.tga' };
    });
  });
}
