# Renegade Map Maker

## [START HERE: the full guide (PDF)](START-HERE.pdf)

<a href="START-HERE.pdf"><img src="pictures/start-here.jpg" height="360" alt="The guide: open START-HERE.pdf"></a>

Every step from downloading Ollama to your first map, how to use a picture, every command, and a catalogue of all themes, buildings, structures and objects.

**[Download the map maker](https://github.com/TheScottishHero/renegade-map-maker/releases/latest)** · [Open the guide](START-HERE.pdf)

Say what map you want, and an AI builds it: ground, tunnels, bases, scenes, then more than 30 checks and pictures to look at. For the Command & Conquer mode of C&C Renegade.

| | | |
|---|---|---|
| ![A valley with waterfalls](pictures/waterfall-valley.jpg) | ![A tunnel into a hill](pictures/mine-entrance.jpg) | ![A hall under the ground](pictures/underground-hall.jpg) |
| ![A city](pictures/city.jpg) | ![Shops people can walk into](pictures/city-shops.jpg) | ![A building site](pictures/city-building-site.jpg) |
| ![A base in the snow](pictures/snow-base.jpg) | ![A shelter in the snow](pictures/snow-shelter.jpg) | ![A tunnel at night](pictures/night-tunnel.jpg) |
| ![A teleporter: a ring gate](pictures/ring-gate.jpg) | ![A tank gate: a ring a Mammoth drives through](pictures/tank-gate.jpg) | |

Maps made with this package, photographed by its own picture tool, not in the game.

## For a person

**Windows, the easy way:** [download the map maker](https://github.com/TheScottishHero/renegade-map-maker/releases/latest), unpack the zip (right-click, Extract All) and double-click **START.bat**. It installs what is missing and opens the map maker: press a land, a time and what should be on it, or write it in your own words, or add a picture, then press Make map. It shows the overview and the screenshots, puts the map in the game or in the Level Editor, and opens any `.mix` you drop on it.

![The map maker with a finished map](pictures/window-map.jpg)

With an AI that can run commands:

1. Install C&C Renegade (your own copy) and Node.js 22 or newer.
2. Download this folder and open it in Claude Code, or in another AI that can run commands.
3. Say: **"Read the README, set this up, then make me a snowy valley at night with a lab and a bridge."**

### With an AI on your own computer (Qwen, or another one that can use tools)

The chat window of Ollama cannot build maps: it cannot run the tools. Use the window of the package (START.bat, or `node map.mjs window`), or type:

1. Open a terminal in this folder and type `node map.mjs setup`.
2. Start your AI program (Ollama, LM Studio, llama.cpp, Basalt). In `config.json`, put its address under `localAi`: Ollama `http://localhost:11434`, LM Studio `http://localhost:1234`, llama.cpp and Basalt `http://localhost:8080`. Neutrino-2 (Mac with Apple silicon: `pip install fermion-research`, then `fermion serve neutrino-2`) `http://localhost:8000`, with the model `neutrino-2`: it follows words well, but cannot look at pictures.
3. Type what you want: `node map.mjs ask "make a snowy valley at night with a lab, a fuel station and a bridge"`

**You have a drawing?** `node map.mjs ask "green valley at dusk" picture="plan.jpg" name=myvalley`. Your AI must be able to see pictures.

**Teleporters?** Say "with teleporters from the base to the castle", or for a map you made: `node map.mjs teleporter <map> from="base" to="castle" name=<new name>`. A soldier runs into the blue ring and comes out of the other one, no key needed. Say "with tank gates" (or add `tanks=yes`) for a big ring that a Mammoth drives through.

**Action all over the map?** Say "with an ion storm", "a rocket bombardment", "a meteor shower", "air strikes", "tiberium gas shells", "nuclear strikes", "an artillery barrage", "napalm strikes", "tiberium eruptions", "a volcanic eruption", "earthquakes", "a minefield drop", "supply drops", "a tank drop", "a gunship", "a gunship for each team", "mutant attacks" or "power cuts". Let a player start it: "an air strike started by a switch" or "started by a trigger spot". They come in waves at random places: add "in waves of 10" for more at once. All of it is in the map file. **Low fps, falling snow?** `node map.mjs edit <map or .mix> effects=no name=<new name>`.

**A whole city?** `node map.mjs city "grand theft" name=mycity`. **Curious what is in a map you have?** `node map.mjs read Under`, or give it any `.mix`. **Trees in the way, base too small?** Open the map and write "delete all trees" or "make the Nod base wall the same as GDI". **Buildings in the wrong place?** Write "swap the refinery and the power plant", or "move the repair pad next to the barracks". **A silo or a repair pad in a map you have?** Open it and press "Add to both bases", or `node map.mjs edit <map or .mix> add="silo" where="between power plant and refinery"`. **Helicopters in any map?** `node map.mjs edit <map or .mix> flying=yes name=<new name>`. **Pictures of a map?** `node map.mjs album <name or .mix>`. **Change it by hand?** `node map.mjs editor <name or .mix>` writes the files for the Renegade Level Editor; every new map has them already, in `level-editor/` beside the `.mix`.

It takes about ten minutes. The map is then in `output/maps/<name>/with-base-spawns/`: copy the `.mix` into the `Data` folder of your game. More: `INSTALL.md`.

No AI at hand? Type the commands below yourself.

## For the AI that reads this

Do these in order. Every command prints JSON: read `ok` first.

1. `node map.mjs doctor`. `ok` true: go to step 3.
2. `node map.mjs setup`. If it does not find the game, ask the person where C&C Renegade is installed and run `node map.mjs setup game="<folder that holds the folder Data>"`. Never download game files.
3. Write the wish from the person's own words: land, time of day, and every thing they named. Pick a new name of one lowercase word.
4. `node map.mjs make "<wish>" name=<name>`. It takes three to seven minutes, so run it in the background.
5. `ok` false: `node map.mjs explain <name>` and do what it says. If no layout passed: once more with a new name and `seed=20`.
6. `node map.mjs pictures <name>`, then open the pictures in `output/maps/<name>/review/` and look for anything ugly, floating or senseless.
7. Tell the person: the name, what is on it, what was left out (`askedButLeftOut`), where the `.mix` is, that it goes into the game's `Data` folder, and that nobody has played it yet.

Before you change anything in the program, read `AGENTS.md`. A small AI without room for all this reads `LOCAL-AI.md`. Everything it can do: `CAN-DO.md`.

## What is in here

| Folder or file | What is in it |
|---|---|
| `map.mjs` | the one command |
| `config.json` | where your game is, and which AI on your computer to use. `setup` makes it from `config.example.json` |
| `guides/` | how things work, what a good map is, what went wrong before |
| `presets/` | the choices: themes, ground plans, places, scenes, ideas |
| `rules/` | what a map must keep to |
| `textures/` | your own textures |
| `tables/` | what we measured from the game, and the OnOeS lists of which model wears which texture |
| `pictures/` | the pictures on this page |
| `source/` | every tool: designing, building, checking, pictures, reviewing, tests |
| `data/`, `output/`, `logs/` | made on your computer and never shared |

Guides: `guides/ROADMAP.md` (what a good map is), `guides/ADDING-THINGS.md`, `guides/UPDATING.md` (adding to this package and uploading it), `guides/EDIT-A-MAP.md`, `guides/THINK-LIKE-THIS.md` (how Claude turns a drawing into a map, for any AI to follow), `guides/WORK-LIKE-THIS.md` (how to make, check and mend a map, step by step), `guides/CITIES.md`, `guides/MAP-FROM-A-DRAWING.md`, `guides/STRUCTURES.md`, `guides/OBJECTS.md`, `guides/TUNNELS.md`, `guides/DESIGN-IDEAS.md`, `guides/LESSONS.md`.

## What every map has

- One of 28 or more ground shapes made of narrow bent roads, arenas and tunnels (a snake, a claw, a maze, a ring...), never one open field, and a different one from your last few maps.
- Three ways into each base: the gate, a tunnel under the rampart, and a back road.
- The same base for both teams. Nod: Obelisk and 2 turrets. GDI: Advanced Guard Tower and 2 guard towers. All run by the computer.
- Built tunnels (4 styles) and a gate (8 kinds), the same for both teams. The base yard is kept plain; name a style (15 kinds, such as "a repair yard base") to fill it. The ground differs between maps of one theme.
- Harvesters that reach their Tiberium, with the road kept clear.
- At least one cavern with a lab, plus furnished tunnels, scenes beside the roads and four or more big places.
- Mountains, rocks and plants that suit the theme.

## What to know

- The two halves share one outline, but each has its own ground and its own places between the base and the middle. The bases, tunnels and the middle strip are the same for both teams. A check compares how far each team walks and drives to the middle, and how much high ground it has.
- The bases are about 500 m apart, tower to Obelisk about 350 m.
- The checks read the finished file. They cannot tell you how a map feels: **a map is only done after someone has played it.**

## Not from EA

This is a fan project, not made or approved by Electronic Arts. Command & Conquer and Renegade are theirs. No game files are in here: you need your own copy of the game. EA has published the game's source code (https://github.com/electronicarts/CnC_Renegade), but not its maps, models, textures or sounds.

The lists of which model wears which texture were made by OnOeS (https://onoes.uk/projects/texturedb/) and are included with permission.
