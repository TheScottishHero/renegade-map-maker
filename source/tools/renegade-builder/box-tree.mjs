// box-tree.mjs (31 Dec 2026, seen in the game: a Refinery that had been moved was not there. Only its ramp and its floor were drawn).
// A level keeps a tree of boxes. Whatever the game asks of a place (what is drawn here, what stops a bullet, what does one walk into) it asks this tree first. An object that has left
// the box it hangs in is there in the file, and not there in the game. So whoever moves, widens or turns anything in a finished map calls fitBoxes at the end.
//   strays(entries)     -> the objects that stand outside their box
//   fitBoxes(entries)   -> { files, log }: every box grows until it holds what hangs in it. Nothing else changes
import { objectsOf } from './faster-map.mjs'; import { chain, kids, micros } from './widen-base.mjs';
const LEVEL = /\.lsd$/i, SLACK = 0.05;
function treeOf(lsd) {
  let up; try { up = chain(lsd, [0x20000, 0x4433220, 0x4500, 0x104]); } catch { return null; } const top = up.at(-1), nodes = [];
  for (const k of kids(lsd, top.ds, top.de).filter((q) => q.t === 0x101)) { const v = kids(lsd, k.ds, k.de).find((q) => q.t === 0x104), m = v && micros(lsd, v).find((q) => q.id === 0 && q.n === 28); if (!m) return null; const f = [0, 1, 2, 3, 4, 5].map((i) => lsd.readFloatLE(m.o + i * 4)); nodes.push({ o: m.o, min: [0, 1, 2].map((i) => f[i] - f[i + 3]), max: [0, 1, 2].map((i) => f[i] + f[i + 3]), attr: lsd.readUInt32LE(m.o + 24), up: -1, grown: false }); }
  let i = 0; (function walk(parent) { const n = i++; if (!nodes[n]) return; nodes[n].up = parent; if (nodes[n].attr & 1) walk(n); if (nodes[n].attr & 2) walk(n); })(-1); return i === nodes.length ? nodes : null;
}
// the node each object hangs in: the link stands right behind the record of the object
function linksOf(lsd, list) { const up = chain(lsd, [0x20001, 0x6090609, 0x770100]).at(-1), after = new Map(); let last = null; for (const k of kids(lsd, up.ds, up.de)) if (k.t === 0x770101) last = k.p; else if (k.t === 0x770102 && last !== null) { const q = kids(lsd, k.ds, k.de).find((c) => c.t === 0x200); if (q) after.set(last, lsd.readUInt32LE(q.ds)); last = null; } return list.map((o) => after.get(o.s.p) ?? -1); }
const out = (n, b) => [0, 1, 2].some((k) => b.min[k] < n.min[k] - SLACK || b.max[k] > n.max[k] + SLACK);
function read(entries) { const e = entries.find((q) => LEVEL.test(q.name)), lsd = Buffer.from(e.data), nodes = treeOf(lsd), { list } = objectsOf(entries), links = nodes ? linksOf(lsd, list) : []; if (nodes && list.length && !links.some((n) => n >= 0)) throw Error('the objects of the level and its tree do not match'); return { e, lsd, nodes, list, links }; }
export function strays(entries) { const { nodes, list, links } = read(entries); if (!nodes) return []; return list.filter((o, i) => { if (!o.box) return false; for (let n = links[i]; n >= 0; n = nodes[n].up) if (out(nodes[n], o.box)) return true; return false; }).map((o) => o.name); }
export function fitBoxes(entries) {
  const { e, lsd, nodes, list, links } = read(entries); if (!nodes) return { files: entries, log: { boxes: 0 } };
  list.forEach((o, i) => { if (!o.box) return; for (let n = links[i]; n >= 0; n = nodes[n].up) { const q = nodes[n]; if (!out(q, o.box)) continue; for (let k = 0; k < 3; k++) { q.min[k] = Math.min(q.min[k], o.box.min[k] - 0.1); q.max[k] = Math.max(q.max[k], o.box.max[k] + 0.1); } q.grown = true; } });
  const g = nodes.filter((n) => n.grown); for (const n of g) for (let k = 0; k < 3; k++) { lsd.writeFloatLE((n.min[k] + n.max[k]) / 2, n.o + k * 4); lsd.writeFloatLE((n.max[k] - n.min[k]) / 2, n.o + 12 + k * 4); }
  return { files: entries.map((q) => (q === e ? { ...q, data: lsd } : q)), log: { boxes: g.length } };
}
