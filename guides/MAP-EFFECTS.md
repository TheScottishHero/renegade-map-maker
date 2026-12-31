# Map effects: what there is, and how to make another one

For people and for the AI on your own computer. Everything here was tried in the real game on 31 December 2026.

## What to say

| Say | What happens |
|---|---|
| an ion storm, a rocket bombardment, a meteor shower, air strikes, tiberium gas shells, nuclear strikes | strikes at random places outside the bases, in waves |
| an artillery barrage | a line of eight shells walks over the ground |
| napalm strikes | a plane lays a strip of fire that burns about 14 seconds |
| tiberium eruptions | green gas bursts out of the ground and stays for a while |
| a volcanic eruption | lava bombs thrown up high, all round |
| earthquakes | the picture shakes and rocks fall |
| a minefield drop | a plane drops mines; after 45 seconds they blow themselves up |
| supply drops | a plane drops crates on parachutes: whoever is first gets them |
| a tank drop | a tank on a parachute in the middle, another kind each time; the next one 180 seconds after it was destroyed |
| a gunship | circles over the middle for 54 seconds, shoots at both teams and flies away; it can be shot down. The next one comes about three minutes later |
| a gunship for each team | a marked spot on each half. Whoever walks or drives over it calls a gunship of the own team; it shoots only at the other team, for 54 seconds. Each spot works again after 3 minutes, for each team by itself. Its gun does half the damage of the game's own, and its circle stays out of the Obelisk's reach (150 m), which would shoot it down at once |
| mutant attacks | eight mutants by the rocks attack everybody |
| power cuts | the Obelisk and the Advanced Guard Tower are dark for 30 seconds, both at once, every 210 seconds |
| started by a switch | a console in a house on each half: press E, the other half is hit. **Online only the player who hosts can use it** |
| started by a trigger spot | the same, by walking or driving over it. Supplies always come by themselves: nobody sends a gift to the enemy |
| and also by itself | the strikes come by themselves too. Without it, a switch or a spot is for every strike you name |

Three at most on one map. More makes a map nobody can play. A runaway train is not among them: it needs a level line cut through the land, and no map has one yet.

## Rules

1. All of it is in the map file. Nobody downloads anything.
2. Both teams alike: every place has its twin on the other half, or stands on the middle line.
3. Never in a base. Base buildings are not harmed.
4. No falling snow or rain, and no beeping.
5. `sky-strike-check.mjs` and `map-event-check.mjs` read everything back from the finished map. Then look at it in the game: the check cannot see.

## How it works

A spawner of the map makes an invisible object with the script `Test_Cinematic` and the name of a text file in the map, the film. A film is a list of `time command, ...`: make an object, play a movement, hang something on a bone, blow up, shake the picture. It has 40 places for objects (0 to 39).

- `source/tools/renegade-builder/sky-strikes.mjs`: everything that falls. A new kind is a new line in `KINDS`, its words in `source/tools/map-studio/sky-words.mjs`, and a button in `window.html`.
- `source/tools/renegade-builder/map-events.mjs`: tank, gunship, mutants, power, console and spot. Where they go: `source/tools/map-studio/event-plans.mjs`.

## What went wrong before it worked

- **Movement in a W3D file has the numbers 0, 1, 2 for x, y, z, and 6 for turning.** With 7, 8, 9 the game says nothing and nothing moves.
- **When a film has no commands left, its object is taken away, and all that hangs on it.** A film that must wait needs a command far off: after 999001 seconds. Exactly 999000 is skipped.
- **The object that plays a film can die in its own blast.** Lay it 25 m under the ground.
- **A spawner sets a vehicle on the ground at once.** For a parachute the film itself must make the tank and hang it on a bone that sinks.
- **A gunship that does not shoot** was `Nod_Apache`, which is only the look. `CnC_Nod_Apache` has the gun. Team -1 is the enemy of both teams.
- **Which team was it?** A console and a pickup never tell. The one script of the game that asks is `GTH_Create_Object_On_Enter` (last word 0 Nod, 1 GDI), and it works on a script zone, not on an object. The zone and its script are written into the level: `teamZones` in `map-events.mjs`. The zone `Script_Zone_Star` looks at players only, on foot or in a vehicle, so a harvester sets nothing off.
- **Mutants that stand still** need the script `M00_Base_Defense` with "least range,greatest range,seconds".
- **Power:** message 48 to a building with `MTU_Building_Controller` switches it off, 49 on again. Every 48 needs its 49.
- **Trigger spot:** a pickup sends message 1000000025 when it is touched; `M00_Object_Create_Attach_Script_RMV` turns that into a film.
- **E is only heard from the host.** In the game's code (`soldier.cpp`) the server looks at what its own player aims at, not at what the others aim at. Tried in the game: the host's E works. A pickup or a zone is checked for every player, so a trigger spot works for all.
- **Switch:** `Poke_And_Play_Cinematic` has no pause of its own. `RMV_Trigger_Poked_2` with "0,0,0" takes the console away when it is pressed, and its spawner brings it back after 45 seconds.

## Three things the game taught us (31 December 2026)

- **A spawner with several places does not choose at random.** It looks for the player nearest to itself and takes the place furthest from that player. So a spawner that has to be fair stands on the middle line, and gives its first thing only after some time: with nobody on the map it would always take the same place.
- **A console stands in a house, never on open ground.** `indoors.mjs` finds the free places in a house, `house-goods.mjs` puts a house on each half when the map has none.
- **The console has its feet at height 0.** Put it on the floor, not above it. `map-event-check.mjs` measures it.
- **Give a changed gun its own number.** To make one aircraft hit less, copy the bullet and the gun, and hand the copy to that aircraft only. Changing the game's own would change it for every player's Apache.
