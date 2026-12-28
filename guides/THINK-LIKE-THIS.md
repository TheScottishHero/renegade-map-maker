# Think like this: from a drawing to a map

For any AI, a small local one too. These are the steps Claude takes, in order, with the reason and the numbers. Do one step at a time. Do not skip step 7.

The short way does steps 1 to 6 for you:

```
node map.mjs ask "green valley at dusk" picture=plan.jpg name=myvalley
```

Do it by hand when you want to correct something: `node map.mjs drawing plan.jpg name=myvalley` writes `drawings/myvalley.json`. Correct that file, then `node map.mjs make "green valley at dusk" drawing=myvalley name=myvalley1`.

## 1. Look before you name

Ask four questions about the picture, one after the other. Never all at once: things get lost.

1. Where does the map end? Empty borders are not map.
2. Which side is GDI (yellow), which is Nod (red)? The bases can also be above and below each other.
3. What stands where? Every label, every coloured patch, once.
4. Water alone. A lake with a bridge over it is the thing most often missed.

**A label tells you what a shape is. The paint tells you its colour.** In the example a green patch says "REF BLUE TIB FIELD": it is a Tiberium field and it is green.

## 2. Turn the picture into metres

- The middle between the bases is x = 0. GDI is at x -225, Nod at x 225.
- The top of the map is y 165, the bottom y -165. North is up.
- GDI on the right or at the bottom? Turn the whole plan until GDI is on the left. Turn, never flip: a flip swaps left and right for the players.

## 3. Find out how the two sides answer each other

This is where Claude went wrong the first time. Take one thing on the GDI side at (x, y) and look for its twin on the Nod side:

| The twin is at | It is called | Example |
|---|---|---|
| (-x, y) | mirror | blue is north for both teams |
| (-x, -y) | half-turn | blue is north for GDI and south for Nod |
| nowhere | free | each side is its own |

Check three things, not one. **If it is a half-turn, say so and place every thing on its own side.** Do not draw the west half and copy it over.

## 4. Decide what the map is about

One big thing makes the map; the rest serves it.

- A lake in the drawing: the lake valley. It brings the river, two bridges, the way over the lake, two waterfalls with a balcony and the hall with pillars under the lake.
- No lake: the drawn roads are the map. They become the ground plan.

Then give each thing a reason. A house stands by water or a road. A bunker looks at a bridge or a road. Tiberium lies where a fight for it is fair. A thing without a reason is left out, and you say so.

## 5. Keep the ways open: these rules win over the drawing

1. **Harvesters.** Nothing within 4.5 m of the middle of a harvester's road, from the refinery to the field and back.
2. **Doors.** Nothing in front of a door of a building.
3. **Spawn points.** Every building of both teams needs at least three good ones. Nod's airstrip crew comes to life in the control tower, never on the runway.
4. **Tanks.** At least two ways from base to base.
5. **Infantry.** Tunnels join up; none ends in a wall.
6. **Fair.** Both teams walk the same distance to the middle, within 8 m.

If a drawn thing breaks one of these, move it to the nearest spot that does not, and say so.

## 6. Build, and believe the checks

`ok: true` with every check passed, or it does not count. A failed check names a real fault. Find what caused it. Never loosen a check, never say "nearly".

If no layout passes: take away the thing nobody asked for first, then try `seed=21`, then ask for less.

## 7. Compare with the drawing, line by line

This is the step that makes the difference. Go through the list of step 1 and write for each thing: **there**, **moved**, or **missing**. Look at `output/maps/<name>/review/` (`GDI side:` and `Nod side:` pictures show what was drawn for one team only).

- Do not trust your memory of what you built. Open the design and look for the thing.
- Not found? Search by its place, not by its name: a mirrored piece can have another name (`rl-pillbox` for GDI is `rm-pillbox` for Nod). Claude reported a bunker as missing that stood where it should.
- Tell the person what does not match. "It is like your drawing" is wrong if the base is not.

## 8. What this program cannot do yet

Say this before the person finds out:

- Both bases are the same and mirrored. A drawn base layout, or a Nod base turned half round, is not kept.
- Tunnels run where the program has room, not on the drawn lines.
- By the lake, the side rivers and the roads are always the same ones.
- Without a lake, both sides get the roads of the GDI side.

## The example, worked out

The drawing: two bases, a lake with a way over it, a river north to south with two bridges, a waterfall river from each side, four Tiberium fields, a house, a barn, two bunkers.

| Step | What Claude writes down |
|---|---|
| 1 | map fills the picture from 16 to 89 percent of its height; 12 things and a lake |
| 2 | blue field GDI (-63, 111), green field GDI (-63, -113), house (-39, 36), bunker (-30, 149); Nod: green (60, 115), blue (75, -109), barn (45, -41), bunker (33, -147) |
| 3 | blue GDI (-63, 111) and blue Nod (75, -109): half-turn. House and barn: half-turn. Bunkers: half-turn. Three of three |
| 4 | there is a lake: the lake valley |
| 5 | the barn goes to (32, -8), off the road to the south bridge |
| 6 | 34 of 34 checks |
| 7 | there: both blue fields, both green fields, house, barn, both bunkers, lake, two bridges. Moved: side rivers come in at an angle. Missing: Nod's base turned half round |

The plan file of this example is `drawings/examples/twin-valley.json`. Use it as a pattern for your own.
