# RICOCHET RUN — Arcade

[![make.fun · best-arcade-game-20261201-2000](https://make.fun/badge/best-arcade-game-20261201-2000.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000?utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000)
[![rank](https://make.fun/badge/best-arcade-game-20261201-2000/Iyannn11/ricochet-run/rank.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000)
[![reward](https://make.fun/badge/best-arcade-game-20261201-2000/Iyannn11/ricochet-run/reward.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000?utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000)

An original arcade arena shooter for the make.fun "Make the best arcade game" bounty.

**RICOCHET RUN** — pilot the dart, shred the swarm, and make every shot count twice:
bullets bounce off the arena walls up to 3 times, and a kill by a bounced bullet
pays **DOUBLE**. Chain kills within 3 seconds to build a **COMBO up to x5**.

- **Move** WASD / arrows, **aim** with the mouse, **fire** with click or Space.
- **4 enemy kinds:** drifters (spiky mines), chasers (home in on you), splitters
  (burst into two drifters), snipers (keep their distance and shoot back).
- **Escalating waves:** more enemies, tighter spawns, new kinds joining at waves 2–4.
- **Pickups:** stars (+50), shields (one free hit), rapid fire (8s of double fire rate).
- **Feel:** instant restart with R, screen shake on hits, synthesized WebAudio SFX,
  a bass pulse underneath — no audio files, no network, everything in code.
- **HUD, always on screen:** SCORE top-center, LIVES top-left, WAVE top-right,
  combo meter under the score, GAME OVER with the final score in huge type.

Play it: open `game/index.html` in a desktop browser (or `node serve.ts` and
visit http://localhost:8080/). Deterministic screenshot setups live at
`?shot=title|action|wave|gameover` with an optional `?seed=`.

Built from scratch in vanilla canvas — no library, no copied game.
