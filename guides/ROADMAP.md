# Roadmap for the map maker

Read this before every job. It says what a good map is, what belongs where, and what comes next. The local model gets this page with every job (`ask` and `foreman`).

## 1. What belongs where

Ask of everything: would it really be there? If not, leave it out.

| Place | Belongs there | Never there |
|---|---|---|
| House, farm, castle, camp hut | kitchen, dining tables, beds, showers, laundry | |
| Bunker or cave hall | command room, briefing room, radio room, armoury, guard room with cells, hospital, laboratory, stores | kitchen, dining tables, beds, laundry |
| Tunnel | pipes, lamps, rails, tools, drums, a guard post | furniture |
| Mine | carts, ore, tools, a stove for the miners | offices, houses |
| Base yard | the game's buildings and defences, a gate, lights, generators, a few plants; a work yard only when the wish names a base style | crates, drums, logs, boards, barriers, not even in tidy heaps; anything before a door, a gate, a tank or the harvester |
| City street | shops with a room behind the door, lamps, crossings, trams, parked cars, trash cans, benches, trees | the same sign twenty times, a door that leads nowhere |
| City building site | crane, bulldozer, roller, mixer, half-built house | diggers in a park or on a shopping street |
| Inside the team's own base buildings | every start point of the players | start points in a yard, a street, a shop or on the runway |
| Shops and street corners | power-ups that move about, the same for both teams | power-ups in a base entrance or on a harvester road |
| Roadside | farms, stalls, huts, wrecks, signs, camps | things with no reason to be there |

Write the wish the same way: "a farm with a cookhouse and a bunkhouse", not "a kitchen in the cave".

## 2. Every map, in this order

1. One idea in one sentence: land, time of day, what happened here.
2. An outline that is not a square.
3. Two ways in for tanks and a tunnel for soldiers to rush, into each base.
4. Two to four named places or scenes that tell the same story.
5. Think of the tank driver: two tanks must be able to pass, and there is more than one road. A `twin tunnel` gives each direction its own.
6. `make`. Then read `ok` and what was left out: `leftOut` in the tool's answer; `design.askedButLeftOut` and `design.structures.askedButNoRoom` from the command.
7. `node map.mjs tanks <name>`: read `tips`. A long squeeze is a note for the next map, not a fault.
8. Look at the pictures if you can. If you cannot, say so.
9. Report honestly: name, look, what is in it, what was left out. "Not played yet" until a person has played it.

## 3. What comes next

1. Do the open tasks in `presets/local-tasks.json`: `node map.mjs foreman`.
2. One good map in every theme (`node map.mjs themes`), each with its own outline and story.
3. Several different maps from one request, no two in the same land.
4. A second city with a plan of its own: `guides/CITIES.md`, and `presets/cities.json` for the plan.
5. A person plays the best ones. What they say goes into `LESSONS.md` and becomes a rule here.
