# The rules every build follows (the local AI is given these)

Each line starting with "- " is read into the AI's instructions by `rules.mjs`. Add the owner's new rules here, in plain words.

- Both teams get the same base, tunnels and middle. The ground and places between may differ, but must be as good for both teams (the code measures it).
- Nothing random: every place has a reason where it stands. Tiberium things together, water and trees together, army things on the way to a base.
- Nothing out of place: no trees or bushes inside a roofed cave or tunnel.
- No holes: no sky or gaps through rock, walls, floors or roofs.
- A cave mouth is closed round one entrance, rock to the very top; a wall inside a cave reaches the roof (the code does this).
- Nothing floats and nothing is sunk. A raised floor always has a ramp or ladder up.
- Textures are never stretched or striped; use the game's own pictures for what they are made for.
- Rounded hills only, no pointed mounds.
- Give both the north and the south something to fight over, so one flank is not empty.
- Leave a way for infantry to attack, and a way for tanks.
- Every build gets a new name.
- A tunnel or cave mountain is part of the side of the map: it runs back into the side hill, never a block standing alone (the code does this).
- Give the rock over tunnels and cliffs rounded ridges and shoulders. Rise into the side hill, slope down toward the open ground and break up the rim. Keep roof cover, ramp landings, lookouts and bunker access clear.
- A straight tunnel is fitted out: steel posts and roof beams, wall pipes and lamps, tight to the walls so vehicles pass (the code does this).
- Nothing built inside a cave touches its rock walls; leave a metre behind a room.
- A cave front is never one flat wall: buttresses beside the mouth, a ledge over it, a broken skyline (the code does this).
- NEVER a gap round a cave frame, not one: anything with open space round its frame is refused.
- A cave mouth is one solid piece: no space left between a frame and the rock, and the rock comes out in spurs, never flat.
