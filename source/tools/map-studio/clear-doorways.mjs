// clear-doorways.mjs (30 Dec 2026, the owner, with a photo of barbed wire right across a tunnel: "this also blocks tunnel entrances so we need space to move around it"):
// nothing solid stands in front of a tunnel entrance. The foot tunnels that join two caves (join-up.mjs) are dug after the caves have got their fittings, so a run of wire
// along a wall could end up across the new doorway. This runs last, when everything stands: what is in the way goes. doorway-check in design-check.mjs refuses a map that still has some.
//   node clear-doorways.mjs <design>      exit 0 every doorway is free, 1 something stands in one
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { isReal, realBlocks } from '../renegade-builder/real-pieces.mjs';
import { propBounds } from '../renegade-builder/prop-bounds.mjs';
import { measure } from '../renegade-builder/build-mode.mjs';
// lane: half the width of the free lane in a wide mouth. out: metres free in front of the doorway. side: metres free left and right of it. deep: metres free inside it
export const RULE = { out: 6, side: 1.5, deep: 3, head: 3, lane: 3 };
// the places where a joining tunnel comes up to the ground, on both halves: { at, out: the way one walks out, box }
export function doorways(d) {
  const N = d.terrain?.network, own = (caves, s) => (caves?.halls ?? []).filter((h) => h.link && h.z && h.z[0] !== h.z[1]).flatMap((h) => {
    const k = h.axis === 'x' ? 0 : 1, w = 1 - k; return [0, 1].filter((e) => h.z[e] === 0).map((e) => {
      const o = e ? 1 : -1, end = e ? h.max[k] : h.min[k], min = [0, 0], max = [0, 0]; min[w] = h.min[w] - RULE.side; max[w] = h.max[w] + RULE.side; min[k] = Math.min(end + o * RULE.out, end - o * RULE.deep); max[k] = Math.max(end + o * RULE.out, end - o * RULE.deep);
      const at = [0, 0], out = [0, 0]; at[k] = end; at[w] = (h.min[w] + h.max[w]) / 2; out[k] = o; const x = (v) => (s < 0 ? v : -v); return { at: [x(at[0]), at[1]], out: [x(out[0]) || 0, out[1]], box: s < 0 ? { min, max } : { min: [-max[0], min[1]], max: [-min[0], max[1]] } }; }); });
  // the wide mouths of the caves and base tunnels: there a lane down the middle stays free, and what dresses the sides may stay
  const wide = (caves, s) => (caves?.mouths ?? []).flatMap((h) => {
    const next = (caves.halls ?? []).filter((q) => !q.link), touch = (k, e) => next.some((q) => Math.abs((e ? q.min[k] : q.max[k]) - (e ? h.max[k] : h.min[k])) < 0.6 && q.min[1 - k] < h.max[1 - k] && q.max[1 - k] > h.min[1 - k]); let k = -1, e = 0; for (const a of [0, 1]) for (const b of [0, 1]) if (k < 0 && touch(a, b)) { k = a; e = b ? 0 : 1; } if (k < 0) return [];
    const w = 1 - k, o = e ? 1 : -1, end = e ? h.max[k] : h.min[k], back = e ? h.min[k] : h.max[k], mid = (h.min[w] + h.max[w]) / 2, half = Math.min(RULE.lane, (h.max[w] - h.min[w]) / 2 - 0.5), min = [0, 0], max = [0, 0]; min[w] = mid - half; max[w] = mid + half; min[k] = Math.min(back - o * RULE.deep, end + o * 4); max[k] = Math.max(back - o * RULE.deep, end + o * 4);
    const at = [0, 0], out = [0, 0]; at[k] = end; at[w] = mid; out[k] = o; const x = (v) => (s < 0 ? v : -v); return [{ wide: true, at: [x(at[0]), at[1]], out: [x(out[0]) || 0, out[1]], box: s < 0 ? { min, max } : { min: [-max[0], min[1]], max: [-min[0], max[1]] } }]; });
  const east = (N?.east?.tunnels ?? N?.tunnels)?.caves; return [...own(N?.tunnels?.caves, -1), ...own(east, 1), ...wide(N?.tunnels?.caves, -1), ...wide(east, 1)];
}
// move-check.mjs has a list of solid things too, but for tanks: it leaves out what stands in a cave, and parts borrowed from maps of the game. The wire was both
const FRONT = /^rl-(timb|rock|blast|brick|conc)-\d/;   // the built fronts of the tunnels are the doorways themselves
const SOFT = /grass|bush|fern|plant|light|lamp|glow|smoke|steam|spark|leak|decal|stain|cable|rail|track|puddle/i, sizes = new Map();
const borrowed = (m) => { const y = m.yaw ?? 0, k = m.from + '|' + m.model + '|' + y; if (!sizes.has(k)) { let b = null; try { b = measure({ parts: [{ from: m.from, model: m.model, offset: [0, 0], yaw: y }], props: [] }); } catch { /* not a part that can be measured */ } sizes.set(k, b); } const b = sizes.get(k); return b && b.every(Number.isFinite) ? [[m.at[0] + b[0], m.at[1] + b[2]], [m.at[0] + b[1], m.at[1] + b[3]]] : null; };
const boxOf = (m, pts) => ({ m, min: [0, 1].map((i) => Math.min(...pts.map((p) => p[i]))), max: [0, 1].map((i) => Math.max(...pts.map((p) => p[i]))) });
export function standing(d) {
  const out = []; for (const m of [...(d.models ?? []), ...(d.props ?? [])]) { if (!m.at || SOFT.test(m.model ?? m.group ?? '')) continue; let b; try { b = propBounds(m); } catch { continue; } if (b.top - b.bottom - (m.sink ?? 0) >= 0.45) out.push(boxOf(m, b.points)); }
  for (const m of d.extra_models ?? []) { if (!m.at || m.solid === false || SOFT.test(m.model) || FRONT.test(m.model)) continue; if (isReal(m.model)) for (const shape of realBlocks(m)) out.push(boxOf(m, shape)); else { const p = borrowed(m); if (p) out.push(boxOf(m, p)); } } return out;
}
const meets = (q, b) => q.min[0] < b.max[0] && q.max[0] > b.min[0] && q.min[1] < b.max[1] && q.max[1] > b.min[1];
export function inTheWay(d) {
  const S = standing(d); return doorways(d).flatMap((w) => S.filter((q) => meets(q, w.box)).map((q) => ({ door: w.at, m: q.m, name: q.m.model ?? q.m.group }))).filter((q, i, l) => l.findIndex((o) => o.m === q.m) === i);
}
export function clearDoorways(d) {
  const bad = inTheWay(d); if (!bad.length) return { design: d, gone: [] }; const next = structuredClone(d), same = (a, b) => JSON.stringify(a) === JSON.stringify(b), gone = [];
  for (const k of ['models', 'extra_models', 'props']) if (Array.isArray(d[k])) next[k] = d[k].filter((m) => { const b = bad.find((q) => q.m === m || same(q.m, m)); if (b) gone.push({ name: b.name, at: m.at, door: b.door }); return !b; });
  return { design: next, gone };
}
if (import.meta.url === pathToFileURL(path.resolve(process.argv[1] ?? '')).href) {
  const { loadDesignFile } = await import('../renegade-builder/check-object-placement.mjs'), d = loadDesignFile(process.argv[2]), l = inTheWay(d); console.log(doorways(d).length + ' doorways of joining tunnels'); for (const q of l) console.log('PROBLEM ' + q.name + ' stands in the tunnel entrance at ' + q.door.map(Math.round).join(', ')); console.log('DOORWAY FAULTS ' + l.length); process.exit(l.length ? 1 : 0);
}
