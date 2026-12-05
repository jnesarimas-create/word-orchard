// Drawing only: the orchard's state and the current screen in, pixels out. The
// 1280x720 playfield is scaled to fit the window and centred. Every visual is
// a function of state alone, so a staged shot always paints the same frame.

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_PAUSED = 'paused';
export const SCREEN_OVER = 'over';

const GRID = { x: 190, y: 96, cellW: 225, cellH: 124, fruitR: 52 };
const BASKET = { x: 120, y: 496, w: 1040, h: 88 };
const BTN = {
  submit: { x: 856, y: 512, w: 120, h: 52 },
  clear: { x: 984, y: 512, w: 80, h: 52 },
  hint: { x: 1072, y: 512, w: 80, h: 52 },
};
const RESOW = { x: 1000, y: 600, w: 140, h: 32 };

const BOKEH = [
  [120, 120, 46], [420, 80, 30], [760, 110, 38], [1120, 90, 52],
  [180, 640, 40], [560, 660, 34], [940, 640, 44], [1210, 420, 28],
];

function fruitCenter(index) {
  const col = index % CFG.COLS;
  const row = Math.floor(index / CFG.COLS);
  return {
    x: GRID.x + GRID.cellW * (col + 0.5),
    y: GRID.y + GRID.cellH * (row + 0.5),
  };
}

function inRect(x, y, rect) {
  return x >= rect.x && x <= rect.x + rect.w && y >= rect.y && y <= rect.y + rect.h;
}

let CFG = null;

export function createRenderer(canvas, config) {
  CFG = config;
  const context = canvas.getContext('2d');
  const view = { scale: 1, x: 0, y: 0, ratio: 1 };

  function resize() {
    const ratio = window.devicePixelRatio || 1;
    const width = Math.round(window.innerWidth * ratio);
    const height = Math.round(window.innerHeight * ratio);
    canvas.width = width;
    canvas.height = height;
    view.ratio = ratio;
    view.scale = Math.min(width / CFG.FIELD.width, height / CFG.FIELD.height);
    view.x = (width - CFG.FIELD.width * view.scale) / 2;
    view.y = (height - CFG.FIELD.height * view.scale) / 2;
  }

  function toField(clientX, clientY) {
    return {
      x: (clientX * view.ratio - view.x) / view.scale,
      y: (clientY * view.ratio - view.y) / view.scale,
    };
  }

  /** Which fruit (index) or button ('submit' | 'clear' | 'hint' | 'resow') sits at the field point. */
  function hitAt(x, y) {
    for (const name of ['submit', 'clear', 'hint']) {
      if (inRect(x, y, BTN[name])) return { button: name };
    }
    if (inRect(x, y, RESOW)) return { button: 'resow' };
    for (let index = 0; index < CFG.COLS * CFG.ROWS; index += 1) {
      const center = fruitCenter(index);
      const dx = x - center.x;
      const dy = y - center.y;
      if (dx * dx + dy * dy <= (GRID.fruitR + 10) * (GRID.fruitR + 10)) return { fruit: index };
    }
    return null;
  }

  const fonts = new Map();
  function text(value, x, y, size, color, align, weight) {
    const key = `${weight || ''}${size}`;
    if (!fonts.has(key)) fonts.set(key, `${weight || ''}${size}px ${CFG.FONT}`);
    context.font = fonts.get(key);
    context.fillStyle = color;
    context.textAlign = align || 'left';
    context.fillText(value, x, y);
  }

  function roundRect(x, y, w, h, r) {
    context.beginPath();
    context.moveTo(x + r, y);
    context.arcTo(x + w, y, x + w, y + h, r);
    context.arcTo(x + w, y + h, x, y + h, r);
    context.arcTo(x, y + h, x, y, r);
    context.arcTo(x, y, x + w, y, r);
    context.closePath();
  }

  function drawBackground() {
    const gradient = context.createLinearGradient(0, 0, 0, CFG.FIELD.height);
    gradient.addColorStop(0, CFG.PALETTE.skyTop);
    gradient.addColorStop(1, CFG.PALETTE.skyBottom);
    context.fillStyle = gradient;
    context.fillRect(0, 0, CFG.FIELD.width, CFG.FIELD.height);
    for (const [x, y, r] of BOKEH) {
      context.fillStyle = 'rgba(126, 200, 80, 0.07)';
      context.beginPath();
      context.arc(x, y, r, 0, Math.PI * 2);
      context.fill();
    }
    context.strokeStyle = 'rgba(6, 20, 11, 0.8)';
    context.lineWidth = 10;
    context.beginPath();
    context.moveTo(0, 150);
    context.bezierCurveTo(300, 110, 500, 190, 760, 130);
    context.stroke();
    context.beginPath();
    context.moveTo(1280, 560);
    context.bezierCurveTo(1000, 520, 820, 600, 560, 560);
    context.stroke();
    context.fillStyle = CFG.PALETTE.ground;
    context.fillRect(0, CFG.FIELD.height - 26, CFG.FIELD.width, 26);
  }

  function drawFruit(state, index) {
    const fruit = state.fruits[index];
    const center = fruitCenter(index);
    const picked = fruit.picked;
    const radius = picked ? GRID.fruitR * 0.62 : GRID.fruitR;
    let fill = CFG.PALETTE.greenDeep;
    let ring = CFG.PALETTE.green;
    if (fruit.ripe === CFG.RIPE.RIPE) { fill = '#a67c1a'; ring = CFG.PALETTE.gold; }
    if (fruit.ripe === CFG.RIPE.OVERRIPE) { fill = '#8c2f27'; ring = CFG.PALETTE.red; }
    if (fruit.ripe === CFG.RIPE.ROTTEN) { fill = '#4a3a2c'; ring = CFG.PALETTE.brown; }
    if (picked) { fill = '#1d3a24'; ring = CFG.PALETTE.gold; }

    context.fillStyle = ring;
    context.beginPath();
    context.arc(center.x, center.y, radius + 4, 0, Math.PI * 2);
    context.fill();
    context.fillStyle = fill;
    context.beginPath();
    context.arc(center.x, center.y, radius, 0, Math.PI * 2);
    context.fill();
    if (fruit.hinted) {
      context.strokeStyle = CFG.PALETTE.gold;
      context.lineWidth = 4;
      context.setLineDash([10, 6]);
      context.beginPath();
      context.arc(center.x, center.y, radius + 12, 0, Math.PI * 2);
      context.stroke();
      context.setLineDash([]);
      text('★', center.x, center.y - radius - 16, 22, CFG.PALETTE.gold, 'center', 'bold ');
    }
    context.textBaseline = 'alphabetic';
    const letterColor = fruit.ripe === CFG.RIPE.ROTTEN ? '#9a8a76' : CFG.PALETTE.cream;
    text(fruit.letter, center.x, center.y + (picked ? 14 : 20), picked ? 34 : 52, letterColor, 'center', 'bold ');
    if (!picked) {
      text(String(CFG.LETTER_VALUE[fruit.letter]), center.x, center.y + radius - 8, 16, CFG.PALETTE.muted, 'center', 'bold ');
    }
    if (!picked && fruit.ripe !== CFG.RIPE.UNRIPE && fruit.ripe !== CFG.RIPE.ROTTEN) {
      const badge = `×${CFG.MULT[fruit.ripe]}`;
      const bx = center.x + radius - 12;
      const by = center.y - radius - 4;
      context.fillStyle = fruit.ripe === CFG.RIPE.RIPE ? CFG.PALETTE.gold : CFG.PALETTE.red;
      roundRect(bx - 18, by - 18, 44, 26, 8);
      context.fill();
      text(badge, bx + 4, by + 1, 18, '#1a1206', 'center', 'bold ');
    }
    if (fruit.ripe === CFG.RIPE.ROTTEN) {
      text('✕', center.x, center.y + radius - 8, 18, '#c9a586', 'center', 'bold ');
    }
    if (picked) {
      text('✓', center.x, center.y - radius - 8, 22, CFG.PALETTE.gold, 'center', 'bold ');
    }
  }

  function drawHud(state) {
    context.textBaseline = 'top';
    text(`SCORE ${state.score}`, 24, 18, 34, CFG.PALETTE.cream, 'left', 'bold ');
    text(`ROUND ${Math.min(state.round, 10)} / 10`, CFG.FIELD.width / 2, 18, 28, CFG.PALETTE.muted, 'center', 'bold ');
    for (let dot = 0; dot < 10; dot += 1) {
      const x = CFG.FIELD.width / 2 - 90 + dot * 20;
      context.fillStyle = dot < state.round - (state.over ? 0 : 1) || (state.over && dot < 10) ? CFG.PALETTE.gold : '#2e4a33';
      context.beginPath();
      context.arc(x, 62, 6, 0, Math.PI * 2);
      context.fill();
    }
    text(`CFG.PAR ${CFG.PAR.three}`, CFG.FIELD.width - 24, 18, 28, CFG.PALETTE.muted, 'right', 'bold ');
    const barX = CFG.FIELD.width - 244;
    const barW = 220;
    context.fillStyle = '#1d3a24';
    roundRect(barX, 52, barW, 14, 7);
    context.fill();
    const fillW = Math.min(1, state.score / CFG.PAR.three) * barW;
    context.fillStyle = state.score >= CFG.PAR.three ? CFG.PALETTE.gold : CFG.PALETTE.teal;
    if (fillW > 0) {
      roundRect(barX, 52, fillW, 14, 7);
      context.fill();
    }
    for (const mark of [CFG.PAR.one, CFG.PAR.two]) {
      const x = barX + (mark / CFG.PAR.three) * barW;
      context.fillStyle = CFG.PALETTE.cream;
      context.fillRect(x - 1, 48, 2, 22);
    }
  }

  function drawBasket(state) {
    context.fillStyle = CFG.PALETTE.panel;
    roundRect(BASKET.x, BASKET.y, BASKET.w, BASKET.h, 14);
    context.fill();
    context.strokeStyle = CFG.PALETTE.panelEdge;
    context.lineWidth = 2;
    roundRect(BASKET.x, BASKET.y, BASKET.w, BASKET.h, 14);
    context.stroke();
    context.textBaseline = 'alphabetic';
    text('WORD', BASKET.x + 18, BASKET.y + 52, 20, CFG.PALETTE.muted, 'left', 'bold ');
    const picked = state.picked;
    const tile = picked.length > 8 ? 44 : 52;
    const gap = 8;
    let x = BASKET.x + 96;
    for (let slot = 0; slot < picked.length; slot += 1) {
      const fruit = state.fruits[picked[slot]];
      context.fillStyle = CFG.PALETTE.tile;
      roundRect(x, BASKET.y + (BASKET.h - tile) / 2, tile, tile, 8);
      context.fill();
      context.strokeStyle = CFG.PALETTE.tileEdge;
      context.lineWidth = 2;
      roundRect(x, BASKET.y + (BASKET.h - tile) / 2, tile, tile, 8);
      context.stroke();
      text(fruit.letter, x + tile / 2, BASKET.y + (BASKET.h - tile) / 2 + tile * 0.68, tile * 0.62, CFG.PALETTE.cream, 'center', 'bold ');
      if (CFG.MULT[fruit.ripe] > 1) {
        text(`×${CFG.MULT[fruit.ripe]}`, x + tile / 2, BASKET.y + (BASKET.h - tile) / 2 + tile - 4, 13, CFG.PALETTE.gold, 'center', 'bold ');
      }
      x += tile + gap;
    }
    if (picked.length === 0) {
      text('pick fruits to spell a word…', BASKET.x + 96, BASKET.y + 54, 20, CFG.PALETTE.dim, 'left');
    }
    const word = state.picked.map((index) => state.fruits[index].letter).join('');
    if (word.length > 0) {
      let total = 0;
      for (const index of picked) total += CFG.LETTER_VALUE[state.fruits[index].letter] * CFG.MULT[state.fruits[index].ripe];
      text(`+${total}`, 836, BASKET.y + 56, 30, CFG.PALETTE.gold, 'right', 'bold ');
    }
    for (const name of ['submit', 'clear', 'hint']) {
      const rect = BTN[name];
      const label = name === 'submit' ? 'SUBMIT ⏎' : name === 'clear' ? 'CLEAR' : 'HINT −5';
      context.fillStyle = name === 'submit' ? CFG.PALETTE.button : '#24402a';
      roundRect(rect.x, rect.y, rect.w, rect.h, 10);
      context.fill();
      context.strokeStyle = name === 'submit' ? CFG.PALETTE.buttonEdge : CFG.PALETTE.panelEdge;
      context.lineWidth = 2;
      roundRect(rect.x, rect.y, rect.w, rect.h, 10);
      context.stroke();
      text(label, rect.x + rect.w / 2, rect.y + 34, 20, name === 'submit' ? CFG.PALETTE.cream : CFG.PALETTE.muted, 'center', 'bold ');
    }
  }

  function drawFeedback(state) {
    const kind = state.feedback.kind;
    const color = kind === 'good' ? CFG.PALETTE.gold : kind === 'bad' ? CFG.PALETTE.red : kind === 'hint' ? CFG.PALETTE.teal : CFG.PALETTE.muted;
    context.textBaseline = 'alphabetic';
    text(state.feedback.text, 24, 626, 23, color, 'left');
    text('No word? RESOW (R)', RESOW.x + RESOW.w, 626, 20, CFG.PALETTE.muted, 'right');
  }

  function drawRulesStrip() {
    context.textBaseline = 'alphabetic';
    text('Ripe ×2 · Overripe ×3 · Rotten fruit falls — 10 rounds, beat par 240 for ★★★', CFG.FIELD.width / 2, 700, 18, CFG.PALETTE.dim, 'center');
  }

  function drawPanel(title, lines, prompt, accent) {
    const width = 800;
    const height = 120 + lines.length * 32 + 90;
    const x = (CFG.FIELD.width - width) / 2;
    const y = (CFG.FIELD.height - height) / 2;
    context.fillStyle = CFG.PALETTE.panel;
    roundRect(x, y, width, height, 16);
    context.fill();
    context.strokeStyle = CFG.PALETTE.panelEdge;
    context.lineWidth = 2;
    roundRect(x, y, width, height, 16);
    context.stroke();
    context.textBaseline = 'alphabetic';
    text(title, CFG.FIELD.width / 2, y + 76, 56, accent || CFG.PALETTE.gold, 'center', 'bold ');
    for (let index = 0; index < lines.length; index += 1) {
      text(lines[index], CFG.FIELD.width / 2, y + 132 + index * 32, 21, CFG.PALETTE.muted, 'center');
    }
    text(prompt, CFG.FIELD.width / 2, y + height - 36, 23, CFG.PALETTE.teal, 'center', 'bold ');
    return { x, y, width, height };
  }

  const TITLE_LINES = [
    'Letters grow as fruit. Pick them to spell a word — then SUBMIT to harvest it.',
    'Ripeness pays: unripe ×1 · ripe ×2 · overripe ×3. Overripe fruit rots next round.',
    'Every harvest ripens the orchard one stage. Rotten fruit falls; new seeds sprout.',
    '10 rounds make one season. Beat par 240 for three stars.',
    'Click a fruit or type its letter · Enter submits · Backspace undoes · Esc pauses',
  ];

  function drawTitle(state, best) {
    for (let index = 0; index < CFG.COLS * CFG.ROWS; index += 1) drawFruit(state, index);
    context.fillStyle = 'rgba(6, 20, 11, 0.45)';
    context.fillRect(0, 0, CFG.FIELD.width, CFG.FIELD.height);
    const lines = [...TITLE_LINES, '', `BEST HARVEST ${best}`];
    drawPanel('WORD ORCHARD', lines, 'Press Space or click to play');
  }

  function drawOver(state, best) {
    const stars = '★'.repeat(state.stars) + '☆'.repeat(3 - state.stars);
    const lines = [
      `${stars}   SCORE ${state.score}  ·  CFG.PAR ${CFG.PAR.three}`,
      `Best word: ${state.best.word || '—'}  +${state.best.score}`,
      '',
    ];
    for (let row = 0; row < 5; row += 1) {
      const left = state.ledger[row];
      const right = state.ledger[row + 5];
      const leftText = left ? `${row + 1}. ${left.word} +${left.score}` : '';
      const rightText = right ? `${row + 6}. ${right.word} +${right.score}` : '';
      lines.push(`${leftText}${' '.repeat(Math.max(2, 28 - leftText.length))}${rightText}`);
    }
    drawPanel('SEASON COMPLETE', lines, 'Press Space to play again', state.stars === 3 ? CFG.PALETTE.gold : CFG.PALETTE.teal);
  }

  function drawPaused() {
    context.fillStyle = 'rgba(6, 20, 11, 0.55)';
    context.fillRect(0, 0, CFG.FIELD.width, CFG.FIELD.height);
    drawPanel('PAUSED', ['The orchard waits for you.'], 'Press Esc or Space to continue');
  }

  /** Paint one frame: background, orchard, HUD, basket, feedback, then the screen panel. */
  function draw(state, screen, best) {
    context.setTransform(1, 0, 0, 1, 0, 0);
    context.fillStyle = CFG.PALETTE.backdrop;
    context.fillRect(0, 0, canvas.width, canvas.height);
    context.setTransform(view.scale, 0, 0, view.scale, view.x, view.y);
    drawBackground();
    if (screen === SCREEN_TITLE) {
      drawTitle(state, best);
      return;
    }
    for (let index = 0; index < CFG.COLS * CFG.ROWS; index += 1) drawFruit(state, index);
    drawHud(state);
    if (screen === SCREEN_OVER) {
      drawOver(state, best);
      return;
    }
    drawBasket(state);
    drawFeedback(state);
    drawRulesStrip();
    if (screen === SCREEN_PAUSED) drawPaused();
  }

  resize();
  window.addEventListener('resize', resize);
  return { draw, view, toField, hitAt, resize };
}
