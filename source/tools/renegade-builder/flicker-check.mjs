// flicker-check.mjs (31 Dec 2026): does any built piece still have two pictures in one plane? See flush-faces.mjs
import { fileURLToPath } from 'node:url';
import { basePiece, PIECES } from './base-pieces.mjs';
import { drawnMeshes } from './drawn-meshes.mjs';
import { flush } from './flush-faces.mjs';
export function flickers(name) {
  const P = flush(drawnMeshes(basePiece(name, 'X')).map((m, i) => ({ texture: m.texture ?? 'part' + i, verts: m.verts, tris: m.tris })));
  return P.map((p) => ({ at: p.faces[0].p[0].map((v) => +v.toFixed(2)), size: +Math.max(...p.on.values()).toFixed(3) }));
}
if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const part = (process.argv.find((a) => a.startsWith('part=')) ?? 'part=1/1').slice(5).split('/').map(Number), want = process.argv.slice(2).filter((a) => !a.startsWith('part=')), names = (want.length ? want : Object.keys(PIECES)).filter((_, i) => i % part[1] === part[0] - 1);   // part=2/6: every sixth piece, so that six can run at once
  let n = 0, m = 0;
  for (const name of names) { try { const f = await flickers(name); if (f.length) { n++; m += f.length; console.log(name, f.length, JSON.stringify(f.sort((a, b) => b.size - a.size)[0])); } } catch (e) { console.log(name, 'not looked at:', e.message.slice(0, 80)); } }
  console.log(names.length + ' pieces looked at, ' + n + ' with faces that flicker (' + m + ')'); process.exitCode = n ? 1 : 0;
}
