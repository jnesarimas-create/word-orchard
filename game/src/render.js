// Drawing only: the orchard's state and the current screen in, pixels out. The
// 1280x720 playfield is scaled to fit the window and centred. Every visual is
// a function of state alone (plus a fixed clock in staged shots), so a staged
// shot always paints the same frame.
//
// Golden hour: a warm sky over deep olive canopy, three gnarled boughs with
// staggered hang-points, and tactile fruit — light bodies with dark ink (or
// deep crimson with ivory) so every letter reads at 256x160.

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_PAUSED = 'paused';
export const SCREEN_OVER = 'over';

const COLS_X = {
  play: [[170, 460, 750, 1040], [310, 600, 890, 1130], [170, 460, 750, 1040]],
  title: [[100, 290, 480, 660], [190, 380, 550, 670], [100, 290, 480, 660]],
};

const FOLIAGE = [
  [60, 90, 70], [130, 40, 46], [1240, 120, 64], [1180, 50, 40],
  [40, 420, 56], [1250, 430, 50], [640, 30, 52], [960, 700, 60], [300, 705, 48],
];

function hangPoints(region) {
  const points = [];
  for (let row = 0; row < 3; row += 1) {
    for (let col = 0; col < 4; col += 1) {
      points.push({ x: COLS_X[region][row][col], y: CFG.BOUGH_Y[row] + 52, boughY: CFG.BOUGH_Y[row], row });
    }
  }
  return points;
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
      if (inRect(x, y, CFG.BTN[name])) return { button: name };
    }
    if (inRect(x, y, CFG.RESOW)) return { button: 'resow' };
    const points = hangPoints('play');
    for (let index = 0; index < points.length; index += 1) {
      const center = points[index];
      const dx = x - center.x;
      const dy = y - center.y;
      const radius = CFG.FRUIT_RADIUS[0] + 10;
      if (dx * dx + dy * dy <= radius * radius) return { fruit: index };
    }
    return null;
  }

  const fonts = new Map();
  function text(value, x, y, size, color, align, weight, family) {
    const key = `${weight || ''}${size}${family || ''}`;
    if (!fonts.has(key)) fonts.set(key, `${weight || ''}${size}px ${family || CFG.FONT}`);
    context.font = fonts.get(key);
    context.fillStyle = color;
    context.textAlign = align || 'left';
    context.fillText(value, x, y);
  }

  /** Rev 3: per-frame sprite layout for the automated overlap assertion.
   * Every solid sprite records a circle ({kind, cx, cy, r}) or a box
   * ({kind, x, y, w, h}); background (boughs, stems, leaves, ground,
   * foliage), text inside its own panel/crate, hint rings and burst juice
   * are decorative and are not recorded. `origin` ties a chip/label to the
   * fruit it belongs to, so the assertion can allow a badge to sit on its
   * own fruit while forbidding it to touch any other sprite. */
  let layout = [];
  function record(item) {
    layout.push(item);
  }
  function textWidth(value, size, weight, family) {
    const key = `${weight || ''}${size}${family || ''}`;
    if (!fonts.has(key)) fonts.set(key, `${weight || ''}${size}px ${family || CFG.FONT}`);
    context.font = fonts.get(key);
    return context.measureText(value).width;
  }
  function getLayout() {
    return layout;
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

  function drawLeaf(x, y, size, angle, color) {
    context.save();
    context.translate(x, y);
    context.rotate(angle);
    context.fillStyle = color;
    context.beginPath();
    context.ellipse(0, 0, size, size * 0.45, 0, 0, Math.PI * 2);
    context.fill();
    context.restore();
  }

  function drawBackground() {
    const gradient = context.createLinearGradient(0, 0, 0, CFG.FIELD.height);
    gradient.addColorStop(0, CFG.PALETTE.skyTop);
    gradient.addColorStop(0.32, CFG.PALETTE.skyMid);
    gradient.addColorStop(1, CFG.PALETTE.skyBottom);
    context.fillStyle = gradient;
    context.fillRect(0, 0, CFG.FIELD.width, CFG.FIELD.height);
    const glow = context.createRadialGradient(1060, 40, 10, 1060, 40, 340);
    glow.addColorStop(0, 'rgba(255, 236, 170, 0.55)');
    glow.addColorStop(1, 'rgba(255, 236, 170, 0)');
    context.fillStyle = glow;
    context.fillRect(700, 0, 580, 380);
    for (const [x, y, r] of FOLIAGE) {
      context.fillStyle = 'rgba(61, 92, 38, 0.5)';
      context.beginPath();
      context.arc(x, y, r, 0, Math.PI * 2);
      context.fill();
      context.fillStyle = 'rgba(109, 143, 63, 0.35)';
      context.beginPath();
      context.arc(x + r * 0.4, y - r * 0.3, r * 0.55, 0, Math.PI * 2);
      context.fill();
    }
    context.fillStyle = CFG.PALETTE.ground;
    context.fillRect(0, CFG.FIELD.height - 36, CFG.FIELD.width, 36);
    context.fillStyle = 'rgba(20, 14, 6, 0.35)';
    context.fillRect(0, CFG.FIELD.height - 36, CFG.FIELD.width, 4);
  }

  function drawBough(y, x0, x1) {
    context.strokeStyle = CFG.PALETTE.bough;
    context.lineWidth = 13;
    context.lineCap = 'round';
    context.beginPath();
    context.moveTo(x0, y);
    context.bezierCurveTo(x0 + (x1 - x0) * 0.3, y + 14, x0 + (x1 - x0) * 0.65, y - 12, x1, y + 4);
    context.stroke();
    context.strokeStyle = CFG.PALETTE.boughLight;
    context.lineWidth = 4;
    context.beginPath();
    context.moveTo(x0 + 8, y - 4);
    context.bezierCurveTo(x0 + (x1 - x0) * 0.3, y + 8, x0 + (x1 - x0) * 0.65, y - 16, x1 - 8, y);
    context.stroke();
    // Second, thinner highlight on a slightly different curve: the taper.
    context.strokeStyle = 'rgba(255, 236, 170, 0.35)';
    context.lineWidth = 2;
    context.beginPath();
    context.moveTo(x0 + 16, y - 7);
    context.bezierCurveTo(x0 + (x1 - x0) * 0.35, y + 4, x0 + (x1 - x0) * 0.6, y - 18, x1 - 16, y - 3);
    context.stroke();
    // Twig + leaf clusters, fixed so the frame is deterministic.
    for (const [tx, ty, angle] of [[x0 + 90, y - 4, -0.6], [x0 + (x1 - x0) * 0.55, y + 6, 0.5], [x1 - 110, y - 2, -0.4], [x0 + (x1 - x0) * 0.22, y - 6, 0.7], [x0 + (x1 - x0) * 0.8, y + 8, -0.7]]) {
      context.strokeStyle = CFG.PALETTE.bough;
      context.lineWidth = 4;
      context.beginPath();
      context.moveTo(tx, ty);
      context.lineTo(tx + 16, ty - 18);
      context.stroke();
      drawLeaf(tx + 20, ty - 20, 12, angle, CFG.PALETTE.leaf);
      drawLeaf(tx + 26, ty - 12, 9, angle + 0.5, '#6d8f3f');
    }
  }

  /** Dark-bark trunk slabs at both ends of the orchard: the boughs merge
   * into them instead of floating as straight bars. Background, not recorded. */
  function drawTrunks(x0, x1) {
    const top = CFG.BOUGH_Y[0] - 42;
    const bottom = CFG.BOUGH_Y[2] + 96;
    for (const [tx, tw] of [[x0 - 58, 70], [x1 - 12, 70]]) {
      context.fillStyle = '#3a2412';
      roundRect(tx, top, tw, bottom - top, 16);
      context.fill();
      context.strokeStyle = '#241608';
      context.lineWidth = 2;
      roundRect(tx, top, tw, bottom - top, 16);
      context.stroke();
      context.strokeStyle = 'rgba(138, 98, 56, 0.6)';
      context.lineWidth = 2;
      for (const lx of [tx + 18, tx + 36, tx + 52]) {
        context.beginPath();
        context.moveTo(lx, top + 12);
        context.bezierCurveTo(lx - 6, top + 110, lx + 8, top + 220, lx - 2, bottom - 14);
        context.stroke();
      }
    }
  }

  function drawFruitBody(cx, cy, radius, ripe, letter, nowMs) {
    if (ripe === CFG.RIPE.OVERRIPE) {
      const pulse = 1 + 0.06 * Math.sin(nowMs / 300);
      context.fillStyle = 'rgba(242, 184, 75, 0.28)';
      context.beginPath();
      context.arc(cx, cy, (radius + 18) * pulse, 0, Math.PI * 2);
      context.fill();
      context.fillStyle = 'rgba(217, 79, 61, 0.35)';
      context.beginPath();
      context.arc(cx, cy, (radius + 9) * pulse, 0, Math.PI * 2);
      context.fill();
    }
    const body = context.createRadialGradient(cx - radius * 0.3, cy - radius * 0.35, radius * 0.1, cx, cy, radius);
    body.addColorStop(0, lighten(CFG.FRUIT_FILL[ripe]));
    body.addColorStop(0.7, CFG.FRUIT_FILL[ripe]);
    body.addColorStop(1, shade(CFG.FRUIT_FILL[ripe]));
    context.fillStyle = body;
    context.beginPath();
    context.arc(cx, cy, radius, 0, Math.PI * 2);
    context.fill();
    context.strokeStyle = CFG.FRUIT_RING[ripe];
    context.lineWidth = 3;
    context.beginPath();
    context.arc(cx, cy, radius, 0, Math.PI * 2);
    context.stroke();
    context.strokeStyle = 'rgba(255, 255, 255, 0.35)';
    context.lineWidth = 3;
    context.beginPath();
    context.arc(cx, cy, radius - 4, Math.PI * 1.15, Math.PI * 1.65);
    context.stroke();
    if (ripe === CFG.RIPE.ROTTEN) {
      context.fillStyle = 'rgba(30, 18, 10, 0.45)';
      context.beginPath();
      context.ellipse(cx + radius * 0.25, cy + radius * 0.2, radius * 0.32, radius * 0.22, 0.4, 0, Math.PI * 2);
      context.fill();
    }
    context.textBaseline = 'alphabetic';
    text(letter, cx, cy + radius * 0.36, Math.round(radius * 0.95), CFG.FRUIT_INK[ripe], 'center', 'bold ', CFG.SERIF);
  }

  // Two fixed helpers for the radial shading: a lighter top and a deeper base.
  function lighten(hex) {
    const n = parseInt(hex.slice(1), 16);
    const r = Math.min(255, ((n >> 16) & 255) + 42);
    const g = Math.min(255, ((n >> 8) & 255) + 42);
    const b = Math.min(255, (n & 255) + 36);
    return `rgb(${r}, ${g}, ${b})`;
  }
  function shade(hex) {
    const n = parseInt(hex.slice(1), 16);
    const r = Math.max(0, ((n >> 16) & 255) - 34);
    const g = Math.max(0, ((n >> 8) & 255) - 34);
    const b = Math.max(0, (n & 255) - 30);
    return `rgb(${r}, ${g}, ${b})`;
  }

  function drawFruit(state, index, region, nowMs, firstOverripe) {
    const fruit = state.fruits[index];
    const center = hangPoints(region)[index];
    const radius = CFG.FRUIT_RADIUS[fruit.ripe];
    // Record the fruit even when picked: the dashed ring marks the same spot.
    record({ kind: 'fruit', index, cx: center.x, cy: center.y, r: radius });
    // Stem from the bough to the fruit, with a leaf.
    context.strokeStyle = CFG.PALETTE.bough;
    context.lineWidth = 4;
    context.lineCap = 'round';
    context.beginPath();
    context.moveTo(center.x, center.boughY);
    context.quadraticCurveTo(center.x + 6, center.boughY + (center.y - radius - center.boughY) / 2, center.x, center.y - radius + 2);
    context.stroke();
    drawLeaf(center.x + 12, center.boughY + 14, 11, -0.5, CFG.PALETTE.leaf);
    if (fruit.picked) {
      // Plucked: only the bare twig stub and a dashed ring mark the empty spot.
      context.strokeStyle = 'rgba(247, 240, 218, 0.4)';
      context.lineWidth = 2;
      context.setLineDash([6, 6]);
      context.beginPath();
      context.arc(center.x, center.y, radius * 0.7, 0, Math.PI * 2);
      context.stroke();
      context.setLineDash([]);
      text('✓', center.x, center.y - radius - 6, 20, CFG.PALETTE.gold, 'center', 'bold ');
      return;
    }
    drawFruitBody(center.x, center.y, radius, fruit.ripe, fruit.letter, nowMs);
    context.textBaseline = 'alphabetic';
    if (fruit.ripe !== CFG.RIPE.ROTTEN) {
      text(String(CFG.LETTER_VALUE[fruit.letter]), center.x, center.y + radius - 6, 15, CFG.FRUIT_INK[fruit.ripe], 'center', 'bold ');
    } else {
      text('✕', center.x, center.y + radius - 6, 17, '#c9a586', 'center', 'bold ');
    }
    // Rev 3: multiplier chips sit at the fruit's lower-right, clear of the
    // row above and of the fruit's own letter, so badges never touch a fruit.
    if (fruit.ripe === CFG.RIPE.RIPE) {
      chip(center.x + radius - 12, center.y + radius - 18, '×2', CFG.PALETTE.gold, CFG.PALETTE.ink);
      record({ kind: 'chip', origin: index, x: center.x + radius - 29, y: center.y + radius - 28, w: 34, h: 20 });
    }
    if (fruit.ripe === CFG.RIPE.OVERRIPE) {
      chip(center.x + radius - 12, center.y + radius - 18, '×3!', CFG.PALETTE.red, CFG.PALETTE.cream);
      record({ kind: 'chip', origin: index, x: center.x + radius - 29, y: center.y + radius - 28, w: 34, h: 20 });
      if (index === firstOverripe) {
        const label = 'ROTS NEXT';
        const w = textWidth(label, 12, 'bold ');
        text(label, center.x, center.y + radius + 18, 12, '#ffb3a6', 'center', 'bold ');
        record({ kind: 'label', text: label, origin: index, x: center.x - w / 2, y: center.y + radius + 6, w, h: 12 });
      }
    }
    if (fruit.hinted) {
      context.strokeStyle = CFG.PALETTE.gold;
      context.lineWidth = 4;
      context.setLineDash([10, 6]);
      context.beginPath();
      context.arc(center.x, center.y, radius + 12, 0, Math.PI * 2);
      context.stroke();
      context.setLineDash([]);
      text('★', center.x, center.y - radius - 16, 22, CFG.PALETTE.gold, 'center', 'bold ');
      record({ kind: 'label', text: '★', origin: index, x: center.x - 11, y: center.y - radius - 38, w: 22, h: 22 });
    }
    if (state.sprouts.includes(index)) {
      drawLeaf(center.x - 14, center.y - radius - 2, 9, -0.9, '#9ed46a');
      drawLeaf(center.x - 6, center.y - radius - 6, 9, -0.2, '#9ed46a');
    }
  }

  function chip(cx, cy, label, fill, ink) {
    // Rev 3: a compact 34x20 badge, tucked to the fruit's lower-right edge.
    // The title region's last two columns sit only 120 px apart, so a 44 px
    // badge protrudes into the neighbouring fruit — this one clears it.
    context.fillStyle = fill;
    roundRect(cx - 17, cy - 10, 34, 20, 7);
    context.fill();
    context.strokeStyle = 'rgba(20, 14, 6, 0.4)';
    context.lineWidth = 1.5;
    roundRect(cx - 17, cy - 10, 34, 20, 7);
    context.stroke();
    text(label, cx, cy + 5, 15, ink, 'center', 'bold ');
  }

  function drawFalling(state, region) {
    // Rev 3: a rotten fruit falls straight below its own hang point into the
    // open grass lane — never sideways onto the row below, never onto the
    // crate. Small (r28) with a short vertical trail, so the drop lane reads
    // as depth, not as a collision. The label says ROTTED: rot costs the
    // harvest opportunity, never points.
    const regionRight = region === 'title' ? 742 : CFG.FIELD.width;
    for (const entry of state.falling) {
      const center = hangPoints(region)[entry.index];
      const radius = CFG.FALLING_RADIUS;
      const fx = center.x;
      const fy = center.y + CFG.FALLING_DROP;
      record({ kind: 'falling', origin: entry.index, cx: fx, cy: fy, r: radius });
      record({ kind: 'trail', origin: entry.index, x: fx - 2, y: center.y + 20, w: 4, h: fy - radius * 0.5 - (center.y + 20) });
      context.strokeStyle = 'rgba(216, 192, 168, 0.55)';
      context.lineWidth = 2;
      context.setLineDash([5, 6]);
      context.beginPath();
      context.moveTo(center.x, center.y + 20);
      context.lineTo(fx, fy - radius * 0.5);
      context.stroke();
      context.setLineDash([]);
      context.save();
      context.translate(fx, fy);
      context.rotate(0.35);
      context.fillStyle = CFG.FRUIT_FILL[CFG.RIPE.ROTTEN];
      context.beginPath();
      context.arc(0, 0, radius, 0, Math.PI * 2);
      context.fill();
      context.strokeStyle = CFG.FRUIT_RING[CFG.RIPE.ROTTEN];
      context.lineWidth = 3;
      context.beginPath();
      context.arc(0, 0, radius, 0, Math.PI * 2);
      context.stroke();
      context.textBaseline = 'alphabetic';
      text(entry.letter, 0, radius * 0.36, Math.round(radius * 0.9), CFG.FRUIT_INK[CFG.RIPE.ROTTEN], 'center', 'bold ', CFG.SERIF);      context.restore();
      context.fillStyle = 'rgba(216, 192, 168, 0.5)';
      context.beginPath();
      context.arc(fx - 18, fy - radius - 6, 8, 0, Math.PI * 2);
      context.arc(fx + 2, fy - radius - 12, 10, 0, Math.PI * 2);
      context.arc(fx + 20, fy - radius - 4, 7, 0, Math.PI * 2);
      context.fill();
      // ROTTED label: below the falling fruit on rows 0–1, to its right on
      // the bottom row (clear of the crate), flipping left near the edge.
      const label = 'ROTTED';
      const w = textWidth(label, 13, 'bold ');
      const row = Math.floor(entry.index / 4);
      if (row < 2) {
        text(label, fx, fy + 46, 13, '#e8d5b8', 'center', 'bold ');
        record({ kind: 'label', text: label, origin: entry.index, x: fx - w / 2, y: fy + 33, w, h: 13 });
      } else if (fx + 34 + w > regionRight) {
        text(label, fx - 34, fy + 5, 13, '#e8d5b8', 'right', 'bold ');
        record({ kind: 'label', text: label, origin: entry.index, x: fx - 34 - w, y: fy - 8, w, h: 13 });
      } else {
        text(label, fx + 34, fy + 5, 13, '#e8d5b8', 'left', 'bold ');
        record({ kind: 'label', text: label, origin: entry.index, x: fx + 34, y: fy - 8, w, h: 13 });
      }
    }
  }

  function drawHud(state) {
    context.fillStyle = 'rgba(16, 24, 10, 0.5)';
    context.fillRect(0, 0, CFG.FIELD.width, 84);
    record({ kind: 'hud', x: 0, y: 0, w: CFG.FIELD.width, h: 84 });
    const roundShown = state.burst !== null ? state.burst.round : Math.min(state.round, 10);
    context.textBaseline = 'top';
    text(`SCORE ${state.score}`, 24, 18, 34, CFG.PALETTE.cream, 'left', 'bold ');
    text(`ROUND ${roundShown} / 10`, CFG.FIELD.width / 2, 18, 28, CFG.PALETTE.muted, 'center', 'bold ');
    for (let dot = 0; dot < 10; dot += 1) {
      const x = CFG.FIELD.width / 2 - 90 + dot * 20;
      context.fillStyle = dot < roundShown - (state.over ? 0 : 1) || (state.over && dot < 10) ? CFG.PALETTE.gold : '#2e4a33';
      context.beginPath();
      context.arc(x, 62, 6, 0, Math.PI * 2);
      context.fill();
    }
    text(`PAR ${CFG.PAR.three}`, CFG.FIELD.width - 24, 18, 28, CFG.PALETTE.muted, 'right', 'bold ');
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
    const marks = [[CFG.PAR.one, '★'], [CFG.PAR.two, '★★'], [CFG.PAR.three, '★★★']];
    for (const [mark, stars] of marks) {
      const x = barX + (mark / CFG.PAR.three) * barW;
      context.fillStyle = CFG.PALETTE.cream;
      context.fillRect(x - 1, 48, 2, 22);
      text(stars, x, 72, 11, CFG.PALETTE.gold, 'center', 'bold ');
    }
  }

  function drawBasket(state, rect, withButtons) {
    const box = rect || CFG.BASKET;
    record({ kind: 'crate', x: box.x, y: box.y, w: box.w, h: box.h });
    // Woven harvest crate: warm planks, darker gaps, corner posts.
    context.fillStyle = '#6b4a2a';
    roundRect(box.x, box.y, box.w, box.h, 12);
    context.fill();
    context.strokeStyle = '#4a3018';
    context.lineWidth = 2;
    roundRect(box.x, box.y, box.w, box.h, 12);
    context.stroke();
    context.fillStyle = 'rgba(74, 48, 24, 0.55)';
    context.fillRect(box.x + 6, box.y + 28, box.w - 12, 3);
    context.fillRect(box.x + 6, box.y + 58, box.w - 12, 3);
    context.fillStyle = '#4a3018';
    context.fillRect(box.x + 4, box.y + 4, 12, box.h - 8);
    context.fillRect(box.x + box.w - 16, box.y + 4, 12, box.h - 8);
    context.textBaseline = 'alphabetic';
    text('WORD', box.x + 26, box.y + 52, 20, '#f7efda', 'left', 'bold ');
    const picked = state.picked;
    const tile = picked.length > 8 ? 44 : 52;
    const gap = 8;
    let x = box.x + 104;
    for (let slot = 0; slot < picked.length; slot += 1) {
      const fruit = state.fruits[picked[slot]];
      context.fillStyle = CFG.FRUIT_FILL[fruit.ripe];
      roundRect(x, box.y + (box.h - tile) / 2, tile, tile, 8);
      context.fill();
      context.strokeStyle = CFG.FRUIT_RING[fruit.ripe];
      context.lineWidth = 2;
      roundRect(x, box.y + (box.h - tile) / 2, tile, tile, 8);
      context.stroke();
      text(fruit.letter, x + tile / 2, box.y + (box.h - tile) / 2 + tile * 0.68, tile * 0.62, CFG.FRUIT_INK[fruit.ripe], 'center', 'bold ', CFG.SERIF);
      if (CFG.MULT[fruit.ripe] > 1) {
        text(`×${CFG.MULT[fruit.ripe]}`, x + tile / 2, box.y + (box.h - tile) / 2 + tile - 4, 13, CFG.FRUIT_INK[fruit.ripe], 'center', 'bold ');
      }
      record({ kind: 'tile', x, y: box.y + (box.h - tile) / 2, w: tile, h: tile });
      x += tile + gap;
    }
    if (picked.length === 0) {
      text('pick fruits to spell a word…', box.x + 104, box.y + 54, 20, '#c9b48a', 'left');
    }
    if (!withButtons) return;
    const word = state.picked.map((index) => state.fruits[index].letter).join('');
    if (word.length > 0) {
      let total = 0;
      for (const index of state.picked) {
        const fruit = state.fruits[index];
        total += CFG.LETTER_VALUE[fruit.letter] * CFG.MULT[fruit.ripe];
      }
      // Rev 3: the headline preview is the TOTAL including the LONG bonus,
      // so it matches the end ledger verbatim (2-play +41 = 4-end COMMENT +41).
      const bonus = word.length >= CFG.LONG_WORD ? CFG.LONG_BONUS : 0;
      const breakdown = state.picked.map((index) => {
        const fruit = state.fruits[index];
        return `${fruit.letter}${CFG.LETTER_VALUE[fruit.letter]}×${CFG.MULT[fruit.ripe]}`;
      }).join(' + ');
      context.textBaseline = 'alphabetic';
      context.font = `14px ${CFG.FONT}`;
      const breakdownX = x + 12;
      if (context.measureText(breakdown).width < 820 - breakdownX) {
        text(breakdown, breakdownX, box.y + 30, 14, '#e8d5b8', 'left');
      }
      text(`+${total + bonus}`, 836, box.y + 56, 30, CFG.PALETTE.gold, 'right', 'bold ');
      if (bonus > 0) {
        text(`${total} + ${bonus} LONG`, 836, box.y + 78, 14, CFG.PALETTE.gold, 'right', 'bold ');
      }
    }
    for (const name of ['submit', 'clear', 'hint']) {
      const rect = CFG.BTN[name];
      const label = name === 'submit' ? 'SUBMIT ⏎' : name === 'clear' ? 'CLEAR' : 'HINT −5';
      context.fillStyle = name === 'submit' ? CFG.PALETTE.button : '#24402a';
      roundRect(rect.x, rect.y, rect.w, rect.h, 10);
      context.fill();
      context.strokeStyle = name === 'submit' ? CFG.PALETTE.buttonEdge : CFG.PALETTE.panelEdge;
      context.lineWidth = 2;
      roundRect(rect.x, rect.y, rect.w, rect.h, 10);
      context.stroke();
      text(label, rect.x + rect.w / 2, rect.y + 34, 20, name === 'submit' ? CFG.PALETTE.cream : CFG.PALETTE.muted, 'center', 'bold ');
      record({ kind: 'button', x: rect.x, y: rect.y, w: rect.w, h: rect.h });
    }
  }

  function drawFeedback(state) {
    const kind = state.feedback.kind;
    const color = kind === 'good' ? CFG.PALETTE.gold : kind === 'bad' ? CFG.PALETTE.red : kind === 'hint' ? CFG.PALETTE.teal : CFG.PALETTE.muted;
    context.textBaseline = 'alphabetic';
    text(state.feedback.text, 24, 668, 23, color, 'left');
    text('No word? RESOW (R)', CFG.RESOW.x + CFG.RESOW.w, 668, 20, CFG.PALETTE.muted, 'right');
  }

  function drawRulesStrip() {
    context.textBaseline = 'alphabetic';
    text('Ripe ×2 · Overripe ×3 · Rotten fruit falls — 10 rounds, beat par 240 for ★★★', CFG.FIELD.width / 2, 706, 18, CFG.PALETTE.muted, 'center');
  }

  function drawBurst(state) {
    const burst = state.burst;
    if (burst === null) return;
    // Juice: leaves and droplets bursting off every harvested hang-point.
    // Any particle whose box would intersect a multiplier chip is skipped,
    // so the burst never reads as a collision.
    const points = hangPoints('play');
    const chipBoxes = layout.filter((item) => item.kind === 'chip');
    for (const index of burst.at) {
      const center = points[index];
      for (let k = 0; k < 6; k += 1) {
        const angle = (k / 6) * Math.PI * 2 + 0.3;
        const px = center.x + Math.cos(angle) * 74;
        const py = center.y + Math.sin(angle) * 62;
        const box = { x: px - 10, y: py - 10, w: 20, h: 20 };
        if (chipBoxes.some((chip) => box.x < chip.x + chip.w && chip.x < box.x + box.w && box.y < chip.y + chip.h && chip.y < box.y + box.h)) continue;
        drawLeaf(px, py, 9, angle, k % 2 === 0 ? CFG.PALETTE.leaf : CFG.PALETTE.gold);
      }
    }
    // Rev 3: a slim golden ribbon in the clear band between the HUD and the
    // top bough — it names the harvest without slicing a single fruit.
    const bw = CFG.RIBBON.w;
    const bh = CFG.RIBBON.h;
    const bx = (CFG.FIELD.width - bw) / 2;
    const by = CFG.RIBBON.y;
    context.fillStyle = '#f2c14e';
    roundRect(bx, by, bw, bh, 14);
    context.fill();
    context.strokeStyle = '#8a6a1f';
    context.lineWidth = 2;
    roundRect(bx, by, bw, bh, 14);
    context.stroke();
    context.textBaseline = 'alphabetic';
    text(`${burst.text} · ${burst.sub}`, CFG.FIELD.width / 2, by + 32, 30, '#2e2113', 'center', 'bold ', CFG.SERIF);
    record({ kind: 'ribbon', x: bx, y: by, w: bw, h: bh });
  }

  function drawParchmentPanel(x, y, w, h) {
    context.fillStyle = CFG.PALETTE.panel;
    roundRect(x, y, w, h, 18);
    context.fill();
    context.strokeStyle = CFG.PALETTE.panelEdge;
    context.lineWidth = 3;
    roundRect(x, y, w, h, 18);
    context.stroke();
    context.strokeStyle = 'rgba(138, 106, 60, 0.35)';
    context.lineWidth = 1;
    roundRect(x + 8, y + 8, w - 16, h - 16, 12);
    context.stroke();
  }

  function drawTitle(state, best, nowMs) {
    drawOrchard(state, 'title', nowMs);
    drawBasket(state, { x: 40, y: 548, w: 660, h: 88 }, false);
    drawFalling(state, 'title');
    const px = 760;
    const py = 44;
    const pw = 480;
    const ph = 632;
    drawParchmentPanel(px, py, pw, ph);
    record({ kind: 'panel', x: px, y: py, w: pw, h: ph });
    const cx = px + pw / 2;
    context.textBaseline = 'alphabetic';
    text('WORD ORCHARD', cx, py + 66, 40, CFG.PALETTE.ink, 'center', 'bold ', CFG.SERIF);
    text('Harvest ripe letters before they rot.', cx, py + 100, 18, CFG.PALETTE.inkSoft, 'center', 'italic ');
    // Lifecycle strip: the four stages, as fruit.
    const stripY = py + 150;
    const stripX = [px + 62, px + 172, px + 282, px + 392];
    const stages = [CFG.RIPE.UNRIPE, CFG.RIPE.RIPE, CFG.RIPE.OVERRIPE, CFG.RIPE.ROTTEN];
    const stageLetters = ['A', 'B', 'C', 'D'];
    const stageLabels = ['×1 unripe', '×2 ripe', '×3! rot next', 'rots & falls'];
    for (let i = 0; i < 4; i += 1) {
      drawFruitBody(stripX[i], stripY, 26, stages[i], stageLetters[i], nowMs);
      text(stageLabels[i], stripX[i], stripY + 48, 13, CFG.PALETTE.inkSoft, 'center', 'bold ');
      if (i < 3) text('→', stripX[i] + 55, stripY + 8, 20, CFG.PALETTE.inkSoft, 'center', 'bold ');
    }
    const lines = [
      'Letters grow as fruit. Pick them to spell',
      'a word — then SUBMIT to harvest it.',
      'Every harvest ripens the orchard one stage.',
      'Overripe fruit rots next round and falls.',
      '10 rounds make one season. Beat par 240.',
      'Click a fruit or type its letter · Enter',
      'submits · Backspace undoes · Esc pauses',
    ];
    for (let i = 0; i < lines.length; i += 1) {
      text(lines[i], px + 30, py + 268 + i * 26, 16, CFG.PALETTE.inkSoft, 'left');
    }
    context.fillStyle = CFG.PALETTE.button;
    roundRect(cx - 150, py + 486, 300, 58, 12);
    context.fill();
    context.strokeStyle = CFG.PALETTE.buttonEdge;
    context.lineWidth = 2;
    roundRect(cx - 150, py + 486, 300, 58, 12);
    context.stroke();
    text('PLAY SEASON  [Space]', cx, py + 524, 22, CFG.PALETTE.cream, 'center', 'bold ');
    // Rev 3: the cover shows the full-season harvest with its stars — a
    // mid-season 77 never appears on the hero again.
    const stars = best >= CFG.PAR.three ? '★★★' : best >= CFG.PAR.two ? '★★' : best >= CFG.PAR.one ? '★' : '';
    text(stars === '' ? `BEST HARVEST ${best}` : `BEST HARVEST ${best} ${stars}`, cx, py + 592, 18, CFG.PALETTE.inkSoft, 'center', 'bold ');
  }

  function drawOver(state, best) {
    const stars = '★'.repeat(state.stars) + '☆'.repeat(3 - state.stars);
    // Rev 3: wider card, larger type — the ledger stays crisp at 256×160.
    const px = 90;
    const py = 84;
    const pw = 1100;
    const ph = 552;
    drawParchmentPanel(px, py, pw, ph);
    record({ kind: 'panel', modal: true, x: px, y: py, w: pw, h: ph });
    const cx = px + pw / 2;
    context.textBaseline = 'alphabetic';
    text('SEASON COMPLETE', cx, py + 76, 54, CFG.PALETTE.goldDeep, 'center', 'bold ', CFG.SERIF);
    text(stars, cx, py + 128, 48, CFG.PALETTE.goldDeep, 'center', 'bold ');
    text(`SCORE ${state.score}  ·  PAR ${CFG.PAR.three}`, cx, py + 172, 30, CFG.PALETTE.ink, 'center', 'bold ');
    text(`Best word: ${state.best.word || '—'}  +${state.best.score}`, cx, py + 210, 26, CFG.PALETTE.inkSoft, 'center');
    text(`Overripe ×3 picks: ${state.overripePicks}  ·  Rotted: ${state.rotted}  ·  Resown: ${state.resprouted}`, cx, py + 244, 22, CFG.PALETTE.inkSoft, 'center');
    for (let row = 0; row < 5; row += 1) {
      const left = state.ledger[row];
      const right = state.ledger[row + 5];
      const y = py + 292 + row * 38;
      if (left) text(`${row + 1}. ${left.word} +${left.score}`, px + 110, y, 24, CFG.PALETTE.ink, 'left');
      if (right) text(`${row + 6}. ${right.word} +${right.score}`, px + 600, y, 24, CFG.PALETTE.ink, 'left');
    }
    text('Press Space to play again', cx, py + ph - 36, 22, CFG.PALETTE.tealDark, 'center', 'bold ');
  }

  function drawPaused() {
    context.fillStyle = 'rgba(16, 24, 10, 0.55)';
    context.fillRect(0, 0, CFG.FIELD.width, CFG.FIELD.height);
    const width = 640;
    const height = 220;
    const x = (CFG.FIELD.width - width) / 2;
    const y = (CFG.FIELD.height - height) / 2;
    context.fillStyle = CFG.PALETTE.panel;
    roundRect(x, y, width, height, 16);
    context.fill();
    record({ kind: 'panel', modal: true, x, y, w: width, h: height });
    context.strokeStyle = CFG.PALETTE.panelEdge;
    context.lineWidth = 2;
    roundRect(x, y, width, height, 16);
    context.stroke();
    context.textBaseline = 'alphabetic';
    text('PAUSED', CFG.FIELD.width / 2, y + 84, 48, CFG.PALETTE.goldDeep, 'center', 'bold ', CFG.SERIF);
    text('The orchard waits for you.', CFG.FIELD.width / 2, y + 132, 20, CFG.PALETTE.inkSoft, 'center');
    text('Press Esc or Space to continue', CFG.FIELD.width / 2, y + height - 36, 20, CFG.PALETTE.tealDark, 'center', 'bold ');
  }

  function drawOrchard(state, region, nowMs) {
    const points = hangPoints(region);
    const x0 = region === 'title' ? 20 : 60;
    const x1 = region === 'title' ? 722 : 1220;
    drawTrunks(x0, x1);
    for (let row = 0; row < 3; row += 1) drawBough(CFG.BOUGH_Y[row], x0, x1);
    const firstOverripe = state.fruits.findIndex((fruit) => fruit.ripe === CFG.RIPE.OVERRIPE && !fruit.picked);
    for (let index = 0; index < points.length; index += 1) {
      drawFruit(state, index, region, nowMs, firstOverripe);
    }
  }

  /** Paint one frame: background, orchard, HUD, basket, feedback, then the screen panel. */
  function draw(state, screen, best, nowMs) {
    const now = nowMs === undefined ? (typeof performance !== 'undefined' ? performance.now() : 0) : nowMs;
    layout = [];
    context.setTransform(1, 0, 0, 1, 0, 0);
    context.fillStyle = CFG.PALETTE.backdrop;
    context.fillRect(0, 0, canvas.width, canvas.height);
    context.setTransform(view.scale, 0, 0, view.scale, view.x, view.y);
    drawBackground();
    if (screen === SCREEN_TITLE) {
      drawTitle(state, best, now);
      return;
    }
    drawOrchard(state, 'play', now);
    drawHud(state);
    if (screen === SCREEN_OVER) {
      context.fillStyle = 'rgba(16, 24, 10, 0.35)';
      context.fillRect(0, 0, CFG.FIELD.width, CFG.FIELD.height);
      drawOver(state, best);
      return;
    }
    drawBasket(state, null, true);
    drawFalling(state, 'play');
    drawFeedback(state);
    drawRulesStrip();
    drawBurst(state);
    if (screen === SCREEN_PAUSED) drawPaused();
  }

  resize();
  window.addEventListener('resize', resize);
  return { draw, view, toField, hitAt, resize, getLayout };
}
