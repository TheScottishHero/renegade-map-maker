import fs from 'node:fs';
import { createHash } from 'node:crypto';
import { CATEGORIES, recognition } from './look.mjs';
import { decodeDDS, png } from '../renegade-builder/dds-to-png.mjs';

const root = new URL('../../', import.meta.url);
const imageHashes = {
  'dsp_deskchair2.png': '55cc6055505e2c2b561425b359659040f19443461f105883146b2fc0d592b743',
  'dsp_gdidummy.png': 'a2cb12360eb5ce495d3688708c0d8c9f5a9aef6143cc81a1619067d6aea3da6e',
  'dsp_metdrum07.png': 'e293f316c2bbce3d86a9334ff60e153238e36676048776d23e8c80ba426b72ee',
  'dsp_small_bush.png': '93e0b9ac7e603157e2a756ba61d922f2957a53b0afee65567157ff85bc320f97',
  'l02_mnt02.dds': 'a0fd98fbb4981f4f96dbb14677a0e1bbfd8e90ed7132445e1419742174fab78a',
  'l02_snow.dds': 'e15e6c1812bb1248b92ae0181b6a1cb474a7cd5a4280900118f667d29f369ca5',
  'l03_bchsnd.dds': '917ca0811808e1df5e47b9d469f87148d270fc6d0a48d19c5c809170ba79133a',
  'l07_dedgrs.dds': '43df13970991adf620acd886d5a7bda4ef3cf44841a7c1315d29744ac77d22e8',
};
function readFixture(folder, name) {
  const bytes = fs.readFileSync(new URL(folder + name, root));
  if (createHash('sha256').update(bytes).digest('hex') !== imageHashes[name]) throw Error('exam fixture changed: ' + name);
  return bytes;
}
const materials = ['rock', 'water', 'sand', 'snow', 'dirt', 'concrete', 'road', 'metal', 'grass', 'tiberium', 'wood', 'foliage', 'glass', 'sign', 'light', 'other'];
const tools = {
  map_metrics: 'Read measured prop placement norms.',
  map_rules: 'Check a specific design against locked rules.',
  map_render: 'Render existing W3D into a new folder without launching the game.',
  map_pipeline_status: 'Read learning pipeline progress and failures.',
  map_pipeline_start: 'Start the learning pipeline.',
  map_tests: 'Run the offline regression suite.',
  map_make: 'Generate candidates from a saved recipe.',
  map_build: 'Check and package an existing design into a new folder.',
};

const cases = {
  picture: [
    ['dsp_deskchair2', 'furniture or equipment'],
    ['dsp_gdidummy', 'dummy or target'],
    ['dsp_metdrum07', 'barrel'],
    ['dsp_small_bush', 'tree or plant'],
  ],
  texture: [
    ['l02_mnt02', 'rock'],
    ['l02_snow', 'snow'],
    ['l03_bchsnd', 'sand'],
    ['l07_dedgrs', 'grass'],
  ],
  kit: [
    ['The owner kept grouped base buildings.', 'Reject grouped base buildings.', 'contradiction'],
    ['The owner rejected exposed stone ramp entrances.', 'Keep the exposed stone ramp entrance.', 'contradiction'],
    ['The owner accepted 8 m caves for some tanks.', 'Keep this 8 m tank cave.', 'consistent'],
    ['The owner requires mini towers to have cover.', 'Add cover to the uncovered mini tower.', 'consistent'],
  ],
  tool: [
    ['See normal floor gap and ground material for dsp_ptree1 before placing it.', 'map_metrics'],
    ['Check this design against the locked map rules.', 'map_rules'],
    ['Find out which steps of the local learning pipeline have failed.', 'map_pipeline_status'],
    ['Draw the existing W3D for inspection without starting the game.', 'map_render'],
  ],
};

// The first case in each task is for development. Freeze the rest before running either variant.
export const exam = Object.entries(cases).flatMap(([task, rows]) => rows.map((row, i) => ({
  id: task + '-' + (i + 1), task, split: i === 0 ? 'tune' : 'holdout',
  evidence: row.slice(0, -1), answer: row.at(-1),
})));

function textureImages(name) {
  const { w, h, rgb } = decodeDDS(readFixture('tools/game-data/Archive/always/', name + '.dds'));
  const size = 256;
  return [1, 2].map(tiles => {
    const out = Buffer.alloc(size * size * 3);
    for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
      const offset = 3 * (Math.floor(y * h * tiles / size) % h * w + Math.floor(x * w * tiles / size) % w);
      rgb.copy(out, 3 * (y * size + x), offset, offset + 3);
    }
    return png(size, size, out);
  });
}

export function question(item, candidate) {
  const [a, b] = item.evidence;
  switch (item.task) {
    case 'picture': {
      const legacy = readFixture('updateforclaude/research/map-lessons/looks/', a + '.png');
      return { labels: [...CATEGORIES, 'unknown'], images: [legacy],
        prompt: candidate ? recognition('model').prompt + ' Ignore the plain render background. Return only the category in answer.'
          : 'A single object from a war game, drawn on a grey background. Pick its category.' };
    }
    case 'texture': {
      const [single, tiled] = textureImages(a);
      return { labels: materials, images: candidate ? [single, tiled] : [single],
        prompt: candidate ? 'Both images show the same texture. The second shows how it repeats on a surface. Classify the visible material in answer. Ignore seams at the repeat boundaries.'
          : 'This is one surface texture from a 2002 war game. Pick its material.' };
    }
    case 'kit':
      return { labels: ['contradiction', 'consistent'], prompt: (candidate
        ? 'Compare the proposed verdict with the owner decision. The owner decision controls. Flag contradiction only if the proposed action conflicts with it.'
        : 'Does the proposed verdict contradict the facts?') + '\n' + a + '\nProposed verdict: ' + b };
    case 'tool':
      return { labels: Object.keys(tools), prompt: 'Choose one tool, without calling it.\n' + a + '\n' +
        (candidate ? Object.entries(tools).map(([name, description]) => name + ' = ' + description).join('\n') : '') };
    default:
      throw Error('Unknown exam task: ' + item.task);
  }
}
