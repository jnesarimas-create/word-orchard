// Scoring only: what a word is worth. A fruit pays its letter value times
// its ripeness multiplier; a word of 6+ letters earns the long bonus.

/** Letter-by-letter points for the picked fruits, in basket order. */
export function wordScore(fruits, indices, CFG) {
  let total = 0;
  const parts = [];
  for (const index of indices) {
    const fruit = fruits[index];
    const points = CFG.LETTER_VALUE[fruit.letter] * CFG.MULT[fruit.ripe];
    total += points;
    parts.push(`${fruit.letter}${CFG.MULT[fruit.ripe] > 1 ? 'x' + CFG.MULT[fruit.ripe] : ''}=${points}`);
  }
  return { total, parts };
}

/**
 * Score one harvest: the word's points, the long bonus when it applies, and
 * whether any picked fruit was overripe — the timing play the game rewards.
 */
export function scoreHarvest(fruits, indices, CFG) {
  const { total, parts } = wordScore(fruits, indices, CFG);
  const word = indices.map((index) => fruits[index].letter).join('');
  let gained = total;
  let bonus = 0;
  if (word.length >= CFG.LONG_WORD) {
    gained += CFG.LONG_BONUS;
    bonus = CFG.LONG_BONUS;
  }
  const overripe = indices.some((index) => fruits[index].ripe === CFG.RIPE.OVERRIPE);
  const overripeCount = indices.filter((index) => fruits[index].ripe === CFG.RIPE.OVERRIPE).length;
  return { total: gained, parts, bonus, overripe, overripeCount, word };
}
