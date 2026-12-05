// The screenshot scenes behind ?shot=start|play|harvest|end. Each one plays the
// real rules forward from a fresh orchard with the autopilot (the best word the
// branches can spell each round), so every frame is what a short game really
// looks like and the same seed always gives the same frame.
import { SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE } from './render.js';

/**
 * Set `orchard` to the named scene and return the screen to draw over it and
 * the best score to show. start: title over a mid-season orchard. play: a
 * round in progress with a word half-picked. harvest: the frame right after a
 * word using an overripe x3 fruit was harvested. end: the season complete.
 */
export function stageShot(name, orchard) {
  orchard.reset();
  const state = orchard.state;
  if (name === 'start') {
    for (let round = 0; round < 3; round += 1) orchard.autopilotRound();
    return { screen: SCREEN_TITLE, best: state.score };
  }
  if (name === 'play') {
    for (let round = 0; round < 4; round += 1) orchard.autopilotRound();
    // Pick the next round's best word but leave it unsubmitted: a live basket.
    if (orchard.pickBestWord() === null) orchard.resow();
    return { screen: SCREEN_PLAY, best: state.score };
  }
  if (name === 'harvest') {
    for (let round = 0; round < 10; round += 1) {
      const before = state.score;
      const result = orchard.autopilotRound();
      if (state.over) break;
      if (result.word !== null && state.score > before && /OVERRIPE/.test(state.feedback.text)) {
        return { screen: SCREEN_PLAY, best: state.score };
      }
    }
    return { screen: state.over ? SCREEN_OVER : SCREEN_PLAY, best: state.score };
  }
  // end: the whole season, played by the autopilot.
  for (let round = 0; round < 10; round += 1) {
    orchard.autopilotRound();
    if (state.over) break;
  }
  return { screen: SCREEN_OVER, best: state.score };
}
