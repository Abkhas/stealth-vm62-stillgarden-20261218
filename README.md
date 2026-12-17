# THE STILL GARDEN

[![make.fun](https://make.fun/badge/best-stealth-game-20261216-1200.svg)](https://make.fun/c/best-stealth-game-20261216-1200)
[![rank](https://make.fun/badge/best-stealth-game-20261216-1200/Abkhas/stealth-vm62-stillgarden-20261218/rank.svg)](https://make.fun/c/best-stealth-game-20261216-1200)
[![reward](https://make.fun/badge/best-stealth-game-20261216-1200/Abkhas/stealth-vm62-stillgarden-20261218/reward.svg)](https://make.fun/c/best-stealth-game-20261216-1200)

**Move and they remember you. Freeze and they forget.**
You are the relic thief in a bright marble statue garden. Twelve named
wardens patrol learnable loops, each with an orange sight cone, a memory
ring over their head, and a plain-words chip: "MARA FORGETS IN 2.1s".
Move inside a cone and that warden's memory climbs toward 100% — caught.
Stand still for a breath and you turn to marble: a statue among statues,
and every memory ring drains at that warden's own forget speed (WREN
1.6s, HUGO 4.0s). Freeze on a white marble plinth and forgetting runs
faster still. Each warden is heard before seen — MARA's keys chime,
WREN's heels tap stone, HUGO's dog tags jingle — and a dashed belief
marker shows where they think you are.

**The decision is the picture:** BANK $180 safe at the green gate, or
CARRY $360 past every warden to the EXIT — one remembered face loses
the lot. The NEXT MOVE forecast prices patience: FREEZE 2.1s $0
(memory 76% → 18%), DOVE FEED $20 (heads turn), RUN NOW $360?
(memory 76% → 100%). Five priced tricks are real garden objects:
CHALK DUST $15, DOVE FEED $20, GRAVEL SOCK $25, MIRROR SHARD $35,
GARDENER COAT $50. Blind rushing is negative-EV; posing wins.

**Scale, honest and bot-verified:** 20 gardens × 12 dawns = **240
levels**, **720 medals** (UNSEEN / UNTOUCHED / FULL CARRY per level),
12 wardens, 9 statue kinds, 5 priced tricks. `node tools/verify.mjs`
walks every generated garden start → relic → exit and simulates the
freeze-and-forget memory model against every warden:
**bot 240/240 unseen full-carry**, worst memory peak 55%.

Play: open `game/index.html`. WASD/arrows move, Shift runs (loud),
stand still to become a statue, 1–5 priced tricks, B banks $180.
