# Which textures to use

## The rule: the best one for the land, whoever made it

1. **Green land has the stone cliff of the game**: grey blocks with grass running over them (`l03_rock02`). The owner: "this is what we need". Grass, villages and towns get it, with or without a pack. "Mossy hills" only when the wish says so.
2. **Is a texture pack on this computer?** (`node map.mjs textures` says so.) Every set of it was compared with the game's own, same map, same camera:
   - **better** than the game's (`"better"` in `presets/texture-packs.json`: `highland`, `bombed city`): used first, without being asked;
   - **as good**: takes its turn with the game's own, so maps do not all look alike;
   - **not better**: it is not in the list at all. A picture is never used because it is new.
   The wish always wins: "with the old textures" gives only the game's own, a named ground ("red canyon", "badlands") gives that one. The autumn moor and the ash land keep their own ground.
3. A ground is one set: grass, path, gravel, cliff, cave floor, cave wall and Tiberium soil were picked together by colour. **Never mix single pictures of two sets.** Pick a set by its name: `ground="badlands"`, or write the name in the wish.
4. On such a map the brick, wood, planks and floor boards of our own houses and things change too, so they fit the land.
5. **The buildings of both bases keep the game's own textures**, always. Players know a building by its look. The same goes for Tiberium, signs, lamps and water.

## How to get the pack

The pictures were made by other people, so they are **not** in this package and must never be put in it.

1. Download "C&C Renegade Textures" from its page: https://www.moddb.com/games/cc-renegade/addons/cc-renegade-textures
2. `node map.mjs textures "<the zip>"`. It takes one second. Do not unpack the zip.
3. Make maps as always.

The pictures lie in `data/textures-pack`, which stays on this computer. **A map made with them carries the pictures it uses.** Ask the makers of the pack before you give such a map to others.

## The sets

| Land | Say | What it looks like | Use it for |
|---|---|---|---|
| grass | `highland` | dry grass with worn spots, brown paths, the stone cliff | open valleys, farms, castles |
| grass | `deep wood` | thick dark green growth, dark earth, broken grey rock | jungle, forest, swamp, ruins |
| village | `stone dale` | trodden moss, brown lanes, the stone cliff | farms and villages in the hills |
| town | `old dale` | grass, brown lanes, the stone cliff | old streets by a hill |
| desert | `badlands` | cracked red earth, clods, banded yellow cliffs | canyons, mines, oil fields. No soft sand |
| snow | `frozen crags` | the game's snow on black rock with ice in its cracks | mountains, passes, frozen lakes |
| city | `bombed city` | cracked concrete, rubble, grey broken rock | ruins, factories, bombed streets |

All sets have a Tiberium soil: dark earth with green veins under the crystals.

## Grass on the cliffs

Where soft ground meets stone, over the top of a cliff and at its foot, the program plants tufts by itself (`grass-edges.mjs`): green grass, grass with frost on it, dry straw in a desert, weeds in a city, nothing on lava. You never place them. Colour, height and number per land: `TUFTS` in that file. Players walk and shoot through them.

## No lines

- Two kinds of ground never end against each other in a hard edge. The ground outside runs in over the floor of a tunnel and thins out over 7 metres, with its daylight (`soft-joins.mjs`). Two floors, and the rock round a mouth, melt together the same way.
- A sliver of ground thinner than half a metre may not change colour from one long side to the other. The builder evens it out as its last step (`evenSlivers` in `soft-joins.mjs`).
- `line-check.mjs` reads every finished map, with the real pictures and light, and fails it for one line of 2.5 metres. It prints the place. **Mend the builder or the set of textures, never the check.**
- Only a built thing may end in an edge: a road, a pavement and its kerb, a concrete ramp, a doorstep. The walls and floors inside a built tunnel are not judged either.
- Bright streaks in a photograph and no line in the check? Then the camera stood inside a hill.

## When you add a set or a pack

`presets/texture-packs.json` holds names only. The rules a set must keep:

- **Ground against path, and ground against cliff: 12 to 50 apart in colour.** Less and nobody sees the path, more and the join is a hard line. `node source/tools/renegade-builder/colour-of.mjs <picture.tga> <picture.tga>` measures the colours, and `apart` in that file compares two.
- **The loose boulders of the land within 45 of the ground or the cliff** (`rules/theme-fit.json`).
- The picture must repeat without a seam, and have no sign, door, stain or shadow that the eye finds again every few metres.
- Cliffs: layers or cracks that run upright or level. Paths: small stones, no pattern. No walls or tiles as ground.
- Sides of 128 to 1024, each a power of two.
- In `swaps`, the new name may not be longer than the old one.

Then build one map, look at its pictures, and run `node map.mjs test`.
