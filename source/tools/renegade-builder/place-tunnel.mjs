// place-tunnel.mjs (2 Dec, the owner: "need the tunnel logic locked in and how to place these on the map ... lower and rotate to the terrain").
// For every tunnel mouth of a design: the NATURAL ground (terrain with the tunnels taken out) at the mouth and over the ramp + approach,
// how far it must be cut or filled to reach the tunnel floor level (terrain.floor_z), the cross slope, and which way the ground falls.
// Then it searches mouth spots within 24 m (and turns of the last path leg up to +-30 deg) for the one that needs the least cut/fill and
// whose approach is flattest, and prints the suggested path end. Report only; it never edits the design.
// Usage: node place-tunnel.mjs <design>
import { loadDesign } from './check-models.mjs';
import { heightAt } from './terrain-field.mjs';
const name = process.argv[2] || 'snow-owner', d = loadDesign(name), nat = JSON.parse(JSON.stringify(d)); nat.terrain.tunnels = [];
const H = (x, y) => heightAt(nat, x, y), fz = d.terrain.floor_z ?? 0;
const fit = (m, u, ramp) => {   // m = mouth point, u = unit direction INTO the tunnel; samples the ramp (inside) and 14 m of approach (outside)
  const n = [-u[1], u[0]]; let cut = 0, fill = 0, cnt = 0, cross = 0;
  for (let s = -14; s <= ramp; s += 2) for (const l of [-6, 0, 6]) { const x = m[0] + u[0] * s + n[0] * l, y = m[1] + u[1] * s + n[1] * l, z = H(x, y), want = s <= 0 ? fz : fz; const dz = z - want; if (dz > 0) cut += dz; else fill -= dz; cnt++; }
  for (const s of [-10, -5, 0]) cross = Math.max(cross, Math.abs(H(m[0] + u[0] * s + n[0] * 8, m[1] + u[1] * s + n[1] * 8) - H(m[0] + u[0] * s - n[0] * 8, m[1] + u[1] * s - n[1] * 8)));
  return { cut: cut / cnt, fill: fill / cnt, cross, score: (cut + fill) / cnt + cross * 0.5 };
};
const rot = (u, a) => [u[0] * Math.cos(a) - u[1] * Math.sin(a), u[0] * Math.sin(a) + u[1] * Math.cos(a)];
for (const t of d.terrain.tunnels || []) for (const path of [t.path, ...((t.mirror ?? d.terrain.mirror) ? [t.path.map(([x, y]) => [-x, y])] : [])]) {
  const ramp = t.ramp ?? 30;
  for (const [mi, ni] of [[0, 1], [path.length - 1, path.length - 2]]) {
    const m = path[mi], q = path[ni], L = Math.hypot(q[0] - m[0], q[1] - m[1]), u = [(q[0] - m[0]) / L, (q[1] - m[1]) / L], f = fit(m, u, ramp);
    const gx = H(m[0] + 1, m[1]) - H(m[0] - 1, m[1]), gy = H(m[0], m[1] + 1) - H(m[0], m[1] - 1), fall = (Math.atan2(-gy, -gx) * 180) / Math.PI;
    let best = { ...f, at: m, turn: 0 };
    for (let dx = -24; dx <= 24; dx += 4) for (let dy = -24; dy <= 24; dy += 4) for (const deg of [-30, -15, 0, 15, 30]) {
      const mm = [m[0] + dx, m[1] + dy], uu = rot(u, (deg * Math.PI) / 180), ff = fit(mm, uu, ramp); if (ff.score < best.score - 0.05) best = { ...ff, at: mm, turn: deg }; }
    console.log(`${t.name} mouth at (${m}): natural ground ${H(m[0], m[1]).toFixed(1)} m vs floor ${fz}; avg cut ${f.cut.toFixed(2)} m, fill ${f.fill.toFixed(2)} m, cross slope ${f.cross.toFixed(1)} m over 16 m; ground falls toward ${fall.toFixed(0)} deg, tunnel runs ${((Math.atan2(u[1], u[0]) * 180) / Math.PI).toFixed(0)} deg`);
    console.log(best.at === m ? '   placement OK: no better spot within 24 m' : `   better: mouth at (${best.at}) turned ${best.turn} deg -> cut ${best.cut.toFixed(2)}, fill ${best.fill.toFixed(2)}, cross ${best.cross.toFixed(1)} (score ${f.score.toFixed(2)} -> ${best.score.toFixed(2)})`);
  }
}
