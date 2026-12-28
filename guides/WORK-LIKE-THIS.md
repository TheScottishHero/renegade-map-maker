# Work like this: how a map is made, looked at and mended

For any AI that uses or changes this package. `THINK-LIKE-THIS.md` is about planning a map. This page is about the work after the plan. It is how Claude worked on the city and on Twin Falls.

## Making a map

1. Write down every thing the person named. This list is what you check against at the end.
2. Pick the command: a sentence `make`, a drawing `ask ... picture=`, a city `city`, a change to a map of the game `edit`.
3. Always a new name. Never write over a map.
4. Read `ok`. Not true: `node map.mjs explain <name>`, then do what it says. Two failures: stop and tell the person what failed.
5. `node map.mjs read <name>`: what is really in the finished file. Go through your list from step 1 with it. The plan says what was meant, the file says what is there.
6. `node map.mjs pictures <name>` and open every picture. Ask of each one: does it hang, does it block a way, can I see through it, would it really stand there?
7. Tell the person: the name, what is on it, what was left out, where the `.mix` is, and that nobody has played it yet.

## When something is wrong

1. **See it yourself first.** A picture from the same place, or the line in `logs/<name>/checks.log`.
2. **Is it the map or the tool?** A pink car was the picture tool, not the map. A hole in a floor was the walking test, not the building.
3. **Measure how often.** One crate that hangs is a crate. Forty pieces with a gap is one rule that is wrong.
4. **Find the first step where it goes wrong**, from the wish to the finished file: wish, layout, objects set on the ground, build, start points, checks.
5. **Change one thing**, then measure the same way again. Write both numbers down.
6. **Mend the cause.** Never loosen a check, and never take a fault out of its list.
7. **Add a test that fails without your change.**
8. Build a map with a new name and look at it again. An old map keeps its old fault until it is built again.

## Example: faces that nobody sees (28 December 2026)

- The city was too heavy. A new step left out faces that nobody can see. The city became a third lighter, all its checks passed, and the pictures looked right.
- The full tests said no: `piece-gaps.mjs` could see through 184 of the pieces (43 objects in up to four colours). The step looked at only seven places on each face, and in one direction.
- Many places on each face, up to its edges: 14 pieces left. Then real sight lines: from each place it looks out along 25 ways, and a face goes only when all of them are blocked close by. None left, of 3,067.
- The city was then 5% too heavy again. The limit stayed. Axles inside wheel arches, bin bags and flower pots got fewer corners.
- A test of my own had the mistake written into it: it asked that a face behind a slit of 1 cm goes. Then the test is wrong, and only then may you change it. Say why in the test.
- What to take from it: **run the full tests before you hand anything out, also when the map itself passed.** The checks of a map look at the map. Only the tests look at every piece.

## After a change to the program

Two commands. They can run at the same time:

    node map.mjs test
    node map.mjs test tools

Then `node map.mjs ready`. A new program file must be in `files` in `presets/package-files.json`, or the download lacks it and the command stops on another computer. The test "the package holds every program file" finds it.

Then write it down: what went wrong in `LESSONS.md`, what belongs where in `ROADMAP.md`, what is new in `CHANGELOG.md`. If it is not written here, the next AI does not know it.
