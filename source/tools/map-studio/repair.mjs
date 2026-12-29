// repair.mjs (25 Dec 2026, the owner: "find ways to ensure accuracy"): the finished map is judged by its own file. When a prop still fails there,
// that prop and its twin on the other side are taken out of the design, so the map can be built once more and judged again from the start.
// Only props are ever touched. A fault in the ground, a building or a road stays a fault, and so does a map with too many bad props.
export const MOST = 24;
const PROP_CHECKS = /^(static objects on the ground|props on the built ground|no prop hangs over an edge|nothing floats, no gaps)/;
export function badProps(rows) {   // [{ model, at }] named by the failed prop checks
  const out = [], put = (model, x, y) => { if (!out.some((q) => q.model === model && Math.hypot(q.at[0] - x, q.at[1] - y) < 0.6)) out.push({ model, at: [x, y] }); };
  for (const r of rows) if (!r.ok && PROP_CHECKS.test(r.name)) for (const line of r.text.split('\n')) {
    let m = /"what":"([^"]+)","at":\[(-?[\d.]+),(-?[\d.]+)/.exec(line) ?? /(?:SUNK|FLOATING|UNEVEN|floating:|harvester:)\s+([\w\-~^#]+) at (-?[\d.]+), (-?[\d.]+)/.exec(line);
    if (m) { put(m[1].toLowerCase(), +m[2], +m[3]); continue; }
    m = /^\s+([\w\-~^#]+): \d+, worst/.exec(line); if (m) for (const q of line.matchAll(/\((-?[\d.]+),(-?[\d.]+)\)/g)) put(m[1].toLowerCase(), +q[1], +q[2]);
  }
  return out;
}
export function dropProps(design, bad) {
  const d = structuredClone(design), gone = new Set(), near = (m, x, y, r) => Math.hypot(m.at[0] - x, m.at[1] - y) < r, left = [];
  for (const b of bad) {
    const same = (d.models ?? []).filter((m) => m.at && m.model?.toLowerCase() === b.model && !gone.has(m)), hit = same.filter((m) => near(m, ...b.at, 1.2)).sort((a, c) => Math.hypot(a.at[0] - b.at[0], a.at[1] - b.at[1]) - Math.hypot(c.at[0] - b.at[0], c.at[1] - b.at[1]))[0];
    if (!hit) { if (![...gone].some((m) => m.model.toLowerCase() === b.model && near(m, ...b.at, 1.2))) left.push(b); continue; }
    gone.add(hit); const twin = same.filter((m) => m !== hit && m.at[0] * hit.at[0] < 0 && near(m, -hit.at[0], hit.at[1], 2.6)).sort((a, c) => Math.hypot(a.at[0] + hit.at[0], a.at[1] - hit.at[1]) - Math.hypot(c.at[0] + hit.at[0], c.at[1] - hit.at[1]))[0]; if (twin) gone.add(twin);
  }
  d.models = (d.models ?? []).filter((m) => !gone.has(m));
  return { design: d, dropped: [...gone].map((m) => m.model + ' at ' + m.at.map((v) => +v.toFixed(1)).join(', ')), left };
}

// a map that is too full to draw smoothly (29 Dec): first the tufts on the cliffs go, then every second plant with its twin. Nothing a player hides behind, walks through or fights over is touched
export const PLANT = /^dsp_.*(bush|dead|fern|flower|grass|tropic|weed)/i;
export function lighterDesign(design) {
  const d = structuredClone(design), done = []; if (d.terrain && d.terrain.tufts !== false) { d.terrain.tufts = false; done.push('no tufts on the cliffs'); }
  const west = (d.models ?? []).filter((m) => m.at && PLANT.test(m.model ?? '') && !m.own_spot && m.at[0] <= 0).filter((_, i) => i % 2), { design: out, dropped } = dropProps(d, west.map((m) => ({ model: m.model.toLowerCase(), at: m.at })));
  if (dropped.length) done.push(dropped.length + ' plants fewer');
  if (done.length) out.thinned = done;   // the fullest view may then be as full as a city's: there is nothing left to take away without spoiling the map
  return { design: out, done };
}
