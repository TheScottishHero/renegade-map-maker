// spot-view.mjs (8 Dec 2026): a picture of one spot on a design: ground, the pieces standing there and the loose objects
//   node spot-view.mjs <design> <out.png> eyex,eyey,eyez x,y,z
import fs from 'node:fs';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { renderSheet } from './house-view.mjs';
import { scene } from './preset-view.mjs';
import { heightAt } from './terrain-field.mjs';
import { networkMeshes } from './network-map.mjs';

export function spotView(d, out, eye, look, meshes = networkMeshes(d)) {
  const near = (at) => at && Math.hypot(at[0] - look[0], at[1] - look[1]) < 60;
  const drawn = [];
  let texture;
  for (const m of d.extra_models.filter((q) => near(q.at) && (q.under !== undefined || q.onHill))) {
    const one = scene({ parts: [{ from: m.from, model: m.model, offset: m.at, yaw: m.yaw }], props: [] });
    drawn.push(...one.out.map((x) => ({ ...x, v: x.v.map((p) => [p[0], p[1], p[2] + (m.z ?? 0)]) })));
    texture ??= one.texture;
  }
  for (const m of d.models.filter((q) => near(q.at) && q.landmark)) drawn.push(...scene({ parts: [], props: [{ model: m.model, offset: m.at, deg: m.deg, up: m.under ?? heightAt(d, ...m.at) }] }).out);
  texture ??= scene({ parts: [], props: [] }).texture;
  const ground = meshes.map((m) => ({ v: m.verts, t: m.tris, names: [], layers: m.passes, light: m.light }));
  return renderSheet([{ meshes: [...ground, ...drawn], eye, look }], texture, out, 1100, 700, [0], 1, 0);
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const [design, out, eye, look] = process.argv.slice(2);
  const d = JSON.parse(fs.readFileSync(fileURLToPath(new URL('designs/' + design + '.design.json', import.meta.url)), 'utf8'));
  spotView(d, out, eye.split(',').map(Number), look.split(',').map(Number));
}
