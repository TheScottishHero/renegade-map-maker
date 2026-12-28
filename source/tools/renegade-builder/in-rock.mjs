// in-rock.mjs (8 Dec 2026, the owner: "the wall is in the actual wall"): nothing built inside a cave may reach into its rock.
//   node in-rock.mjs <design>      exit 1 when something does
import { pathToFileURL } from 'node:url';
import { layout } from './network-map.mjs';
import { loadDesignFile } from './check-object-placement.mjs';

const CLEAR = 0.8;   // the ragged rock reaches about this far in from the cave's nominal side

// a room says its size in its name (room-15x7); anything else is taken as a thin thing at its own spot
export function inRock(d) {
  const out = [];
  for (const c of layout(d).caves) {
    const my = (c.min[1] + c.max[1]) / 2, limit = (c.max[1] - c.min[1]) / 2 - CLEAR;
    for (const m of d.extra_models ?? []) {
      const [x, y] = m.at, size = /(\d+)x(\d+)/.exec(m.model);
      if (x < c.min[0] || x > c.max[0] || y < c.min[1] || y > c.max[1] || !/^(room|screen)/.test(m.model)) continue;
      const reach = Math.abs(y - my) + (size ? +size[(m.yaw ?? 0) % 2 ? 1 : 2] / 2 : 0.2);
      if (reach > limit + 0.01) out.push(`${m.model} at ${x}, ${y} is ${(reach - limit).toFixed(1)} m into the cave rock`);
    }
  }
  return out;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const found = inRock(loadDesignFile(process.argv[2]));
  console.log(found.length ? 'IN ROCK FAIL\n  ' + found.join('\n  ') : 'IN ROCK PASS');
  process.exit(found.length ? 1 : 0);
}
