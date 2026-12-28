# From a drawing to a map

**Since 28 Dec 2026 the program does it from the picture.** You need a model that can see pictures (Qwen with pictures switched on).

```
node map.mjs ask "green valley at dusk" picture=plan.jpg name=myvalley
```

- Draw it from above. Bases in two colours or with the names GDI and NOD. A word beside each thing: lake, river, bridge, tib, house, barn, bunker, cave, road. A pen sketch is enough.
- Only look, build nothing: `node map.mjs drawing plan.jpg name=myvalley`. It writes `drawings/myvalley.json` and `.svg`. Open the `.svg` beside your picture. Correct the numbers in the `.json`, then `node map.mjs make "green valley at dusk" drawing=myvalley name=myvalley1`.
- No model that sees? Write the `.json` yourself. Patterns: `drawings/examples/`.
- `fromDrawing` in the answer says what is as drawn and what is not. Tell the person both.

**How to think while doing it, step by step, with the worked example: `guides/THINK-LIKE-THIS.md`.** Read that first. The rest of this page is how the lake valley and Twin Falls were made by hand.

# How Twin Falls was made by hand (27 Dec 2026)

Any AI can repeat this. To get the same kind of map, one command is enough:

```
node map.mjs make "waterfall lake in a green valley at dusk with bridges and a pillared tunnel under the lake" name=mylake shape=lake-valley theme=green-valley tries=4
```

It counts only when the answer says `ok: true`. Layout 3 passes (`seed=3`).

## A new drawing, step by step

1. **List what is drawn.** Every label becomes a line: what, where (north, middle, west), what it joins.
2. **Turn it into numbers.** The middle line is x = 0. You design the west side (x below 0); the east side is its mirror image. A map is about 360 m to each side and 220 m up and down.
3. **Ground first.** Heights, water and roads: `valley.mjs` (falling ground, rivers, lakes) and a shape in `presets/shapes.json`. Check it before anything is placed on it.
4. **Ways next.** At least two for tanks and one tunnel for infantry into each base. Every tunnel joins another one.
5. **Then the big things**, each as a piece with its own test: bridge, hall, house (`lake-pieces.mjs`). `node source/tools/renegade-builder/piece-gaps.mjs <piece>` must say `no gaps`.
6. **Then the place itself** (`lake-kind.mjs`): where all of it stands, its lights, its Tiberium, its small things. Everything needs a reason to be there.
7. **Light.** Dusk shows lamps and hills. Lamps at bridges, doors and tunnel mouths, warm. Blue and green glow at the Tiberium. Cold light under the lake.
8. **Look at pictures from where a player stands**, before the long build and again after it. Go through this list:
   - does anything hang in the air (pools, pieces on a slope)?
   - does every fire burn on its logs, all steam come from something?
   - does the water land in water?
   - are there hard squares or lines on the floor?
   - are rails only at open sides, with the light to the inside?
9. **Build with all checks.** A failed check names a real fault: find the cause, never loosen the check.
10. **Write down what you learned** in `LESSONS.md`, add a test for it, then `node map.mjs pack`.

## What went wrong here, and where the cure is

| Seen | Cause | Cure |
|---|---|---|
| strips of nothing in the river bed | ground was cut away under the bridges as under a house | `SPANS` in `lake-pieces.mjs` |
| the pool of the waterfall hung over the slope | it was made for flat ground | the river runs up to the falls; `z` in `falls` says how high the water lies |
| lower edge of the rock showed | same | `sink` in `waterfall.mjs` |
| flames on the grass round the camp fire | the effect spreads 6 m, and it was placed from the wrong middle | `zero()` in `effects.mjs`, and a small flame |
| map too open | the valley lowered the mountains too | `floorDrop` in `network-map.mjs` |

## To hand a map out

Zip the `.mix` from `output/maps/<name>/with-base-spawns/`. A person must say yes before it goes on the internet. Look for names and folders of the person inside it first.

## The textures and settings, written down

All of them are the game's own pictures, used by name. "Added" means laid on as light, so black in the picture is clear.

**Water of the river and lake** (`water` in `valley.mjs`): `water_texture.tga` once every 11 m, sliding slowly (-0.04); the same picture again every 6 m, turned, added at 0.35 (-0.09); `water_foam.tga` every 4 m, added, only along the bank. The deep middle is darker (down to 0.65). It lies 0.9 m under the banks. Nobody walks on it: soldiers wade.

**Waterfall you can stand behind** (`curtains` in `valley.mjs`), three layers on one sheet, seen from both sides:

| Layer | Texture | Speed | Strength |
|---|---|---|---|
| water | `water_texture.tga`, 5 m wide | -0.7 | full |
| white streaks | `water_foam.tga`, 6.1 m wide, added | -1.3 | 0.4 at the top, 1 at the foot |
| finer streaks, leaning the other way | `water_foam.tga`, 3.7 m wide, added | -1.8 | 0.1 to 0.5 |

The sheet leaves the edge level and ends steep, lands 5.5 m out from the cliff, and has uneven sides. The two streak layers must have different widths and lean against each other: with equal ones hard stripes show. At the foot: a ring of foam, 26 small bursts and two soft sheets of `p_glow.tga`, all added.

**Waterfall down a rock face** (`waterfall.mjs`): the same water and foam on a smooth channel cut in the rock. Give `stone` the rock of the mountains round it, `sink` where the ground slopes, and `z` (water level) where it lands in a river. Without `z` it brings its own flat pool, which is only right on flat ground.

**Timber tunnel** (`timber` in `cave-dress.mjs`): posts and beams `l03_wood01.tga` (a mine uses `0201wdbeams.tga`), post 0.62 m, beam 0.68 m, with slanting braces, straps of `ref_pipe.tga` and feet of `ref_cemnt.tga`. A sagging cable, and under each beam a lamp: tray `l01-metal-dark.tga`, bulbs `pwr_emisv_light01.tga`, shown whole on each face. Lamp light 1.7, 1.3, 0.74 between posts, walls 0.27, 0.23, 0.19. No boards on the roof.

**Tunnel floor**: under a roof the bare dirt of that country, 72 to 100 % in drifts. By an opening to the sky the ground from outside comes in and thins out over 7 m; its light fades over 9 m.

**Hall under the lake** (`steel` in `cave-dress.mjs`, `lake-hall` in `lake-pieces.mjs`): floor `shp_bplat.tga`, walls `shp_wall.tga`, roof `atr_metal02.tga`, beams `pwr_mtl_beam01.tga`, light 1.15, 1.2, 1.4 with a cold glow of 0.85, 1.15, 1.45.

**Bridges and houses** (`lake-pieces.mjs`): deck `l02_road01.tga`, edge stripes `stp_arrow.tga`, steel `l01-metal-dark.tga`, timber way `l01-woodplanks.tga` and `l03_wood01.tga`, house walls `l05_stone02.tga`, roof `l01-shingle.tga`.

Other tunnel looks (road, brick, steel, service, Tiberium) with all their textures: the list `STYLES` at the top of `cave-dress.mjs`. How tunnels join: `TUNNELS.md`.
