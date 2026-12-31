# Changes

## 1.18.0 (31 December 2026)

Everything here comes from playing a map and writing down what was wrong with it.

**Not yet tried in the game.** The fixes were checked in the finished map files and in pictures; the test in the game itself follows.

What's new:

- **Power-ups in the houses.** Health, armour, a weapon and a repair gun lie inside the houses people can walk into, the same ones for both teams.
- **Cannons on hills.** Each cannon and rocket post has a hill of its own beside a road, looks down on the way to the middle, and has one way up on foot. They no longer stand in a heap.
- **The local AI knows every fix.** It can search what was put right in every version since 1.0.0, and what each fault taught us, with the tool `known_fixes`.
- **Consoles stand in houses.** The console that calls an air strike is inside a building now. If a map has no house near the middle, both halves get one.

What's fixed:

- **Ground that was not blended.** Grass could stop in hard squares against rock. The game can draw one fade for each piece of ground and we gave it up to three. Each fade is a piece of its own now. **Make a map again to get the fix.**
- **Green Tiberium ground hurts.** The small patches round a Tiberium tree only looked dangerous.
- **Walls that flicker.** Two pictures in the same place fought each other, for example a door frame and its wall. Put right in all 3,071 built pieces.
- **Smoke from nowhere.** A machine in a room under the ground sent its gas up through the grass.
- **No lone statues** and other single odd things, unless you ask for them.
- **Keycard rooms.** The rock could stand in the way in, and then no layout passed. The way in is cut wider, and the ground is measured before a place is taken.
- **New check** for all of these in every finished map.

## 1.17.0 (31 December 2026)

What's new:

- **A gunship that fights for you.** Step on the marked spot and a gunship of your own team comes, flies three rounds over the middle line and shoots only at the other team. It hits half as hard as the game's own, and stays out of the Obelisk's reach. Say "a gunship for each team".
- **Keycard doors.** Three locked rooms under the ground: a green, a yellow and a red door, each opened only by the card of its colour. Weapons and beacons lie inside. The card lies far from its door, and comes back 3 to 5 minutes after it was taken, at one of six spots: always the one furthest from the player nearest to the middle. Say "keycard doors".
- **Eleven new map effects.** Artillery barrage, napalm strikes, Tiberium eruptions, volcanic eruption, earthquakes, minefield drop, supply drops, tank drop, neutral gunship, mutant attacks and power cuts. Each one was seen in the real game; only a mine going off under somebody's feet is not proven yet. They hurt both teams alike and leave the base buildings alone, and all of it is in the map file: players download nothing.
- **A player can start a strike.** "An air strike started by a switch": a console on each half, press E. "Started by a trigger spot": walk or drive over it. The strike hits the other half, and it can be used again after 45 seconds. Online, take the trigger spot: the game listens to E on a console only for the player who hosts. Add "and also by itself" for both.
- **In the window:** all of them are under "Effects", with "Who sets it off".
- **Put them into a map you already made:** `node map.mjs strike <map> kind=napalm,mutants name=<new name>`.
- New guide for people and local AIs: `guides/MAP-EFFECTS.md`.

What's fixed:

- Lockers in the underground rooms stood with their unfinished back to the room. They face you now.
- **New checks:** every keycard room is tested in the finished map (right door, prizes behind it, card far away and fair to both teams), and so is every console (it must stand on the ground).
- **Rockets, meteors, gas shells and air strikes now really fall.** Since they came in, the blast was there but what falls hung still or was not seen: the game ignored the way we wrote the movement. **Make such maps again to get the fix.**
- The green cloud of the gas shells can be seen now.
- "A rocket bombardment" could put a rocket launch pad on the map. It does not any more.
- "Artillery barrage" gives shells now, not rockets.

## 1.16.0 (31 December 2026)

- **Let two base buildings change places.** "Swap the refinery and the power plant", for one base or both. Doors, terminals, spawn points, ground and shadow go along, and the harvester gets a new road there and back. Played in the game on Hourglass, both sides.
- **Move one building.** "Move the power plant next to the barracks", "10 m north", or "to 20,-160".
- **Move repair pads and silos.** "Move the repair pad next to the war factory".
- **Move turrets and guard towers.** "Move the turrets 8 m north", or "next to the refinery".
- New buttons in the window: "Move buildings and guns, take things out, widen a base".
- If something does not fit, you are told why and no map is made.
- **Fixed:** after a base was made wider or something big was moved, a few objects could vanish when seen from some places. If you made such a map with 1.15.0, make it again from the original.
- **Fixed:** the AI could make a different change to Hourglass than the one asked for, and say it had done it. It now does what was asked, or says that it cannot.
- **Fixed:** "remove the power plant" was read as "remove the plants".
- **Fixed:** `node map.mjs pack` stopped in a fresh copy that had no `output` folder.

## 1.15.0 (31 December 2026)

- **Take things out of any finished map.** "Delete all trees in the map", "remove the rocks in the Nod base", "remove the turrets". Trees, plants, rocks, crates, barrels, lamps, tank traps, turrets and guard towers.
- **Move things.** "Move the tree at 32,121 to 40,125", "move the trees in the Nod base 5 m west".
- **Make a base wider, on most of the original maps.** "Make the Nod base wall the same as GDI", or "make both bases 8 m wider". The wall moves out, the buildings stay.
- **Every object has a tag** (tree, bush, rock, lamp...) in `presets/object-tags.json`. Add your own there.
- **It understands more ways of saying it.** When the program cannot read the words, the AI puts them in plain words first.
- New buttons in the window: "Take things out, or make a base wider".
- **Fixed:** all of these were answered with "I cannot make that change to a finished map yet".

## 1.14.0 (30 December 2026)

- **Map effects come in waves.** Strikes land at random places all over the map, a few nearly at once and staggered, then a pause. Choose 3, 5 or 10 under "How many at once", or write "in waves of 10".
- **Much bigger rocket bombardment.** 16 rockets in a salvo instead of 8, four salvos nearly at once: about 64 rockets in a wave. And up to 24 places instead of 12.
- **Teleporters: just run in.** Every soldier gate takes you as you run into the blue, from the front or from behind, and you always come out running away from the other gate.
- **Fewer gates, in useful places.** "With teleporters" gives each half one gate from the base to the middle, and where there is room one from the middle to the far side of the map. The same for both teams.
- **Fixed:** an ion strike could come down on a big object, such as a steel gantry. It now looks for open ground.
- **Fixed:** ion strikes keep clear of the places where rockets and other strikes land.
- **Fixed:** some ring gates did nothing when you ran in, or sent you straight back.
- **Fixed:** a soldier who went through a tank or harvester gate came out high in the air and died.
- **Fixed:** a harvester on its way home through its gate could be stopped in the sky, fall and blow up.
- **Fixed:** a guard tower could be placed on top of a base gun, "a tower inside a tower". Plants, strikes and gates now keep clear of the guns too, and every new map is checked for it.

## 1.13.0 (30 December 2026)

**New**

- The map maker now plans the harvester road and Tiberium field first, then builds everything else around them.
- Harvester gates sit in the main way into the base, covered by at least two guns.
- The harvester path is tested with a real truck's turning circle before the map is made.
- Every map is checked for clear tunnel entrances.
- Every turret is checked to have a clear view of a way into the base.

**Fixed**

- Tank gates and harvester gates made with 1.12 or older looked right but never moved anybody. They do now.
- Soldiers can run straight through the blue gate without a key (E still works too).
- Harvesters no longer get stuck beside the gate. The map told the game the wrong number for their road, so the game could not find it and they drove straight ahead. Now they follow the road into the gate.
- Nothing blocks a tunnel doorway anymore: barbed wire, crates, and trees used to get in the way.
- Turrets no longer end up behind a hill where they can't shoot anything.
- Ferries, trawlers, lifeboats, buoys and lake cabins only stand at the water's edge.
- The gates glow again.
- Made an older map with tank or harvester gates? Make it again with this version: the gates of older maps stay as they were.

## 1.12.0 (30 December 2026)

- **Add things to a map you already have.** A Tiberium silo, a repair pad, guard towers and turrets, or one of 66 base yards, in any finished `.mix`. Both teams always get the same, each as far from its own buildings. Your old map stays.
- **Say where.** "Add a Tiberium silo between the GDI Power Plant and Refinery" works as it stands. So does pressing "Add to both bases" and clicking on the map: you see both places before anything is built.
- **Or draw it.** Take a picture the map maker made of your map, put a circle, a cross or a picture of a silo on it, and drop it in. A piece of the picture or a screenshot works too. No AI is needed. A picture from inside the game is not understood, and the map maker says so.
- **It looks for a good place first:** flat, free, not on the way of the harvester, not where players appear, and with room for a tank to pass. If one team has no such place, nobody gets it, and you are told why.
- On the command line: `node map.mjs edit <map or file.mix> add="silo" where="between power plant and refinery"`.
- **Put right:** "add ... to C&C Field" while another map was open is now about Field.

## 1.11.2 (30 December 2026)

- **Put right: maps with Tiberium silos, tank gates or harvester gates stopped the game while loading** ("Object ID collision found, unable to continue"). Two objects had one number. New maps are right by themselves.
- **For maps you already have:** open the map and press "Repair it", say "this map crashes when loading", or run `node map.mjs edit <map or file.mix> repair=yes name=<new name>`. It takes a second, and only the numbers change.
- **A sharper check.** It now compares every moving part with every object, as the game does. All maps of the game pass it.
- "Put it in the game" refuses a map with this fault and tells you what to press.
- Tried in the real game this time: a repaired map loads, and you can walk in it.

## 1.11.1 (29 December 2026)

- **Put right: a good map with low tunnels could be turned away.** The check of the hidden parts looked from 4.5 m above the floor, which in a low tunnel is inside the rock over its roof. It looks only from where a camera can be now. The maps themselves were fine and need no new build.

## 1.11.0 (29 December 2026)

- **Fifteen new shapes, 47 in all:** star, crown, wheel, ladder, clover leaf, lightning bolt, arrow, crescent moon, infinity loop, honeycomb, eye, fishbone, dumbbell, pitchfork and castle ring. Each was laid out as a whole map in at least two lands before it went in.
- **The page for a new map is easier to read.** Seven tabs instead of one long page: Land, Shape, Bases, Places, Ground, Teleporters, Effects. Under each name you see what you have chosen.
- **You choose a shape from a picture.** Every shape is a small plan from above: gold is GDI, red is Nod, light is open ground.
- **Every map effect says what it does** before you press it.
- **Put right: a good infantry map with Tiberium silos was turned away.** The check of the base defences counted the silos as base buildings, and made the map maker build it again for nothing.

## 1.10.0 (29 December 2026)

- **Maps run smoother and look the same.** The game no longer draws what stands behind walls and hills. No texture, model or plant was changed. It happens by itself in every build, so a local AI needs no extra step.
- What it saves: 4 to 16% of the drawing at the fullest place of a map, up to a quarter at a usual place. A city gains least. This is counted, not measured in the game.
- **For maps you already have:** press "Make it run smoother", say "this map lags", or run `node map.mjs edit <map or file.mix> faster=yes name=<new name>`. Your old map stays.
- **Three new checks on every map:** nothing a player can see is missing, not one point of the picture is lost (60 full-size views from random places are counted point by point), and the fullest view is light enough to draw. A map that is too full is thinned out once and built again.
- Flying maps get their own table, worked out from the air too.
- **No falling snow.** A player told us that falling snow kills the frame rate. New maps carry no weather at all. For a map you have, press "Switch off weather and effects", say "switch off the snow in Snowy", or run `node map.mjs edit <map or file.mix> effects=no name=<new name>`. It works on any `.mix`; your old map stays.
- **Map effects.** Six things that come down all over the map, outside the bases, and hurt both teams but not the base buildings: an ion storm, a rocket bombardment, a meteor shower, air strikes by an A-10, Tiberium gas shells and nuclear strikes. Press them on the main screen, write them in the wish, or put them into a map you have ("Add a map effect", or the commands `storm`, `rockets` and `strike kind=`).
- **All of it is in the map file.** Players download nothing. A check reads the finished file and fails if a model, a film or a sound is neither in it nor in the game.
- **A list of everything.** "Things to find on the map" opens a list of 291 to 405 things for the land you chose, with a search. Tick what you want. It grows by itself when something is added to the package.
- **The lay of the land.** Eleven drop-down lists: shape of the map, kind of base, gate, tunnels, tunnel mouths, high ground, bunkers, Tiberium, middle road, cover and open ground.
- **A gate for harvesters.** The harvester drives through a ring gate to a far Tiberium field and back, under the guns of its base. Choose Infantry, Tanks or Harvester and the places in the window. It needs much room: only about half of the maps have it, and you are told when yours does not.
- **A lighter city.** `node map.mjs city "grand theft light" name=<new name>`: the same city with fewer shops, parked cars and trees. A sixth less to draw at its fullest place.
- **Put right:** names of things no longer change the land ("a jungle hut" in a hill village), "tank gates" is no longer also heard as a guarded cave, and the answer says which effects are in a map.
- Maps with ring gates from 1.8.0 and maps with silos should be built again.
- Nobody has played the effects or the harvester gate in the game yet.

## 1.9.0 (29 December 2026)

- **Tank gates.** The blue ring gate, big enough for a Mammoth. The back is the same as the front: drive in from either side, and the tank drives on out of the other gate, still heading the same way. Soldiers can walk in too.
- **Ask for them** ("a desert with tank gates", "a teleporter for tanks from the base to the south side"), tick "A big gate for tanks" in the window, or add `tanks=yes` to `node map.mjs teleporter <map> from="base" to="south" name=<new name>`.
- **A tank gate makes its own room.** It needs 26 m of level ground on both sides, and no map has that left over. So it cuts a level plot into the ground, off the harvester roads and out of the bases' walls.
- **Every finished map with tank gates is tried**: a Mammoth is moved up, across and down both ways, and nothing may be in its way or where it comes out. Nobody has driven through one in a game with players yet.
- **Put right: the blue of a ring gate was a wall.** What we draw as light or as water to wade in was made solid when the map was packed. Now you walk into it, as it was meant.
- **Put right: copied parts shared a number.** The game tells the players about a moving part by its number. Silos had the number of the refinery. Every part has its own now, and a new check looks at it. A map with silos should be built again.
- **Put right: the gate form could wait for ever.** On a map without pictures to click on, "Trying the ground there..." stayed. It gives its answer now.

## 1.8.0 (29 December 2026)

- **Teleporters: ring gates.** A dark ring with amber lamps and a blue surface. A soldier walks into the blue, presses E and steps out of the other gate. It works both ways.
- **Ask for them** ("a green valley with teleporters") or press the button on the main screen. Each half of the map gets two gates: one outside a way into the base, one far off near the middle.
- **Choose where a gate leads.** In a wish ("with teleporters from the base to the castle"), in the window (click two places on the map of a finished map), or with `node map.mjs teleporter <map> from="base" to="castle" name=<new name>`. The map you had stays as it is.
- **Players download nothing.** The gates are made from the game's own ladders, and the server moves the player, so everybody sees the same.
- **Both teams get the same** (or one pair for everybody, with `both=no`). Any player may use any gate. Vehicles cannot.
- **If a place has no room the answer says why**, and a new map gets its gates in the usual places instead.
- **Every finished map with teleporters is tried**: each gate leads to the other one and back, the ground in front of it is free and level, and both can be reached on foot. Nobody has used one in a game with players yet.

## 1.7.1 (29 December 2026)

- **No lines in the ground.** Every finished map is now read with its real textures and light, and fails if two pieces of ground meet in a hard line. The check found real ones: the ground stopped in one straight edge at every tunnel mouth. The ground and its daylight now run in over the tunnel floor and thin out.
- **Grass on the cliffs.** Tufts grow where soft ground meets stone: green grass, frosted grass in snow, dry straw in deserts, weeds in cities.
- **Green lands have the stone cliff** with grass running over it.
- **Infantry only maps.** Power Plant, Refinery and Barracks or Hand of Nod, no vehicles to buy. The harvesters still drive.
- **More on the main screen**: twelve lands with new pictures, full bases or infantry only, the shape of the map, what stands beside the roads, and Tiberium silos.
- **Every build counts what is in the map.** The result and the window say how full it is, in percent of what we allow. A map that is too full is thinned out and built again by itself: no tufts, half the plants.
- **Texture packs.** Download "C&C Renegade Textures" from ModDB and run `node map.mjs textures "<the zip>"`. Sets that look better than the game's come first, equal ones take turns. The pictures are not in this package. Ask their makers before you share a map that uses them.
- **The AI on your computer picks the pictures of the main screen**: `node map.mjs landpicture "<land>" map=<name>` finds eight views and marks them. The guide says how to cross-check its choice.
- **Better photographs**: a real sky for day, dusk and night, and the camera no longer stands inside a hill, which drew bright streaks.

## 1.7.0 (29 December 2026)

- **Tiberium silos.** Ask for them ("a desert canyon with tiberium silos in the bases") and each base gets one beside its Refinery: gold for GDI, red for Nod, in the pictures of the game's own buildings, with green Tiberium behind the windows.
- **A silo is a real building.** It has its name, its health bar and its voice lines. It gives every player of the team 1 credit a second while the base has power. It burns when it is hurt, and goes dark and smokes when it is destroyed. An engineer can repair it.
- **It is easier to destroy than the big buildings**: it has no rooms and no terminal, so its wall counts as the terminal does. A base is only beaten when the silo is gone too.
- **Pipes run to the Refinery only when the silo stands right beside it.** You can drive under them.

## 1.6.2 (29 December 2026)

- **Level Editor: rooms no longer stand beside their buildings.** The ground of the game's own maps marks where each room goes, and the editor put a second set of rooms there. In a changed Hourglass that was 12 m beside the walls. The editor files no longer have those marks. Press the button again, or run `editor <map>`, to write the files anew. The playable `.mix` was right all along, and maps the map maker creates never had this.

## 1.6.1 (29 December 2026)

Found by giving Qwen 3.5 and Neutrino-2 the same ten hard requests. The program now does these itself, so they work with any AI:

- **A question gets an answer.** "How do I put a map into the game?" used to build a map.
- **"Like the last one but better" is asked about**, not guessed.
- **What you do not want stays out.** "No water, no bridges" is kept when the AI forgets it.
- **Requests in other languages.** The AI has to write the wish in English, which is all the builder reads. A German request lost its snow, night and castle.
- **The front page offers only what fits together**: one big place in the middle, one room under the hills, and two more. Before, you could press a launch pad, a reactor and a station, and got one of them.
- **"No caves" means no caves.** A cave mine was still added as a room.
- **A castle and a bridge want the same place.** The report now says that the bridge was left out.
- A launch pad and a lab: you now get both.
- **It says what no map can have**: other gravity, a race, new vehicles. It also says that it never deletes a map.

## 1.6.0 (29 December 2026)

- **A new front page.** Make a map by pressing pictures: eight lands, day, dusk or night, and up to four things such as a castle, a bridge or a crashed ship. The line at the bottom always says what will be made. Your own words and pictures still work as before.
- **Your maps are on the left with a picture each.** Look at any of them while a new one is being made.
- **A finished map fills the page**, with its buttons beside it: put it in the game, make a flying version, put it in the Level Editor, open its folder.
- **While it works** you see each step and the time, and you can stop it.
- **The breakdown names the right land.** A jungle or a rocky map was called a city.
- **Rock patterns meet in every cavern.** In a room inside a cavern the wall did not follow the roof, and such a map failed its last check.
- Shorter, plainer answers when a change cannot be made.

## 1.5.0 (29 December 2026)

- **Flying maps.** Any finished map can get helicopters: one from the game, one from another player, or your own. Drop the `.mix` in and press **Make a flying version**, or type "swap the buildings for their flying variants". Both teams can then buy helicopters, every base building gets the ramp to its roof from the game's own flying maps, and an unseen lid keeps the helicopters over the map. A ramp that would stand in a rock or in the harvester's way is left out, and it tells you. Your file is copied, never changed. By command: `edit <map or .mix> flying=yes name=<new name>`.
- **A map you open is the map you talk about.** Asked to change an opened map, it used to say it had no tool, or made new maps nobody asked for. The page now shows which map is open. A change it cannot make yet gets a plain answer and no map.
- **Much better pictures of maps you open.** They showed the ground as one plain rock, without shadows, and trees as solid green shapes. Now you see the real rock, roads and grass, light and shadow, and leaves.
- **Level Editor: the light and shadow are back.** On Windows the pictures of light and shadow lost their folder, so the ground of maps such as Hourglass looked flat and ugly in the editor. Press the button again, or run `editor <map>`, to write the files anew.
- Repair pads of a changed Hourglass are now in its Level Editor files too.
- A changed Hourglass now shows up in the window, with its pictures.

## 1.4.1 (29 December 2026)

- **Local AIs make fewer mistakes.** Found by giving Qwen 3.5 and Neutrino-2 the same jobs:
  - An AI that keeps reading lists and never starts still ends with a map: the program builds it from your own words.
  - Asked for one map, it is stopped once before it makes more.
  - A look that does not fit your words is not used: a volcano no longer turns into a desert.
  - The report is written by the program when the AI forgets it.
- **No bank or city street on a volcano**, unless you ask for one.
- **Neutrino-2 can be used** on a Mac with Apple silicon. It cannot look at pictures; an AI like that now says so in plain words. How to connect it: README.md.

## 1.4.0 (29 December 2026)

- **A new window**, in the colours of Renegade: GDI gold, Nod red, and Tiberium green while it works.
- **You see your map in the window.** The overview comes first, then both bases and the best places, one by one as they are taken. Press a picture to fill the screen. `album <map>` does the same without the window.
- **Drop a `.mix` on the page**, from the game or from another player: it shows the pictures and the breakdown of what is in it, and writes its Level Editor files. Your file is copied, never changed.
- **Level Editor files with every map**: the `.lvl` and everything it needs, in `level-editor/` beside the `.mix`, with a READ-ME that says what each file is. A button puts them in the Level Editor of your game. `editor <map or .mix>` makes them for older maps. Tried in the real editor: a map opens with its ground, buildings, spawners, scenery, harvester routes and sounds. Not tried yet: a new `.mix` exported from the editor.
- **It says where everything is saved**, under each map and in Settings.
- `read` now finds the right ground in maps of the game that have two ground models, such as Field.
- START-HERE.pdf has three new pages about all this.

## 1.3.0 (28 December 2026)

- **START.bat**: double-click it on Windows. It asks before it installs Node.js, Ollama and the AI model if they are missing, then opens the map maker.
- **A chat window**: type what you want and drop a picture in, a plan you drew or a photo of a place. A menu picks the Ollama model, and a button downloads qwen3.5:9b if you do not have it. The first time it finds the game and sets itself up; **Settings** changes the game folder and the address of the AI. It shows the progress, shows the finished map from above and puts it into the game. It runs on your own computer only. Without START.bat: `node map.mjs window`.
- `setup` now ends by saying what to do next.

## 1.2.0 (28 December 2026)

- **Whole cities.** `city "grand theft" name=...`: 816 x 338 m, two bases, 24 blocks, a river with two bridges, a road tunnel under it, tram rails, crossings, lights, a town hall square, a park, building sites with a crane and bulldozers, a railway station, a battlefield with wrecks. People can drive the cars. What stands in each block is a list of words in `presets/cities.json`: `guides/CITIES.md`.
- **The map breakdown tool.** `read <map.mix or name>` takes a finished map apart, also the game's own: size, buildings, guns, what appears where, ways for tanks, objects, textures, and a picture from above.
- **54 buildings to walk into without drawing one**: `presets/buildings.json`, from a library to a car showroom, all furnished. More drawn ones: town hall, mosque, park, town centre, night club, casino, sauna, swimming pool and others. `building "<name>"` photographs any of them.
- **Small bases**: only Power Plant, Refinery with Tiberium behind it, and Barracks or Hand of Nod, with two guns at the entrance. The harvester still comes.
- **Players start inside the buildings of their own base and nowhere else.** The spawn check now looks at every start point in the finished map and refuses one that is outside, in the city or on the wrong side.
- **Power-ups that move about**: health, armour, ammunition and weapons appear in shops and on street corners, the same for both teams.
- **START-HERE.pdf**: the guide for a person, from downloading Ollama to a finished map, how to use a picture, and a catalogue of everything in stock. Made from `guides/start-here.html`.
- **`guides/WORK-LIKE-THIS.md`**: how to make, check and mend a map, step by step, for any AI.
- **The gap rule.** `gaps` finds places where you can see through a built object, and every map is now checked for it: nothing with a gap gets into a map.
- **Faster building.** What is hidden of each object is worked out once and kept in `data/cache`.
- **Lighter objects.** Faces that nobody can see are no longer in the file, and small round things have fewer sides. What somebody could still see through a slit or at a corner stays. The city went from 645,000 to under 480,000 layers.
- A map name can have any length; `map=C&C_<Name>` is used exactly as written.
- The walking test no longer takes a pillar for a hole, and the review pictures can show packed .tga textures.
- **The bar in a city is a real bar.** It was a broken front with a wall behind the door. Now the door stands open, there is glass on each side you can look through, and tables, chairs, stools and a bar inside.
- **Four more places to walk into in a city or a town**, built the same way: an all-night diner, a food shop, a self-service laundrette and a games arcade; and a bar and an arcade side by side. Ask for them by name.
- New material for made things: `X.pane`, glass that shows what stands behind it. The review pictures show it too.

## 1.1.0 (28 December 2026)

- **A map from a drawing.** `ask "..." picture=plan.jpg`: an AI on your own computer that can see reads the plan, the program turns it into metres, builds the map and says what is as drawn and what is not. `drawing` only looks. Plans can be corrected or written by hand.
- Sides that answer each other turned half round (blue Tiberium north for one team, south for the other) by the lake.
- `guides/THINK-LIKE-THIS.md`: how Claude thinks from a drawing to a map, written down for any local AI.
- **The check of the spawn points is real now.** The old one could not fail. Every point must be in the level, on a floor, with room to stand; every building of both teams needs three; Nod's airstrip crew comes to life in the control tower, never on the runway.
- Review pictures show what stands on one side only, for both teams.
- `drawing exam`: any model takes a reading test: it reads the example drawings and gets points for what it saw, missed and made up. The reader also works with the small `qwen3.5:9b`.
- Ways into the ground by the lake: one stone for every wall, a straight top edge, no bare rock over the door, and level ground in front. A new fault, "the ground lies ... m high across the way into the ground", stops any map where it happens again.
- Every crystal lights its surroundings in its own colour, and blue Tiberium has blue ground.
- The check for holes in the ground follows the real ground, looks at the hills of both sides, and no longer takes the floor of a barn for a hole.
- Nothing is put down in the water, and boats, jetties and harbour things stand within 12 m of a real shore. Every plant is held against the finished ground of its own side.
- The report of a drawing no longer says "as drawn" of rivers, waterfalls or a hall that nobody drew, and says so when a frozen lake was asked for: the lake is open water.
- A drawn bunker in a city map is now a pillbox by the road (it was left out). No fir trees round a waterfall in a desert or a city.
- **Bases are plain.** Buildings, defences, a gate and lights. Cranes, racks, tanks and huts come into the yard only when a base style is asked for ("a repair yard base", `base=airbase`).
- The lake barn has a floor and no bushes in it; the corn store stands on a base of stone.

## 1.0.0 (28 December 2026)

First version as a package of its own.

- Set up from your own copy of the game with one command and one `config.json`. No game files are included.
- One sentence becomes a finished map: `node map.mjs make`, or `node map.mjs ask` with an AI on your own computer (Ollama, or any program with an OpenAI-style address).
- More than 30 checks on the finished file, automatic repair, and pictures of every place.
- Folders for guides, presets, rules, textures and tables, so more can be added: `guides/ADDING-THINGS.md`, `guides/UPDATING.md`.
- What was asked for and is not on the map is named by the program itself, not left to the AI.

Not known yet: how the maps play. No map made with this version has been played by people.
