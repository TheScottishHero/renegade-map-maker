# For the AI that uses this package

A small model on this computer: follow `LOCAL-AI.md` instead, it is shorter.

Use the one command and read the JSON it prints. Do not open the big folders: details are in `logs/<name>/`.

    node map.mjs doctor                         is everything here?
    node map.mjs ideas | shapes | themes | places | cards
    node map.mjs make "<wish>" name= shape= theme= time= tries= ai=local|antigravity
    node map.mjs design "<wish>"                layout only, about a minute
    node map.mjs build <name>                   turn a layout into a map and check it
    node map.mjs check <name>                   check it again
    node map.mjs explain <name>                 why it failed and what to do
    node map.mjs tanks <name>                   how a finished map drives
    node map.mjs pictures <name>                photographs to look at
    node map.mjs landpicture "<land>" map=<name>  8 views for the main screen, marked by the AI; you cross-check, then use=<n> (guides/LAND-PICTURES.md)
    node map.mjs textures "<pack.zip>"           read a texture pack from this computer (guides/TEXTURES.md)
    node map.mjs album <map.mix | name>         the whole map, both bases and the best places, a dozen pictures to show a person (output/maps/<name>/pictures/)
    node map.mjs editor <map.mix | name>        the files for the Renegade Level Editor (level-editor/ beside the .mix; every build writes them by itself)
    node map.mjs read <map.mix | name>          takes a finished map apart: what is in it, where, and how tanks get across (output/read/<map>/REPORT.md)
    node map.mjs city "<plan>" name= map=       a whole city from presets/cities.json (guides/CITIES.md)
    node map.mjs gaps [<map> | <object>]        can anybody see through an object we built? One map, one object, or all
    node map.mjs building "<name>"              photographs one building inside and out, and tries to walk into it
    node map.mjs edit <map or .mix> faster=yes name=<new>   the same map, less for the game to draw. New maps have it already
    node map.mjs edit <map or .mix> remove="trees" where="Nod base" name=<new>   takes out trees, plants, rocks, crates, lamps or guns; move="tree" where=x,y to=x,y; wall=Nod like=GDI (or by=8) makes a base wider; list=yes shows what is there; do="<a sentence>", also "swap the refinery and the power plant", "move the repair pad next to the barracks", "move the turrets 8 m north"
    node map.mjs edit <map or .mix> flying=yes name=<new>   any finished map with helicopters, roof ramps and an unseen lid, all else the same
    node map.mjs edit <map or .mix> add="silo" where="between power plant and refinery"   a silo, repair pad, "2 guard towers" or a base yard for both bases of any finished map. Also where=refinery, where=12,-190 or picture=<marked picture>; try=yes only tells the places
    node map.mjs edit hourglass name=<new>      the game's own Hourglass with a repair pad in each base and guard towers, all else the same (guides/EDIT-A-MAP.md)
    node map.mjs structures | pieces            ready scenes, tunnels, gates, bases
    node map.mjs routes <shape>                 a ground plan as a picture
    node map.mjs brief "<wish>"                 how a wish is read, builds nothing
    node map.mjs foreman                        gives the local model its open tasks
    node map.mjs ask "<request>"                a model on this computer does the whole job
    node map.mjs workshop <kind> "..."          the local model makes something new (thing, scene, base, land, outline); workshop drills = its practice, with the pass rate
    node map.mjs test | pack

## Rules

1. A map counts only when `ok` is true. Never call it finished, or playable, before a person has played it.
2. Never loosen a check to get a pass. Find the cause.
3. Every build gets a new name. Never overwrite a map.
4. Not one open field: narrow bent roads, arenas and at least two tunnels. A base has three ways in: gate, front tunnel, back road (`routes-check.mjs`). Draw new ground plans in `presets/shapes.json` and look at them with `node map.mjs routes <shape>`.
5. Both bases stay the same; the ground between them differs left and right, and must stay fair (`halves-check.mjs`). Nod: Obelisk and 2 turrets. GDI: Advanced Guard Tower and 2 guard towers. Only a city has small bases: three buildings and two guns each (`guides/CITIES.md`).
6. Only things that belong: `rules/theme-fit.json` decides.
   **Textures: the best one for the land.** Green land keeps the game's stone cliff. Of a texture pack on this computer (`node map.mjs textures`) only the sets marked better come first; equal ones take turns with the game's own. Never mix two sets, never change the textures of the base buildings: `guides/TEXTURES.md`.
7. Every place needs a purpose: `guides/ROADMAP.md` says what belongs where. Kitchens, beds and wash rooms go in houses and castles, never in a tunnel. Do not scatter objects at random. One map tells one story: a new scene from the past, from space or from the railway gets a `story` (`presets/structures.json`).
8. A new map gets a layout of its own: never copy a map of the game for it. But "use the original map and change ..." means that very map with only the change, under a new name: `guides/EDIT-A-MAP.md`.
9. `data/`, `output/` and `logs/` stay on this machine. Share only what `pack` makes.
10. The game's own files are read-only.
11. Players start inside the buildings of their own base and nowhere else, on every map. The program places them; `check-spawns.mjs` reads the finished map and refuses any other place.
12. **No gaps.** Nobody may see through an object we built. Every map is checked for it. After drawing or changing an object: `node map.mjs gaps <object>`. After changing how objects are drawn: `node map.mjs gaps` for all. Mend the drawing, never the check: each side needs a face, and its corners run against the clock as you look at it from outside.
13. **No lines.** No hard line where two pieces of ground meet, on any map: `line-check.mjs` reads the finished map and fails it (`guides/TEXTURES.md`). Mend the builder, never the check.
14. **Infantry only** when the wish says so ("infantry only", "no vehicles"): Power Plant, Refinery and Barracks or Hand of Nod. The program takes the War Factory and the Airstrip away, leaves their yards empty and lets the harvesters drive from there. Do not move buildings yourself (`infantry-map.mjs`).
15. **Teleporters** only when the person asks. The blue ring gate is the only look for them. "with teleporters" puts them in the usual places; "with teleporters from the base to the castle" puts them there; for a finished map use `node map.mjs teleporter <map> from="base" to="castle" name=<new name>`, and without `from` and `to` it lists the places of that map. **A gate for tanks** is the same ring, big enough for a Mammoth: "with tank gates", "with a teleporter for tanks from the base to the south side", or `tanks=yes` with the command. It cuts its own level ground, 57 by 18 m, so say so when somebody asks why a cliff is gone. If `askedButLeftOut` names the gates, tell the person why. `teleport-check.mjs` tries every gate in the finished map. Never move a gate by hand; why is in `guides/LESSONS.md`.
16. **Read `load` in the answer of every build.** It counts what the map asks of the graphics card: 100% is the most we allow. Over it, the build takes the tufts and every second plant away by itself and builds once more (`thinned` says so). "Nearly full" (over 85%)? Add nothing more; for the next one ask for fewer places.
17. **Map effects** (`storm`, `rockets`, `strike kind=meteor|gas|airstrike|nuke|barrage|napalm|eruption|volcano|quake|mines|supply|vehicle|gunship|teamship|mutants|power`, with `switch` or `trigger` for one a player starts; for online play say trigger: the game passes E on a console on only for the player who hosts) only when the person asks, three at most. They come in waves at random places; "in waves of 10" or `wave=10` sets how many nearly at once (1 to 10; nuclear strikes always one by one). Answer from `mapEffects`: it says what is in. Everything must be inside the `.mix` or in the game as it is sold: `sky-strike-check.mjs` and `map-event-check.mjs` prove it. New ones: `guides/MAP-EFFECTS.md`.
18. **No falling snow, rain or ash.** It kills the frame rate in the game. A snowy land is white ground, not weather. For a finished map: `node map.mjs edit <map> effects=no name=<new name>`.
19. **A choice said outright** is written `Gate of the bases: pillbox gate.` or `Tunnels: none.` Keep such lines word for word in the wish: the program reads them exactly, nothing else hears them.
20. **Smooth, and nothing lost.** Every build ends with `faster-map.mjs`: the game is told what cannot be seen from where. You do nothing for it. Never win speed by making textures smaller or by hiding what a player can see.
21. **Every moving part and every game object has a number of its own.** Two with one number and the game stops while loading ("Object ID collision found"). The build gives the numbers and `own-numbers-check.mjs` reads them from the finished file. An older map that stops: `node map.mjs edit <map or file.mix> repair=yes name=<new name>`.
22. **The harvester comes first.** On a map with harvester gates the ground for its gates, its field and its turns is kept before anything else is placed (`reserveField` in `harvester-gates.mjs`), and every later step keeps off it. A harvester is a truck: it needs 24 m to turn round, never a sharp corner in front of a gate. Older maps with gates: make them again.
23. **Nothing in a tunnel entrance.** Wire, crates, trees and tanks stay out of every doorway, with room to walk round (`clear-doorways.mjs`; it runs last, and again at the start of every build). To look at a design: `node source/tools/map-studio/clear-doorways.mjs <name>`.
24. **Where things belong.** Consoles and power-ups go inside houses, never on open ground. Each cannon has a hill of its own, away from the others. Nothing that smokes goes under the ground. One odd statue alone is not a scene. The program does this by itself; when you move or add something, keep to it.

How to work, step by step, and how to mend a fault: `guides/WORK-LIKE-THIS.md`.

## How a map is made

wish → `expand.mjs` (theme, shape, choices) → `compose.mjs` (bases, tunnels and the middle once; then the west half and the east half apart, joined at the middle) → `field-dress.mjs` and `fit-out.mjs` (scenes, rooms) → `settle.mjs` (stands every object on the real ground) → the builder → 36 or 37 checks on the finished file → `repair.mjs` (takes out a prop that still fails, with its twin, and builds once more).

## Rules for a new outline

- The front wall of a base (`WALLS` in `compose.mjs`) may only change north of y 66: turrets and the closed-front check stand on the rest.
- One very wide mountain in a desert needs `"crags": true`, or players climb it and get stuck.
- After any change to a wall or shape, lay out several old shapes too, not just the new one.

## When a check fails

First `node map.mjs explain <name>` (from `rules/fixes.json`). Past faults and their real causes: `guides/LESSONS.md`. From a drawing to a finished map: `guides/THINK-LIKE-THIS.md` (how to think, step by step), then `guides/MAP-FROM-A-DRAWING.md`.

| Check | Look first at |
|---|---|
| props, floating, hanging | `settle.mjs`, then the step that placed the object |
| not where the design put it | a builder step that moves things, such as `place-defences.mjs` |
| stretched texture | `MOUNTAIN`, `CRAG`, `LEDGE` in `network-map.mjs` |
| player stuck | a hollow or shelf in `PEAKS` in `network-map.mjs` |
| open edge | a surface with no side, such as `city-street.mjs` |
| the two halves | `fairness` and `joinHalves` in `compose.mjs`; ground at the middle line: `N.join` in `network-map.mjs` |
| lines in the finished ground | `soft-joins.mjs`; two pictures of one set too far apart, `guides/TEXTURES.md` |
| hard line on the ground | `spread`, `looks` and the seam in `networkMeshes`, `network-map.mjs` |
| objects too bright at night | `HOURS` in `tint-names.mjs` |
| cannot sneak to the Power Plant | a big place blocking the back road, in `compose.mjs` |
| blocks a door, stands by itself | `base-doors.mjs`, `rules/base-doors.json` |
| see through an object | `gaps-check.mjs` names the object and the place; then its drawing in `cool-*.mjs`, or `unseen-faces.mjs` |
| light enough to draw | `draw-work.mjs`, then `lighter-ground.mjs`, `valley.mjs`, `one-mesh.mjs` |
| light enough to draw, in a city | fewer full shops in `presets/cities.json`; `unseen-faces.mjs` already leaves out what nobody sees |
| harvester | `rules/base-solids.json`; make it again with `measure-bases.mjs` |

## Adding things

New ideas, shapes, themes and places are data in `presets/`. New scenes: `SCENES` in `field-dress.mjs`. New rooms: `ROOMS` in `fit-out.mjs`. New built objects: `REAL_PIECES` in `real-pieces.mjs` (drawn round 0,0, front towards -y, 0.3 m into the ground, name of 15 letters at most); where they stand: `presets/real-life.json`. All of them: `guides/OBJECTS.md`. The newer ones are in `cool-*.mjs`, drawn with the ready tools of `cool-draw.mjs` (turned blocks, balls, wheels, lorries, roofs, glow): copy an entry there, that is the quickest way to a good object. Snow, sand, moss and burnt versions come by themselves (`finishes.mjs`). New ground looks: `GROUNDS` in `themes.mjs`, measured with `colour-of.mjs`. What burns, steams or gives light: `ON_PIECES`, `ON_WRECKS`, `FIRES` and `LAMPS` in `effects.mjs` (never a loose flame). See-through check of a new piece: `node source/tools/renegade-builder/piece-gaps.mjs <piece>`. A whole new file of pieces with its scenes goes in with one command: `node source/tools/renegade-builder/hook-pieces.mjs <pieces file> <scenes file>` reports every fault; the same with `--write` puts them in, and refuses while a fault is left. Then `node map.mjs structures guide`. What is heard: `SOUNDS` and `HEARD` in `sounds.mjs`. Words that call a room: `called` in `structures.json`. **Work for the local model:** `presets/local-tasks.json`, run with `node map.mjs foreman`; it marks each map from the design, sends it back once, and keeps the record in `logs/foreman.json`. Before adding a task, see with `design` that the program itself can do it. What grows beside things: `GROWS` in `planting.mjs` (always leaning on something, never alone). What the workshop teaches: `presets/workshop.json`; approved objects land in `presets/things.json`, grounds in `presets/grounds.json`. New tunnel walls: `STYLES` in `cave-dress.mjs`. How a way into the ground is finished: `FINISH` in `way-down.mjs`; what may not stand there: `way-check.mjs`. A new program file the maker opens also goes into `presets/package-files.json`. After any change run `node map.mjs test`, then make one map in each theme.
