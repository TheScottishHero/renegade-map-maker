// lighter-ground.mjs (28 Dec 2026, the owner: "we got some fps drop on this map around tunnels and water"). Twin Falls 10 was measured: 224,501 triangles
// and 586,657 triangle layers, where the game's own maps have 8,000 to 20,000. No wall hides anything in our maps (they carry no visibility data), so in a
// tunnel or by the lake in the middle the game still draws everything behind the walls. 38 % of the ground's layers were fully transparent: drawn, never seen.
// lighten() takes those away and joins small pieces of the same kind. The picture stays the same to the last point: no corner, light or visible layer changes.
const DEAD = 0.5 / 255;   // less than this is written into the file as 0
const kindOf = (m) => m.name.replace(/\d+$/, '') + '|' + m.passes.map((p) => p.texture).join('+');
// Every tunnel wall and base edge puts a cut line right across the map, so level ground lay there in strips a hand wide: 110,000 triangles. A point is
// taken out where the ground without it is the same: height within `tall` metres, every picture, its share and the light within what an eye can tell.
// Only points inside one kind of ground go, never one on an edge, by a tunnel or beside another kind, so no crack can open.
export function fewer(meshes, { tall = 0.04, share = 0.08, tone = 0.04, slide = 0.02, longest = 18, rounds = 6 } = {}) {
  const ids = new Map(), pos = [], locked = [], id = (v) => { const k = v.join(); let i = ids.get(k); if (i === undefined) { i = pos.length; ids.set(k, i); pos.push(v); } return i; }, T = [], at = [];
  for (const m of meshes) { const soft = /^PW_FG\d/.test(m.name) && m.passes?.length > 1, kind = soft ? kindOf(m) : null; m.tris.forEach((t, i) => { const P = t.map((v) => id(m.verts[v])); if (!soft) { for (const p of P) locked[p] = true; return; } const q = { m, P, C: t.map((v) => [m, v]), kind, surf: m.surfaces?.[i] ?? 0, on: true }; T.push(q); for (const p of P) (at[p] ??= new Set()).add(q); }); }
  const vals = ([m, v]) => { const l = [m.light?.[v] ?? 1].flat(); return { a: m.passes.map((p) => p.alpha?.[v] ?? 1), l: l.length === 1 ? [l[0], l[0], l[0]] : l, u: m.passes.map((p) => p.uvs[v]) }; }, cross = (a, b, c) => (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]);
  const normal = (a, b, c) => { const u = [0, 1, 2].map((k) => b[k] - a[k]), v = [0, 1, 2].map((k) => c[k] - a[k]), n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]], l = Math.hypot(...n) || 1; return n.map((q) => q / l); };
  let gone = 0;
  for (let round = 0; round < rounds; round++) { let here = 0;
    for (let p = 0; p < pos.length; p++) {
      if (locked[p] || !at[p]?.size) continue; const own = [...at[p]], kind = own[0].kind; if (own.some((q) => q.kind !== kind)) continue;
      const ring = new Map(); for (const q of own) for (const o of q.P) if (o !== p) ring.set(o, (ring.get(o) ?? 0) + 1); if ([...ring.values()].some((c) => c !== 2) || own.length < 3 || ring.size !== own.length) continue;
      const O = pos[p], was = vals(own[0].C[own[0].P.indexOf(p)]); if (own.some((q) => { const w = vals(q.C[q.P.indexOf(p)]); return w.u.some((u, k) => Math.hypot(u[0] - was.u[k][0], u[1] - was.u[k][1]) > 0.002 && Math.max(was.a[k], w.a[k]) > 0.02); })) continue;   // its picture turns here
      for (const [o] of [...ring].map(([o]) => [o, Math.hypot(pos[o][0] - O[0], pos[o][1] - O[1])]).sort((a, b) => a[1] - b[1]).slice(0, 5)) {
        const Q = pos[o], src = own.find((q) => q.P.includes(o)), corner = src.C[src.P.indexOf(o)], stay = own.filter((q) => !q.P.includes(o)); let fine = stay.length > 0, held = false;
        for (const q of stay) {
          const V = q.P.map((v) => (v === p ? Q : pos[v])), S = q.P.map((v) => pos[v]), area = cross(...V); if (area < 0.02 || Math.max(...V.map((v, k) => Math.hypot(v[0] - V[(k + 1) % 3][0], v[1] - V[(k + 1) % 3][1]))) > longest) { fine = false; break; }
          const n = normal(...V), w = normal(...S); if (n[0] * w[0] + n[1] * w[1] + n[2] * w[2] < 0.995) { fine = false; break; }
          const b = [cross(O, V[1], V[2]), cross(V[0], O, V[2]), cross(V[0], V[1], O)].map((v) => v / area); if (b.some((v) => v < -1e-6)) continue; held = true;
          const X = q.P.map((v, k) => vals(v === p ? corner : q.C[k])), mix = (f) => X.reduce((s, x, k) => s + f(x) * b[k], 0);
          if (Math.abs(V.reduce((s, v, k) => s + v[2] * b[k], 0) - O[2]) > tall || was.a.some((v, k) => Math.abs(mix((x) => x.a[k]) - v) > share) || was.l.some((v, k) => Math.abs(mix((x) => x.l[k]) - v) > tone) || was.u.some((v, k) => was.a[k] > 0.02 && [0, 1].some((j) => Math.abs(mix((x) => x.u[k][j]) - v[j]) > slide))) { fine = false; break; }
        }
        if (!fine || !held) continue;
        for (const q of own) { if (!stay.includes(q)) { q.on = false; for (const v of q.P) at[v].delete(q); } else { const k = q.P.indexOf(p); q.P[k] = o; q.C[k] = corner; at[o].add(q); } }
        at[p].clear(); here++; break;
      }
    }
    gone += here; if (here < pos.length * 0.002) break;
  }
  // back to meshes: the triangles that are left, each with the corners it now has
  const by = new Map(); for (const q of T) if (q.on) { if (!by.has(q.m)) by.set(q.m, []); by.get(q.m).push(q); }
  return Object.assign(meshes.flatMap((m) => {
    if (!/^PW_FG\d/.test(m.name) || !(m.passes?.length > 1)) return [m]; const list = by.get(m); if (!list) return []; const seen = new Map(), n = { ...m, verts: [], tris: [], ...(m.light && { light: [] }), ...(m.surfaces && { surfaces: list.map((q) => q.surf) }), passes: m.passes.map((p) => ({ ...p, uvs: [], ...(p.alpha && { alpha: [] }) })) };
    n.tris = list.map((q) => q.C.map(([w, v]) => { const key = w.name + v; if (!seen.has(key)) { seen.set(key, n.verts.length); n.verts.push(w.verts[v]); n.light?.push(w.light[v]); n.passes.forEach((p, k) => { p.uvs.push(w.passes[k].uvs[v]); p.alpha?.push(w.passes[k].alpha[v]); }); } return seen.get(key); })); n.uvs = n.passes[0].uvs; return [n];
  }), { gone });
}
export function lighten(meshes, { cell = 48, few = 24 } = {}) {
  const out = [], groups = new Map(), can = (m) => /^PW_(FG|CF)/.test(m.name) && m.passes?.length > 1 && !m.passes.some((p) => p.add || p.scroll);
  for (const m of meshes) {
    if (!can(m)) { out.push(m); continue; }
    m.tris.forEach((t, i) => {
      const live = m.passes.map((p, k) => k === 0 || !p.alpha || t.some((v) => (p.alpha[v] ?? 1) > DEAD)), c = [0, 1].map((k) => Math.floor((m.verts[t[0]][k] + m.verts[t[1]][k] + m.verts[t[2]][k]) / 3 / cell));
      const kind = m.name.replace(/\d+$/, '') + '|' + m.passes.map((p) => p.texture).join('+') + '|' + c.join(), sig = live.map(Number).join('');
      if (!groups.has(kind)) groups.set(kind, new Map()); const G = groups.get(kind); if (!G.has(sig)) G.set(sig, []); G.get(sig).push([m, i]);
    });
  }
  const count = {}, used = new Set(out.map((m) => m.name));   // the game finds a piece by its name: no name twice
  for (const [kind, G] of groups) {
    // a handful of triangles is no mesh of its own: one more call to the graphics card costs more than a few extra layers. They go to the nearest kind that has all they need
    const sigs = [...G.keys()].sort((a, b) => G.get(a).length - G.get(b).length), holds = (a, b) => [...b].every((v, k) => v === '0' || a[k] === '1');
    for (const s of sigs) { if (G.get(s).length >= few) continue; const to = [...G.keys()].filter((q) => q !== s && holds(q, s)).sort((a, b) => a.replace(/0/g, '').length - b.replace(/0/g, '').length || G.get(b).length - G.get(a).length)[0]; if (to) { G.get(to).push(...G.get(s)); G.delete(s); } }
    for (const [sig, list] of G) {
      const keep = [...sig].map((v, k) => (v === '1' ? k : -1)).filter((k) => k >= 0), name = kind.split('|')[0], first = list[0][0], at = new Map(), n = { ...first, verts: [], tris: [], light: [], surfaces: [], passes: keep.map((k) => ({ ...first.passes[k], uvs: [], ...(first.passes[k].alpha && { alpha: [] }) })) };
      for (const [m, i] of list) {
        n.surfaces.push(m.surfaces?.[i] ?? 0);
        n.tris.push(m.tris[i].map((v) => {
          const id = m.verts[v].join() + '|' + [m.light?.[v]].flat().join() + '|' + keep.map((k) => m.passes[k].uvs[v].join() + ',' + (m.passes[k].alpha?.[v] ?? '')).join(';');
          if (!at.has(id)) { at.set(id, n.verts.length); n.verts.push(m.verts[v]); n.light.push(m.light?.[v]); keep.forEach((k, j) => { n.passes[j].uvs.push(m.passes[k].uvs[v]); if (n.passes[j].alpha) n.passes[j].alpha.push(m.passes[k].alpha[v] ?? 1); }); }
          return at.get(id);
        }));
      }
      if (!first.surfaces) delete n.surfaces; if (!first.light) delete n.light; n.uvs = n.passes[0].uvs; do { count[name] = (count[name] ?? 0) + 1; n.name = name + String(count[name]).padStart(4, '0'); } while (used.has(n.name)); used.add(n.name); out.push(n);
    }
  }
  return out;
}
// what a view costs: triangle layers and calls, for a camera at x, y that looks along yaw. No wall hides anything
export function viewCost(meshes, [x, y], { far = 300, turns = 16 } = {}) {
  const B = meshes.map((m) => ({ lo: [0, 1].map((k) => m.verts.reduce((s, v) => Math.min(s, v[k]), 1e9)), hi: [0, 1].map((k) => m.verts.reduce((s, v) => Math.max(s, v[k]), -1e9)), t: m.tris.length * (m.passes?.length ?? 1), p: m.passes?.length ?? 1 })), h = Math.tan(37.5 * Math.PI / 180), all = [];
  for (let a = 0; a < turns; a++) { const c = Math.cos(2 * Math.PI * a / turns), s = Math.sin(2 * Math.PI * a / turns); let layers = 0, calls = 0;
    for (const b of B) { const P = [[b.lo[0], b.lo[1]], [b.hi[0], b.lo[1]], [b.lo[0], b.hi[1]], [b.hi[0], b.hi[1]]].map(([q, w]) => [(q - x) * c + (w - y) * s, -(q - x) * s + (w - y) * c]); if (P.every((p) => p[0] < 0) || P.every((p) => p[0] > far) || P.every((p) => p[1] > h * p[0]) || P.every((p) => p[1] < -h * p[0])) continue; layers += b.t; calls += b.p; }
    all.push([layers, calls]); }
  const mean = (k) => Math.round(all.reduce((q, v) => q + v[k], 0) / turns); return { layers: mean(0), calls: mean(1), worst: Math.max(...all.map((v) => v[0])) };
}
