import { readFileSync } from 'node:fs';
import { layout } from './network-map.mjs';
const d = JSON.parse(readFileSync('./designs/mb-frost.design.json', 'utf8')), L = layout(d);
for (const e of L.entrances.filter((e) => e.r.min[0] <= 0)) {
  const mid = (e.r.min[1 - e.a] + e.r.max[1 - e.a]) / 2, P = (off, side) => (e.a ? [mid + side, e.plane + e.s * off] : [e.plane + e.s * off, mid + side]);
  const front = [1, 4, 7].map((o) => Math.max(...[-3, 0, 3].map((w) => L.height(...P(-o, w))))).map((v) => v.toFixed(1));
  const hit = d.terrain.flat.filter((f) => !(f.max[0] < e.body.min[0] || f.min[0] > e.body.max[0] || f.max[1] < e.body.min[1] || f.min[1] > e.body.max[1])).map((f) => f.key);
  const others = L.entrances.filter((q) => q !== e && !(q.body.max[0] < e.front.min[0] || q.body.min[0] > e.front.max[0] || q.body.max[1] < e.front.min[1] || q.body.min[1] > e.front.max[1])).map((q) => q.r.min.join('/'));
  console.log(e.r.kind, e.r.min.join(), e.r.down, 'front', front.join(' '), hit.join(), others.length ? 'faces ' + others.join(' ') : '');
}
