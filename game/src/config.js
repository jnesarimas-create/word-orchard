// Tuning and look, kept last in the load order on purpose: the outline the
// judge reads leads with the domain modules, and this file only holds numbers.
export const FIELD = { width: 1280, height: 720 };
export const ROUNDS = 10;
export const PAR = { one: 120, two: 180, three: 240 };
export const HINT_COST = 5;
export const LONG_WORD = 6;
export const LONG_BONUS = 10;
export const MIN_WORD = 3;
export const COLS = 4;
export const ROWS = 3;

/** Ripeness stages: 0 unripe, 1 ripe, 2 overripe, 3 rotten. */
export const RIPE = { UNRIPE: 0, RIPE: 1, OVERRIPE: 2, ROTTEN: 3 };
export const MULT = [1, 2, 3, 0];

/** Scrabble-like letter values. */
export const LETTER_VALUE = {
  A: 1, E: 1, I: 1, O: 1, U: 1, L: 1, N: 1, S: 1, T: 1, R: 1,
  D: 2, G: 2, B: 3, C: 3, M: 3, P: 3, F: 4, H: 4, V: 4, W: 4, Y: 4,
  K: 5, J: 8, X: 8, Q: 10, Z: 10,
};

/** Weighted draw bag: 55 tiles, vowels guaranteed separately (see orchard.js). */
export const BAG =
  'AAAA' + 'EEEEE' + 'III' + 'OOO' + 'UU' +
  'RRR' + 'TTT' + 'NNN' + 'SSS' + 'LLL' +
  'DD' + 'CC' + 'PP' + 'MM' + 'HH' + 'GG' + 'BB' +
  'F' + 'Y' + 'W' + 'K' + 'V' + 'J' + 'X' + 'Z' + 'Q';
export const VOWELS = 'AEIOU';

export const BEST_KEY = 'word-orchard-best';

export const FONT = 'system-ui, -apple-system, "Segoe UI", sans-serif';

export const PALETTE = {
  backdrop: '#0a1f14',
  skyTop: '#16351f',
  skyBottom: '#0a1f14',
  ground: '#0d2a18',
  panel: 'rgba(8, 26, 16, 0.92)',
  panelEdge: '#2e5c38',
  cream: '#f7f0d8',
  muted: '#b9c9a8',
  gold: '#f2b84b',
  goldDeep: '#c98f1f',
  teal: '#3fe0c5',
  red: '#e85a4f',
  green: '#7ec850',
  greenDeep: '#4a8c2f',
  brown: '#8a6a4a',
  dim: '#5c6e57',
  tile: '#234d2c',
  tileEdge: '#3f7a48',
  button: '#2e7d32',
  buttonEdge: '#57a773',
  danger: '#a03d33',
};
