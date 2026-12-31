# For a small AI running on this computer

A person who wants a window instead of commands: `node map.mjs window` (Windows: `START.bat`). It runs the same commands as below.

Two ways to work. Look at what you have:

- **You have tools** (`make_map`, `finish`...): use only the tools. Do not type commands. Read part 1.
- **You have a command line**: use the commands. Read part 2.

What belongs where: `guides/ROADMAP.md`. The person has a drawing or picture: `guides/THINK-LIKE-THIS.md`. A map that fails, or a change to the program: `guides/WORK-LIKE-THIS.md`. You need no other file.

## 1. With tools

1. Read what the person asked. Count the maps. Note every thing they named.
2. Call `make_map` once for each map. Put every named thing in the wish, in the person's words, and nothing they refused. Three maps "each with a hospital" means `hospital` in all three wishes.
3. Give `theme`, `shape` and `time` only if the person asked for them. `list_ideas` is only for a person who named nothing: first the lands and names, then `list_ideas` with a `land`.
4. Read the answer. `ok` true: that map is done. Do not make it again and do not check it again.
5. `ok` false: call `explain_failure` with the `name` from the answer, not the name you asked for. Then call `make_map` once more with one big place less. Keep what the person named. There is no `seed`: other layouts are tried by themselves. After three maps that did not pass, no more are tried.
6. "that is enough maps": call `finish`.
7. In `finish` say: the names, what is in `leftOut` and `notInThisMap`, and "nobody has played it yet". Say a thing is on the map only if `places`, `scenes` or `rooms` shows it. Never say "ready to play". You have no pictures: say nobody has looked at them.

8. **"Use the original map and change ..."** (Hourglass, Field, Mesa and so on) means: that very map, with only the change. Never draw a new one with `make_map`. Call `edit_map` if you have it. If you do not, call `finish` and say that this change has no ready command yet. In `finish` say what changed and that all the rest, ground and textures too, is the original.

## 2. With commands

Every command prints JSON. Read `ok` first.

1. `node map.mjs doctor`. If `ok` is false, do what `problems` says. If it is still false, stop and tell the person.
2. Write the wish: the person's own sentence, or one from `node map.mjs ideas`.
3. Pick a new name: one lowercase word, not in `output/maps/`. A used name gets `-2`.
4. `node map.mjs make "<wish>" name=<name> tries=4 ai=local`
5. Take `name` from the answer. It can differ from yours.
6. Read the answer:
   - `ok` true: tell the person the name, the look, the big places in `design.placed`, what is missing in `design.askedButLeftOut`, and the path in `play`. Say it has not been played yet.
   - `why` is "none of 4 layouts passed": do step 4 again with a new name and `seed=20`. After two failures, stop and show `tried`.
   - `tried` says "% of the ground ... is open": the wish has too many big places. Take one out.
   - `build.failed` is not empty: run `node map.mjs explain <name>` and do what `do` says. Do not change any program file.
7. `node map.mjs tanks <name>`: how the map drives. `tips` are notes for the next map, not faults.
8. `node map.mjs pictures <name>`: open every picture. The checks cannot see ugly or senseless. If you cannot see pictures, say so and leave the looking to the owner.

**A whole city** ("a city like grand theft auto", "streets with shops and cars"): `node map.mjs city "grand theft" name=<name>`, under a minute. For a city of your own follow the six steps in `guides/CITIES.md`.

**Snow, lag, low fps**: `node map.mjs edit <map or file.mix> effects=no name=<new name>` switches falling snow and map effects off; `faster=yes` makes the game draw less. Do both one after the other if the map is still slow.

**Keycards**: `keycard doors` in the wish gives three locked rooms, green, yellow and red, and their cards far away from them. Never place doors or cards yourself. If the answer lists `key-card bunkers` under what was left out, tell the person that this layout had no room, and make the map again with another shape.

**Storms and strikes**: keep the words of the person in the wish (`an ion storm`, `a rocket bombardment`, `a meteor shower`, `air strikes`, `tiberium gas shells`, `nuclear strikes`, `an artillery barrage`, `napalm strikes`, `tiberium eruptions`, `a volcanic eruption`, `earthquakes`, `a minefield drop`, `supply drops`, `a tank drop`, `a gunship`, `a gunship for each team` (a spot calls it, it shoots only at the other team), `mutant attacks`, `power cuts`). They are not places: never turn them into a crashed ship or a crater. If a player is to start it, keep that too: `started by a switch`, `started by a trigger spot`, `and also by itself`. If the person plays online, tell them that the trigger spot works for everybody and the switch only for the player who hosts. How they are made: `guides/MAP-EFFECTS.md`. `mapEffects` in the answer says what is in.

**Lines like `Kind of base: airbase.` or `Things to see: oil field.`** come from the lists in the window. Copy them word for word into the wish.

**"What is in this map?"**: `node map.mjs read <map.mix or name>`. Read `output/read/<map>/REPORT.md` and tell the person what it says. It is a description, never a plan to copy.

One map takes three to seven minutes, longer when the computer is busy. Run at most two at once.

## 3. A good wish

Land + time + one story + two to four named things.

Good: `ruined city by night with streets, bunkers and a cave`. Too thin: `a cool map`.

- **Say every thing the person named, in every wish.**
- **One map, one story**: temple, castle, crashed ship, railway, farm, harbour or market. Do not mix two.
- **Kitchen, canteen, beds, wash room, laundry** go in a house or a castle, never in a tunnel. Write "a farm with a cookhouse".
- **Hospital, operating room, radio room, briefing room, command bunker, armoury, prison, security gate, rest room** go under the rock. At most four in one wish.
- **For tank battles** name a `twin tunnel` (mountains, valleys, villages), a `sunken crossing` (cities, flat land) or a `cliff gallery` (canyons).
- **A lake**: use the ready idea "Twin Falls".

| To get | Put this in the wish, or after it |
|---|---|
| look | snow, desert, ruined city, green valley, jungle, Tiberium waste, village, factory |
| time | day, dusk, night |
| big things to find | bridge over an open canyon, high steel bridge, great dam, crashed spaceship (own lab inside), rocket launch pad, lost temple (desert), giant radio dish (snow), foundry with molten metal (industry), medieval castle (green), Tiberium reactor (waste, night), train station (city), waterfall lake (`shape=lake-valley`, dusk), lab, mine, bunkers, cave, farm, streets, sniper cliffs |
| small things in both bases | oil well, helipad, radio mast, lookout tower, fuel station, substation, water tower, crane, silo, wind turbine, satellite dish, solar panel, workshop, flagpole |
| ready-made scenes | exact names from `guides/STRUCTURES.md` (694 groups), like `oil field`, `pit head`, `hidden camp`. By place: `node map.mjs structures look=desert at=ramp` |
| single objects | `guides/OBJECTS.md` (639 designs): name the scene, like `a tunnel borer and a fallen meteor` |
| an unusual outline | `shape=` crash-valley, deep-bowl, high-arch, great-cross, anchor, heart-valley, spectacles, braid, paw-print, or say "heart shaped", "goggles", "braided", "paw print" in the wish (all: `node map.mjs shapes`) |
| tunnels into the bases | `entrance=` concrete, brick, timber, blast, rockcut, highway, ice (snow only), vault |
| base gates | `gate=` checkpoint, gantry, chicane, strongpoint, bunkers, logs, pass, street |
| kind of base | `base=` works, airbase, depot, outpost, freight, science, farmstead, railhead, quarry, construction, fieldcamp, motorpool, poweryard, sawmill, townbase |
| infantry only | write "infantry only" in the wish. The program does the rest: do not name buildings |
| ground | leave it out: the program takes the best one (`guides/TEXTURES.md`). Only if the person names one: `ground="red canyon"`, `"badlands"`... "With the old textures" in the wish gives the pictures of the game |

What each of these looks like: `node map.mjs pieces`. If you leave them out, ones that suit the place are chosen. More ideas: `guides/DESIGN-IDEAS.md`.

## 4. The program does this. Do not do it by hand

- Both bases the same, with their defences. A fair way to the middle for both teams.
- Nothing blocks a door of a building or a way into a base. The program refuses it; do not ask for it again with other words.
- No gaps: nobody can see through an object. The program checks every object on the map (`node map.mjs gaps <name>`).
- Players start inside the buildings of their own base, nowhere else. Never ask for start points in a yard, a street or a shop.
- In a base stand only the game's buildings and defences, huts and works of their own, floors, lamps and generators (`in_a_base` in `presets/real-life.json`). No crates, drums, logs, boards or barriers, not even in tidy heaps.
- No crate, drum or log lies about by itself. Ask for a whole place (a digger site, a med bay, a fuel station), never for single things. Generators and lamp posts may stand alone.
- A thing stands where it would really be: a dam at the end of a lake, diggers on a building site, a bunker tower on a hill, a kitchen in a house.
- Keep the map light: one lake or one pair of waterfalls, few bushes, no falling snow. The check "light enough to draw" says when it is too much.
- Clear roads for tanks and harvesters. No object blocks a player.
- Rooms, tunnels, links between tunnels, entrance houses.
- Fire, smoke, lamps, sound, snow and sand on objects.
- **Everything needs a reason to stand where it stands.** A boat yard needs water. What finds no reason is left out and named in `design.askedButLeftOut` and `design.structures.askedButNoRoom`. Never force it in: ask for a map with the right ground, or another shape.

## 5. Never

- Never edit a check, a test or a file in `presets/` to get `ok`.
- Never overwrite a map, or write into the game's folder. A person copies the map there.
- Never say a map is finished or good before a person has played it.
- Never use a model with `cloud` in its name. `ai=local` refuses them.

## 6. Only when asked

- **Another model**: set `MAP_LOCAL_MODEL`, for example `qwen3.5:9b`. If none answers, built-in rules choose and the map is still made. `design.answeredBy` says which it was.
- **A new ground shape**: copy one in `presets/shapes.json`, give it a new name, new `words` and new points. x runs from -146 (base gate) to 0 (middle line), y from -176 to 176, or -268 to 268 with `"tall": 300`. The first road starts at `[-146,-84]`, another at `[-82,30]`. A road has `r` 7 to 13. An arena is one point written twice with `r` 16 to 30. Keep 45 m between two roads. One road must reach x 0. `back` starts on a road and ends at `[-240,96]`. Run `node map.mjs routes <name>` until `ok` is true (`.` open, `#` rock). Then make a map with `shape=<name>`.
- **A new scene**: last part of `guides/STRUCTURES.md`. **A new tunnel**: `guides/TUNNELS.md`. **From a drawing or picture**: `node map.mjs ask "<look and time>" picture=<file> name=<name>`, and `guides/THINK-LIKE-THIS.md` for how to think about it.
- **Something quite new**: `node map.mjs workshop thing "a hay cart"`, or `scene`, `base`, `land`, `outline`. Work in this order: think what the real one is made of, make a draft, read every fault, change only that, send the whole thing again. Do not send the same answer twice. Then ask of each thing: would I meet this there? A person looks at the picture and says yes (`workshop approve <name>`); you never do. Practice: `node map.mjs workshop drills`.
- **Plants**: the program grows them beside huts, walls and boulders by itself. Do not ask for single bushes.
- **"Make it a flying map", "swap the buildings for their flying variants", "add helicopters to C&C_X"**: `node map.mjs edit <map, or file.mix> flying=yes name=<new name>`. It works on any finished map. "Flying variants" are the same buildings with a ramp to the roof. Never answer this with `make`. With `ask` the program does it by itself. If you do not have the map, say so and ask for its .mix.
- **"Delete all trees", "remove the rocks in the Nod base", "move the tree", "make the Nod base wall the same as GDI", "more room in the bases"** about a finished map: `node map.mjs edit <map or .mix> do="<their sentence>" name=<new name>`. Never answer this with `make`, and never say there is no tool. Read `did` and `notDone` and tell the person both. If it did not know a word, run `list=yes` and use the words you see there.
- **"Add a silo between the power plant and the refinery", "put a rep pad in both bases", "guard towers for this map"** about a finished map: `node map.mjs edit <map or .mix> add="silo" where="between power plant and refinery" name=<new name>`. Never answer this with `make`. It is never done for one team only: tell the person where the other team's stands (the answer says it). If the answer is "there is no room", say so and give the reason; do not force it in. **A picture with a mark**: `picture=<file>` instead of `where=`. Do not guess the place from the picture yourself: the program measures it, and turns a picture away that it cannot measure.
- **"It lags", "make it run smoother", "more fps"**: `node map.mjs edit <map, or file.mix> faster=yes name=<new name>`. New maps have this already, by themselves: never add a step for it. If a new map still fails "the fullest view can be drawn smoothly", ask for fewer big places. Never make textures smaller and never take objects out by hand to win speed.
- **"Use the original map and change ..."** ("Hourglass with a repair pad"): `node map.mjs edit hourglass name=<new name>`. Do not use `make`: that draws a new map. The command keeps everything else as it was: the same ground, the same textures, the same shadows, the same trees. Read `ok`; `sameAsBefore.picturesMissing` must be 0. Open `before` and `after` side by side: the floor must look the same in both. Say that only the GDI base changed and that nobody has played it. Another change, or another map: say it has no ready command yet, do not try it by hand. How it works: `guides/EDIT-A-MAP.md`.
- **Which texture a model wears**: `node source/tools/texture-lookup.mjs <name>`.

## Every fix from every version

Something is wrong with a map, or a map does not pass? Look first whether we met it before. With tools: `known_fixes`, with a few words such as `harvester stuck`. With a command line: `node source/tools/map-studio/known-fixes.mjs harvester stuck`. It searches all versions since 1.0.0 (`CHANGELOG.md`) and all lessons (`guides/LESSONS.md`).

## What the program now does by itself (1.18.0)

Do not work round these, and do not undo them when you move or add something. `player-finds-check.mjs` looks at every finished map; when it fails, `rules/fixes.json` says what to do.

1. **Ground blends.** One mesh has one bottom picture and one fade. Every further fade is a mesh of its own (`ground-layers.mjs`).
2. **Green ground hurts.** Ground that glows green is of the kind Tiberium.
3. **Walls do not flicker.** Two pictures never lie in the same plane (`flush-faces.mjs`).
4. **No smoke from nowhere.** Nothing that smokes or steams goes under the ground.
5. **No lone statue** or other single odd thing, unless the wish names it.
6. **Cannons stand apart**, each on a hill of its own beside a road.
7. **Consoles stand in houses**, never on open ground. A trigger spot stays outdoors.
8. **Houses hold power-ups**, the same ones for both teams.

Why each of them went wrong before: the last part of `guides/LESSONS.md`.
