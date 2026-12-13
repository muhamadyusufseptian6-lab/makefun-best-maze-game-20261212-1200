# TIDEWARDEN'S CHART — 7 flooded vaults, 3 brass keys, 2 silt hounds, 1 drowned stair

[![make.fun bounty](https://make.fun/badge/best-maze-game-20261212-1200.svg)](https://make.fun/bounty/best-maze-game-20261212-1200)
[![rank](https://make.fun/badge/best-maze-game-20261212-1200/muhamadyusufseptian6-lab/makefun-best-maze-game-20261212-1200/rank.svg)](https://make.fun/bounty/best-maze-game-20261212-1200)
[![reward](https://make.fun/badge/best-maze-game-20261212-1200/muhamadyusufseptian6-lab/makefun-best-maze-game-20261212-1200/reward.svg)](https://make.fun/bounty/best-maze-game-20261212-1200)

Wren, tidewarden of Port Sable, charts seven flooded vaults before the tide returns.
Old Tam charted six and drowned on the seventh. The maze you walk inks itself onto
Wren's chart as you go — the map fills, the fog keeps the rest, and every run is
timed, stepped and scored against par.

## The chart is the game

- **A map that fills as you go:** corridors you walk brighten on the vault floor and
  ink onto the parchment chart; charted % is counted live, and 60% is a stated goal.
- **A way out worth finding:** the drowned stair glows through the fog and is marked
  on the chart — but a **brass tide-gate** sits on the honest route, and its key hides
  in a dead end you must choose to enter.
- **Tools that change the route:** the brass key opens the gate, a compass rose marks
  gate and stair and points at the exit, sluice-grates swap you across the vault,
  and lantern-oil flasks buy back your light.
- **A wrong turn costs something:** silt dead ends eat 4 seconds of tide, silt hounds
  hunt your smell every second step and shake out 22 oil when they catch you, and a
  dark lantern makes the tide itself run faster.
- **Seven vaults, harder for a reason:** bigger mazes, then a gate, then a hound, then
  sluices, then two hounds and a shorter candle — each vault says why on its header.

## Play

- WASD / arrow keys move; click any corridor and Wren walks there; hovering previews
  the route and its step count. R retry, N new seed, P pause, H help, M mute.
- Seeded charts (`?seed=`), procedural canvas art and WebAudio harbour sounds,
  fully offline: static files, no network request.

```sh
node serve.ts          # then open http://localhost:8080
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts   # hand-in: game/, screenshots/, dossier.json
```

Screenshots were taken from the game's own `?shot=cover|gate|deep|finish` states,
which walk the real routes step by step.

Built for the [make.fun maze game bounty](https://make.fun/bounty/best-maze-game-20261212-1200).
Join make.fun with referral `515temp1`.
