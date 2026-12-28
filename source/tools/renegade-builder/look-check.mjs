// look-check.mjs: judges terrain texturing offline, without starting the game. Usage: node look-check.mjs <design name> [--json out.json]
// Three faults the owner reported in game (3 Dec): one texture tiling on its own, a hard line between textures, stretched texture.
// A PASS means none of those was found. It does not mean the map looks good, and it says nothing about shapes, objects or gaps.
import { readFileSync, writeFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { repeats } from './mountain-score.mjs';

const sub = (a, b) => a.map((v, k) => v - b[k]);
const cross = (u, v) => [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
const at = (p) => p.map((v) => Math.round(v)).join(',');
const visible = (m, i) => { // share of each texture seen at one vertex, later passes painted over earlier ones
  const mix = {}, passes = m.passes ?? [{ texture: m.texture, uvs: m.uvs }];
  for (const pass of passes) { const a = pass.alpha ? pass.alpha[i] : 1; for (const n in mix) mix[n] *= 1 - a; mix[pass.texture] = (mix[pass.texture] ?? 0) + a; }
  return mix;
};

export function lines(meshes) { // places where two nearly level-with-each-other faces meet but show clearly different mixes
  const points = new Map();
  for (const m of meshes) for (const t of m.tris) {
    const p = t.map((i) => m.verts[i]), n = cross(sub(p[1], p[0]), sub(p[2], p[0])), len = Math.hypot(...n);
    if (!len) continue;
    for (const i of t) {
      const id = m.verts[i].map((v) => v.toFixed(2)).join(',');
      (points.get(id) ?? points.set(id, []).get(id)).push({ n: n.map((v) => v / len), mix: visible(m, i), p: m.verts[i] });
    }
  }
  const out = [];
  for (const list of points.values()) {
    let worst = null;
    for (const a of list) for (const b of list) {
      if (a === b || a.n.reduce((s, v, k) => s + v * b.n[k], 0) < 0.82) continue; // a corner over 35 degrees may change texture
      const diff = [...new Set([...Object.keys(a.mix), ...Object.keys(b.mix)])].reduce((s, n) => s + Math.abs((a.mix[n] ?? 0) - (b.mix[n] ?? 0)), 0) / 2;
      const top = (x) => Object.entries(x.mix).sort((p, q) => q[1] - p[1])[0][0];
      if (diff > 0.35 && (!worst || diff > worst.diff)) worst = { p: a.p, diff, textures: [top(a), top(b)].sort().join(' / ') };
    }
    if (worst) out.push(worst);
  }
  return out;
}

// how evenly a texture lies on a triangle: 1 = true to shape, 0.25 = drawn four times longer one way than the other. Tile size does not matter.
const evenness = (p, uv) => {
  const e = sub(p[1], p[0]), f = sub(p[2], p[0]), le = Math.hypot(...e), fx = f.reduce((s, v, k) => s + v * e[k], 0) / le;
  const fy = Math.hypot(...cross(e, f)) / le, du = sub(uv[1], uv[0]), dv = sub(uv[2], uv[0]);
  const J = [du[0] / le, (dv[0] - (du[0] * fx) / le) / fy, du[1] / le, (dv[1] - (du[1] * fx) / le) / fy];
  const q = J.reduce((s, v) => s + v * v, 0), det = Math.abs(J[0] * J[3] - J[1] * J[2]), big = Math.sqrt((q + Math.sqrt(Math.max(0, q * q - 4 * det * det))) / 2);
  return big ? det / (big * big) : 0;
};

export function stretched(meshes) { // faces where the texture seen most is drawn over 2.5 times longer one way (snow ignored: it shows no detail)
  const bad = [];
  let seen = 0;
  for (const m of meshes) for (const t of m.tris) {
    const p = t.map((i) => m.verts[i]);
    if (Math.hypot(...cross(sub(p[1], p[0]), sub(p[2], p[0]))) < 1) continue;
    const mix = {};
    for (const i of t) for (const [n, v] of Object.entries(visible(m, i))) mix[n] = (mix[n] ?? 0) + v / 3;
    const [texture, share] = Object.entries(mix).sort((a, b) => b[1] - a[1])[0];
    if (share < 0.5 || /snow.|l02_snow/i.test(texture)) continue;
    seen++;
    const passes = (m.passes ?? [{ texture: m.texture, uvs: m.uvs }]).filter((q) => q.texture === texture);
    if (Math.max(...passes.map((q) => evenness(p, t.map((i) => q.uvs[i])))) < 0.4) bad.push({ texture, p: p[0] });
  }
  return { bad, seen };
}

export function checkLook(meshes) {
  const tally = (list, key, size) => Object.entries(list.reduce((o, x) => ((o[key(x)] = (o[key(x)] ?? 0) + size(x)), o), {})).sort((a, b) => b[1] - a[1]).slice(0, 5).map(([what, n]) => ({ what, n: Math.round(n) }));
  const total = meshes.reduce((s, m) => s + m.tris.reduce((q, t) => q + Math.hypot(...cross(sub(m.verts[t[1]], m.verts[t[0]]), sub(m.verts[t[2]], m.verts[t[0]]))) / 2, 0), 0);
  /* plain snow is not a fault (the owner, 3 Dec) */
  const r = repeats(meshes).filter((x) => !/l02_snow/i.test(x.texture)), l = lines(meshes), s = stretched(meshes);
  const rArea = r.reduce((q, x) => q + x.area, 0);
  return {
    repeating: { pass: rArea <= 0.05 * total, share: rArea / total, worst: tally(r, (x) => x.texture, (x) => x.area), places: r.slice(0, 8).map((x) => at([x.x, x.y])) },
    lines: { pass: l.length <= 20, points: l.length, worst: tally(l, (x) => x.textures, () => 1), places: l.sort((a, b) => b.diff - a.diff).slice(0, 8).map((x) => at(x.p)) },
    stretched: { pass: s.bad.length <= 0.03 * s.seen, faces: s.bad.length, of: s.seen, worst: tally(s.bad, (x) => x.texture, () => 1), places: s.bad.slice(0, 8).map((x) => at(x.p)) },
  };
}

export async function meshesFor(name) {
  const d = JSON.parse(readFileSync(new URL(`./designs/${name}.design.json`, import.meta.url), 'utf8'));
  if (!d.terrain) throw new Error(`${name} has no terrain section: this check covers terrain only`);
  if (d.terrain.entrance_trial) return (await import('./entrance-trial.mjs')).entranceTrialMeshes(d);
  return (await import('./terrain-field.mjs')).terrainMeshes(d);
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  const [name] = process.argv.slice(2);
  if (!name) { console.log('usage: node look-check.mjs <design name> [--json out.json]'); process.exit(2); }
  const r = checkLook(await meshesFor(name)), pct = (v) => `${(100 * v).toFixed(1)}%`;
  const row = (title, c, amount) => console.log(`${c.pass ? 'PASS' : 'FAIL'}  ${title}: ${amount}${c.worst.length ? `\n      mostly ${c.worst.slice(0, 3).map((w) => `${w.what} (${w.n})`).join(', ')}\n      look at x,y(,z): ${c.places.slice(0, 5).join(' ; ')}` : ''}`);
  console.log(`look-check ${name}`);
  row('one texture tiling on its own', r.repeating, `${pct(r.repeating.share)} of terrain area (limit 5%)`);
  row('hard texture lines', r.lines, `${r.lines.points} points (limit 20)`);
  row('stretched texture', r.stretched, `${r.stretched.faces} of ${r.stretched.of} faces (limit 3%)`);
  const out = process.argv.indexOf('--json');
  if (out > 0) writeFileSync(process.argv[out + 1], JSON.stringify(r, null, 1));
  process.exitCode = Object.values(r).every((c) => c.pass) ? 0 : 1;
}
