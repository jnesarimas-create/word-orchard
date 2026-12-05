// The orchard: the game's rules and state, with no drawing and no browser in it.
// Twelve letter-fruits grow on branches. Each round the player picks fruits to
// spell a word and submits it; the orchard then ripens one stage. Unripe pays
// x1, ripe x2, overripe x3 — but overripe fruit rots next round and falls.
// Ten rounds make one season; the harvest is scored against par.
import { bestWord, isWord } from './dictionary.js';

export const FRUITS = 12; // COLS * ROWS, fixed by the 4x3 orchard
export const EVENT_HARVEST = 1;
export const EVENT_OVER = 2;

export function createOrchard(random, CFG) {
  function drawLetter() {
    return CFG.BAG[Math.floor(random() * CFG.BAG.length)];
  }

  function drawVowel() {
    return CFG.VOWELS[Math.floor(random() * CFG.VOWELS.length)];
  }

  const fruits = [];
  for (let index = 0; index < FRUITS; index += 1) {
    fruits.push({ letter: 'A', ripe: CFG.RIPE.UNRIPE, picked: false, hinted: false, id: index });
  }
  const state = {
    fruits,
    picked: [],
    score: 0,
    round: 1,
    ledger: [],
    best: { word: '', score: 0 },
    feedback: { text: 'Pick letter-fruits to spell a word, then SUBMIT.', kind: 'info' },
    hint: null,
    over: false,
    stars: 0,
    resprouted: 0,
  };

  /** Fill the orchard: at least 3 vowels, a mix of unripe and ripe fruit. */
  function sprout() {
    const vowelSpots = new Set();
    while (vowelSpots.size < 3) vowelSpots.add(Math.floor(random() * FRUITS));
    for (let index = 0; index < FRUITS; index += 1) {
      const fruit = fruits[index];
      fruit.letter = vowelSpots.has(index) ? drawVowel() : drawLetter();
      fruit.ripe = random() < 0.45 ? CFG.RIPE.RIPE : CFG.RIPE.UNRIPE;
      fruit.picked = false;
      fruit.hinted = false;
    }
    state.picked = [];
    state.hint = null;
  }

  function reset() {
    state.score = 0;
    state.round = 1;
    state.ledger = [];
    state.best = { word: '', score: 0 };
    state.feedback = { text: 'Pick letter-fruits to spell a word, then SUBMIT.', kind: 'info' };
    state.hint = null;
    state.over = false;
    state.stars = 0;
    state.resprouted = 0;
    sprout();
  }

  function wordSoFar() {
    return state.picked.map((index) => fruits[index].letter).join('');
  }

  function wordScore(indices) {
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

  function pick(index) {
    const fruit = fruits[index];
    if (state.over || fruit.picked || fruit.ripe === CFG.RIPE.ROTTEN) return false;
    fruit.picked = true;
    state.picked.push(index);
    return true;
  }

  function unpick(index) {
    const at = state.picked.indexOf(index);
    if (at === -1) return false;
    state.picked.splice(at, 1);
    fruits[index].picked = false;
    return true;
  }

  function unpickLast() {
    const last = state.picked[state.picked.length - 1];
    if (last === undefined) return false;
    return unpick(last);
  }

  function clearPicked() {
    while (state.picked.length > 0) unpickLast();
  }

  /** Ripen every fruit one stage; rotten fruit falls and a new seed sprouts. */
  function ripen() {
    for (const fruit of fruits) {
      fruit.ripe = Math.min(CFG.RIPE.ROTTEN, fruit.ripe + 1);
      fruit.picked = false;
      fruit.hinted = false;
    }
    state.picked = [];
    state.hint = null;
    for (const fruit of fruits) {
      if (fruit.ripe === CFG.RIPE.ROTTEN) {
        fruit.letter = drawLetter();
        fruit.ripe = random() < 0.4 ? CFG.RIPE.RIPE : CFG.RIPE.UNRIPE;
      }
    }
    // Keep at least 3 vowels on the branches after the fall.
    let vowels = fruits.filter((fruit) => CFG.VOWELS.includes(fruit.letter)).length;
    for (const fruit of fruits) {
      if (vowels >= 3) break;
      if (!CFG.VOWELS.includes(fruit.letter)) {
        fruit.letter = drawVowel();
        vowels += 1;
      }
    }
  }

  function finishSeason() {
    state.over = true;
    state.stars = state.score >= CFG.PAR.three ? 3 : state.score >= CFG.PAR.two ? 2 : state.score >= CFG.PAR.one ? 1 : 0;
    state.feedback = {
      text: state.stars === 3 ? 'BOUNTIFUL HARVEST — three stars!' : state.stars > 0 ? `Season done — ${state.stars} star${state.stars > 1 ? 's' : ''} earned.` : 'Season done — the orchard beat you this time.',
      kind: state.stars === 3 ? 'good' : 'info',
    };
  }

  /**
   * Submit the picked word. A short or unknown word bounces back with feedback
   * and costs nothing; a real word harvests, ripens the orchard and advances
   * the round. Returns an event flag.
   */
  function submit() {
    if (state.over) return 0;
    const word = wordSoFar();
    if (word.length < 3) {
      state.feedback = { text: `"${word || '—'}" is too short — words need 3+ letters.`, kind: 'bad' };
      return 0;
    }
    if (!isWord(word)) {
      state.feedback = { text: `"${word}" is not in the wordbook — pick again.`, kind: 'bad' };
      return 0;
    }
    const picked = [...state.picked];
    const { total } = wordScore(picked);
    let gained = total;
    let bonus = '';
    if (word.length >= CFG.LONG_WORD) {
      gained += CFG.LONG_BONUS;
      bonus = ` +${CFG.LONG_BONUS} LONG`;
    }
    const overripe = picked.some((index) => fruits[index].ripe === CFG.RIPE.OVERRIPE);
    state.score += gained;
    state.ledger.push({ word, score: gained });
    if (gained > state.best.score) state.best = { word, score: gained };
    state.feedback = {
      text: `+${gained} — ${word}${bonus}${overripe ? ' · OVERRIPE ×3!' : ''}`,
      kind: 'good',
    };
    if (state.round >= CFG.ROUNDS) {
      finishSeason();
      return EVENT_HARVEST | EVENT_OVER;
    }
    state.round += 1;
    ripen();
    return EVENT_HARVEST;
  }

  /** Spend 5 points: the ripest word the branches can spell lights up gold. */
  function hint() {
    if (state.over || state.hint !== null) return false;
    const letters = fruits.map((fruit) => (fruit.ripe === CFG.RIPE.ROTTEN || fruit.picked ? '' : fruit.letter));
    const valueAt = (index) => (index < 0 ? 0 : CFG.LETTER_VALUE[fruits[index].letter] * CFG.MULT[fruits[index].ripe]);
    const found = bestWord(letters, valueAt);
    if (found === null) {
      state.feedback = { text: 'No word grows on these branches — try RESOW.', kind: 'bad' };
      return false;
    }
    // Map the hint word back onto fruit indices, ripest first.
    const indices = [];
    const used = new Set();
    for (const letter of found.word) {
      let pick = -1;
      let pickValue = -1;
      for (let index = 0; index < FRUITS; index += 1) {
        if (used.has(index) || fruits[index].picked || fruits[index].ripe === CFG.RIPE.ROTTEN) continue;
        if (fruits[index].letter !== letter.toUpperCase()) continue;
        const value = CFG.LETTER_VALUE[letter.toUpperCase()] * CFG.MULT[fruits[index].ripe];
        if (value > pickValue) { pickValue = value; pick = index; }
      }
      if (pick === -1) return false;
      used.add(pick);
      indices.push(pick);
    }
    state.score = Math.max(0, state.score - CFG.HINT_COST);
    for (const index of indices) fruits[index].hinted = true;
    state.hint = { word: found.word, indices };
    state.feedback = { text: `Hint −${CFG.HINT_COST} — gold fruits spell ${found.word}.`, kind: 'hint' };
    return true;
  }

  /** No word grows: sprout a fresh orchard, costing this round's harvest. */
  function resow() {
    if (state.over) return false;
    state.resprouted += 1;
    state.feedback = { text: 'Resown — fresh seeds sprout, the round passes.', kind: 'info' };
    if (state.round >= CFG.ROUNDS) {
      finishSeason();
      return true;
    }
    state.round += 1;
    sprout();
    return true;
  }

  /** The best word the branches can spell right now, without picking it. */
  function bestWordNow() {
    const letters = fruits.map((fruit) => (fruit.ripe === CFG.RIPE.ROTTEN ? '' : fruit.letter));
    const valueAt = (index) => CFG.LETTER_VALUE[fruits[index].letter] * CFG.MULT[fruits[index].ripe];
    const found = bestWord(letters, valueAt);
    return found === null ? null : found.word;
  }

  /** Pick the best word's fruits into the basket without submitting. */
  function pickBestWord() {
    const letters = fruits.map((fruit) => (fruit.ripe === CFG.RIPE.ROTTEN ? '' : fruit.letter));
    const valueAt = (index) => CFG.LETTER_VALUE[fruits[index].letter] * CFG.MULT[fruits[index].ripe];
    const found = bestWord(letters, valueAt);
    if (found === null) return null;
    const used = new Set();
    for (const letter of found.word) {
      let pickIndex = -1;
      let pickValue = -1;
      for (let index = 0; index < FRUITS; index += 1) {
        if (used.has(index) || fruits[index].ripe === CFG.RIPE.ROTTEN) continue;
        if (fruits[index].letter !== letter.toUpperCase()) continue;
        const value = CFG.LETTER_VALUE[letter.toUpperCase()] * CFG.MULT[fruits[index].ripe];
        if (value > pickValue) { pickValue = value; pickIndex = index; }
      }
      if (pickIndex === -1) return null;
      used.add(pickIndex);
      pick(pickIndex);
    }
    return found.word;
  }

  /** The autopilot's move: the best word the branches can spell, or resow. */
  function autopilotRound() {
    const word = pickBestWord();
    if (word === null) {
      resow();
      return { word: null, score: 0 };
    }
    const before = state.score;
    submit();
    return { word, score: state.score - before };
  }

  reset();
  return { state, reset, pick, unpick, unpickLast, clearPicked, submit, hint, resow, autopilotRound, pickBestWord, bestWordNow, wordSoFar, wordScore };
}
