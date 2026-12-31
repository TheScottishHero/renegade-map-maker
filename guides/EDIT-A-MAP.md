# Changing a map of the game

    node map.mjs edit hourglass name=<new name>     (towers=no: without the guard towers)

This makes the game's own Hourglass with both bases wider, a working repair pad in each, and two guard towers for GDI (Nod has its two turrets from the start). All else stays the same. The original is only read.

## Take things out, move them, make a base wider

    node map.mjs edit <map, or file.mix> list=yes                                       what is in it, and where
    node map.mjs edit <map, or file.mix> remove="trees" name=<new name>                 also where="Nod base", where=middle, where="near the refinery", where=12,-190
    node map.mjs edit <map, or file.mix> move="tree" where=32,121 to=40,125             or by="5 m north"
    node map.mjs edit <map, or file.mix> wall=Nod like=GDI                              or wall=Nod by=8, wall=both by=8
    node map.mjs edit <map, or file.mix> do="delete all trees and make the Nod base wall the same as GDI"

`ask` understands the same sentences, slips of the pen too. The program reads the words (`change-words.mjs`). Only when it cannot, the AI says them again in plain words and the program reads those, once.

**Tags** say what a thing is: `presets/object-tags.json`. Names in the game's files cannot be trusted: `YYTREE` in Volcano is a piece of ground. So a thing gets its tag from its own name in that one map (`maps`), then from its model, then from the pictures it wears. Something has the wrong tag or none? Look at it with `list=yes`, then add its name under `maps`, or a model or picture under `tags`. No code is needed.

**What stays, whatever is asked:** ground, base buildings, harvester ways, spawn points. A rock that covers a hole in the ground stays too, and the answer says so. Nothing is moved into a building, onto the way of a harvester or to a place without ground.

**The wall** (`push-wall.mjs`): the buildings stay. The ground between them and the wall gets wider, and the wall and the rock behind it move out as they are, with everything that stands on them. With `like=` it goes out metre by metre until it is as wide as the other base; where it is wider already it stays. With `by=` it goes out that far on each side. Measured afterwards: no hole, ground at its old height, no building moved, ground under every harvester way, as wide as planned. Works on Hourglass, Walls, Field, Canyon, Complex, City and Glacier_Flying with `by=5`, on Mesa for Nod and on Volcano for GDI. `like=` needs a closed wall round the base: Hourglass (both ways) and Walls (Nod like GDI). It cannot work where the map file does not hold its own ground: Under, Walls_Flying, City_Flying. Then nothing is written and the answer says why.

**Not possible yet:** taking out a whole base building, a silo or a repair pad. In the original maps the shadow of a tree is painted on the ground, so a faint shadow stays where it stood.

## Move buildings, pads and guns, or let two buildings change places

    node map.mjs edit <map, or file.mix> do="swap the refinery and the power plant" name=<new name>
    ... do="swap the refinery and the barracks in the Nod base"
    ... do="move the power plant next to the barracks"            or "10 m north", or "to 20,-160"
    ... do="move the repair pad next to the war factory"          also silo
    ... do="move the turrets 8 m north"                           or "next to the refinery", or "move the turret at 31,111 to 20,120"

Without a team it is done in both bases, so the map stays fair. "10 m north" in one base is then 10 m south in the other, if the bases lie north and south of each other.

**How it works** (`move-building.mjs`, on paper for whoever does it by hand):

1. Everything that belongs to the building goes along by the same turn and step: its walls and rooms, doors, terminals, lifts, spawn points, the wire round the Barracks, and the zones the game uses. One piece left behind and a door opens into rock.
2. In the game's own maps there is a hole in the ground under each building. A strip of ground one metre wide goes along with the building, and the old hole is closed with the ground that lay beside it.
3. The building stands where it fits: flat ground, no wall, ramp or roof over it, no other building, no gun, no spawn point, no road. It is tried straight first, then turned by a quarter.
4. Loose things in the way (a tree, a rock) are taken out, and the answer names them.
5. The Refinery gets a new harvester road from its dock to the old road, joined where the whole way is shortest.
6. The painted shadow on the ground goes along (`ground-shade.mjs`): one new picture for the ground round the buildings. If a building is turned, its shadow is turned with it.
7. Every corner that touches an edge becomes a corner of that edge, at one height. Otherwise light shines through hairlines.

8. The level keeps a tree of boxes: what is drawn, walked into or shot at in a place is looked up there first. Every box grows until it holds what was moved (`box-tree.mjs`). Without this the building is in the file and not in the game.
9. The original maps carry a drive net: boxes, roads, and doors between them. The doors of the harvester's road go along, and the new dock gets a box of its own that only the road leads into (`drive-net.mjs`). The rooms of both buildings go along too: the harvester unloads inside one of them. Without this the harvester cuts across the base on its way home and can get stuck.

**What it says no to:** ground that is not flat, no room, the Nod Airstrip (planes fly to it on fixed ways), and a Refinery whose harvester has no road of its own. A silo that moves loses the tubes to its refinery.

**Measured on the original maps (31 December 2026):**

| Swap | Works | Says no |
|---|---|---|
| Refinery and Power Plant | Hourglass, Walls, Mesa and Volcano for both teams, City for GDI | City for Nod |
| Refinery and Barracks or Hand of Nod | Mesa for both teams, Hourglass, Islands and City for GDI | Hourglass, Islands and City for Nod; Complex, Canyon, Under and Field |

**After moving a turret, look from where it stands.** The program sees to flat, free ground, not to what the gun can see: a hill in front makes it useless.

## Helicopters for any map

    node map.mjs edit <map, or file.mix> flying=yes name=<new name>

A flying map is an ordinary map with three things more. All three are needed:

1. **The switch.** One byte, `EnableVTOL`: chunk 0x40147, inside it 0x7020522, entry 6. It is in the `.ldd` and in the `.lsd`. The buy menu, the War Factory and the Airstrip all go by it. The buildings are the same ones as in other maps: there is no other "flying" building to put in.
2. **The ramps to the roofs**, which people call the flying variants of the buildings. They come from `wallfly_ramp.w3d` of Walls_Flying, with the unseen parts of `mpwalls_airfix.w3d` a person walks on. The place of each building is measured by laying the building of Walls over it. A ramp is left out when it would stand in a rock, on the way of the harvester, or where people appear.
3. **An unseen lid and walls** (kind 0x1100: only vehicles feel them). City_Flying has its lid at 48 m. Without one, helicopters leave the map.

The table of what is seen from where (chunk 4700) is taken out, or things vanish when seen from the air. Code: `source/tools/renegade-builder/fly-map.mjs`. The checks (`flyChecks` in `edit-map.mjs`) compare the new file with the old one: nothing old may have moved, changed or gone.

A new change for finished maps goes into `CHANGES` in `edit-map.mjs`, with the words people use for it.

## A silo, a repair pad, towers or a yard for any map

    node map.mjs edit <map, or file.mix> add="silo" where="between power plant and refinery" name=<new name>

- `add=` a Tiberium silo, a repair pad, "2 guard towers" (Nod gets turrets) or a base yard by its name in `guides/STRUCTURES.md` ("fuel depot").
- `where=` "between X and Y", "beside the barracks", or `x,y` in metres. Without it the program picks the usual place. `try=yes` tells the places and builds nothing.
- `picture=<file>` in place of `where=`: a picture of the map with a mark on it.

How the place is found (`base-spots.mjs`): the ground is flat, nothing hangs in or stands beside it, it is not on the way of the harvester, not where somebody appears, a tank can still drive past, and a tank reaches the pad. **Both teams get it or nobody does.** The second team's place is the one with the same distances to its own buildings. No room is an answer: Mesa has no flat place for a second pad, so none is built.

How it gets in (`add-base.mjs`): new models lie in a file of their own, `pwbase.w3d`. Every new part has the visibility number 0, which means "always drawn", so the map's own table of what is seen from where stays as it is. The silo and the pad are real buildings with a health bar. Numbers come from ranges that are free in this very map. `addChecks` compares the new file with the old one.

**The marked picture** (`marked-picture.mjs`): it is laid over our own pictures of the map (from above, the bases, the buildings), and what is different is the mark. Our camera is known, so the mark is a point of the ground, right to about a metre. The picture may be cut out, smaller, a .jpg or a screenshot with a window round it. A picture from the game or from elsewhere is turned away with the reason. We tried an AI for those: qwen3.5:9b named the right building in 2 of 10 pictures and gave nearly the same answer to all.

## Smoother, for any map

    node map.mjs edit <map, or file.mix> faster=yes name=<new name>

The game is told what cannot be seen from where, so it does not draw it. No texture, model or plant is changed, made smaller or taken away. New maps get this by themselves in `make`, `design` and `build`: do not run it on them. A map that has such a table from its maker is left alone, and the answer says so.

## Pictures of light and shadow in the Level Editor

They are named with a folder: `mp_hrglas+\28.dds`. For the editor they must lie in the folder `mp_hrglas+` beside the model, each with a `.tga` of the same name. Lying loose, they are not found, and the ground looks flat and ugly.

## Rules

1. **An exact copy but for what was asked.** No extra plants, objects or textures. Count the trees and list the files before and after: only the wanted ones may differ.
2. **A new name.** Never write over a map of the game.
3. **Compare with the original, not with taste.** Draw both from the same spot with `map-look.mjs`.
4. **Nobody has played it** until a person says so.

## The floor must match

This went wrong once and was put right. The game draws the ground in layers: a rock picture, brown gravel faded over it, then the pictures of light and shadow.

- **In the map**: keep every layer, its fading (the colour of each corner) and its light picture. Keep the names of the light pictures to the letter (`mp_hrglas+\28.dds`): start from the `.mix`, or from `unpacked()`, which puts the names back.
- **Where the ground gets wider**: lay the picture again at the same size, so it is not pulled wide and joins the ground beside it.
- **In a picture of the map**: use `map-look.mjs`, which draws all layers. With only the first layer, soft brown ground looks like hard grey patches.
- **Check**: original and new map from the same spot, side by side. Same colour, same pattern, no hard edge, shadows at their buildings, `missing` empty.

## A repair pad that really mends

The plate and its lamps do nothing by themselves. It needs all four:

1. The **controller** (record 0x40145) of the right team.
2. Its **definition**, `mp_GDI_Repair_Pad` or `mp_Nod_Repair_Pad`. The standard game has neither: a file `<map name>.ddb` in the map must bring it (from Glacier Flying).
3. A **zone** of the kind `Vehicle_Repair` lying on the pad, about 2 m above it. No zone, no healing.
4. The **right name inside the level file** (chunk 3c51c460): the game takes the layout `.lsd` and the `.ddb` from there, not from the file's name.

The team number is 1 for GDI and 0 for Nod. It mends about 16 points a second, only vehicles with a driver of its own team. The test "the repair pad mends vehicles" follows the game step by step.

## How to move part of a base

Work in this order. The example is `source/tools/renegade-builder/widen-base.mjs`.

1. **Measure**: where each building, wall, road and door is, and how far each building stands from its wall.
2. **Write one shift**, `field(x, y)`: how far a point moves. 0 where nothing changes, the full step under the buildings, a slope between. Everything uses this one function.
3. **Buildings move whole.** Ground and cliffs bend: cut the faces along the lines where the slope changes, put points that lie on a neighbour's edge into it, then move the points.
4. **Every scenery file**, also the unseen one (`_emis`): it holds the walls players walk against.
5. **The places in the level files**: objects, doors, terminals, spawn points, zones, lamps, drive points, walking areas, lookup boxes, the harvester's dock, the factory's door, the height table.
6. **Take out the table of what is seen from where** (chunk 4700). It was made for the old shape, and walls would vanish.
7. **Textures**: lay flat ground again, spread the widening over a whole cliff, let the light pictures go with their faces, so the shadows stay at their buildings.
8. **New things** come out of a map of the game where they work (the pad and the towers: Glacier Flying), with fresh numbers and their script.
9. **Roads**: lead the harvester round the new thing. Keep 3 m between a road and a pad or wall, 6 m between a road and the middle of a tower.

## Checks (`widen-base.test.mjs`)

Distance to walls as before. No new gap. Ground under everything. Roads clear. No number used twice. Same files and textures. No picture pulled wide. The unseen wall stands where the seen one is. Every door moved with its building and its way is free. People still appear inside every building, on its floor. Copy these checks for another map: never leave one out.

## Where things go

- A repair pad: **one in each base**, so the map stays fair. GDI: behind the Advanced Guard Tower, between Barracks and War Factory, clear of the factory's exit. Nod: behind the Obelisk, between the Hand of Nod and the tower of the Airstrip, in front of the runway. The runway, the Refinery and the Power Plant of Nod do not move.
- Both pads are listed in `PADS` in `widen-base.mjs`: where it lies, and which pad of Glacier Flying it comes from. The bases are not mirror images: each has its own shift (`south`, `north`).
- Guard towers: one on each side of the main defence, behind the low walls, not in a lane and not at the back.

## Repair a map that stops while loading

`node map.mjs edit <map or file.mix> repair=yes name=<new name>`

The game says "Object ID collision found, unable to continue", often in a box behind the black screen. Maps with silos, tank gates or harvester gates built before 1.11.2 have this. Only the shared numbers change. Every other change of a finished map repairs them too.

## Switch off the weather and the effects

`node map.mjs edit <map or file.mix> effects=no name=<new name>`

Falling snow is thousands of small pictures drawn anew in every frame. `calm-map.mjs` overwrites the numbers where they stand, so no file changes its length and nothing can break:

1. The weather the level keeps (rain, snow and ash, chunk `0x11020245` in the `.ldd` and `.lsd`).
2. The script `dp88_randomWeather`, field 2 (does it change?), 7 to 9 (chance of snow, rain, ash), 10 and 11 (how thick) and 12 and 13 (lightning).
3. The fog of `JFW_Fog_Create`.
4. Our storms, rockets and strikes: the switch of every spawner that stands in the level. The switch in its definition is not enough, for the game reads the one of the spawner.
