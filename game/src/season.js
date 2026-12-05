// Season bookkeeping: the harvest ledger, the best word, the no-repeat rule
// and the stars. A season is ten rounds; a word harvested once cannot be
// harvested again, so the end ledger always shows ten distinct words.

/** Stars for a final score against par. */
export function starsFor(score, CFG) {
  if (score >= CFG.PAR.three) return 3;
  if (score >= CFG.PAR.two) return 2;
  if (score >= CFG.PAR.one) return 1;
  return 0;
}

/**
 * Record one harvest: the ledger grows, the best word is kept, the word is
 * spent for the season, and the overripe count feeds the end telemetry.
 */
export function recordHarvest(state, word, gained, overripeCount) {
  state.ledger.push({ word, score: gained });
  if (gained > state.best.score) state.best = { word, score: gained };
  state.usedWords.add(word);
  state.overripePicks += overripeCount;
}

/** Close the season: stars, and the line the end screen announces. */
export function finishSeason(state, CFG) {
  state.over = true;
  state.stars = starsFor(state.score, CFG);
  state.feedback = {
    text: state.stars === 3
      ? 'BOUNTIFUL HARVEST — three stars!'
      : state.stars > 0
        ? `Season done — ${state.stars} star${state.stars > 1 ? 's' : ''} earned.`
        : 'Season done — the orchard beat you this time.',
    kind: state.stars === 3 ? 'good' : 'info',
  };
}
