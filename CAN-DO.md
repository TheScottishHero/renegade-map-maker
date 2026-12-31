# What it can do

| You want | Command |
|---|---|
| Set it up from your own copy of the game | `node map.mjs setup game="<folder>"` |
| A new map from a sentence | `node map.mjs make "snowy pass with a lab" name=snowlab` |
| **A map from a drawing or picture** (an AI on your computer that can see) | `node map.mjs ask "green valley at dusk" picture=plan.jpg name=myvalley` |
| Only see what it reads on the picture | `node map.mjs drawing plan.jpg name=myvalley` |
| A free AI on your own computer that does the whole job | `node map.mjs ask "make me two desert maps for tanks"` |
| Only the layout, quickly | `node map.mjs design "<wish>"`, later `node map.mjs build <name>` |
| **A whole city** with shops to walk into, cars to drive and power-ups that move about | `node map.mjs city "grand theft" name=mycity`, `guides/CITIES.md` |
| **Show a finished map**: the overview, both bases and the best places, any `.mix` too | `node map.mjs album <map.mix or name>`, or the window |
| **Open a map in the Level Editor**: the `.lvl` and all it needs | `node map.mjs editor <map.mix or name>`, or the button in the window |
| **Take a finished map apart** and read what was built, the game's own maps too | `node map.mjs read <map.mix or name>` |
| See one building inside and out | `node map.mjs building "sushi bar"` |
| **Put a Tiberium silo, a repair pad, guard towers or a base yard into any finished map**, the same for both teams, where you say, click, or mark it on a picture | "Add to both bases" in the window, "add a silo between the power plant and the refinery", or `node map.mjs edit <map or .mix> add="silo" where="between power plant and refinery" name=<new name>` |
| **Take things out of any finished map, or move them**: trees, plants, rocks, crates, lamps, turrets, guard towers. All of them, one base, or one place | "Take things out" in the window, "delete all trees in the map", or `node map.mjs edit <map or .mix> remove="trees" where="Nod base" name=<new name>` (`list=yes` shows what is there) |
| **Move base buildings, or let two change places**: Refinery, Power Plant, Barracks, Hand of Nod, War Factory, Obelisk, Advanced Guard Tower. Repair pads, silos, turrets and guard towers move too | the window, "swap the refinery and the power plant", "move the repair pad next to the barracks", or `node map.mjs edit <map or .mix> do="<the same sentence>" name=<new name>` |
| **Make a base wider**: as wide as the other one, or by some metres. No building moves | the window, "make the Nod base wall the same as GDI", or `node map.mjs edit <map or .mix> wall=Nod like=GDI name=<new name>` |
| Turn any finished map into a flying map: helicopters, roof ramps, an unseen lid | `node map.mjs edit <map or file.mix> flying=yes name=<new name>` |
| **Runs smoother, looks the same**: the game skips what stands behind walls and hills | by itself in every new map; for a finished one `node map.mjs edit <map or file.mix> faster=yes name=<new name>` |
| **Infantry only maps**: Power Plant, Refinery, Barracks or Hand of Nod. No vehicles to buy; the harvesters still drive | "infantry only" in the wish, or press it on the main screen |
| **Grass, frost, straw or weeds** along the cliffs, by the land | by itself |
| **Better ground, cliffs, brick and wood** from a texture pack you download yourself. Only the sets that look better than the game's come first | `node map.mjs textures "<the zip>"`, `guides/TEXTURES.md` |
| **Teleporters that work**: a ring gate. A soldier walks into the blue, runs in and steps out of the other gate. No download for players, soldiers only | say "with teleporters" in the wish |
| **Tank gates**: the same ring, big enough for a Mammoth, the same at the front and the back. Drive in from either side and the tank drives on out of the other gate. Soldiers can walk in. Not tried in a game yet | say "with tank gates" in the wish, add `tanks=yes` to the command, or choose Tanks in the window |
| **Choose where a gate leads**, both ways, the same for both teams | "with teleporters from the base to the castle", or `node map.mjs teleporter <map> from="base" to="castle" name=<new name>`, or click two places in the window ("Choose where a gate leads") |
| **Map effects**: an ion storm, a rocket bombardment, a meteor shower, air strikes, Tiberium gas shells, nuclear strikes, an artillery barrage, napalm strikes, Tiberium eruptions, a volcanic eruption, earthquakes, a minefield drop, supply drops. All over the map, outside the bases; they hurt both teams, not the base buildings. Random places, in waves: say "in waves of 10" (1 to 10). A rocket wave is 64 rockets. All inside the map file | say it in the wish, press it on the main screen, or `node map.mjs strike <map> kind=meteor,airstrike name=<new name>` (kinds: meteor, gas, airstrike, nuke, barrage, napalm, eruption, volcano, quake, mines, supply), `storm <map>`, `rockets <map>` |
| **Map events**: a tank that falls on a parachute in the middle for whoever gets there first, a gunship that belongs to nobody and comes every few minutes, mutants that attack everybody, power cuts that switch the Obelisk and the Guard Tower off for 30 seconds. The same for both teams. **A gunship for each team**: a spot on each half; whoever steps on it calls a gunship of the own team, which shoots only at the other team for its three rounds | say "a tank drop", "a gunship", "a gunship for each team", "mutant attacks", "power cuts"; or `strike <map> kind=vehicle,gunship,teamship,mutants,power name=<new name>` |
| **Keycard doors**: three locked rooms under the ground on the middle line, a green, a yellow and a red door. Only the card of its colour opens a door. Weapons, both beacons and crates lie inside. Each card lies somewhere far from its door, and comes back 3 to 5 minutes after it was taken, at one of six spots | say "keycard doors" or "red, yellow and green keycards". When a map has no room for them the answer says so |
| **Things to pick up in the houses**: health, armour, a weapon and a repair gun, as many for one team as for the other | every new map has them |
| **Cannons on hills**: up to three for each half, each on a hill of its own beside a road, with one way up on foot | every new map has them where there is room |
| **A player starts the strike**: a console in a house (press E) or a marked spot outdoors (walk or drive over it), one on each half. The strike hits the other half. Works again after 45 seconds. For games over the internet or a network take the spot: the game listens to E only for the player who hosts | "an air strike started by a switch", "a meteor shower started by a trigger spot"; add "and also by itself" for both |
| **Switch off falling snow, rain and map effects** in any finished `.mix`, for more frames per second. New maps have no falling snow | `node map.mjs edit <map or file.mix> effects=no name=<new name>`, or "Switch off weather and effects" in the window |
| **Choose from everything there is**: 291 to 405 things for each land, and eleven questions about the lay of the land, the shape from drawn plans | the tabs in the window; in a wish: `Things to see: oil field, wind turbine. Gate of the bases: pillbox gate.` |
| **A gate for harvesters** to a far field and back. In a new map its road comes first and the map is built round it; a finished map has room for it about half of the time | say "with harvester gates" in the wish; for a finished map "Choose where a gate leads" in the window, or `teleporter <map> harvester=yes to="middle" name=<new name>` |
| **A lighter city** for older computers | `node map.mjs city "grand theft light" name=<new name>` |
| **Tiberium silos that work**: name, health bar, credits, can be destroyed and repaired | say "with tiberium silos in the bases" in the wish |
| Repair pads and guard towers in the game's own Hourglass | `node map.mjs edit hourglass name=<new name>` |
| Test a finished map: up to 43 checks | `node map.mjs check <name>` |
| Know why a map failed and what to do | `node map.mjs explain <name>` |
| Review pictures of every tunnel and scene | `node map.mjs pictures <name>` |
| See how tanks get across the map | `node map.mjs tanks <name>` |
| See what there is to choose from | `themes`, `shapes`, `places`, `structures`, `pieces`, `ideas`, `cards` |
| Let the local AI make something new: an object, a scene, a ground, an outline | `node map.mjs workshop <kind> "..."` |
| Practise and mark the local AI | `node map.mjs workshop drills`, `node map.mjs foreman` |
| Your own textures, presets and rules | `guides/ADDING-THINGS.md` |
| Check that nothing private or of the game goes up | `node map.mjs ready`, then `guides/UPDATING.md` |
| Test the program itself | `node map.mjs test` (main tests), `node map.mjs test tools` (the single tools) |

In stock: 14 themes, 47 ground plans, 103 big places, 694 ready scenes and rooms, 103 map ideas, 8 kinds of tunnel mouth.

## What the checks look for

Holes and gaps, floating objects, objects in the rock, places a player gets stuck, blocked doors, harvester roads, tunnels that do not join, unfair halves, missing textures, spawn points, stretched textures, things that do not fit the theme, too much to draw.

## What it cannot do

- `read` describes a map; it does not turn it back into a design. Its "looks like" is a guess from the textures. For stock Under it cannot measure the ways for tanks.
- **From a drawing it cannot keep everything.** Both bases stay the same and mirrored; tunnels do not run on the drawn lines; without a lake both sides get the roads of the GDI side. The answer lists what is as drawn and what is not.
- It cannot play the map. **A map is done only after a person has played it.**
- It does not hold the game. You need your own copy of C&C Renegade. The game's code was made public by EA; its art, sounds and maps were not.
- It makes base maps for the Command & Conquer mode, not missions with a story.
- It cannot take a whole base building out of a finished map. It can move one or swap two, where the ground is flat and there is room; otherwise it says why and makes nothing. The Nod Airstrip cannot move, and a Refinery only where its harvester has a road of its own. The outer wall of a base can be moved on most of the game's maps, not on all: `guides/EDIT-A-MAP.md` has the list.
