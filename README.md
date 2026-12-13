# Prism Post: Dawn Run

![make.fun bounty](https://make.fun/badge/best-roguelike-deckbuilder-game-20261212-1600.svg)
![rank](https://make.fun/badge/best-roguelike-deckbuilder-game-20261212-1600/GGOY123/prism-post-dawn-run/rank.svg)
![reward](https://make.fun/badge/best-roguelike-deckbuilder-game-20261212-1600/GGOY123/prism-post-dawn-run/reward.svg)

An entry in the make.fun bounty [Make the best roguelike deckbuilder game](https://make.fun/c/best-roguelike-deckbuilder-game-20261212-1600).
Bounty page: https://make.fun/bounty/best-roguelike-deckbuilder-game-20261212-1600 — a make.fun competition entry, built and judged on make.fun.

A bright dawn-sky roguelike deckbuilder. You are a light-courier crossing a
shattered sky of floating islands to relight the Dawn Gate before the Long
Night eats the morning. The run is three acts of eight islands each (24 in
all), with a boss at the end of every act — the Gale Herald, the Eclipse
Regent, and finally The Long Night. Each act ends with a heal, a relic and
gold, and the sky grows harsher as you climb.

## The hook: Spectrum Chain

Every card has a color. Play cards in rainbow order
(red → orange → gold → green → blue → violet) to build your chain: chained
cards deal +2 damage/block per chain step, chain 3 refunds 1 energy, and
chain 5 fires a **Dawn Burst** (10 damage to all enemies, draw 1). The chain
tracker always shows the next color, and matching cards glow in your hand —
so every turn is a small sequencing puzzle on top of the usual deckbuilding.

Weather fronts shift every turn (Sunbreak, Tailwind, Soft Rain, Headwind,
Still Air) with a visible forecast, so you plan around tomorrow's sky too.

## What's in the run

- 50-card pool across six colors plus colorless, with upgrades and rarities
- 12 storm-beast enemy kinds and 3 act bosses, with exact intent badges,
  elites and two-phase boss fights; enemies scale up each act
- Three-act branching sky-map (8 islands per act, 24 total): battles, elites,
  shops, rest islands, events and treasure, each act ending at its own boss
- Between acts: heal, +6 Max HP, bonus gold and a relic
- 12 relics, 3 potions, card rewards (1 of 3), shop with card removal,
  rest-site upgrades, 6 choice events
- Seeded runs (`?seed=123`), deterministic screenshot staging (`?shot=cover`)
- Canvas-drawn art and WebAudio synth sound; no external assets, no network

## How to play

Open `game/index.html` in a desktop browser (or `node serve.ts`, then
http://localhost:8080).

- Mouse: click a card, then click an enemy if it needs a target
- Keys 1–5 play cards, Enter/Space ends the turn, Esc cancels
- H help, M mute, Tab hints the target

Energy refills each turn; unplayed cards discard. Watch the intent badge
above each enemy — it shows exactly what happens when you end your turn.

## Layout

- `game/` — the playable static game (ES modules, one job per file)
- `main.ts` — Node 22 program that hands in `game/` + `screenshots/` + dossier
- `vendor/makefun-game.ts` — copied unchanged from the competition kit
- `screenshots/` — real renders of the game
