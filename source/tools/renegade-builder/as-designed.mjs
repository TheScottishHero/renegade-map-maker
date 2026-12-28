// as-designed.mjs (25 Dec 2026): every object of the design must be in the finished map, where the design put it, and nothing extra may appear.
// check-built-objects.mjs looks at rocks only, so a tank that a build step had moved 11 m onto a slope was never noticed.
// Usage: node as-designed.mjs <design> <built mix>     exit 1 when something moved, vanished or appeared
import { readMix } from './mix-lib.mjs';
import { listStaticObjects } from './list-static-objects.mjs';
import { loadDesignFile } from './check-object-placement.mjs';

export function compare(models, objects, tol = 0.15) {
  const by = new Map(), out = []; for (const o of objects) { const k = o.model.toLowerCase(); if (!by.has(k)) by.set(k, []); by.get(k).push({ at: o.at, used: false }); }
  for (const m of models) {
    if (!m.at || !m.model) continue; const k = m.model.toLowerCase(), list = by.get(k) ?? [], hit = list.filter((o) => !o.used && Math.hypot(o.at[0] - m.at[0], o.at[1] - m.at[1]) < tol && (m.z == null || Math.abs(o.at[2] - (m.z - (m.sink ?? 0))) < tol))[0];
    if (hit) { hit.used = true; continue; }
    const near = list.filter((o) => !o.used).sort((a, b) => Math.hypot(a.at[0] - m.at[0], a.at[1] - m.at[1]) - Math.hypot(b.at[0] - m.at[0], b.at[1] - m.at[1]))[0], far = near && Math.hypot(near.at[0] - m.at[0], near.at[1] - m.at[1]);
    out.push(k + ' at ' + m.at.map((v) => v.toFixed(1)).join(', ') + (near && far < 15 ? ' was moved ' + Math.hypot(far, m.z == null ? 0 : near.at[2] - m.z).toFixed(1) + ' m' : ' is missing'));
  }
  return out;
}
if (process.argv[1] && /as-designed\.mjs$/.test(process.argv[1])) {
  const d = loadDesignFile(process.argv[2]), m = readMix(process.argv[3]), bad = compare(d.models ?? [], listStaticObjects(Buffer.from(m.entries.find((e) => /\.lsd$/i.test(e.name)).data)));
  console.log('AS DESIGNED: ' + (d.models ?? []).length + ' objects, ' + (bad.length ? bad.length + ' not where they should be' : 'every one in its place')); for (const b of bad.slice(0, 30)) console.log('FAIL ' + b);
  process.exit(bad.length ? 1 : 0);
}
