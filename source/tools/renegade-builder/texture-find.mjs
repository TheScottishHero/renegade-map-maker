// texture-find.mjs (7 Dec 2026, the owner: pink missing stuff may be textures around or paired with it, capture and join them).
// A model's texture is looked for in its own mission, then the shared archive, then every other unpacked map.
import { readdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { join } from 'node:path';

const GAME = fileURLToPath(new URL('../game-data', import.meta.url));
const listings = new Map();
const listing = (dir) => {
  if (!listings.has(dir)) listings.set(dir, new Map(readdirSync(dir).map((f) => [f.toLowerCase(), join(dir, f)])));
  return listings.get(dir);
};
let others;
const otherMaps = () => (others ??= readdirSync(join(GAME, 'mixes')).filter((d) => /__Data$/i.test(d) && !/backup/i.test(d)).sort());

// { file, borrowed }: borrowed is the other map it had to come from, or null when it ships with the model
export function findTexture(name, dir) {
  const base = name.toLowerCase().replace(/\.(tga|dds)$/, '').replaceAll('\\', '_');
  const pick = (folder) => listing(folder).get(base + '.dds') ?? listing(folder).get(base + '.tga');
  const near = [...(dir ? [join(GAME, 'mixes', dir)] : []), ...['always', 'Always2', 'always3'].map((d) => join(GAME, 'Archive', d))];
  for (const folder of near) { const file = pick(folder); if (file) return { file, borrowed: null }; }
  for (const d of otherMaps()) { const file = pick(join(GAME, 'mixes', d)); if (file) return { file, borrowed: d.split('__')[0] }; }
  return null;
}
