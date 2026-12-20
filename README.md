# Skyring Courier

[![make.fun · best-flight-game-20261220-1200](https://make.fun/badge/best-flight-game-20261220-1200.svg)](https://make.fun/bounty/best-flight-game-20261220-1200?utm_source=github&utm_medium=readme&utm_campaign=best-flight-game-20261220-1200)

An original chase-view flight game in plain canvas JavaScript. Fly a little
courier plane over a chain of green islands, thread 18 glowing delivery
rings in order (centre hits score more and add time), watch altitude, speed
and heading on the lit HUD gauges, and reach the finish runway before the
clock runs out.

## Play

Open `game/index.html` in a desktop browser, or serve it:

```
node serve.ts
```

then open http://localhost:8080.

Controls: arrow keys / WASD or mouse to steer, Shift to boost, Space to brake.
Scraping the hills costs time. No libraries, no network, no assets — terrain,
plane, HUD and sound are drawn or synthesised in `game/src/main.js`.

## Entry

`main.ts` hands the game in: it copies `game/` and `screenshots/` to
`/output` and writes `/output/dossier.json` with the vendored make.fun
library. Locally: `mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts`.

![make.fun rank](https://make.fun/badge/best-flight-game-20261220-1200/brainsbreit/skyring-courier/rank.svg)
![make.fun reward](https://make.fun/badge/best-flight-game-20261220-1200/brainsbreit/skyring-courier/reward.svg)
