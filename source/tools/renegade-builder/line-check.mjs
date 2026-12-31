// line-check.mjs (29 Dec 2026, the owner: "ensure that no lines appear when building maps"): the FINISHED map, not the design. Every edge of the ground is looked at with the pictures,
// the fading and the light that are really in the file. A line is what the eye sees as one:
//   join    two pieces of ground meet, lie in about the same plane, and look different right at the edge (over JUMP of 255), along LONG metres or more
//   strip   a sliver of ground, thinner than THIN metres, whose colour changes by more than JUMP from one long side to the other, along LONG metres or more
// A concrete ramp or a doorstep (PW_CR, PW_CP) ends where it ends: it is a built thing in a frame, not ground. So does a street or a pavement (PW_SR, PW_SP): that is a kerb.
//   node line-check.mjs <design> <finished map.mix> [--all]        exit 0 no lines, 1 lines: each with its place, so a camera can be put there
import fs from 'node:fs'; import { pathToFileURL, fileURLToPath } from 'node:url';
import { decodeDDS } from './dds-to-png.mjs';
const BUILT = /^PW_(C[RP]|S[RP])\d/;
export const JUMP = 34, THIN = 0.45, LONG = 2.5, BEND = 0.82;
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], len = (v) => Math.hypot(...v), cross = (u, v) => [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]], unit = (v) => { const l = len(v) || 1; return v.map((x) => x / l); };
const far = (a, b) => Math.max(...a.map((v, i) => Math.abs(v - b[i]))), at = (p) => p.map((v) => Math.round(v * 50)).join(',');
// what a corner of a piece shows: its pictures (each by its middle colour) faded over one another, times the light
export function shown(m, i, colour) { let c = null; for (const l of m.layers ?? []) { if (l.add) continue; const q = colour(l.texture), a = c && l.alpha ? l.alpha[i] : 1; c = c ? c.map((v, k) => v * (1 - a) + q[k] * a) : [...q]; } c ??= [...colour(m.names?.[0] ?? '')]; const L = m.light?.[i]; return L ? c.map((v, k) => v * (Array.isArray(L) ? L[k] : L)) : c; }
export function lines(meshes, colour) {
  const T = [], E = new Map();
  for (const m of meshes) for (const t of m.t) { const v = t.map((i) => m.v[i]); if (v.some((p) => !p)) continue; const n = cross(sub(v[1], v[0]), sub(v[2], v[0])), area = len(n) / 2; if (area < 1e-5) continue; const L = [0, 1, 2].map((k) => len(sub(v[(k + 1) % 3], v[k]))), q = { v, m, n: unit(n), L, wide: 2 * area / Math.max(...L), c: t.map((i) => shown(m, i, colour)) }; const id = T.push(q) - 1;
    for (let k = 0; k < 3; k++) { const key = [at(v[k]), at(v[(k + 1) % 3])].sort().join('|'); if (!E.has(key)) E.set(key, []); E.get(key).push([id, k]); } }
  const out = [], mid = (a, b) => a.map((x, k) => +((x + b[k]) / 2).toFixed(1)), next = (id, k) => { const v = T[id].v, l = E.get([at(v[k]), at(v[(k + 1) % 3])].sort().join('|')).filter(([o]) => o !== id); return l.length === 1 ? l[0] : null; };
  const corner = (id, p) => T[id].c[T[id].v.findIndex((q) => at(q) === p)], flat = (a, b) => T[a].n[0] * T[b].n[0] + T[a].n[1] * T[b].n[1] + T[a].n[2] * T[b].n[2] > BEND, mean = (q) => [0, 1, 2].map((k) => (q.c[0][k] + q.c[1][k] + q.c[2][k]) / 3);
  for (const l of E.values()) { if (l.length !== 2) continue; const [[a, k], [b]] = l; if (!flat(a, b) || [a, b].some((q) => BUILT.test(T[q].m.name))) continue; const p = T[a].v[k], q = T[a].v[(k + 1) % 3], jump = Math.min(far(corner(a, at(p)), corner(b, at(p))), far(corner(a, at(q)), corner(b, at(q)))); if (jump > JUMP) out.push({ kind: 'join', at: mid(p, q), long: T[a].L[k], jump, ends: [at(p), at(q)], of: [T[a].m.name, T[b].m.name] }); }
  // across the narrow side: the colour of the tip against the colour of the long side right beside it. (Not the middle of a triangle against the middle of the next: where light fades evenly those differ from one to the next, and nothing is seen)
  for (const q of T) { if (q.wide > THIN || Math.max(...q.L) < 0.8) continue; const k = q.L.indexOf(Math.max(...q.L)), a = q.v[k], b = q.v[(k + 1) % 3], tip = q.v[(k + 2) % 3], u = sub(b, a), t = Math.max(0, Math.min(1, sub(tip, a).reduce((s, v, i) => s + v * u[i], 0) / (len(u) ** 2))), jump = far(q.c[(k + 2) % 3], q.c[k].map((v, i) => v + (q.c[(k + 1) % 3][i] - v) * t));
    if (jump > JUMP && !BUILT.test(q.m.name)) out.push({ kind: 'strip', at: mid(a, b), long: q.L[k] / 2, jump, ends: [at(a), at(b), at(tip)], of: [q.m.name] }); }   // two triangles make one strip
  // edges that hang together are one line
  const up = out.map((_, i) => i), root = (i) => { while (up[i] !== i) i = up[i]; return i; }, seen = new Map(); out.forEach((l, i) => l.ends.forEach((e) => { const k = l.kind + e; if (seen.has(k)) up[root(i)] = root(seen.get(k)); else seen.set(k, i); }));
  const all = new Map(); out.forEach((l, i) => { const r = root(i), g = all.get(r) ?? { kind: l.kind, long: 0, jump: 0, at: l.at, of: l.of }; g.long += l.long; if (l.jump > g.jump) { g.jump = l.jump; g.at = l.at; g.of = l.of; } all.set(r, g); });
  return [...all.values()].filter((l) => l.long >= LONG).sort((a, b) => b.long * b.jump - a.long * a.jump).map((l) => ({ ...l, long: +l.long.toFixed(1), jump: Math.round(l.jump) }));
}
export function colours(own) { const seen = new Map(), dirs = ['always', 'Always2', 'always3'].map((d) => fileURLToPath(new URL('../game-data/Archive/' + d + '/', import.meta.url)));
  return (name) => { const n = String(name).toLowerCase().replace(/\.(tga|dds)$/, '') + '.dds'; if (!seen.has(n)) { let c = [128, 128, 128]; try { const f = dirs.map((d) => d + n).find((p) => fs.existsSync(p)), b = own(n) ?? (f && fs.readFileSync(f)); if (b) { const { rgb } = decodeDDS(b), s = [0, 0, 0]; let k = 0; for (let i = 0; i + 2 < rgb.length; i += 21) { for (const q of [0, 1, 2]) s[q] += rgb[i + q]; k++; } c = s.map((v) => v / k); } } catch { /* a picture that cannot be read counts as grey */ } seen.set(n, c); } return seen.get(n); }; }
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const [, mix] = process.argv.slice(2), { readMix } = await import('./mix-lib.mjs'), { packageGroundMaterials } = await import('./package-ground-materials.mjs'), files = readMix(mix).entries, own = (n) => files.find((f) => f.name?.toLowerCase() === n)?.data;
  // everything as it lies in the file: pictures, fading and light of every layer
  const ground = packageGroundMaterials(mix, /^PW_(?!TUFT|TIB|W[FSPR]\d|C[DGLP]\d)/i).map((m) => ({ name: m.name, fades: m.fades, v: m.verts, t: m.tris, light: m.light, layers: m.passes })), found = lines(ground, colours(own)); if (ground.length < 20) throw new Error('only ' + ground.length + ' pieces of ground found in ' + mix);
  // 31 Dec: two fades in one mesh look right in the file and wrong in the game (ground-layers.mjs)
  const mixed = ground.filter((m) => m.fades > 1); if (mixed.length) console.log(`LINE fades: ${mixed.length} pieces of ground have more than one fade in one mesh, first ${mixed[0].name}: the game draws them all with the last one, in hard squares`);
  for (const l of found.slice(0, process.argv.includes('--all') ? 1e9 : 12)) console.log(`LINE ${l.kind} ${l.long} m long, ${l.jump} of 255 apart, at ${l.at.join(', ')} (${l.of.join(' / ')})`);
  console.log(found.length ? found.length + ' lines in the ground' : 'LINES none: every edge of the ground looks the same on both sides'); process.exitCode = found.length || mixed.length ? 1 : 0;
}
