# Fun things to build, and where they go

For any AI or person planning a map. Each row works today: put the words in the wish and the program places it. Pick one big thing people will remember, one hidden thing and one quick risky way. More than two big things makes a map crowded, and the program will leave some out and say so.

## Big things

| Thing | Words for the wish | Best place | How it plays |
|---|---|---|---|
| Open canyon, like Volcano | `an open canyon, tunnels through its walls, a bridge over the canyon` | on the middle line | Tanks use the canyon floor, infantry come out of the walls, snipers hold the bridge. Everyone can be shot from another height |
| High steel bridge | `a high steel bridge between two raised points` | on the middle line, over the main road | Each team drives up its own road. Quick, but seen from everywhere |
| Crashed spaceship | `a crashed spaceship with a research lab inside it` | on the middle line | It broke in two: tanks fight through the break, infantry through the two-room lab in the nose, snipers walk up the wings |
| Rocket launch pad | `a rocket launch pad` | on the middle line | Tanks drive through the flame trench under the engines, infantry fight for the control room, ramps lead to the deck |
| Lost temple | `a lost temple` | on the middle line; desert or old stone | Tanks drive through the gate past the guardians, infantry fight in the crypt, two stairs climb to a shrine with torches that sees both roads |
| Giant radio dish | `a giant radio dish` | on the middle line; snow, mountains | Tanks drive under it, infantry fight in the map room, ramps lead to the deck |
| Foundry | `a foundry with molten metal` | on the middle line; industry | Tanks pass a glowing channel of metal, infantry hold the gallery above them and the control room below it |
| Stone castle | `a medieval castle` | on the middle line; green valleys, old towns | Tanks drive through the torch-lit gate, infantry fight in the undercroft, ramps lead to battlements and a hall with stained glass |
| Tiberium reactor | `a Tiberium reactor` | on the middle line; night, waste land | Tanks drive under a glowing core in two hoops, infantry fight for the control room |
| Railway station | `a train station` | on the middle line; cities | Tanks drive down the track under a glass vault past a waiting train, infantry hold the ticket hall and the gallery |
| Great dam | `a great dam` | on the middle line | A lake behind it, tanks pass at its dry foot, snipers hold the road on top, infantry fight through the machine room |
| Defended bridge | `a defended bridge` | on the middle line | Two towers and one gateway each side |
| Tunnels with pipes and posts | `tunnels full of pipes` | below the main road | Dark and close. Lamps, clamps, steel posts and pipe runs. Tanks still fit |
| Base inside a mountain | `a base inside the mountain` | north or south side | A steel hall with a raised deck each side |
| Tiberium cavern | `a Tiberium cave` | off the main road | Green light, crystals, a place to be ambushed |
| Research lab or mine | `a research lab`, `an old mine` | off the main road | Rooms with something to find |
| Waterfall | `a waterfall` | at the foot of a tall cliff | A landmark you can see from far away |
| High overlook | `a high overlook`, `sniper cliffs` | over a road the enemy must use | One path up, on your own side |

## Ground shapes taken from what makes famous maps work

Take the reason a map is fun. Never trace another map, and never use another game's files.

| Shape | What it borrows | Good with |
|---|---|---|
| `three-lanes` | three lanes with wild cuts between them: nobody can hold all three | canyon in the middle lane |
| `twin-forts` | two forts facing each other: over the bridge, under it, or the long way round | high steel bridge |
| `horseshoe` | a long curve for tanks and a risky short cut across its mouth | wrecked convoy, hidden tunnel |
| `crash-valley` | a wide bowl round a crash site, narrow cuts in, a long way round behind the hills | crashed spaceship |
| `dam-valley` | one broad valley with a great wall across it, and a thin mountain road round it | great dam |
| `box-canyon` | the classic two-base valley: a hill in the middle, caves in the walls | high steel bridge, old mine |
| `long-mid-short` | long for snipers, middle for the brave, short for the quick | street, bunkers |
| `serpent`, `claw`, `canyon-maze`, `hourglass` | narrow roads that bend, so you never see the whole map | canyon, tunnels |
| `ladder-shape`, `honeycomb`, `fishbone` | many side ways and dead ends, so nobody is safe from the side | cover, small camps |
| `wheel-shape`, `star-shape`, `clover-leaf` | every road meets in one open middle | something worth holding there: reactor, radio dish |
| `dumbbell`, `infinity-loop` | a fight before each base, then a rush through one narrow bar | high ground at the bar |
| `castle-ring`, `eye-shape` | roads round one great block, and a way straight through | castle, temple |
| `crown-shape`, `pitchfork`, `arrow-shape`, `crescent-moon`, `lightning-bolt` | one long way with its own outline, and a second that is short | towers, overlooks |

For an outline nobody mistakes for another map: `deep-bowl`, `high-arch`, `great-cross`, `anchor` and `heart-valley` reach 80 m further north or south than the rest and leave out the ground they do not use.

All shapes: `node map.mjs shapes`. Ready ideas with a wish written out: `node map.mjs ideas`.

## Three questions before you build

1. What picture will people remember? Put it where both teams see it.
2. What does the quick way cost? It must be watched, narrow or loud.
3. Where can somebody be clever? Give them a tunnel, a back road or a high place.

## Ways into a base (every map)

- Tanks: the gate, the front tunnel (12 m wide) and the road round the back. At least two must be drivable, or the layout is refused.
- Infantry: a 4 m wide rush tunnel, too narrow for a tank. It starts by the back road and comes out behind the base through the crystal cave.
- Tunnels are built, not just holes: `concrete`, `brick`, `timber` or `blast`, with a front at each end, matching walls, floor and lamps inside.
- Check one design: `node source/tools/renegade-builder/tank-ways.mjs <name>`

## What makes a place believable

Ask what the thing is for, who put it there and how it got there. The campaign maps do this everywhere: mine frames where rock is loose, buttressed walls where a base ends, pipes that go somewhere.

| Thing | Where it belongs | Not |
|---|---|---|
| substation, power line | by the Power Plant, along a road | alone on a hill |
| fuel island, parking bays | by the War Factory or Airstrip, where vehicles stop | on the harvester's road |
| storage tank, pipe rack | by the Refinery | by the Barracks |
| steel huts, helicopter pad | by the Barracks, on level ground | on a slope |
| hazard sign, chevrons, barrier | before a danger, a bend, a gate | in a field |
| pumpjack | desert | snow, town |
| well, lookout | village, green valley, snow | city |
| bus stop, lamp posts | town, city | desert |

`node map.mjs pieces` lists every one. Where they stand is data: `presets/real-life.json`.

## Classic maps and what to borrow

Borrow the idea and draw your own ground. Never trace or copy another game's map files.

| Idea | Seen in | Ask for |
|---|---|---|
| Closed valley, two bases, hills and caves | Halo, Blood Gulch | `shape=box-canyon` |
| Snowy horseshoe, tunnels through the middle | Halo, Sidewinder and Avalanche | `shape=horseshoe theme=frozen-fjord` |
| Long winding canyon with an upper level in the centre | Halo, Danger Canyon | `shape=serpent`, a canyon crossing |

## Fire, smoke, steam and light

| What | Where it belongs |
|---|---|
| thick fire with smoke | inside an engine that still burns |
| low flame and slow smoke | on a burnt-out tank or truck |
| small fire | in a camp's fire ring |
| white steam | a pipe rack, a cooling unit, a generator, a fuelled rocket |
| falling sparks | a cut cable in a torn hull |
| warm light on the ground | under lamp posts, round fires (dusk and night) |
| cold white light | in front of floodlight masts (dusk and night) |

Never a flame on bare ground with nothing under it.

## The lake valley (from the owner's drawing)

Say "waterfall lake", "lake valley" or "two waterfalls", with `shape=lake-valley`. Best at dusk: the lamps show and you can still see the hills.

- Bases stand high behind cliffs. The ground falls 6 m to a river with a lake in the middle.
- Two road bridges for tanks, north and south. A timber way over the lake joins them, with a round lit platform for people to fight over.
- On each side a waterfall drops free from the cliff. Behind the water is a balcony, reached from the front tunnel.
- The same tunnel goes down under the lake to a hall with six pillars and round windows in the roof. It comes up by the north bridge.
- Blue Tiberium in the north, green in the south. A house on one side, a barn on the other, a bunker for each team.
- Files: `lake-kind.mjs` (where everything stands), `lake-pieces.mjs` (bridges, walk, hall, house, barn), `valley.mjs` (falling ground, water, curtains of water).
