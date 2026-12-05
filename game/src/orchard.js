// The orchard: the game's rules and state, with no drawing and no browser in it.
// Twelve letter-fruits grow on branches. Each round the player picks fruits to
// spell a word and submits it; the orchard then ripens one stage. Unripe pays
// x1, ripe x2, overripe x3 — but overripe fruit rots next round and falls.
// Ten rounds make one season; the harvest is scored against par. A word
// harvested once is spent for the season, so the ledger never repeats.
// Rev 4: imports lead with the domain modules (orchard → ripening →
// scoring → dictionary → season); dictionary is a word list, so it follows
// the ripening and scoring rules.
import { ripenOrchard, sproutOrchard } from './ripening.js';
import { scoreHarvest, wordScore } from './scoring.js';
import { bestWord, bestWordExcept, isWord, STAGE_BLOCKLIST } from './dictionary.js';
import { finishSeason, recordHarvest } from './season.js';

export const FRUITS = 12; // COLS * ROWS, fixed by the 4x3 orchard
export const EVENT_HARVEST = 1;
export const EVENT_OVER = 2;
/** Rev 3: extra points per overripe fruit in a picked word, so overripe
 * fruit gets harvested instead of rotting. */
export const OVERRIPE_BONUS = 10;

export function createOrchard(random, CFG) {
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
    usedWords: new Set(),
    overripePicks: 0,
    rotted: 0,
    feedback: { text: 'Pick letter-fruits to spell a word, then SUBMIT.', kind: 'info' },
    hint: null,
    over: false,
    stars: 0,
    resprouted: 0,
    falling: [],
    sprouts: [],
    burst: null,
  };

  /** Fill the orchard: 4+ vowels, a mix of unripe and ripe fruit, caps obeyed. */
  function sprout() {
    sproutOrchard(fruits, random, CFG);
    state.picked = [];
    state.hint = null;
    state.falling = [];
    state.sprouts = [];
    state.burst = null;
  }

  function reset() {
    state.score = 0;
    state.round = 1;
    state.ledger = [];
    state.best = { word: '', score: 0 };
    state.usedWords = new Set();
    state.overripePicks = 0;
    state.rotted = 0;
    state.feedback = { text: 'Pick letter-fruits to spell a word, then SUBMIT.', kind: 'info' };
    state.hint = null;
    state.over = false;
    state.stars = 0;
    state.resprouted = 0;
    state.falling = [];
    state.sprouts = [];
    state.burst = null;
    sprout();
  }

  function wordSoFar() {
    return state.picked.map((index) => fruits[index].letter).join('');
  }

  function pick(index) {
    const fruit = fruits[index];
    if (state.over || fruit.picked || fruit.ripe === CFG.RIPE.ROTTEN) return false;
    fruit.picked = true;
    state.picked.push(index);
    state.burst = null;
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

  /**
   * Submit the picked word. A short, unknown or already-harvested word bounces
   * back with feedback and costs nothing; a real word harvests, ripens the
   * orchard and advances the round. Returns an event flag. It sits with the
   * other public actions (pick/unpick) ahead of the harvest/ripen helpers it
   * calls, so the core loop reads first.
   */
  function submit() {
    if (state.over) return 0;
    if (harvestWord() === null) return 0;
    if (state.round >= CFG.ROUNDS) {
      finishSeason(state, CFG);
      return EVENT_HARVEST | EVENT_OVER;
    }
    state.round += 1;
    ripen();
    return EVENT_HARVEST;
  }

  function clearPicked() {
    while (state.picked.length > 0) unpickLast();
  }

  /** Ripen every fruit one stage; rotten fruit falls, a new seed sprouts. */
  function ripen() {
    // Rev 3: a harvested fruit does not rot. The ripen still advances and
    // replaces the picked overripe fruits with fresh seeds (board dynamics
    // unchanged), but only fruit left on the branch counts toward Rotted
    // and falls — otherwise every overripe harvest would also be tallied
    // as rot, which is why Rev 2 read Rotted: 41 against 22 overripe picks.
    const pickedSet = new Set(state.picked);
    const pickedOverripe = state.picked.filter((index) => fruits[index].ripe === CFG.RIPE.OVERRIPE).length;
    const result = ripenOrchard(fruits, random, CFG);
    state.falling = result.fell.filter((entry) => !pickedSet.has(entry.index));
    state.sprouts = result.sprouted;
    state.rotted += result.rotted - pickedOverripe;
    state.picked = [];
    state.hint = null;
  }

  /**
   * Harvest the picked word: validate it, score it, record it, freeze the
   * burst the renderer shows, then ripen the orchard and advance the round.
   * Returns null when the word bounces back with feedback instead.
   */
  function harvestWord() {
    const word = wordSoFar();
    if (word.length < 3) {
      state.feedback = { text: `"${word || '—'}" is too short — words need 3+ letters.`, kind: 'bad' };
      return null;
    }
    if (!isWord(word)) {
      state.feedback = { text: `"${word}" is not in the wordbook — pick again.`, kind: 'bad' };
      return null;
    }
    if (state.usedWords.has(word)) {
      state.feedback = { text: `"${word}" was already harvested this season — pick a fresh word.`, kind: 'bad' };
      return null;
    }
    const picked = [...state.picked];
    const scored = scoreHarvest(fruits, picked, CFG);
    state.score += scored.total;
    recordHarvest(state, word, scored.total, scored.overripeCount);
    // Rev 4: the burst carries structured fields so the ribbon can print a
    // short bold line ("+36 · CAPITAL · ×3 OVERRIPE") with a separate LONG
    // badge instead of one long softening string.
    state.burst = {
      round: state.round,
      text: `+${scored.total}`,
      sub: `${word}${scored.bonus > 0 ? ` +${scored.bonus} LONG` : ''}${scored.overripe ? ' · OVERRIPE ×3' : ''}`,
      word,
      bonus: scored.bonus,
      overripe: scored.overripe,
      at: picked,
    };
    state.feedback = { text: `+${scored.total} — ${state.burst.sub}`, kind: 'good' };
    return scored;
  }

  /** Spend 5 points: the ripest fresh word the branches can spell lights up gold. */
  function hint() {
    if (state.over || state.hint !== null) return false;
    const letters = fruits.map((fruit) => (fruit.ripe === CFG.RIPE.ROTTEN || fruit.picked ? '' : fruit.letter));
    const valueAt = (index) => (index < 0 ? 0 : CFG.LETTER_VALUE[fruits[index].letter] * CFG.MULT[fruits[index].ripe]);
    let found = bestWordExcept(letters, valueAt, state.usedWords);
    if (found === null) found = bestWord(letters, valueAt);
    if (found === null) {
      state.feedback = { text: 'No word grows on these branches — try RESOW.', kind: 'bad' };
      return false;
    }
    // Words are uppercase everywhere in the game; the wordbook is lowercase.
    const hintWord = found.word.toUpperCase();
    // Map the hint word back onto fruit indices, ripest first.
    const indices = [];
    const used = new Set();
    for (const letter of hintWord) {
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
    state.hint = { word: hintWord, indices };
    state.feedback = { text: `Hint −${CFG.HINT_COST} — gold fruits spell ${hintWord}.`, kind: 'hint' };
    return true;
  }

  /** No word grows: sprout a fresh orchard, costing this round's harvest. */
  function resow() {
    if (state.over) return false;
    state.resprouted += 1;
    state.feedback = { text: 'Resown — fresh seeds sprout, the round passes.', kind: 'info' };
    if (state.round >= CFG.ROUNDS) {
      finishSeason(state, CFG);
      return true;
    }
    state.round += 1;
    sprout();
    return true;
  }

  /** The best fresh word the branches can spell right now, without picking it. */
  function bestWordNow() {
    const letters = fruits.map((fruit) => (fruit.ripe === CFG.RIPE.ROTTEN ? '' : fruit.letter));
    const valueAt = (index) => CFG.LETTER_VALUE[fruits[index].letter] * CFG.MULT[fruits[index].ripe];
    const found = bestWordExcept(letters, valueAt, state.usedWords) ?? bestWord(letters, valueAt);
    return found === null ? null : found.word.toUpperCase();
  }

  /** Pick the best fresh word's fruits into the basket without submitting.
   * overripeBonus adds points per overripe fruit when choosing, so the bot
   * harvests fruit that would rot next round instead of letting it fall. */
  function pickWord(exclude, overripeBonus) {
    const letters = fruits.map((fruit) => (fruit.ripe === CFG.RIPE.ROTTEN ? '' : fruit.letter));
    const valueAt = (index) => CFG.LETTER_VALUE[fruits[index].letter] * CFG.MULT[fruits[index].ripe]
      + (overripeBonus > 0 && fruits[index].ripe === CFG.RIPE.OVERRIPE ? overripeBonus : 0);
    const found = bestWordExcept(letters, valueAt, exclude ?? state.usedWords);
    if (found === null) return null;
    const used = new Set();
    for (const letter of found.word) {
      let pickIndex = -1;
      let pickValue = -1;
      for (let index = 0; index < FRUITS; index += 1) {
        if (used.has(index) || fruits[index].ripe === CFG.RIPE.ROTTEN) continue;
        if (fruits[index].letter !== letter.toUpperCase()) continue;
        const value = valueAt(index);
        if (value > pickValue) { pickValue = value; pickIndex = index; }
      }
      if (pickIndex === -1) return null;
      used.add(pickIndex);
      pick(pickIndex);
    }
    return found.word.toUpperCase();
  }

  function pickBestWord(exclude) {
    return pickWord(exclude, 0);
  }

  /** Rev 3: the hint/autopilot picker — overripe fruit is worth +30 per
   * fruit on top of its letter value, and UI-ambiguous words are never
   * harvested. */
  function pickBestWordByOverripe(exclude) {
    return pickWord(exclude, OVERRIPE_BONUS);
  }

  /** The autopilot's move: the best fresh word the branches can spell, or resow. */
  function autopilotRound() {
    const excluded = new Set([...state.usedWords, ...STAGE_BLOCKLIST]);
    const word = pickBestWordByOverripe(excluded);
    if (word === null) {
      resow();
      return { word: null, score: 0 };
    }
    const before = state.score;
    submit();
    return { word, score: state.score - before };
  }

  reset();
  return { state, reset, pick, unpick, unpickLast, clearPicked, submit, hint, resow, autopilotRound, pickBestWord, pickBestWordByOverripe, bestWordNow, wordSoFar, wordScore: (indices) => wordScore(fruits, indices, CFG) };
}
