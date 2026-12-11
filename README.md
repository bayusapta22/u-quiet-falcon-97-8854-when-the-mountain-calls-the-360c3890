# When the Mountain Calls

![make.fun](https://make.fun/badge/u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890.svg)
![Rank](https://make.fun/badge/u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890/bayusapta22/u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890/rank.svg)
![Reward](https://make.fun/badge/u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890/bayusapta22/u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890/reward.svg)

An original desktop browser ASCII roguelike, built for [make.fun](https://make.fun/bounty/u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890).

One adventurer, `@`, crosses a seeded mountain pass of **nine connected regions**,
one keyboard turn at a time. Each seed sets a single quest — recover a relic, break a
curse, or drive out a beast — and a **true clue** points the way. Gear found on the trail
gates the danger: a rope crosses the crevasse, a lantern opens the dark hollow, a warm
cloak beats the high pass, iron boots hold the scree. Finish the quest and the pass
**changes behind you** — rockfalls block the old way, a new cut opens, and something
follows you home. Death ends the run, and the run reports its outcome.

## How to play

- **Move:** arrows, WASD, or HJKL — one turn per key.
- **Encounters:** bump a creature to face it. Choose: `1` fight, `2` sneak, `3` use a
  ration, `4` retreat. Every choice shows its cost and its odds.
- **Pause:** `P` or `Esc`. **New seed:** `R` on the end screen.
- **Shots:** `?shot=start|play|return|end&seed=1` stages a deterministic scene.

## Run it

```sh
node serve.ts
# open http://localhost:8080
```

No network, no build step, no libraries — plain static files under `game/`.
Art: none — pure ASCII. Built for make.fun.
