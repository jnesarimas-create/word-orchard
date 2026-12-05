// Ripening only: how fruit ages, falls, and sprouts. No drawing, no browser.
// Every draw goes through the seeded random, so a seed always grows the same
// orchard — and every board obeys the same fairness rules: 4+ vowels, at most
// one of J/Q/X/Z, at most two rare letters in total (K/V/W included), never
// Z and W together, and at most two of any consonant at once.

const RARE_TOP_SET = new Set('JQXZ');
const RARE_SET = new Set('JQXZKVW');

function countLetter(fruits, letter) {
  let count = 0;
  for (const fruit of fruits) if (fruit.letter === letter) count += 1;
  return count;
}

/** Rev 4 combined rare-letter cap: a rare letter is allowed only when the
 * board still has room for it — at most one J/Q/X/Z, at most two rare
 * letters in total, never Z beside W, and never the same rare letter twice. */
function rareAllowed(fruits, letter, CFG) {
  if (countLetter(fruits, letter) >= CFG.MAX_RARE) return false;
  let top = 0;
  let total = 0;
  let hasZ = false;
  let hasW = false;
  for (const fruit of fruits) {
    if (RARE_TOP_SET.has(fruit.letter)) top += 1;
    if (RARE_SET.has(fruit.letter)) total += 1;
    if (fruit.letter === 'Z') hasZ = true;
    if (fruit.letter === 'W') hasW = true;
  }
  if (RARE_TOP_SET.has(letter) && top >= CFG.MAX_RARE_TOP) return false;
  if (total >= CFG.MAX_RARE_TOTAL) return false;
  if (letter === 'Z' && hasW) return false;
  if (letter === 'W' && hasZ) return false;
  return true;
}

function countVowels(fruits, CFG) {
  let count = 0;
  for (const fruit of fruits) if (CFG.VOWELS.includes(fruit.letter)) count += 1;
  return count;
}

function drawVowel(random, CFG) {
  return CFG.VOWELS[Math.floor(random() * CFG.VOWELS.length)];
}

/**
 * One letter for a branch, obeying the caps against the letters already on
 * the orchard. Rejection sampling first (bounded, so the random stream stays
 * short), then a deterministic scan of the bag from a random offset; a vowel
 * is always valid, so the fallback can never fail.
 */
export function drawConstrainedLetter(fruits, random, CFG) {
  for (let attempt = 0; attempt < 8; attempt += 1) {
    const letter = CFG.BAG[Math.floor(random() * CFG.BAG.length)];
    if (RARE_SET.has(letter)) {
      if (rareAllowed(fruits, letter, CFG)) return letter;
    } else if (CFG.VOWELS.includes(letter)) {
      return letter;
    } else if (countLetter(fruits, letter) < CFG.MAX_CONSONANT) {
      return letter;
    }
  }
  const start = Math.floor(random() * CFG.BAG.length);
  for (let offset = 0; offset < CFG.BAG.length; offset += 1) {
    const letter = CFG.BAG[(start + offset) % CFG.BAG.length];
    if (RARE_SET.has(letter)) {
      if (rareAllowed(fruits, letter, CFG)) return letter;
    } else if (CFG.VOWELS.includes(letter)) {
      return letter;
    } else if (countLetter(fruits, letter) < CFG.MAX_CONSONANT) {
      return letter;
    }
  }
  return 'E';
}

/** Fill the orchard from scratch: 4 or 5 vowel spots, the rest constrained draws. */
export function sproutOrchard(fruits, random, CFG) {
  for (const fruit of fruits) fruit.letter = '';
  const vowelSpots = new Set();
  const vowelCount = CFG.VOWEL_FLOOR + (random() < 0.5 ? 1 : 0);
  while (vowelSpots.size < vowelCount) vowelSpots.add(Math.floor(random() * fruits.length));
  for (let index = 0; index < fruits.length; index += 1) {
    const fruit = fruits[index];
    fruit.letter = vowelSpots.has(index) ? drawVowel(random, CFG) : drawConstrainedLetter(fruits, random, CFG);
    fruit.ripe = random() < 0.45 ? CFG.RIPE.RIPE : CFG.RIPE.UNRIPE;
    fruit.picked = false;
    fruit.hinted = false;
  }
}

/**
 * Replace every rotten fruit on the branches with a fresh seed. Returns the
 * fruits that fell, with the letter each one carried, so the renderer can
 * show the fall and the new sprout.
 */
export function dropRottenFruit(fruits, random, CFG) {
  const fell = [];
  for (const fruit of fruits) {
    if (fruit.ripe !== CFG.RIPE.ROTTEN) continue;
    fell.push({ index: fruit.id, letter: fruit.letter });
    fruit.letter = '';
    fruit.letter = drawConstrainedLetter(fruits, random, CFG);
    fruit.ripe = random() < 0.4 ? CFG.RIPE.RIPE : CFG.RIPE.UNRIPE;
    fruit.picked = false;
    fruit.hinted = false;
  }
  return fell;
}

/**
 * Ripen every fruit one stage; rotten fruit falls and a new seed sprouts in
 * its place, and the vowel floor is repaired. Returns { fell, sprouted, rotted }.
 */
export function ripenOrchard(fruits, random, CFG) {
  for (const fruit of fruits) {
    fruit.ripe = Math.min(CFG.RIPE.ROTTEN, fruit.ripe + 1);
    fruit.picked = false;
    fruit.hinted = false;
  }
  const fell = dropRottenFruit(fruits, random, CFG);
  const sprouted = [...fell];
  // Keep at least the vowel floor on the branches after the fall.
  let vowels = countVowels(fruits, CFG);
  for (const fruit of fruits) {
    if (vowels >= CFG.VOWEL_FLOOR) break;
    if (!CFG.VOWELS.includes(fruit.letter)) {
      fruit.letter = drawVowel(random, CFG);
      vowels += 1;
    }
  }
  return { fell, sprouted, rotted: fell.length };
}
