// faster-sight.mjs (29 Dec 2026): what can be seen from a place, for the visibility tables of faster-map.mjs.
// From every eye a small picture of depth is drawn, four ways round: only what hides (walls, roofs, mountains; no glass, no leaves, nothing that can break or move). Then the box of every
// object is held against it. Nothing is lost for being small: a box counts as seen when any corner of its frame has one free point, and what hides is drawn a point narrower on every side.
// It runs on half of the computer's cores, so that a person can go on working.
import os from 'node:os'; import { Worker, isMainThread, parentPort, workerData } from 'node:worker_threads'; import { fileURLToPath } from 'node:url';
export const SIGHT = { size: 160, up: 1.25, near: 0.4, always: 18 };
// eyes: for every region a list of [x,y,z]; hide: nine numbers a triangle; boxes: six numbers an object. Answer: for every region one byte an object, 1 = seen
export async function sights({ eyes, hide, boxes, far, cores = Math.max(1, Math.min(6, os.availableParallelism() >> 1)) }) {
  const share = (a) => { const s = new Float32Array(new SharedArrayBuffer(a.length * 4)); s.set(a); return s; }, n = boxes.length / 6, out = new Uint8Array(new SharedArrayBuffer(Math.max(1, eyes.length * n))), next = new Int32Array(new SharedArrayBuffer(4)), data = { eyes, hide: share(hide), boxes: share(boxes), far, out, next };
  await Promise.all(Array.from({ length: cores }, () => new Promise((ok, no) => { const w = new Worker(fileURLToPath(import.meta.url), { workerData: data }); w.on('error', no); w.on('exit', (c) => (c ? no(new Error('looking round stopped: ' + c)) : ok())); })));
  return eyes.map((_, i) => out.subarray(i * n, (i + 1) * n));
}
// one eye: marks what it sees in `seen`
export function lookRound(eye, { hide, boxes, far }, seen, mem = {}) {
  const S = SIGHT.size, V = SIGHT.up, near = SIGHT.near, half = S / 2, [ex, ey, ez] = eye, n = boxes.length / 6, D = (mem.d ??= new Float32Array(S * S)), E = (mem.e ??= new Float32Array(S * S)), T = (mem.t ??= new Float32Array(S * S)), px = new Float64Array(8), py = new Float64Array(8), pw = new Float64Array(8), far2 = far * far, always2 = SIGHT.always ** 2;
  let left = 0; const todo = (mem.todo ??= new Int32Array(n)); for (let i = 0; i < n; i++) { if (seen[i]) continue; const b = i * 6, dx = Math.max(0, boxes[b] - ex, ex - boxes[b + 3]), dy = Math.max(0, boxes[b + 1] - ey, ey - boxes[b + 4]), d = dx * dx + dy * dy; if (d > far2) continue; if (d < always2) { seen[i] = 1; continue; } todo[left++] = i; } if (!left) return;
  // the triangles that turn their front to this eye
  const front = (mem.f ??= new Int32Array(hide.length / 9)); let nf = 0; for (let i = 0; i < hide.length; i += 9) { const ax = hide[i] - ex, ay = hide[i + 1] - ey, az = hide[i + 2] - ez; if (ax * ax + ay * ay > far2) continue; const ux = hide[i + 3] - hide[i], uy = hide[i + 4] - hide[i + 1], uz = hide[i + 5] - hide[i + 2], vx = hide[i + 6] - hide[i], vy = hide[i + 7] - hide[i + 1], vz = hide[i + 8] - hide[i + 2]; if (ax * (uy * vz - uz * vy) + ay * (uz * vx - ux * vz) + az * (ux * vy - uy * vx) < 0) front[nf++] = i; }
  const q = [0, 0, 0, 0, 0, 0, 0, 0, 0];
  for (let face = 0; face < 4; face++) {
    const c = [1, 0, -1, 0][face], s = [0, 1, 0, -1][face]; D.fill(0);   // forward = (c, s), right = (s, -c)
    for (let k = 0; k < nf; k++) {
      const i = front[k]; let ahead = 0, l = 0, r = 0, u = 0, w = 0; for (let j = 0; j < 9; j += 3) { const x = hide[i + j] - ex, y = hide[i + j + 1] - ey, z = hide[i + j + 2] - ez, f = x * c + y * s, g = x * s - y * c; q[j] = f; q[j + 1] = g; q[j + 2] = z; if (f > near) ahead++; if (g < -f) l++; if (g > f) r++; if (z > V * f) u++; if (z < -V * f) w++; }
      if (!ahead || l === 3 || r === 3 || u === 3 || w === 3) continue;
      let m = 0; for (let j = 0; j < 9; j += 3) { const o = (j + 3) % 9, a = q[j] > near, b = q[o] > near; if (a) { const h = 1 / q[j]; px[m] = half + q[j + 1] * h * half; py[m] = half + q[j + 2] * h / V * half; pw[m++] = h; } if (a !== b) { const t = (near - q[j]) / (q[o] - q[j]), h = 1 / near; px[m] = half + (q[j + 1] + t * (q[o + 1] - q[j + 1])) * h * half; py[m] = half + (q[j + 2] + t * (q[o + 2] - q[j + 2])) * h / V * half; pw[m++] = h; } }
      for (let z = 1; z + 1 < m; z++) {
        const x0 = px[0], y0 = py[0], x1 = px[z], y1 = py[z], x2 = px[z + 1], y2 = py[z + 1], A = (x1 - x0) * (y2 - y0) - (x2 - x0) * (y1 - y0); if (Math.abs(A) < 1e-9) continue;
        const wx = ((pw[z] - pw[0]) * (y2 - y0) - (pw[z + 1] - pw[0]) * (y1 - y0)) / A, wy = ((pw[z + 1] - pw[0]) * (x1 - x0) - (pw[z] - pw[0]) * (x2 - x0)) / A, ya = Math.max(0, Math.ceil(Math.min(y0, y1, y2) - 0.5)), yb = Math.min(S - 1, Math.floor(Math.max(y0, y1, y2) - 0.5));
        for (let y = ya; y <= yb; y++) { const Y = y + 0.5; let a = 1e9, b = -1e9; if ((y0 <= Y) !== (y1 <= Y)) { const x = x0 + (Y - y0) / (y1 - y0) * (x1 - x0); a = Math.min(a, x); b = Math.max(b, x); } if ((y1 <= Y) !== (y2 <= Y)) { const x = x1 + (Y - y1) / (y2 - y1) * (x2 - x1); a = Math.min(a, x); b = Math.max(b, x); } if ((y2 <= Y) !== (y0 <= Y)) { const x = x2 + (Y - y2) / (y0 - y2) * (x0 - x2); a = Math.min(a, x); b = Math.max(b, x); }
          const xa = Math.max(0, Math.ceil(a - 0.5)), xb = Math.min(S - 1, Math.floor(b - 0.5)); let v = pw[0] + (xa + 0.5 - x0) * wx + (Y - y0) * wy; for (let p = y * S + xa, e = y * S + xb; p <= e; p++, v += wx) if (v > D[p]) D[p] = v; }
      }
    }
    // a point narrower on every side: every point takes the farthest of its nine
    for (let y = 0; y < S; y++) for (let x = 0, p = y * S; x < S; x++, p++) T[p] = Math.min(D[p], x ? D[p - 1] : 1e9, x < S - 1 ? D[p + 1] : 1e9);
    for (let y = 0; y < S; y++) for (let x = 0, p = y * S; x < S; x++, p++) E[p] = Math.min(T[p], y ? T[p - S] : 1e9, y < S - 1 ? T[p + S] : 1e9);
    for (let k = 0; k < left; k++) {
      const i = todo[k]; if (seen[i]) continue; const b = i * 6; let xa = 1e9, xb = -1e9, ya = 1e9, yb = -1e9, fm = 1e9, any = false, cut = false;
      for (let j = 0; j < 8; j++) { const x = boxes[b + (j & 1 ? 3 : 0)] - ex, y = boxes[b + (j & 2 ? 4 : 1)] - ey, z = boxes[b + (j & 4 ? 5 : 2)] - ez, f = x * c + y * s, g = x * s - y * c; if (f <= near) { cut = true; continue; } any = true; const h = 1 / f; if (f < fm) fm = f; const X = g * h, Y = z * h / V; if (X < xa) xa = X; if (X > xb) xb = X; if (Y < ya) ya = Y; if (Y > yb) yb = Y; }
      // partly behind this eye's shoulder: the side it leaves by is open, so its frame runs to the edge of the picture
      if (!any) continue; if (cut) { const mid = (boxes[b] + boxes[b + 3]) / 2 - ex, my = (boxes[b + 1] + boxes[b + 4]) / 2 - ey; if (mid * s - my * c > 0) xb = 1; else xa = -1; ya = -1; yb = 1; fm = near; } if (xb < -1 || xa > 1) continue; if (yb > 1 || ya < -1) { seen[i] = 1; continue; }
      const x0 = Math.max(0, Math.floor(half + xa * half)), x1 = Math.min(S - 1, Math.floor(half + xb * half)), y0 = Math.max(0, Math.floor(half + ya * half)), y1 = Math.min(S - 1, Math.floor(half + yb * half)), h = 1 / fm; look: for (let y = y0; y <= y1; y++) for (let p = y * S + x0, e = y * S + x1; p <= e; p++) if (E[p] <= h) { seen[i] = 1; break look; }
    }
  }
}
if (!isMainThread && workerData?.eyes && workerData.hide) { const { eyes, boxes, out, next } = workerData, n = boxes.length / 6, mem = {}; for (;;) { const i = Atomics.add(next, 0, 1); if (i >= eyes.length) break; const seen = out.subarray(i * n, (i + 1) * n); for (const e of eyes[i]) lookRound(e, workerData, seen, mem); } }
