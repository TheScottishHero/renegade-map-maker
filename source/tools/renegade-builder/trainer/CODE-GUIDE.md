# Code guide: how a design becomes a structure (read before changing anything)

## The data
A design is {title, parts, props}. A part is a box: x [low,high], y [low,high], z [bottom,top] in metres, ground z 0.
- `up: "+x"` makes it a ramp that climbs that way from z bottom to z top.
- `roof: true` nobody needs to stand on it. `floor: true` players are meant to stand on it.
- Short forms: `room: true` (walls, doorways, roof) and `rails: true` (floor with a low fence).

## The path
written design -> tidy() puts small slips right -> room()/rails() turn short forms into boxes -> hanging ramps are left
out -> posts() stands floating boxes on legs -> repair() opens places nobody can walk to -> problems() judges it.

## shape-expand.mjs
- tidy(recipe): fixes what the model writes badly (single numbers, too high, short ramps, drawn off centre).
- side(p, s), strip(w, ...), without(range, gaps): helpers for one wall of a box.
- arrivals(parts, block, w, s): where ramps reach a floor, so the fence is left open there.
- rails(parts, block): the fence round a raised floor. room(parts, p): walls, doorways, roof.
- posts(parts): legs under anything floating. expand(written): runs the whole path.

## shape-repair.mjs
- walkable(spot), stranded(recipe): how much of the design nobody can reach.
- carve(parts, box): takes a box of space out of the parts. region(recipe, start): the cut-off space.
- doorways(recipe, cells): candidate holes through the walls round it. ramps(recipe, spot, cells): candidate ramps
  straight at a floor, or along its side.
- hanging(parts): ramps without something to stand on at both ends.
- repair(recipe): tries the candidates, keeps the one that opens most without breaking a rule, up to 8 times.

## The judge (shape-check.mjs): never edit it
problems() refuses: bad numbers, floating parts, steep or narrow ramps, nothing 2 m high, places nobody can walk to.
walk() is a grid of 0.5 m squares walked in from outside. A step up of more than 0.3 m cannot be climbed; a player
needs 2 m of headroom.

## Rules for any change
1. Change one thing, in one function, as small as possible.
2. Never weaken, skip or hide a check. The design has to be truly walkable.
3. Players cannot jump. Nothing may float. A ramp needs footing at both ends. Never drive a ramp through a wall.
4. A design that passes today must still pass.

## Fixes already made, as examples (what went wrong -> what we changed)
- Rooms drawn with no doorway -> repair() tries doorways every metre along each side.
- Raised floor with no way up -> repair() adds a ramp; slope 0.45 (vehicles 0.31), width 1.5 (vehicles 6).
- No space to come straight at a floor -> a ramp running ALONG the side, fence opened at its top.
- Fence round a floor at ground level shut the doorways -> expand() adds fences only when the floor is above 0.8 m.
- Rooms stacked above 12 m were refused -> tidy() lowers them or leaves them out.
- "x": 6 written instead of a range -> tidy() reads it as 6 m long in the middle.
- Ramps ending in mid air passed every check -> hanging() finds them and expand() leaves them out.
