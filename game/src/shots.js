// The screenshot scenes behind ?shot=start|play|harvest|end. Each one plays the
// real rules forward from a fresh orchard with the autopilot (the best fresh
// word the branches can spell each round), so every frame is what a short game
// really looks like and the same seed always gives the same frame. The four
// shots are one chronological arc: title over a mid-season orchard, a live
// basket in round 4, a frozen harvest burst in round 6, the season ledger.
import { SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE } from './render.js';

/** The best fresh word the branches can spell, picked but left unsubmitted. */
function pickStrongWord(orchard, minLength, minOverripe) {
  const excluded = new Set(orchard.state.usedWords);
  for (let attempt = 0; attempt < 4; attempt += 1) {
    const state = orchard.state;
    const word = orchard.pickBestWord(excluded);
    if (word === null) return null;
    const overripe = state.picked.filter((index) => state.fruits[index].ripe === 2).length;
    if (word.length >= minLength && overripe >= minOverripe) return word;
    // Not strong enough: clear it and try the next-best fresh word.
    orchard.clearPicked();
    excluded.add(word);
  }
  return orchard.pickBestWord(excluded);
}

export function stageShot(name, orchard) {
  orchard.reset();
  const state = orchard.state;
  if (name === 'start') {
    // Title over a mid-season orchard: play until every ripeness stage shows.
    for (let round = 0; round < 5; round += 1) {
      orchard.autopilotRound();
      const stages = new Set(state.fruits.map((fruit) => fruit.ripe));
      if (round >= 2 && stages.has(0) && stages.has(1) && stages.has(2)) break;
    }
    // Half-filled basket cue: pick the best word, keep three fruits in it.
    if (orchard.pickBestWord() !== null) {
      while (state.picked.length > 3) orchard.unpickLast();
    }
    return { screen: SCREEN_TITLE, best: state.score };
  }
  if (name === 'play') {
    for (let round = 0; round < 3; round += 1) orchard.autopilotRound();
    // Round 4, live basket: a strong word with overripe fruit still on the branch.
    if (pickStrongWord(orchard, 5, 1) === null) orchard.resow();
    return { screen: SCREEN_PLAY, best: state.score };
  }
  if (name === 'harvest') {
    for (let round = 0; round < 5; round += 1) orchard.autopilotRound();
    const excluded = new Set(state.usedWords);
    // Round 6: harvest a word with overripe fruit, then freeze the burst frame.
    for (let attempt = 0; attempt < 4; attempt += 1) {
      const word = orchard.pickBestWord(excluded);
      if (word === null) break;
      const overripe = state.picked.filter((index) => state.fruits[index].ripe === 2).length;
      if (overripe >= 1) {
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
