// harvester-path.mjs (3 Dec 2026, kit 0.2.0, Claude): find an open-ground vehicle path for any map (used by peniswar-build).
// A* on a 3 m grid of the map ground: a cell is closed on a slope over about 22 degrees, within 6 m of such a cell, inside a
// building box or on a prop. Cells near closed ones cost more, so the path keeps to the middle of open ground.
// plan(a, b) -> [[x, y], ...] about every 8 m (without a, with b), or null when there is no way through.
export function vehicleGroundClearance(points, height) {
  let first = null, worst = 0;
  for (let i = 0; i + 1 < points.length; i++) {
    const a = points[i], b = points[i + 1], length = Math.hypot(b[0] - a[0], b[1] - a[1]);
    if (!length) continue;
    const ux = (b[0] - a[0]) / length, uy = (b[1] - a[1]) / length;
    for (let s = 0; s < length; s += 2) {
      const x = a[0] + ux * s, y = a[1] + uy * s, z = height(x, y);
      if (z === null) continue;
      const line = a[2] + (b[2] - a[2]) * s / length - 0.5;
      for (const offset of [-5, -3, 0, 3, 5]) {
        const bank = height(x - uy * offset, y + ux * offset);
        const rise = Math.max((bank ?? z) - z, z - line);
        worst = Math.max(worst, rise);
        if (rise > 1.5 && !first) first = `(${x.toFixed(0)}, ${y.toFixed(0)})`;
      }
    }
  }
  return { first, worst };
}

export function makePlanner({ height, min, max, boxes = [], props = [], cell = 3 }) {
  const W = Math.ceil((max[0] - min[0]) / cell) + 1, H = Math.ceil((max[1] - min[1]) / cell) + 1, N = W * H;
  const X = (i) => min[0] + (i % W) * cell, Y = (i) => min[1] + Math.floor(i / W) * cell;
  const z = new Float32Array(N); for (let i = 0; i < N; i++) { const v = height(X(i), Y(i)); z[i] = v === null || v === undefined ? NaN : v; }
  const D8 = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]];
  const near = (i, dx, dy) => { const x = (i % W) + dx, y = Math.floor(i / W) + dy; return x < 0 || y < 0 || x >= W || y >= H ? -1 : y * W + x; };
  const dist = new Uint8Array(N).fill(9);   // cells to the nearest closed cell
  const queue = [];
  for (let i = 0; i < N; i++) {
    let shut = Number.isNaN(z[i]);
    for (const [dx, dy] of D8) { const j = near(i, dx, dy); if (j < 0 || Number.isNaN(z[j]) || Math.abs(z[j] - z[i]) > 0.4 * cell * Math.hypot(dx, dy)) { shut = true; break; } }
    const x = X(i), y = Y(i);
    if (!shut) shut = boxes.some((b) => x > b.mn[0] && x < b.mx[0] && y > b.mn[1] && y < b.mx[1]) || props.some((p) => Math.hypot(x - p[0], y - p[1]) < 2);
    if (shut) { dist[i] = 0; queue.push(i); }
  }
  for (let q = 0; q < queue.length; q++) { const i = queue[q]; if (dist[i] >= 8) continue; for (const [dx, dy] of D8) { const j = near(i, dx, dy); if (j >= 0 && dist[j] > dist[i] + 1) { dist[j] = dist[i] + 1; queue.push(j); } } }
  const CLEAR = Math.ceil(6 / cell);        // half a harvester plus room
  const cellOf = (p) => Math.max(0, Math.min(H - 1, Math.round((p[1] - min[1]) / cell))) * W + Math.max(0, Math.min(W - 1, Math.round((p[0] - min[0]) / cell)));
  const sees = (a, b) => { const L = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.max(1, Math.ceil(L / (cell / 2))); for (let k = 0; k <= n; k++) if (dist[cellOf([a[0] + (b[0] - a[0]) * k / n, a[1] + (b[1] - a[1]) * k / n])] <= CLEAR) return false; return true; };
  return function plan(a, b) {
    const s = cellOf(a), t = cellOf(b), g = new Float64Array(N).fill(Infinity), from = new Int32Array(N).fill(-1), heap = [[0, s]]; g[s] = 0;
    // close to the two ends (dock, pad exit) the clearance rule is relaxed
    const open = (j) => dist[j] > CLEAR || ((Math.hypot(X(j) - a[0], Y(j) - a[1]) < 15 || Math.hypot(X(j) - b[0], Y(j) - b[1]) < 15) && !Number.isNaN(z[j]));
    const push = (it) => { heap.push(it); let k = heap.length - 1; while (k) { const p = (k - 1) >> 1; if (heap[p][0] <= heap[k][0]) break; [heap[p], heap[k]] = [heap[k], heap[p]]; k = p; } };
    const pop = () => { const top = heap[0], last = heap.pop(); if (heap.length) { heap[0] = last; let k = 0; for (;;) { let m = k; for (const c of [2 * k + 1, 2 * k + 2]) if (c < heap.length && heap[c][0] < heap[m][0]) m = c; if (m === k) break; [heap[m], heap[k]] = [heap[k], heap[m]]; k = m; } } return top; };
    while (heap.length) {
      const [, i] = pop(); if (i === t) break;
      for (const [dx, dy] of D8) { const j = near(i, dx, dy); if (j < 0 || !open(j)) continue;
        const c = g[i] + cell * Math.hypot(dx, dy) * (1 + Math.max(0, 7 - dist[j]) * 0.6);
        if (c < g[j]) { g[j] = c; from[j] = i; push([c + Math.hypot(X(j) - b[0], Y(j) - b[1]), j]); } }
    }
    if (from[t] < 0 && s !== t) return null;
    const raw = []; for (let i = t; i !== s && i >= 0; i = from[i]) raw.unshift([X(i), Y(i)]); raw[raw.length - 1] = [b[0], b[1]];
    // straighten where the line stays on open ground, then space the points about 8 m apart
    const pts = [[a[0], a[1]]]; for (let k = 0; k < raw.length;) { let far = k; for (let m = raw.length - 1; m > k; m--) if (sees(pts[pts.length - 1], raw[m])) { far = m; break; } pts.push(raw[far]); k = far + 1; }
    const out = []; for (let k = 1; k < pts.length; k++) { const p = pts[k - 1], q = pts[k], n = Math.max(1, Math.round(Math.hypot(q[0] - p[0], q[1] - p[1]) / 8)); for (let m = 1; m <= n; m++) out.push([p[0] + (q[0] - p[0]) * m / n, p[1] + (q[1] - p[1]) * m / n]); }
    return out;
  };
}
