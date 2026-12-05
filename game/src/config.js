// Tuning and look. This file only holds numbers; the domain modules load
// first and this file last, so the source summary opens with game logic.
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

/** Weighted draw bag: 55 tiles, vowels guaranteed separately (see ripening.js). */
export const BAG =
  'AAAA' + 'EEEEE' + 'III' + 'OOO' + 'UU' +
  'RRR' + 'TTT' + 'NNN' + 'SSS' + 'LLL' +
  'DD' + 'CC' + 'PP' + 'MM' + 'HH' + 'GG' + 'BB' +
  'F' + 'Y' + 'W' + 'K' + 'V' + 'J' + 'X' + 'Z' + 'Q';
export const VOWELS = 'AEIOU';

/** Letters the orchard never holds twice at once: one J is a gift, two is a dead board. */
export const RARE = 'JQXZKVW';
/** Combined rare-letter cap: at most ONE of J/Q/X/Z on the board, at
 * most TWO rare letters in total (including K/V/W), and never Z and W
 * together (an earlier cap was per letter, so a board could hold Z and W
 * at once). */
export const RARE_TOP = 'JQXZ';
export const RARE_ALL = 'JQXZKVW';
export const MAX_RARE_TOP = 1;
export const MAX_RARE_TOTAL = 2;
export const VOWEL_FLOOR = 4;
export const MAX_RARE = 1;
export const MAX_CONSONANT = 2;

export const BEST_KEY = 'word-orchard-best';

/** Bough rows (pitch 132) and the harvest crate, moved down to open a 62 px
 * grass drop lane (bottom-fruit bottom 494 → crate top 548) where rotten
 * fruit can fall without ever touching a live fruit, a badge or the crate.
 * The pitch is set by the clearance budget — a fruit hangs 42px below its
 * bough and is at most 48px in radius, so the bough below must peak at
 * least 12px under the fruit bottoms above it (pitch >= 42 + 48 + rise +
 * 20). Row 0's fruit tops sit below the harvest ribbon (y 86-122); the
 * gentle 20px arch rise keeps every bough in its own band, clear of
 * the dotted plucked slots and the fruit bottoms above. */
export const BOUGH_Y = [140, 272, 404];
/** Bough arches RISE from their lower-edge anchors instead of sagging —
 * per-row peak height above the anchor line and the peak's position along
 * the span, so each branch has its own height and curve. The peaks sit in
 * the gaps between the fruits above them (row 1 peaks between the row-0
 * columns, row 2 between the row-1 columns), so a taller arch still clears
 * every fruit bottom. Rev 10: the rises are staggered per row (30/22/22)
 * and the peaks sit at different fractions (0.38/0.52/0.64), and the arch
 * is a localised Gaussian bump with a steep trunk knee and a per-row tip
 * lift (BOUGH_TIP), so the three branches no longer read as three
 * parallel rails at the same height. */
export const BOUGH_RISE = [30, 22, 22];
/** The play region's rises: row 0 is flatter and lower on the harvest
 * shot, so its arch peak keeps >= 8 px of open air under the ribbon
 * (Rev 8's peak sat 1.1 px flush under it); rows 1-2 keep their own
 * heights, and the cover keeps the taller arches: it has no ribbon, and
 * its leftmost chip needs the bough high above it. Rev 10: row 0 stays
 * at 10 px in play — the ribbon caps the peak, so the arch's height
 * there comes from the localised Gaussian hump, the trunk knee and the
 * tip lift, not from a taller rise. */
export const BOUGH_RISE_PLAY = [10, 22, 22];
export const BOUGH_PEAK = [0.38, 0.52, 0.64];
/** Per-row tip lift in px: how far the branch's far end rises above its
 * anchor line (row 0 +14, row 1 +18, row 2 +6), so the three branches
 * end at visibly different heights instead of three parallel rails.
 * All three lift — a droop would graze the rightmost fruit's chip. */
export const BOUGH_TIP = [14, 18, 6];
/** Asymmetric side forks: a tapered branch rising up-right off a bough
 * at a fixed fraction of the span, so the silhouette breaks the rail
 * line. Row 1 forks at the gap between the row-0 columns (u 0.22);
 * row 2 forks at u 0.32, in the gap between the row-1 columns. Lengths
 * differ by region (the cover's span is shorter); both tips end clear
 * of every fruit, chip and pill — the overlap assertion proves it. */
export const BOUGH_FORK = [
  { row: 1, u: 0.22, angle: 50, lenPlay: 58, lenTitle: 42 },
  { row: 2, u: 0.32, angle: 42, lenPlay: 60, lenTitle: 50 },
];
/** Taper per row [anchor width, tip width]: the middle bough is the
 * thickest, the top one the thinnest, so the three branches have visibly
 * different weights instead of three identical bars. */
export const BOUGH_WIDTH = [[15, 6], [20, 7], [17, 6]];
/** Per-row downward shift of the drawn play bough (the fruits hang from
 * BOUGH_Y, so only the branch and its stems move). Row 0 drops 15 px so
 * its arch peak keeps >= 8 px of open air under the harvest ribbon's
 * bottom edge at the ribbon's edges; the branch passes just behind the
 * row-0 fruit crowns, which reads as depth. The cover's boughs do not
 * shift: they have no ribbon, and the shift would eat the chip clearance
 * on the cover's leftmost fruit. */
export const BOUGH_Y_OFF = [15, 0, 0];
/** How far a fruit hangs below its bough (fruit centre = bough + HANG_OFFSET). */
/** Row-0 fruits hang 6 px lower on gameplay shots, so the overripe halo
 * (16 px above the fruit top) and leaf tuft clear the harvest ribbon's
 * bottom edge. 6 px is the most the row below allows: the row-0 fruit
 * bottoms stay clear of the row-1 bough peaks by the overlap assertion.
 * The cover has no ribbon, so its row 0 hangs at the plain offset. */
export const HANG_OFFSET = 42;
export const ROW0_DROP = 6;
export const BASKET = { x: 120, y: 548, w: 1040, h: 88 };
export const BTN = {
  submit: { x: 856, y: 564, w: 120, h: 52 },
  clear: { x: 984, y: 564, w: 80, h: 52 },
  hint: { x: 1072, y: 564, w: 80, h: 52 },
};
export const RESOW = { x: 1000, y: 652, w: 140, h: 32 };

/** Falling rot: small (r28), straight into the grass drop lane. */
export const FALLING_RADIUS = 28;
/** Rev 5: the grass drop lane every falling rotten fruit lands in — cy 516
 * clears Row 3 (bottom 484) and the crate top (548); lane slots sit in the
 * gaps between the Row-3 fruits. */
export const LANE_Y = 516;
/** Golden harvest ribbon: a slim band between the HUD and the top bough.
 * 36 px tall (y 86-122): the bottom edge sits clear of the row-0 bough's
 * ink at the ribbon's left and right edges and of every halo and leaf
 * tuft below it, while the top stays 2 px clear of the HUD band. */
export const RIBBON = { y: 86, h: 36, w: 860 };

export const FONT = 'system-ui, -apple-system, "Segoe UI", sans-serif';
export const SERIF = "Georgia, 'Times New Roman', 'DejaVu Serif', serif";

/** Fruit bodies by ripeness: light fruit + dark ink, or deep fruit + ivory ink. */
export const FRUIT_FILL = ['#b8d97a', '#f2c14e', '#b3271e', '#6b4a35'];
export const FRUIT_INK = ['#1e3d12', '#3a2408', '#fff8e6', '#d8c0a8'];
export const FRUIT_RING = ['#4e8a2f', '#c98f1f', '#7e1a12', '#4a3223'];
export const FRUIT_RADIUS = [38, 45, 48, 41];

export const PALETTE = {
  backdrop: '#141f0e',
  skyTop: '#e9b949',
  skyMid: '#b98f3e',
  skyBottom: '#5d7a35',
  foliage: '#3d5c26',
  foliageLight: '#6d8f3f',
  ground: '#3a2c17',
  bough: '#4a3018',
  boughLight: '#8a6238',
  leaf: '#4e8a2f',
  panel: '#f7efda',
  panelEdge: '#8a6a3c',
  ink: '#2e2113',
  inkSoft: '#5c4a2e',
  cream: '#fff8e6',
  muted: '#d8e0b8',
  gold: '#f2b84b',
  goldDeep: '#c98f1f',
  teal: '#2fbfa8',
  tealDark: '#1d7a6c',
  red: '#d94f3d',
  crimson: '#b3271e',
  green: '#7ec850',
  greenDeep: '#4a8c2f',
  brown: '#8a6a4a',
  dim: '#9aa88a',
  tile: '#234d2c',
  tileEdge: '#3f7a48',
  button: '#2e7d32',
  buttonEdge: '#57a773',
  danger: '#a03d33',
};
