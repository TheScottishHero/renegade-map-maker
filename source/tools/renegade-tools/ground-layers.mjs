// ground-layers.mjs (31 Dec 2026, the owner, with photos of grass that stopped at a hard square edge on a cliff: "the textures aren't blended").
// The game keeps ONE set of colours and fades for each mesh (its own source, ww3d2/meshmdlio.cpp, read_dcg: "we only support two unique color arrays",
// and every layer is then pointed at the first). A mesh with three or four layers, each with a fade of its own, is drawn with the fade of the LAST one
// on all of them. Where two such pieces met, their pictures did not agree and there was a hard line, although the file itself was right.
// So: a mesh keeps its bottom picture and one fade. Every further fade becomes a mesh of its own on the very same triangles, only where it is seen.
// SortLevel puts them in order: the game draws 32 first, then 31, and so on, after everything solid, without sorting triangles.
const SEEN = 1 / 255, fades = (p) => !!p.alpha && p.alpha.some((a) => a < 1 - SEEN);
export const overName = (base, k) => 'O' + k + '_' + base.replace(/^PW_/, ''), OVER = /^O(\d)_/, baseOf = (name) => 'PW_' + name.replace(OVER, '');
export function splitLayers(m) {
  const P = m.passes ?? []; if (P.length < 3 && !(P[1]?.add && fades(P[1]))) return [m];
  // the last fade in a mesh counts for all of it. Added light takes no notice of a fade, so it may lie under one; light that is added WITH a fade needs
  // colours of its own and never stays
  let k = 1; for (; k < P.length; k++) { const own = fades(P[k]); if (own && P[k].add) break; if (own && P.slice(1, k).every((p) => p.add)) { k++; break; } if (own) break; }
  const keep = P.slice(0, k);
  const out = [{ ...m, passes: keep }];
  P.slice(k).forEach((p, i) => {
    const at = new Map(), pick = [], tris = [], seen = (v) => (p.alpha ? p.alpha[v] : 1) > SEEN;
    for (const t of m.tris) if (t.some(seen)) tris.push(t.map((v) => { if (!at.has(v)) { at.set(v, pick.length); pick.push(v); } return at.get(v); }));
    if (!tris.length) return; const of = (list) => pick.map((v) => list[v]);
    out.push({ name: overName(m.name, i + 1), verts: of(m.verts), tris, uvs: of(p.uvs ?? m.uvs), passes: [{ ...p, uvs: of(p.uvs ?? m.uvs), alpha: p.alpha ? of(p.alpha) : pick.map(() => 1) }], light: m.light && of(m.light), solid: false, over: true, sort: 32 - i });
  });
  return out;
}
// read back: the loose layers are laid on the meshes they belong to again, so every check and picture sees the ground as a whole. A layer that is not
// where its mesh is any more is a fault
export function joinLayers(meshes) {
  const by = new Map(meshes.filter((m) => !OVER.test(m.name)).map((m) => [m.name, m])), at = (p) => p.join();
  for (const o of meshes.filter((m) => OVER.test(m.name)).sort((a, b) => a.name < b.name ? -1 : 1)) {
    const m = by.get(baseOf(o.name)); if (!m) throw new Error(o.name + ' lies on nothing');
    const where = new Map(); m.verts.forEach((p, i) => { const k = at(p); if (!where.has(k)) where.set(k, []); where.get(k).push(i); });
    for (const p of o.passes) { const alpha = m.verts.map(() => 0), uvs = m.verts.map(() => [0, 0]); o.verts.forEach((v, i) => { const l = where.get(at(v)); if (!l) throw new Error(o.name + ' does not lie on ' + m.name); for (const j of l) { alpha[j] = p.alpha ? p.alpha[i] : 1; if (p.uvs) uvs[j] = p.uvs[i]; } }); m.passes.push({ ...p, alpha, uvs }); }
  }
  return [...by.values()];
}
// how many layers of a mesh have a fade of their own: more than one cannot be drawn
export const fadesOf = (m) => (m.passes ?? []).slice(1).filter(fades).length;
