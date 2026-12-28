# Building places: what the local AI does and the rules it keeps

the owner's rules (7 Dec 2026). They always apply.

1. Everything must make sense where it stands. Nothing random or out of place.
2. Walls repeat along the SIDES. Never a wall up the middle.
3. Towers and bunkers go at a CORNER or the ENTRANCE. Leave the middle open.
3b. At most two towers in one place: one at the entrance, or two built INTO the walls beside it, with the wall meeting them. The yard can be a prison (piece prison-cells) or hold a bunker entrance.
3a. A raised piece (walkway, wall with a top to stand on, platform) is only used joined to something that gets you up there: a ramp, stairs, a ladder or a tower. Never on its own on the ground. Loose wall sections cut from missions are never placed alone.
3c. A farm is dressed with farm things, each beside what it belongs to: hay by the barn, oil drums and crates by the shed, a log pile by the house, trees round the edge, a wooden fence. The game has no crops and no tractor.
3d. Underground: ramps not steps (no jumping), a parapet round any open stair, rooms get wider as you go down, and what stands in the lab is lab things. Loose rocks on a placed site are removed.
4. Inside a building goes what belongs there: a house has a TV, couch, chairs, tables; a barn has hay and crates.
5. The tower to use is the game's own gdi-tower, unchanged (GDI side: skin gdi-logo).
6. Nothing floating or sunk. Doorways and walkways stay clear. A player cannot jump.
7. Pictures are only for looking and judging. What gets stored is data and presets.
8. Never write over an existing preset or map design: use a new name.
9. Say what was not checked. A drawing is not a game test.

## Whole maps (8 Dec 2026, the owner: "always remember this")

A game ends only when a base can be destroyed. Every map must keep all of these:

- Infantry can get into the enemy base: tunnels and paths that stay out of sight of the AGT or Obelisk. Narrow is fine - the
  defending team lays mines there. Never block these ways to "defend" a base.
- High ground (ridges, lookouts) with a clear shot at the enemy Power Plant and defences. With the Power Plant gone the
  AGT and Obelisk stop working.
- Both teams get the same entrances, walls, towers and high ground. What fills their empty spots may differ, and terrain may
  stretch a little for Nod's airstrip.
- Bases are not open flat fields and not walled squares: rock arms, a gate on the road, tunnels into hill sides.

Make one with the map step (or `node vary-map.mjs make <new name>`, optionally theme=desert time=dusk seed=7). It picks a
place type (snow, desert, grass, city, town, village), day, dusk or night, and everything else at random, and throws away any
pick that breaks a rule. Then attack, buildmap and report. the owner says `node vary-map.mjs keep <name>` or
`bin <name> "why"`; later maps lean to what was kept. Dusk and night colour the ground only.

### Landmarks: what to use and when

A random map picks two or three by itself. Name them in the map step only when the job asks. `landmarks` lists them.

| Want | Use |
|---|---|
| a fight and cover in empty ground | tiberium crater, ruined post, spill site |
| the team's field somewhere with walls round it | harvest crater (south only) |
| height and a view over the enemy | cliff overlook, raised road |
| a hidden way for infantry or tanks | sunken road, winding tunnel (the defenders mine these) |
| something to look at on a long walk | tiberium grove, pipeline, rolling road |

New ones: `newlandmark` with a kind, a site and numbers inside the limits that `landmarks` prints; use a new name. It is
refused if a base can no longer be attacked, a road is too steep, or something floats or is buried. After making a map:
attack, buildmap, checks. Say every check that failed.

### High roads to shoot from (8 Dec 2026)

- `ridge road`: one high road across the middle; each team drives up its own end. Use when the middle is flat and open.
- `firing ledge`: a separate high deck for each team. Use when both teams should get a firing spot without meeting on it.
- Sites: `north of middle`, `south of middle` only. Both have a raised lip on the edges so nobody slips off. Keep `lip` near 1 unless the owner says tanks stick or fall.
- Put at most one on each site. Nobody has driven one in game yet: say so.

### Key card bunkers (8 Dec 2026)

- `keycards {"from": "<a map design>", "name": "ai-..."}` adds three underground bunkers on the middle line, then `buildmap` and `checks` the new name.
- Green card opens the Tiberium lab (north), yellow the supply depot (south), red the command post (middle).
- Inside each: volt rifle, ramjet, railgun, personal ion cannon, nuke beacon, ion cannon beacon, three crates. All come back 5 minutes after being taken.
- Each card has 6 spots between the bases (3 on each team side) and appears at one of them at random. Cards are lost on death.
- Do not put landmarks or buildings on the middle line afterwards. Do not hand-edit the bunker numbers in a design.
- The doors are the game's own locked doors. Nobody has seen a bunker in game yet: say so when reporting.

## Working offline

Everything runs on this PC with its own model (gpt-oss:20b in Ollama): no internet, Claude or Codex needed. The Mac only adds
an opinion on pictures and is skipped when it is not there. In tools/renegade-builder:

    node ai-build.mjs "Invent a sawmill and save it as ai-sawmill. Draw a picture of it."
    node verdict.mjs keep ai-sawmill
    node verdict.mjs bin ai-sawmill "pallets look lost on their own"
    node ai-build.mjs "make a random desert map at night, save it as ai-sands, build the map"

Pictures land in tools/map-system/preset-views. What is kept or binned changes what it does next time.

## How to ask

    node ai-build.mjs "furnish the stone house"
    node ai-build.mjs "build an army outpost and save it"

## What the tools are (run in tools/renegade-builder)

| Job | Command |
|---|---|
| Catalogue every mission object and texture | `node catalogue-night.mjs --hours 10` |
| Load the catalogue into the library | `node asset-library.mjs build` |
| Search the library | `node asset-library.mjs find tower ready` |
| Lay out a place by rule, Mac scores it | `node compose.mjs ideas "army outpost" "farm yard" "village street"` |
| Say what chosen parts make | `node compose.mjs see <id> <id>` |
| Save a built place | `node compose.mjs keep <build name>` |
| Walled bunker entrance with underground lab | `node underground.mjs save <new name>` |
| Bunker with 1 to 3 floors down | `node bunker-floors.mjs save <new name> control barracks lab` |
| 100 place ideas and their status | `PLACE-IDEAS.md` |
| One test map for several places, then flags per place | `node proving-ground.mjs make <new design> <preset> ...` then `node proving-ground.mjs report <design> <mix>` |
| A place with a set layout (fuel depot, ammo dump, lumber camp...) | `node places.mjs list`, `node places.mjs save <new name> <place>` |
| Invent a new place by zones, scored | `node zones.mjs things`, `node zones.mjs save <new name> <spec JSON>` |
| the owner keeps or bins a place (people only) | `node verdict.mjs keep <preset>` or `bin <preset> "why"` |
| Furnish a building | `node furnish.mjs M01 l01-f_house house <new name>` |
| Put presets on a map | `node apply-preset.mjs <base design> <new design> <preset>:west` |

## The whole job, in order

1. `ideas` to pick a place marked ready.
2. Make it: `place` when there is a set layout; otherwise `bunker`, `levels`, `furnish`, or `build` then `keep`.
   The job's own words are checked in code (job-check.mjs): floors and names must match, and "done" is refused while anything is left.
3. `picture` it. If the Mac says something is wrong or out of place, say so in your summary.
4. `testmap`, `buildmap`, `report`. A place with flags is not finished.
5. Only a person marks a place tested or locked, after seeing it in game.

## Where the knowledge is

- Layouts (walls, towers, farm, village): `layouts.mjs`
- What goes in which room, and which way furniture faces: `room-sets.json`
- What belongs in which place: `BELONGS` in `compose.mjs`
- Texture verdicts: `texture-log.json`

## When the owner corrects a build

Write the correction into the rule list above AND into the file that decides it (layouts, room-sets or BELONGS),
add a test, and add a line to `updateforclaude/hub/FIX-LOG.md`. A note alone does not change what gets built.

## When unsure

Ask the chat bridge first (free), then Codex, then Claude.

## What the places are for

They pad out the maps. Each is a themed spot that reads as a real place at a glance (farm, outpost, prison, village), with the
things that belong there set beside what they go with, edges framed, open ground to move and fight in, and furnished insides.
the owner approved the farm and prison outpost on 7 Dec 2026: use them as the standard for new places.

## Bridge, Tiberium cavern and new ideas (8 Dec)
- Landmarks `ai-tib-bridge` (middle) and `ai-tib-cavern` (a corner) can be named in a map job like any other landmark.
- A new structure from words: `node idea.mjs "a ruined watch tower you can climb"`, or one idea a line in ideas.txt with `node idea.mjs --file ideas.txt`.
- Results: ideas/RESULTS.md and ideas/IDEAS.html (drawings). Saved ones are landmarks called ai-<title>, placed at a corner site, one for each team.

## Job and resolve files (8 Dec)
- jobs/NN-name.job.md is the way to do the job; jobs/NN-name.resolve.json is "if this error, do this". 01 = build a map, 02 = new idea.
- The same error three times stops the job and writes it under "stuck". `node guide.mjs list` shows everything; `node guide.mjs keep|bin 01 3`.
- The model adds to resolve files only. It never edits scripts.
- Review: `node guide.mjs review` (how often each fix was needed, what got stuck). A fix the owner confirms goes into the base script with its test, a tools/fix-library recipe and FIX-LOG, then `node guide.mjs done 02 2 "where it went"` clears it (recorded in jobs/CONFIRMED.md).
- shape-repair.mjs (8 Dec, the owner confirmed): expand() now cuts doorways into sealed spaces and adds ramps to raised floors, reads a single number as a length, drops fences round ground floors and rooms stacked past the height limit. The result lists what it changed in "repaired".
- Ramps without footing at both ends are left out. Passing the checks does not mean it looks like the idea: look at ideas/<page>.html.
- Build mode (not a map): `node build-mode.mjs "the place"` - the local AI only arranges saved presets, pieces and objects; textured picture in tools/map-system/preset-views. Tag it with `node tags.mjs use|no <name> --why "..."`; reasons go to jobs/03-layout.md.
- Build mode and idea.mjs look the idea up first (web-ideas.mjs: Wikipedia and the C&C wiki; only search words go out; WEB=off to skip). Outlines: "sides" 3-16, "point", "star".
