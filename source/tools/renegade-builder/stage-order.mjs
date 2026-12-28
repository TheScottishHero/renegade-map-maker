// stage-order.mjs (3 Dec 2026): stages that judge the built map must run after "build".
// The kit list had build near the end, so a fresh map failed tunnels/textures/objects ("build required") and a re-run judged the previous build.
export const NEEDS_BUILD = ['terrain', 'tunnels', 'textures', 'defences', 'objects', 'harvester', 'signoff'];
export function buildFirst(order) {
  const build = order.findIndex((s) => s.name === 'build' && !s.off);
  const first = order.findIndex((s) => NEEDS_BUILD.includes(s.name) && !s.off);
  if (build < 0 || first < 0 || build < first) return order;
  const out = order.filter((_, i) => i !== build);
  out.splice(first, 0, order[build]);
  return out;
}
