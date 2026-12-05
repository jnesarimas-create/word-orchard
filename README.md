# WORD ORCHARD — Harvest Ripe Letters, Spell Words, Beat the Rot

[![make.fun bounty](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01.svg)](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01)
[![rank](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/jnesarimas-create/word-orchard/rank.svg)](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01)
[![reward](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/jnesarimas-create/word-orchard/reward.svg)](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01)

A word game with a twist you can feel in one round: **letters grow as fruit
and ripen**. Pick letter-fruits to spell a word, submit it to harvest — and
every harvest ripens the whole orchard one stage. Unripe pays ×1, ripe ×2,
overripe ×3, but overripe fruit rots next round and falls. Ten rounds make one
season; beat par 240 for three stars.

Built for the [make.fun](https://make.fun) bounty
**u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01** — "Build a Word
Game People Want to Play".

## How to play

- **Pick** letter-fruits by clicking them, or type a letter to take the
  ripest fruit with that letter. Click a picked fruit to put it back.
- **Submit** a real word (3+ letters) with Enter or the SUBMIT button. Every
  harvest ripens the orchard: unripe → ripe → overripe → rotten.
- **Ripeness pays:** unripe ×1, ripe ×2, overripe ×3. Long words (6+ letters)
  earn +10 LONG HARVEST. A word harvested once is spent for the season — the
  ledger never repeats a word, so every round needs a fresh one.
- **Rot:** overripe fruit that is not harvested rots and falls at round end;
  fresh seeds sprout in its place.
- **HINT (−5)** lights up the best word the branches can spell.
  **RESOW** sprouts a fresh orchard but costs the round. **CLEAR** empties the
  basket. HINT, CLEAR and RESOW are buttons; Backspace undoes one pick and
  Esc pauses.
- **Season:** 10 rounds. Stars at 120 / 180 / 240 points.

## Play it

Serve `game/` with any static server and open `index.html` — no install, no
network. `node serve.ts` serves it on http://localhost:8080.

## Screenshots

1. Title — split cover: live orchard on the left, Field Guide panel with the
   four-stage ripening strip on the right
2. Round 4 in progress — COMMENT half-picked in the crate, overripe ×3 fruit
   still on the branch
3. Round 6, frozen just after an overripe ×3 harvest — burst banner, falling
   rot, fresh sprouts
4. Season complete — parchment ledger, stars, best word, timing telemetry
