# Tunnels: how they are built, and how to add your own

Six tunnel systems, and one step that joins every tunnel on a map. All of it is checked by code. None of it has been played in the game yet.

## The six systems

| Say this in the wish | Kind | What it is | Where it fits |
|---|---|---|---|
| `cliff gallery`, `open side` | `cliff gallery` | A tank road cut into a cliff 2 to 4 m up. Its side is open to the field between pillars of rock. Two foot passages go down behind it to a chamber with a shaft of daylight. | canyons, fjords: a cliff that looks at the fighting |
| `underpass`, `into the ground`, `sunken court` | `sunken crossing` | A tank road dives under the field, crosses a court open to the sky and comes up again. A foot passage leads to a buried room with its own way out. | towns, industry, flat fields. It is wide: leave `shape=` out, or use `l-corner`, `c-bend`, `w-valley`, `deep-bowl` or `hourglass` |
| `joined`, `network`, `into the wall` | `joined caves` | Three ways into one mountain (two for tanks, one for people) meet in a deep hall. A ring of side passages is cut into the walls. | snow and mountain maps |
| `twin tunnel`, `tank tunnel`, `wide tunnel` | `twin tunnel` | Two 12 m tank tunnels side by side, a road for each direction. In the middle both open into a court under the sky, where a tank can change over or turn back. Two foot passages join them. | any map with a mountain between the bases; the best choice when the wish is about tanks. Not in a city: the street takes the room, use `sunken crossing` there |
| `roundabout tunnel`, `underground crossroads` | `roundabout tunnel` | Three 12 m tank tunnels meet in a ring round a core of rock: one from the base, one from the field, one from the middle of the map. They come in at three corners, so nobody shoots straight through. One corner lies under the sky. A guard post with two doors is cut into the core, for people only. | mountain maps where the tunnel is the fight, not only a way through |
| `overpass tunnel`, `tunnel on two levels`, `spiral ramp` | `overpass tunnel` | A tank road that passes over itself. It dives 7 to 8 m, turns twice, climbs a long ramp and leaves through a narrow cut right over its own roof. The top level has a way in of its own, the lower level has two. A guard post lies between them. | mountains, snow. Say `overpass tunnel`: `overpass` alone means a bridge. Not on `c-bend`: there Nod's way to the middle got 14 to 17 m shorter than GDI's, in both layouts tried |

```
node map.mjs make "desert canyon with a cliff gallery tunnel and a mine" name=redgallery
```

## Room for tanks

`tank-study.mjs` drove a tank from base to base over nine of the game's own maps (numbers only, no layout is copied) and over ours:

| | The game's maps (24 ways) | Ours before 28 Dec (10 ways) |
|---|---|---|
| Usual width of the road | 18 m | 14 m |
| Part of the way where two tanks cannot pass | 5 % | 8 % |
| Longest squeeze on a way | mostly 7 m, never over 21 | mostly 12 m, up to 36 |
| Separate ways between the bases | mostly 3, from 1 to 4 | 3 or 4 |

So these are the rules now, and the program keeps them by itself:

- A tank tunnel is **12 m** wide, never 10. Two tanks pass at 9 m; the program keeps 9.6.
- In a tunnel, things stand along **one** wall. In a hall they stand along both, with 9.6 m between.
- The wild edge of a road never eats into its middle 16 m (a road narrower than that keeps its whole width).
- A tree, rock, hut or cart beside the road leaves 9.6 m from its side to the rock over the way.
- A foot path stays a foot path: under 6 m, so no tank gets into the rush tunnel.

See how a finished map drives: `node map.mjs tanks <name>`. It lists every way, its width and what stands in it.

## The timber tunnel (`dress: 'timber'`, also used for `mine`)

Learned from a picture the owner sent of a tunnel in the game. What makes it look right:

- Thick posts (0.6 m) on both sides and one heavy straight beam that runs into the rock. Thin posts look like toys.
- A slanting brace in each top corner.
- A lamp panel under every beam, not on the wall. So the light falls in warm pools and it is dark between the frames.
- A frame about every 6.5 m. The eye follows them down the tunnel.
- The ground from outside runs straight through. No tiles, no edge.
- The walls are rough and lean. The tunnel bends, so the far end is hidden. Use two or three halls that turn a corner, not one long one.

Our own additions: iron straps at the joints, stone feet, a cable that sags from lamp to lamp, and no two posts quite alike.

No rail along a closed wall. Where the side is open use `rl-lightrail`: its smooth, lit face looks into the tunnel, the posts are behind it. Small caged lights on the posts face inwards too. Keep the roof between the frames bare: the owner did not like boards there. Where a shaft lets daylight in, the ground and the light fade out over 7 to 9 m; never leave a square with a hard edge on the floor.

Use it in desert, green valley and mountain rock. For concrete, steel or road tunnels use `service`, `steel` or `road`. A cavern wider than 20 m keeps its own supports.

## Tunnels with fixtures of their own (`highway`, `ice`, `vault`)

| Say this in the wish | `dress` | What it is | Where |
|---|---|---|---|
| `highway tunnel`, `motorway tunnel`, `traffic tunnel`, `car tunnel`, `tiled tunnel`, `underground road` | `highway` | White tiles to 2.6 m, a kerb on both sides, a light strip every 5 m, a cable tray on brackets, a steel emergency point every third bay, fans in the corners of the roof, a road with a broken line | anywhere; cities get it without asking |
| `ice tunnel`, `frozen tunnel`, `snow tunnel`, `glacier tunnel`, `heated tunnel` | `ice` | Snowy rock between steel ribs, icicles along the walls, drifted snow on one side, two heating pipes on the other | snow only. On another land it is left out and the answer says so |
| `vaulted tunnel`, `stone tunnel`, `castle tunnel`, `medieval tunnel`, `tunnel with lanterns`, `catacomb` | `vault` | Stone ribs on piers, rounded shoulders, iron lanterns in niches, a stone foot along the walls, a water pipe and two cables | towns, villages, green land, castles |

All words: `presets/cards.json`, card `entrance`. A style that was asked for lines the tunnels into the bases **and** the whole tunnel system between them.
Two styles in one wish: the first is for the bases, the second for the system between them ("a highway tunnel into each base and an ice tunnel between them, a twin tunnel").

How they are drawn: `fitParts` in `cave-dress.mjs`. The hall is cut into bays of about 5 m. In a bay with a side passage the single things are left out;
kerb, tiles and stone foot run right up to the opening. A pipe or cable always ends in a box or a pier. Nothing reaches more than 1.15 m from the wall in a 12 m
tunnel, so 9.6 m stay clear, and nothing loose stands in them. A hall 20 m wide or more, an arched cave and a guard room keep plain posts, pipes and lamps.

## Joining them up

`join-up.mjs` runs on every new map by itself. A link leaves a tunnel through its side wall, goes down inside the rock, runs about 5 m under the field and climbs into the next tunnel. A link longer than 95 m gets a ramp up to the field near its middle, so nobody walks far without a way out. The answer of `make` lists the links under `tunnels`.

A link is left out where the ground over it is too thin, or where a building, a lake or another passage is in the way. The store tunnel behind each base is never linked: it would give the enemy a hidden way in.

## How to write a new system

Add it to `source/tools/renegade-builder/tunnel-kinds.mjs`. It is a list of boxes, in metres from the middle of the place:

- `hall(x0, y0, x1, y1, z0, z1, {...})` is a passage or a room. `z0` and `z1` are the floor heights at its two ends. With `along: 'y'` the slope runs front to back.
- `door(x0, y0, x1, y1)` is level ground in front of a way in.

| I want | Do this |
|---|---|
| a tunnel into the ground | a hall with `open: true` sloping from 0 to -6, then halls with `sunk: true` at -6 |
| a tunnel into a wall | a passage 4 to 5 m wide that starts at the side of another hall, with the floor at the same height |
| an open side | three to five `door`s side by side along the hall, 8 m wide, 3 m apart. The rock left between them becomes the pillars. Use `cliff: true` and put the cliff's face 2.5 to 3.5 m in front of the hall |
| daylight from above | a small hall with `open: true` inside a bigger one. List it before the bigger one |
| a room for people only | `room: true, foot: true`, at least 16 m long and 7 m wide. It gets things along the walls; a shorter one stays empty |

Measures that work:

- Tanks: 12 m wide, 5.5 m high, slope no more than 0.36. People: 4 to 5 m wide, 3.6 to 4 m high, slope no more than 0.42.
- Two halls that touch must have floors of the same height where they touch.
- A sunken hall: floor + headroom must be at least 1 m below the ground.
- Give each system at least two ways in. Dead ends are refused.
- **One road over another:** give the lower hall `sunk: true` only where the upper road crosses it, and lay a `door` over the whole upper road. The lower floor must be 7 m down or more: 5.5 m of headroom and at least 1 m of ground. The halls beside the crossing stay without `sunk`, or no rock stands beside the cut.
- **A ring:** two long halls and two short ones round a block that you leave out. What no hall covers stays rock. Let the ways in start at different corners, never opposite each other.
- **A tank hall that runs front to back** (`along: 'y'`) is at least 1.5 times as long as it is wide: 18 m for 12 m. A shorter one is dressed across the way, and a post stands in the middle of its opening. No check sees that; look from inside.
- **A short door between two halls** is 3 m deep or more, or the walking check finds too little floor in it. It gets the `dress` of the rest: a hall without one gets a style by chance, and a green door stands in a grey tunnel.
- Use one `dress` for the whole system, so the walls match from hall to hall.

Then:

1. Add an entry to `presets/places.json` and an option with words to `presets/cards.json`, under `tunnels`.
2. Run `node --test tunnels-join.test.mjs` in `source/tools/renegade-builder`.
3. Make a map with it, and look at the pictures (below).

## Look at the pictures

A check cannot see that something looks wrong. After each map run:

```
node map.mjs pictures <name>
```

It photographs every tunnel system, passage, way up and structure (about a minute) and puts them on one page: `output/maps/<name>/review/index.html`. The answer lists each picture and what it shows. Open every one and look for:

- pink or grey squares: a missing picture
- sky through a wall or a floor: a hole
- a post or a crate in a doorway
- things that hang in the air or are half in the rock
- a thing with no reason to be there
- two grounds that meet in a hard line
- a passage too dark to see the way

If something is wrong, fix the cause in the program or the preset and build again under a new name. For one more view from a spot of your own, use `look.mjs` in `source/tools/renegade-builder` (the top of that file says how).

An AI that cannot see pictures must say so in its answer and leave the looking to the owner. It must not write that the map looks right.

## Measured in the game's own missions (27 Dec 2026)

`node source/tools/map-lab/learn-tunnels.mjs M03` measures every roofed place of a level; `ours:<map>` measures one of ours the same way. Only numbers come
out, no layout. M01, M03 and M10 gave enough roofed ground to learn from (8,500 to 18,000 m2 each). M05, M06 and M11 gave none and M07 and M08 very little: read nothing into those.

| | missions | ours (Gallery Road) |
|---|---|---|
| usual width | 11 to 13 m | 8.5 m |
| usual height | 5 to 5.5 m | 5.5 m |
| longest usual view | 52 to 57 m | 84 m |
| loose things per 100 m2 | 0.04 to 0.3 | 1.0 |

What to do with it: a tunnel should not let anyone see further than about 55 m. Bend it, or put a pillar row, a room or a daylight court on the line. Ours are
already fuller than the missions, so a dull tunnel needs a bend or a change of height before it needs more objects. The cliff gallery is still too long a view.

## Thick rock instead of ruler lines

`terrain.network.wild` (set by `setShape`) makes the walls round a base bend, swell to about 30 m and rise into uneven crests. `roomAt` in
`network-map.mjs` takes all of it back within 12 m of a road, a pad, a tunnel mouth, a big place or a building, so no way in gets narrower. Behind the Nod base
the crest stays under the climb of the supply plane. A hollow in that back wall was tried and taken out: the airstrip needs the line.
