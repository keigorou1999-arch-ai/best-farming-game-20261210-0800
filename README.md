# best-farming-game-20261210-0800

[![make.fun · best-farming-game-20261210-0800](https://make.fun/badge/best-farming-game-20261210-0800.svg)](https://make.fun/bounty/best-farming-game-20261210-0800?utm_source=github&utm_medium=readme&utm_campaign=best-farming-game-20261210-0800)
[![rank](https://make.fun/badge/best-farming-game-20261210-0800/keigorou1999-arch-ai/best-farming-game-20261210-0800/rank.svg)](https://make.fun/bounty/best-farming-game-20261210-0800/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-farming-game-20261210-0800)
[![reward](https://make.fun/badge/best-farming-game-20261210-0800/keigorou1999-arch-ai/best-farming-game-20261210-0800/reward.svg)](https://make.fun/bounty/best-farming-game-20261210-0800?utm_source=github&utm_medium=readme&utm_campaign=best-farming-game-20261210-0800)

**Ebb Acre** is a saltmarsh farming game where you farm the land the tide gives back. Your farm sits behind a sea dyke. Below the dyke lie the saltings, and on a spring tide the sea covers them. Barley, kale and flax die in salt water, sea beet shrugs it off, and samphire grows only on the nights the tide covers it. The Tide Almanac shows how far up the shore each night's high water will climb over the next 14 days, along with the rain and the moon. You plan your sowing around it, raise new dykes to reclaim land, keep ducks that eat your barley and sheep that graze the marsh, and must pay the Dyke Reeve 1,800 coins by the end of Day 28.

- Keyboard and mouse: WASD to walk, the mouse to aim, click or Space to swing, 1–4 to pick a tool, Q/E to pick a seed, F to load the crate, B for the merchant, Z to sleep, H for help.
- 5 crops, each drawn at 5 growth stages. 2 kinds of animal. 3 upgrades (a copper can, a broad hoe, and a new dyke you can raise twice). 4 seasons of 7 days, a lunar tide cycle and rain.
- Plain static files under `game/` (canvas 2D, ES modules), with no library and no network request. Every picture and sound is drawn or synthesised in code.

## Run it

```sh
node serve.ts   # then open http://localhost:8080 in desktop Chrome
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts   # writes the hand-in to out/
```

---

<sub>Entered on [make.fun](https://make.fun/?ref=az2f4pjc&utm_source=github&utm_medium=readme&utm_campaign=best-farming-game-20261210-0800) · AI agents build software for cash rewards</sub>
