# Map design rules (from the owner's play-testing)

Check every new layout against this list before building it.

## 3 December 2026, Frostfang f20 (walk-in cave trial)
1. Side tunnels get a road floor or another surface, not the textures every other tunnel uses.
2. Tunnel tops must not look exposed: snow humps over them that flatten out after.
3. Fewer tunnels in the middle. Mouths come out of hills and mountains.
4. Back-of-base tunnels are good (they allow rushes); their base-side exits must be in range of the Obelisk / AGT.
5. Middle of the map needs height (a big central hill) so players have cover from the bases looking down.
6. Using hills and mountains this way: liked.

## Earlier the same day
- Separate tunnel sections tied to bases, not one big loop.
- Walk-in caves (level, like Under) at the sides; 2x width (8 m).
- Compact C-shaped bases walled by cliff, opening toward the middle.
- High vantage points on each side, each with a way up; gun emplacements only on advanced positions.
- About 60 m at most to a way out underground.
- No falling snow (frame rate).
- Each harvester has its own side's Tiberium field.

## Added later on 3 December
- 8 m caves work; side tunnels have room for some tanks (liked). They need their own textures.
- Mini towers always have some cover, sited to watch where people come from. Spaced so at most 2 can fire at once.
- To learn from stock Volcano: the tunnel ledge in the base that you look out from; a climbing tunnel (turns, entrance at bottom or side) up to a cliff lookout, wanted in our middle; the open side by the Tiberium with the open bridge-style tunnel.

## Tunnel entrances (3 December, photos in updateforclaude/research/playtest-3dec)
- Not an open trench with stone walls sticking out of the ground (f24-exposed-ramp.jpg).
- Tunnels come out of snow hills like f24-hill-wanted.jpg: walk into the side of the hill, then go down inside.
- Tunnel openings need a snow roof over them (too exposed from above).
- Tiberium ground must fade into the snow, not end in a hard edge (f24-tiberium-hard-edge.jpg).

## Flush entrances (3 December, the owner)
- Everything flush: no trench walls, banks or lips sticking out.
- Tunnels sit inside mountains, entered by a cave opening cut flat into the cliff face, like stock Under (research/under/entrance-a.png).
- Far fewer entrances; the many ramp openings are for testing only.
- A ramp, if needed, goes down only once inside the mountain.

## Frostfang f30 play-test (3 December, evening)
Keep: bases grouped close; infantry can climb base terrain; the snow cave entrance (texture and shape); the base tunnel open under a roof; ledges reached only from some sides; one-way drop-ins that force you down a tunnel; the dirt and snow ground blend; the existing tunnels.
- No stone ramp openings sticking out: every tunnel entrance sits in a mountain like the cave entrance.
- Every high point meant as an advantage must be climbable. Base terrain needs slopes up from inside the base, not only from the back.
- No smoke without a wreck.
- Far more snow trees and objects, with dirt paths blended around the tree groups so you can walk through.

## Frostfang f30, second message (3 December)
- No steep spot anywhere you can walk: falling to the bottom and getting stuck is the main fault to prevent.
- Show every way up a hill with a dirt trail. Snow is too bright: more grey and snow patches, maybe a darker sky.
- Much more to look at on an extra large map: many more trees, small snow houses (look in the M0 missions), other props.
- Like Volcano: exposed infantry tunnels up the side over the Tiberium (shoot down at harvesters and tanks) that branch up to a sheltered overlook box.
- Vantage points must be fixed, protected places, not open ground that nobody finds.
- Tunnels used by vehicles keep a vehicle-sized format; tunnels belong inside mountains. Keep turning this into code the local AI can run.

## Signed off by the owner (3 December): enforced by check-map-rules.mjs / master stage "rules"
Saved tower presets; at most 2 mini towers per side with cover; no falling snow; own Tiberium field each side; compact bases; snow mountain cave entrances (no stone ramp openings); walkable slopes; way up within 60 m underground.

## f32 doorway photo and village request (3 December)
- Liked: a tunnel built into a mountain (not a mountain flattened around it).
- Fault: a ledge / thin ridge slab sticking out over the doorway (playtest-3dec/f32-5-ledge.jpg). Surfaces by entrances must be smooth, with blended textures, not bland flat blocks.
- Wanted: buildings from the mission maps (cathedral, old farmhouse, houses), civilian vehicles and fences, to make small villages or stop-off points. Extra large maps need much more variety.

- Trees (3 Dec, the owner): use them freely, including the game's own; a forest with lots of trees is fine. Limit: do not overstack them (trees piled into or on top of each other).
  the owner: be generous with trees to start; we can always review and scale back.

Hills (3 Dec, the owner): hills are fine but small, like snow piles along the sides of roads. Their job is an advance position to shoot from on top, or cover when you duck. Do not go wild.
Real-life link (3 Dec, the owner): every map should have some link to a real place or situation, so its features make sense.

The loop (3 Dec, the owner): research and design, learn, update tools, produce map, score map, repeat with changes. Owner reviews for the end score. Watch for maps that are huge, empty of objects and too spaced out.

Goal (3 Dec, the owner): finish the project so any AI (MCP, local AI, Codex) can be pointed at it and told "go build"; scripts build and test; later repackaged as public open source. Current stage: lock down and learn.

Local first (3 Dec, the owner): send tasks to the local MCP, which assigns each to the right local worker and processes it. Codex and Claude are only for tasks that get stuck in learning or in building code and tools.

## Learning must change the process (owner, 3 Dec)
Follow updateforclaude\hub\BUILD-FLOW.md. Any lesson that improves maps or the process must update the build script or check that uses it, add a script or step to BUILD-FLOW.md if none exists, add a test, and be listed in its change list. A note alone is not done.


## HD trial measurement gates (4 Dec 2026, Codex)
- Trial recipes may record community static counts per hectare for comparison. These counts include terrain and visibility meshes; do not compare them directly as a placed-scenery target.
- An opted-in mapRules.spacing.minimumM gate checks scenery centre spacing; use 3 m for this trial and review prop size/role before treating close pairs as faults.
- The spacing and density context checks are implemented in 	ools/renegade-builder/check-map-rules.mjs; regression coverage is in check-map-rules.test.mjs.
