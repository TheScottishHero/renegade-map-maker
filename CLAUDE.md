# Renegade Map Maker, for Claude

Read `AGENTS.md`: it has the commands, the rules and what to do when a check fails. This page is only the start.

1. `node map.mjs doctor`. If `ok` is false because nothing is set up, ask the person where C&C Renegade is installed and run `node map.mjs setup game="<folder>"`. Never download game files.
2. A map from a sentence: `node map.mjs make "<wish>" name=<new name>`. It takes three to seven minutes: run it in the background.
3. Look at it yourself: `node map.mjs pictures <name>`, then open the pictures in `output/maps/<name>/review/`. Passing the checks is not the same as looking good.
4. Tell the person the name, what was left out, where the `.mix` is, and that nobody has played it yet.

- What it can and cannot do: `CAN-DO.md`.
- Adding a texture, preset or rule: `guides/ADDING-THINGS.md`.
- After any change to the program: `node map.mjs test`.
