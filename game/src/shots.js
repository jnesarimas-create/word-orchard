// The screenshot scenes behind ?shot=start|play|harvest|end. Each one plays the
// real rules forward from a fresh orchard with the autopilot (the best fresh
// word the branches can spell each round), so every frame is what a short game
// really looks like and the same seed always gives the same frame. The four
// shots are one chronological arc: title over a mid-season orchard, a live
// basket in round 4, a frozen harvest burst in round 6, the season ledger.
//
// The title stages with an empty basket and at most one separated
// falling rot (zero plucked rings, zero collisions); the cover's BEST HARVEST
// is the full-season score, not the mid-season one; the play preview shows
// the total including the LONG bonus; the harvest word is a thematic 6+
// letter common noun, never a UI-ambiguous word.
import { SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE } from './render.js';
import { STAGE_BLOCKLIST } from './dictionary.js';
import { createOrchard } from './orchard.js';
import { createRandom } from './random.js';
import * as CFG from './config.js';

/** Staging exclusion: spent words plus UI-ambiguous words the bot never harvests. */
function stagingExcluded(orchard) {
  return new Set([...orchard.state.usedWords, ...STAGE_BLOCKLIST]);
}

/** The best fresh word the branches can spell, picked but left unsubmitted. */
function pickStrongWord(orchard, minLength, maxLength, minOverripe) {
  const excluded = stagingExcluded(orchard);
  for (let attempt = 0; attempt < 4; attempt += 1) {
    const state = orchard.state;
    const word = orchard.pickBestWordByOverripe(excluded);
    if (word === null) return null;
    const overripe = state.picked.filter((index) => state.fruits[index].ripe === 2).length;
    const unpickedOverripe = state.fruits.filter((fruit, index) => fruit.ripe === 2 && !state.picked.includes(index)).length;
    if (word.length >= minLength && word.length <= maxLength && overripe >= minOverripe && unpickedOverripe >= 1) return word;
    // Not strong enough: clear it and try the next-best fresh word.
    orchard.clearPicked();
    excluded.add(word);
  }
  return orchard.pickBestWordByOverripe(excluded);
}

export function stageShot(name, orchard, seed) {
  orchard.reset();
  const state = orchard.state;
  if (name === 'start') {
    // Title over a mid-season orchard: play until every ripeness stage shows.
    for (let round = 0; round < 5; round += 1) {
      orchard.autopilotRound();
      const stages = new Set(state.fruits.map((fruit) => fruit.ripe));
      if (round >= 2 && stages.has(0) && stages.has(1) && stages.has(2)) break;
    }
    // Clean cover — at most one clearly separated falling rot in the
    // grass lane (zero plucked rings beyond the four demo fruits, zero
    // dotted holes).
    state.falling = state.falling.slice(0, 1);
    // Live demo: pick FIRE from this seed's cover fruits — F overripe x3
    // (12) + I overripe x3 (3) + R unripe x1 (1) + E ripe x2 (2) = +18 in
    // the WORD tray, with golden rings on the four fruits, so the cover
    // demonstrates the harvest and the ripening payoff in one glance.
    // Staging only: the game itself starts with an empty basket, and the
    // season score below is played on a fresh orchard.
    const demo = [['F', 2], ['I', 2], ['R', 0], ['E', 1]];
    for (const [letter, ripe] of demo) {
      const index = state.fruits.findIndex((fruit, i) => fruit.letter === letter && fruit.ripe === ripe && !fruit.picked);
      if (index === -1) { orchard.clearPicked(); break; }
      orchard.pick(index);
    }
    // The cover's BEST HARVEST is the full-season score for this seed, played
    // on a fresh orchard so it matches the end shot's score exactly. The
    // season orchard is reset before playing, exactly as stageShot('end')
    // resets its orchard — otherwise the two paths sprout from different
    // points in the random stream and the scores disagree.
    const seasonOrchard = createOrchard(createRandom(seed), CFG);
    seasonOrchard.reset();
    while (!seasonOrchard.state.over) seasonOrchard.autopilotRound();
    return { screen: SCREEN_TITLE, best: seasonOrchard.state.score };
  }
  if (name === 'play') {
    for (let round = 0; round < 3; round += 1) orchard.autopilotRound();
    // Zero stale falling rot from the previous round.
    state.falling = [];
    // Round 4, live basket: a crisp 5–6 letter word with overripe fruit,
    // leaving at least one unpicked overripe fruit on the branch.
    if (pickStrongWord(orchard, 5, 6, 1) === null) orchard.resow();
    return { screen: SCREEN_PLAY, best: state.score };
  }
  if (name === 'harvest') {
    for (let round = 0; round < 5; round += 1) orchard.autopilotRound();
    const excluded = stagingExcluded(orchard);
    // Round 6: harvest a thematic 6+ letter word with overripe fruit, then
    // freeze the burst frame. UI-ambiguous words are excluded outright.
    for (let attempt = 0; attempt < 4; attempt += 1) {
      const word = orchard.pickBestWordByOverripe(excluded);
      if (word === null) break;
      const overripe = state.picked.filter((index) => state.fruits[index].ripe === 2).length;
      if (word.length >= 6 && overripe >= 1) {
        orchard.submit();
        return { screen: SCREEN_PLAY, best: state.score };
      }
      orchard.clearPicked();
      excluded.add(word);
    }
    orchard.submit();
    return { screen: state.over ? SCREEN_OVER : SCREEN_PLAY, best: state.score };
  }
  // end: the whole season, played by the autopilot.
  for (let round = 0; round < 10; round += 1) {
    orchard.autopilotRound();
    if (state.over) break;
  }
  return { screen: SCREEN_OVER, best: state.score };
}
