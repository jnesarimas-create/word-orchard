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
  // Staggered rows, 190 px columns, offset 90 px between rows. The
  // uniform columns I first tried put a falling rot directly above the fruit
  // below it (26 px apart); the 90 px stagger drops it into the diagonal
  // gap instead, and every gap still fits the ROTS NEXT pill.
  title: [[80, 270, 460, 650], [170, 360, 550, 740], [80, 270, 460, 650]],
};

function hangPoints(region) {
  const x0 = region === 'title' ? 30 : 60;
  const x1 = region === 'title' ? 790 : 1220;
  const points = [];
  for (let row = 0; row < 3; row += 1) {
    for (let col = 0; col < 4; col += 1) {
      const x = COLS_X[region][row][col];
      // Gameplay row 0 hangs ROW0_DROP lower, so the overripe halo and
      // leaf tuft clear the harvest ribbon's bottom edge (see config.js).
      const drop = region === 'play' && row === 0 ? CFG.ROW0_DROP : 0;
      points.push({ x, y: CFG.BOUGH_Y[row] + CFG.HANG_OFFSET + drop, boughY: boughYAt(row, x, x0, x1, region), row });
    }
  }
  return points;
}

/** Rev 10: the arched bough's height at x — a LOCALISED arch, not a
 * broad shallow cosine. The branch rises on a Gaussian bump centred on
 * BOUGH_PEAK[row] (sigma 0.13 of the span, so each branch has one
 * distinct hump at its own position), leaves its trunk collar on a steep
 * knee (up to 45% of the rise within the first tenth of the span, where
 * no fruit hangs above it), and its tip lifts by BOUGH_TIP[row], so the
 * three branches end at visibly different heights. Rev 9's two
 * half-cosines spread the rise over the whole ~1,150 px span (<2.2%
 * rise-to-span), which is why all three frames still read as a left
 * vertical post + three horizontal rails at 256x160; the bump + knee +
 * tip give each branch a visible angle change. The same y(x) serves the
 * drawn curve and every stem top, so no stem floats and no fruit hangs
 * off its branch. */
function boughYAt(row, x, x0, x1, region) {
  const u = Math.min(1, Math.max(0, (x - x0) / (x1 - x0)));
  const p = CFG.BOUGH_PEAK[row];
  const bump = Math.exp(-(((u - p) / 0.13) ** 2));
  // A branch, not a rail: the bough leaves its trunk collar on a steep
  // knee (up to 45% of the rise within the first fifth of the span, where
  // no fruit hangs above it) and its tip lifts by BOUGH_TIP[row], so the
  // branch angles out of the trunk and reaches up at the far end instead
  // of running flat. The knee fades before the first fruit column, so
  // every clearance the arch was measured against still holds.
  const knee = 0.45 * Math.max(0, 1 - u / 0.20);
  const s = Math.max(0, Math.min(1, (u - 0.82) / 0.18));
  const tip = s * s * (3 - 2 * s);
  // The play bough is flatter and lower on row 0 (for the ribbon); the
  // cover keeps the taller arch and the higher branch.
  const rise = region === 'title' ? CFG.BOUGH_RISE[row] : CFG.BOUGH_RISE_PLAY[row];
  const off = region === 'title' ? 0 : CFG.BOUGH_Y_OFF[row];
  return CFG.BOUGH_Y[row] - 8 + off - rise * (bump + knee) - CFG.BOUGH_TIP[row] * tip;
}

function inRect(x, y, rect) {
  return x >= rect.x && x <= rect.x + rect.w && y >= rect.y && y <= rect.y + rect.h;
}

/** Distance from a circle's centre to the nearest point of a box (0 inside). */
function circleBoxDist(cx, cy, r, box) {
  const nx = Math.max(box.x, Math.min(cx, box.x + box.w));
  const ny = Math.max(box.y, Math.min(cy, box.y + box.h));
  return Math.hypot(cx - nx, cy - ny);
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

  /** Per-frame sprite layout for the automated overlap assertion.
   * Every solid sprite records a circle ({kind, cx, cy, r}) or a box
   * ({kind, x, y, w, h}); background (stems, leaves, ground, foliage),
   * text inside its own panel/crate, hint rings and burst juice are
   * decorative and are not recorded. `origin` ties a chip/pill to the fruit
   * it belongs to, so the assertion can allow a badge to sit on its own
   * fruit while forbidding it to touch any other sprite. Boughs record
   * their segments (kind 'bough') so the assertion can prove no chip, pill,
   * ribbon or crate ever touches a branch — fruits hang ON boughs by design,
   * so fruit-vs-bough overlap is excluded, not a violation. */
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

  /** Rev 10: layered scalloped canopy — solid illustrated foliage
   * masses anchored to the top corners, replacing the floating
   * translucent olive discs Rev 9 left behind (they read as detached
   * blobs at 256x160 and sat in the open sky). Three tones per corner,
   * heavy overlap so each mass is solid with a scalloped lower edge,
   * plus leaf tufts on the edge. Drawn in the background, so boughs,
   * fruits and the panel paint over it; the lowest scallops stop above
   * the harvest ribbon on the right and above the top bough on the
   * left. */
  function drawCanopy() {
    const masses = [
      // [cx, cy, r, tone] — top-left mass, anchored to the top and left edges.
      [[0, 0, 110, 0], [110, -20, 95, 0], [210, 10, 80, 0], [300, 45, 62, 0], [360, 80, 45, 0],
        [30, 20, 85, 1], [140, 0, 75, 1], [235, 25, 62, 1], [315, 55, 45, 1],
        [60, 55, 48, 2], [160, 35, 42, 2], [250, 55, 38, 2], [330, 85, 30, 2]],
      // Top-right mass, mirrored; kept shallow so its scallops stop just
      // above the harvest ribbon.
      [[1280, 0, 100, 0], [1180, -15, 88, 0], [1090, 5, 72, 0], [1010, 30, 55, 0],
        [1255, 15, 78, 1], [1155, -5, 68, 1], [1065, 20, 55, 1],
        [1225, 45, 42, 2], [1135, 30, 38, 2], [1050, 45, 34, 2]],
    ];
    const tones = ['#2c4419', '#3d5c26', '#55702f'];
    for (const mass of masses) {
      for (const [x, y, r, tone] of mass) {
        context.fillStyle = tones[tone];
        context.beginPath();
        context.arc(x, y, r, 0, Math.PI * 2);
        context.fill();
      }
    }
    // Leaf tufts on the scalloped lower edges, so each mass ends in
    // foliage, not a smooth arc.
    drawLeaf(120, 78, 12, -0.5, CFG.PALETTE.leaf);
    drawLeaf(270, 92, 11, 0.6, '#6d8f3f');
    drawLeaf(1160, 62, 11, 0.5, CFG.PALETTE.leaf);
    drawLeaf(1000, 78, 10, -0.6, '#6d8f3f');
  }

  function drawBackground(screen) {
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
    // Sunlit canopy depth — a soft dark-olive band behind the bough
    // rows, so the arched branches read against the sky instead of on it.
    context.fillStyle = 'rgba(38, 64, 24, 0.30)';
    context.beginPath();
    context.ellipse(640, 270, 720, 190, 0, 0, Math.PI * 2);
    context.fill();
    // Rev 10: the layered scalloped canopy frames the top corners —
    // solid illustrated foliage, never floating translucent discs.
    drawCanopy();
    // Sunlit dapples in the canopy — soft pale-gold light pools
    // behind the boughs, so the orchard reads as lit foliage, not flat sky.
    context.fillStyle = 'rgba(255, 236, 170, 0.13)';
    for (const [x, y, rx, ry] of [
      [200, 120, 44, 14], [500, 92, 52, 16], [800, 128, 46, 14],
      [1100, 102, 48, 15], [350, 300, 42, 12], [950, 282, 44, 12],
    ]) {
      context.beginPath();
      context.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
      context.fill();
    }
    // Golden-hour shafts — soft diagonal sunbeams slanting down-right
    // through the canopy, so the whole orchard reads as sunlit, not flat.
    // Kept faint: the fruits are drawn on top and must keep their own
    // contrast.
    context.save();
    context.translate(640, 360);
    context.rotate(-0.45);
    context.fillStyle = 'rgba(255, 236, 170, 0.07)';
    for (const [sx, sw] of [[-520, 90], [-220, 60], [100, 110], [400, 70]]) {
      context.fillRect(sx, -560, sw, 1120);
    }
    context.restore();
    if (screen !== SCREEN_OVER) drawTrunk();
    context.fillStyle = CFG.PALETTE.ground;
    context.fillRect(0, CFG.FIELD.height - 36, CFG.FIELD.width, 36);
    context.fillStyle = 'rgba(20, 14, 6, 0.35)';
    context.fillRect(0, CFG.FIELD.height - 36, CFG.FIELD.width, 4);
  }

  /** The trunk the boughs grow out of: a leaning, tapering sweep rising
   * from the bottom-left corner and curving right as it climbs, narrow at
   * the crown and wider at the root, its right edge wandering in a gentle
   * S so it reads as grown wood, not a sawn post. The edge bulges at each
   * bough anchor (y 140/272/404) into a branch collar the bough grows out
   * of, so no branch meets the trunk at a bare right angle, and the
   * boughs' left ends (x 60 in play, x 30 on the cover) start inside the
   * collars. The crown leans to about x 145 — Rev 10 leans it further
   * right and gives the right edge a stronger S, so the upper stretch
   * stops reading as a vertical post; it stays clear of the leftmost
   * fruit in play (x 122), and on the cover the leftmost fruit is drawn
   * over it, which reads as depth. It is never drawn on the end screen: the
   * season ledger stands alone on the sky, and a trunk there would break
   * its symmetry. The trunk is recorded so the assertion can prove the end
   * screen has zero trunk geometry. */
  function drawTrunk() {
    const trunk = context.createLinearGradient(0, 130, 145, 720);
    trunk.addColorStop(0, '#7a5530');
    trunk.addColorStop(0.5, '#4a3018');
    trunk.addColorStop(1, '#33200f');
    context.fillStyle = trunk;
    context.beginPath();
    context.moveTo(0, 720);
    // Left edge, root to crown: bows right as it climbs, so the trunk
    // leans instead of standing plumb. Rev 10 leans the crown further
    // right (x 145), so the upper stretch stops reading as a vertical post.
    context.quadraticCurveTo(18, 460, 52, 260);
    context.quadraticCurveTo(66, 190, 84, 150);
    // Crown: rounds over to the right edge.
    context.quadraticCurveTo(104, 132, 145, 140);
    // Right edge, crown to root: collars at the bough anchors, narrow
    // waists between them, widening toward the root — a stronger S than
    // Rev 9, so the edge wanders instead of running straight.
    context.quadraticCurveTo(152, 176, 140, 210);
    context.quadraticCurveTo(134, 244, 138, 272);
    context.quadraticCurveTo(130, 306, 116, 338);
    context.quadraticCurveTo(110, 372, 122, 404);
    context.quadraticCurveTo(126, 440, 112, 480);
    context.quadraticCurveTo(104, 540, 110, 600);
    context.quadraticCurveTo(108, 660, 114, 720);
    context.closePath();
    context.fill();
    // Bark: short vertical wavy strokes, never rings — a ring reads as a
    // bolt hole at 256x160.
    context.strokeStyle = 'rgba(30, 18, 6, 0.4)';
    context.lineWidth = 2.5;
    for (const [bx, by, len] of [[72, 220, 46], [62, 330, 52], [68, 470, 48], [66, 580, 54], [60, 640, 40]]) {
      context.beginPath();
      context.moveTo(bx, by);
      context.quadraticCurveTo(bx + 5, by + len / 2, bx - 2, by + len);
      context.stroke();
    }
    // A sunlit edge on the trunk's right side, following the collars.
    context.strokeStyle = 'rgba(214, 164, 102, 0.5)';
    context.lineWidth = 4;
    context.beginPath();
    context.moveTo(145, 140);
    context.quadraticCurveTo(152, 176, 140, 210);
    context.quadraticCurveTo(134, 244, 138, 272);
    context.quadraticCurveTo(130, 306, 116, 338);
    context.quadraticCurveTo(110, 372, 122, 404);
    context.stroke();
    // Leaves at the crown and at each bough collar.
    drawLeaf(110, 138, 10, -0.7, CFG.PALETTE.leaf);
    drawLeaf(140, 148, 9, 0.8, CFG.PALETTE.foliageLight);
    drawLeaf(118, 214, 8, -0.9, CFG.PALETTE.leaf);
    drawLeaf(118, 276, 8, 0.9, CFG.PALETTE.foliageLight);
    drawLeaf(110, 408, 8, -0.9, CFG.PALETTE.leaf);
    record({ kind: 'trunk', x: 0, y: 128, w: 150, h: 592 });
  }

  /** Rev 10: an arched, tapered, forked bough — rising from its
   * lower-edge anchors to a localised peak that varies per row, thick at
   * its anchor end and thin at the tip, with a sunlit top edge and an
   * asymmetric side fork (BOUGH_FORK) breaking the rail line. The same
   * y(x) serves the drawn curve and every stem top, so no stem floats
   * and no fruit hangs off its branch. Segments are recorded so the
   * overlap assertion can prove no chip, pill, ribbon or crate ever
   * touches a branch. The Rev 3 vertical trunk slabs are gone entirely. */
  function drawBough(row, x0, x1, region) {
    const steps = 28;
    const pts = [];
    for (let i = 0; i <= steps; i += 1) {
      const x = x0 + ((x1 - x0) * i) / steps;
      pts.push([x, boughYAt(row, x, x0, x1, region)]);
    }
    // No floating canopy mass behind the apex: Rev 8's translucent
    // ellipses read as detached blobs at 256x160, and the background
    // canopy band already gives the depth. The branch is the arch itself.
    const peakX = x0 + (x1 - x0) * CFG.BOUGH_PEAK[row];
    const peakY = boughYAt(row, peakX, x0, x1, region);
    // Tapered body: one round-capped segment per step, thick at the anchor
    // thinning to the tip (per-row weights from BOUGH_WIDTH). Each segment
    // records its own box with its own half-width, so the assertion tests
    // the ink, not a padded box.
    for (let i = 0; i < steps; i += 1) {
      const lw = CFG.BOUGH_WIDTH[row][0] - ((CFG.BOUGH_WIDTH[row][0] - CFG.BOUGH_WIDTH[row][1]) * i) / steps;
      // The box is the stroked segment's exact bounding box: a round-capped
      // stroke extends lw/2 beyond the segment in every direction.
      const hw = lw / 2;
      context.strokeStyle = CFG.PALETTE.bough;
      context.lineWidth = lw;
      context.lineCap = 'round';
      context.beginPath();
      context.moveTo(pts[i][0], pts[i][1]);
      context.lineTo(pts[i + 1][0], pts[i + 1][1]);
      context.stroke();
      record({
        kind: 'bough',
        row,
        x: Math.min(pts[i][0], pts[i + 1][0]) - hw,
        y: Math.min(pts[i][1], pts[i + 1][1]) - hw,
        w: Math.abs(pts[i + 1][0] - pts[i][0]) + 2 * hw,
        h: Math.abs(pts[i + 1][1] - pts[i][1]) + 2 * hw,
      });
    }
    // Sunlit top edge: a thin light stroke following the same arch.
    context.strokeStyle = 'rgba(255, 236, 170, 0.35)';
    context.lineWidth = 3;
    context.beginPath();
    context.moveTo(pts[0][0], pts[0][1] - 5);
    for (let i = 1; i <= steps; i += 1) context.lineTo(pts[i][0], pts[i][1] - 5);
    context.stroke();
    // Twig + leaf clusters at fixed fractions, so the frame is deterministic.
    // Rev 9: on the play region's row 0 the twigs and apex leaves are
    // skipped — they reach up past the harvest ribbon's bottom edge and
    // would hide behind the gold band, so the top branch stays a clean arch
    // with >= 8 px of open air under the ribbon. Every other bough keeps them.
    if (region === 'play' && row === 0) return;
    for (const u of [0.12, 0.35, 0.58, 0.8, 0.93]) {
      const tx = x0 + (x1 - x0) * u;
      const ty = boughYAt(row, tx, x0, x1, region);
      const angle = u < 0.5 ? -0.6 : 0.5;
      context.strokeStyle = CFG.PALETTE.bough;
      context.lineWidth = 4;
      context.beginPath();
      context.moveTo(tx, ty - 4);
      context.lineTo(tx + 16, ty - 22);
      context.stroke();
      drawLeaf(tx + 20, ty - 24, 12, angle, CFG.PALETTE.leaf);
      drawLeaf(tx + 26, ty - 16, 9, angle + 0.5, '#6d8f3f');
    }
    // Leaves at the apex joint, where the arch turns.
    drawLeaf(peakX - 14, peakY - 10, 12, -0.7, CFG.PALETTE.leaf);
    drawLeaf(peakX + 16, peakY - 12, 10, 0.4, '#6d8f3f');
    // Rev 10: an asymmetric fork — a tapered side branch rising
    // up-right off the bough at a fixed fraction, so the silhouette
    // breaks the rail line. Row 1 forks in the gap between the row-0
    // columns, row 2 in the gap between the row-1 columns; each tip ends
    // well clear of every fruit, chip and pill (the overlap assertion
    // proves it). Segments are recorded as bough boxes, so they are
    // tested like the main branch.
    for (const fork of CFG.BOUGH_FORK) {
      if (fork.row !== row) continue;
      const fx = x0 + (x1 - x0) * fork.u;
      const fy = boughYAt(row, fx, x0, x1, region);
      const len = region === 'title' ? fork.lenTitle : fork.lenPlay;
      const rad = (fork.angle * Math.PI) / 180;
      const tipX = fx + len * Math.cos(rad);
      const tipY = fy - len * Math.sin(rad);
      const segs = 3;
      for (let i = 0; i < segs; i += 1) {
        const sx = fx + ((tipX - fx) * i) / segs;
        const sy = fy + ((tipY - fy) * i) / segs;
        const ex = fx + ((tipX - fx) * (i + 1)) / segs;
        const ey = fy + ((tipY - fy) * (i + 1)) / segs;
        const lw = 7 - (4 * i) / segs;
        const hw = lw / 2;
        context.strokeStyle = CFG.PALETTE.bough;
        context.lineWidth = lw;
        context.lineCap = 'round';
        context.beginPath();
        context.moveTo(sx, sy);
        context.lineTo(ex, ey);
        context.stroke();
        record({
          kind: 'bough',
          row,
          x: Math.min(sx, ex) - hw,
          y: Math.min(sy, ey) - hw,
          w: Math.abs(ex - sx) + 2 * hw,
          h: Math.abs(ey - sy) + 2 * hw,
        });
      }
      drawLeaf(tipX + 6, tipY - 4, 10, 0.5, CFG.PALETTE.leaf);
      drawLeaf(tipX - 4, tipY + 4, 8, -0.8, '#6d8f3f');
    }
  }

  /** An illustrated orchard fruit, not a glossy sphere — a pear/apple
   * silhouette with a waist taper (narrow crown, full belly), a stem
   * dimple at the top, a leaf tuft on its shoulders, a pale cheek and a
   * shaded base, so the shape reads as fruit flesh with a stem, even at
   * 256x160. Overripe fruit is deeper still: a thicker ring and a
   * drooping leaf, so overripe danger is iconic at a glance. The
   * recorded fruit circle (radius r) still bounds the body, so the
   * assertion stays conservative. */
  function drawFruitBody(cx, cy, radius, ripe, letter, nowMs, haloMax, withHalo) {
    let haloR = 0;
    if (ripe === CFG.RIPE.OVERRIPE && withHalo !== false) {
      // A warm radial glow, not a faint ring: a wide amber wash with a
      // tighter crimson core, so overripe danger reads at 256x160. The
      // glow is clamped to haloMax (the harvest ribbon's bottom edge on
      // row 0) so it never clips behind the gold band.
      const max = haloMax === undefined ? Infinity : haloMax;
      const pulse = 1 + 0.06 * Math.sin(nowMs / 300);
      haloR = Math.min((radius + 18) * pulse, max);
      const inner = Math.min((radius + 9) * pulse, max);
      context.fillStyle = 'rgba(242, 184, 75, 0.28)';
      context.beginPath();
      context.arc(cx, cy, haloR, 0, Math.PI * 2);
      context.fill();
      context.fillStyle = 'rgba(217, 79, 61, 0.35)';
      context.beginPath();
      context.arc(cx, cy, inner, 0, Math.PI * 2);
      context.fill();
    }
    const ry = radius * 0.94;
    // Pear/apple silhouette: pinched crown, widest at the belly, round base.
    context.beginPath();
    context.moveTo(cx, cy - ry);
    context.bezierCurveTo(cx + radius * 0.45, cy - ry * 0.98, cx + radius * 0.96, cy - ry * 0.5, cx + radius * 0.96, cy + ry * 0.15);
    context.bezierCurveTo(cx + radius * 0.96, cy + ry * 0.62, cx + radius * 0.62, cy + ry * 0.98, cx, cy + ry);
    context.bezierCurveTo(cx - radius * 0.62, cy + ry * 0.98, cx - radius * 0.96, cy + ry * 0.62, cx - radius * 0.96, cy + ry * 0.15);
    context.bezierCurveTo(cx - radius * 0.96, cy - ry * 0.5, cx - radius * 0.45, cy - ry * 0.98, cx, cy - ry);
    context.closePath();
    const body = context.createRadialGradient(cx - radius * 0.3, cy - radius * 0.35, radius * 0.1, cx, cy, radius);
    body.addColorStop(0, lighten(CFG.FRUIT_FILL[ripe]));
    body.addColorStop(0.7, CFG.FRUIT_FILL[ripe]);
    body.addColorStop(1, shade(CFG.FRUIT_FILL[ripe]));
    context.fillStyle = body;
    context.fill();
    context.strokeStyle = CFG.FRUIT_RING[ripe];
    context.lineWidth = ripe === CFG.RIPE.OVERRIPE ? 5 : 3;
    context.stroke();
    // Stem dimple: a small dark hollow where the stem meets the fruit.
    context.fillStyle = shade(CFG.FRUIT_FILL[ripe]);
    context.beginPath();
    context.ellipse(cx, cy - ry + 3, radius * 0.16, radius * 0.07, 0, 0, Math.PI * 2);
    context.fill();
    // Pale cheek, upper left — flesh catching the morning sun.
    context.fillStyle = 'rgba(255, 255, 255, 0.20)';
    context.beginPath();
    context.ellipse(cx - radius * 0.32, cy - radius * 0.28, radius * 0.42, radius * 0.26, -0.4, 0, Math.PI * 2);
    context.fill();
    // Shaded base crescent, so the fruit has a bottom, not a flat edge.
    context.fillStyle = 'rgba(0, 0, 0, 0.12)';
    context.beginPath();
    context.ellipse(cx, cy + ry * 0.72, radius * 0.5, radius * 0.18, 0, 0, Math.PI * 2);
    context.fill();
    // Leaf tuft on the top shoulders, breaking the round silhouette.
    // Overripe leaves droop: the fruit is past its best.
    const droop = ripe === CFG.RIPE.OVERRIPE;
    drawLeaf(cx - radius * 0.24, cy - ry + 1, 7, droop ? -2.3 : -0.9, droop ? '#7a9a4a' : CFG.PALETTE.leaf);
    drawLeaf(cx + radius * 0.24, cy - ry + 1, 7, droop ? 2.3 : 0.9, '#6d8f3f');
    if (ripe === CFG.RIPE.ROTTEN) {
      context.fillStyle = 'rgba(30, 18, 10, 0.45)';
      context.beginPath();
      context.ellipse(cx + radius * 0.25, cy + radius * 0.2, radius * 0.32, radius * 0.22, 0.4, 0, Math.PI * 2);
      context.fill();
    }
    context.textBaseline = 'alphabetic';
    text(letter, cx, cy + radius * 0.36, Math.round(radius * 0.95), CFG.FRUIT_INK[ripe], 'center', 'bold ', CFG.SERIF);
    // The drawn halo radius, so the caller can record the exact glow the
    // ribbon and bough assertions test (0 when the fruit has no halo).
    return haloR;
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
    // The harvest ribbon is up exactly when a burst is frozen, so the
    // burst is the signal — the shot name is never stored on the state.
    const isHarvestShot = state.burst !== null;
    // Record the fruit even when picked: the dashed ring marks the same spot.
    record({ kind: 'fruit', index, cx: center.x, cy: center.y, r: radius });
    // Stem from the bough to the fruit, with a leaf. On the harvest shot
    // the row-0 stem leaf is skipped: its tip reaches up past the ribbon's
    // bottom edge, so it would clip behind the gold band.
    context.strokeStyle = CFG.PALETTE.bough;
    context.lineWidth = 4;
    context.lineCap = 'round';
    context.beginPath();
    context.moveTo(center.x, center.boughY);
    context.quadraticCurveTo(center.x + 6, center.boughY + (center.y - radius - center.boughY) / 2, center.x, center.y - radius + 2);
    context.stroke();
    if (!(isHarvestShot && center.row === 0)) {
      drawLeaf(center.x + 12, center.boughY + 14, 11, -0.5, CFG.PALETTE.leaf);
    }
    if (fruit.picked && region !== 'title') {
      // Plucked: only the bare twig stub and a dashed ring mark the empty spot.
      context.strokeStyle = 'rgba(247, 240, 218, 0.4)';
      context.lineWidth = 2;
      context.setLineDash([6, 6]);
      context.beginPath();
      context.arc(center.x, center.y, radius * 0.7, 0, Math.PI * 2);
      context.stroke();
      context.setLineDash([]);
      // Rev 6: the check sits INSIDE the ring — the old spot above the
      // fruit hung where its own bough passes, and the ring's centre is
      // clear of every bough.
      text('✓', center.x, center.y + 7, 20, CFG.PALETTE.gold, 'center', 'bold ');
      // The ring is a sprite the assertion can test: the bough below must
      // never cut across it.
      record({ kind: 'slot', origin: index, cx: center.x, cy: center.y, r: radius * 0.7 });
      return;
    }
    // The overripe glow is clamped on a harvest frame's row 0 so its top
    // stays 16 px clear of the ribbon's bottom edge (Rev 10: the old
    // 8 px clamp cleared the bough but the OUTER halo pixel still grazed
    // the gold band), and everywhere to the field margins, so the glow
    // never touches an edge; everywhere else it runs at full width.
    const edgeMax = Math.min(center.x - 16, CFG.FIELD.width - 16 - center.x, center.y - 16, CFG.FIELD.height - 16 - center.y);
    const haloMax = Math.min(
      isHarvestShot && region === 'play' && center.row === 0
        ? center.y - (CFG.RIBBON.y + CFG.RIBBON.h) - 16
        : Infinity,
      edgeMax,
    );
    const haloR = drawFruitBody(center.x, center.y, radius, fruit.ripe, fruit.letter, nowMs, haloMax);
    // The cover's live demo: unpicked fruits dim to ~88% while the picked
    // FIRE fruits stay at full brightness, so the four picks leap out and
    // the unpicked overripe O/Y read purely as red rot danger. Staged
    // cover only — the wash rides over the body and letter, never the halo
    // (which stays bright) or the chip (drawn later).
    if (region === 'title' && state.picked.length > 0 && !fruit.picked) {
      context.fillStyle = 'rgba(18, 26, 12, 0.14)';
      context.beginPath();
      context.arc(center.x, center.y, radius + 2, 0, Math.PI * 2);
      context.fill();
    }
    // The cover's live demo selection: a picked fruit on the title screen
    // keeps its body and wears a crisp cream-white selection ring with a
    // high-contrast pick-order badge, so the harvest reads in one glance
    // instead of showing four empty plucked rings. Cream, not gold: gold
    // reads as another overripe halo at 256x160, and the audit counted 6
    // glowing fruits for a 4-letter word.
    // Rev 10: the badge is a 40 px dark-espresso disc with a cream rim
    // and a bold 28 px cream numeral, centred on the fruit's rim at
    // 7 o'clock — astride the ring, opposite the ×3!/×2 shoulder chip,
    // clear of the letter value below and the ROTS NEXT pill beside it.
    // The old 14 px unbacked numeral inside the rim collapsed to ~2.7 px
    // at 256x160 and was illegible; the badge is ~8 px tall at thumbnail
    // scale and reads as F(1) → I(2) → R(3) → E(4). Recorded as a
    // chip (origin-indexed) so the assertion tests it for margins,
    // bough clearance and collisions with pills and labels.
    if (region === 'title' && fruit.picked) {
      context.strokeStyle = '#fffdf5';
      context.lineWidth = 5;
      context.beginPath();
      context.arc(center.x, center.y, radius + 9, 0, Math.PI * 2);
      context.stroke();
      const order = state.picked.indexOf(index) + 1;
      const badgeR = 20;
      const bx = center.x - radius * Math.cos(Math.PI / 6);
      const by = center.y + radius * Math.sin(Math.PI / 6);
      context.fillStyle = '#231911';
      context.beginPath();
      context.arc(bx, by, badgeR, 0, Math.PI * 2);
      context.fill();
      context.strokeStyle = '#fffaf0';
      context.lineWidth = 2.5;
      context.beginPath();
      context.arc(bx, by, badgeR, 0, Math.PI * 2);
      context.stroke();
      text(String(order), bx, by + 10, 28, '#fffaf0', 'center', 'bold ');
      record({ kind: 'chip', origin: index, x: bx - badgeR, y: by - badgeR, w: badgeR * 2, h: badgeR * 2 });
    }
    // The glow and leaf tuft are part of the fruit's silhouette, so they
    // are recorded with it — the ribbon and bough assertions test them.
    if (haloR > 0) record({ kind: 'halo', origin: index, cx: center.x, cy: center.y, r: haloR });
    const ry = radius * 0.94;
    record({ kind: 'leaf', origin: index, cx: center.x - radius * 0.24, cy: center.y - ry + 1, r: 12 });
    record({ kind: 'leaf', origin: index, cx: center.x + radius * 0.24, cy: center.y - ry + 1, r: 12 });
    context.textBaseline = 'alphabetic';
    if (fruit.ripe !== CFG.RIPE.ROTTEN) {
      text(String(CFG.LETTER_VALUE[fruit.letter]), center.x, center.y + radius - 6, 15, CFG.FRUIT_INK[fruit.ripe], 'center', 'bold ');
    } else {
      text('✕', center.x, center.y + radius - 6, 17, '#c9a586', 'center', 'bold ');
    }
    // Multiplier chips ride on the fruit's top-right shoulder as a crisp
    // 38x22 high-contrast badge. The badge sits 6 px down and 5 px in
    // from the upper-right rim, so there is air between it and the bough
    // above and it clears the fruit's right leaf tuft; the shoulder sits
    // clear of the letter below and the pill beside it. Row 0 drops a
    // further 6 px: its bough sits 15 px lower in play, so the badge needs
    // the extra room to keep >= 6 px of air to the branch.
    const chipX = center.x + radius * 0.58 - 5;
    const chipY = center.y - radius * 0.62 + (center.row === 0 ? 12 : 6);
    if (fruit.ripe === CFG.RIPE.RIPE) {
      chip(chipX, chipY, '×2', CFG.PALETTE.gold, CFG.PALETTE.ink, '#8a6a1f');
      record({ kind: 'chip', origin: index, x: chipX - 19, y: chipY - 11, w: 38, h: 22 });
    }
    if (fruit.ripe === CFG.RIPE.OVERRIPE) {
      chip(chipX, chipY, '×3!', CFG.PALETTE.red, CFG.PALETTE.cream, '#ffd970');
      record({ kind: 'chip', origin: index, x: chipX - 19, y: chipY - 11, w: 38, h: 22 });
      if (index === firstOverripe) {
        // ROTS NEXT rides in a dark-crimson pill centred in the clear
        // inter-column gap beside its fruit, 8 px above the fruit's
        // centre so it floats in open space between the two boughs. A
        // higher pill would graze the lowered row-0 bough above it, while
        // a dropped pill would collide with the rising bough below it
        // (measured overlap 10–20 px) — 8 px clears the bough above by
        // >= 12 px and the bough below by >= 12 px on every row.
        const row = center.row;
        const col = index % 4;
        const cols = COLS_X[region][row];
        const label = 'ROTS NEXT';
        const w = textWidth(label, 10, 'bold ') + 12;
        const h = 22;
        const gapCenter = (side) => (side === 'right'
          ? center.x + (cols[col + 1] - cols[col]) / 2
          : center.x - (cols[col] - cols[col - 1]) / 2);
        const side = col < 3 ? 'right' : 'left';
        const box = { x: gapCenter(side) - w / 2, y: center.y - 8 - h / 2, w, h };
        context.fillStyle = '#8a1a12';
        roundRect(box.x, box.y, box.w, box.h, 9);
        context.fill();
        context.strokeStyle = '#5c0f08';
        context.lineWidth = 1.5;
        roundRect(box.x, box.y, box.w, box.h, 9);
        context.stroke();
        text(label, box.x + box.w / 2, box.y + 15, 10, '#ffe9d6', 'center', 'bold ');
        record({ kind: 'pill', text: label, origin: index, x: box.x, y: box.y, w: box.w, h: box.h });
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

  function chip(cx, cy, label, fill, ink, edge) {
    // A crisp 38x22 badge, big enough to read at 256x160, with a bright
    // border so the multiplier pops: gold on the red x3! badge, deep
    // gold-brown on the gold x2 badge.
    context.fillStyle = fill;
    roundRect(cx - 19, cy - 11, 38, 22, 8);
    context.fill();
    context.strokeStyle = edge;
    context.lineWidth = 2;
    roundRect(cx - 19, cy - 11, 38, 22, 8);
    context.stroke();
    text(label, cx, cy + 6, 16, ink, 'center', 'bold ');
  }

  /** Rev 6: raw burst-sparkle centres (before the draw-time collision skip)
   * — 6 crisp gold star flares per harvested fruit on a ring just outside
   * the fruit's edge, plus 3 tiny floating leaf petals between them. The
   * lane placer uses the same positions, so a falling fruit never lands
   * where a sparkle will be, and drawBurst draws the subset that clears
   * every other sprite. Every point sits inside fruitRadius + 16 px of
   * its own fruit. */
  function burstSparklePoints(state) {
    const points = [];
    if (state.burst === null) return points;
    const hang = hangPoints('play');
    for (const index of state.burst.at) {
      const center = hang[index];
      const radius = CFG.FRUIT_RADIUS[state.fruits[index].ripe];
      for (let k = 0; k < 6; k += 1) {
        const angle = (k / 6) * Math.PI * 2 + 0.5;
        points.push({
          origin: index, kind: 'star',
          x: center.x + Math.cos(angle) * (radius + 7),
          y: center.y + Math.sin(angle) * (radius + 7),
          r: 9,
          bound: radius + 16,
          ox: center.x,
          oy: center.y,
        });
      }
      for (const angle of [1.05, 3.15, 5.25]) {
        points.push({
          origin: index, kind: 'petal', angle,
          x: center.x + Math.cos(angle) * (radius + 11),
          y: center.y + Math.sin(angle) * (radius + 11),
          r: 5,
          bound: radius + 16,
          ox: center.x,
          oy: center.y,
        });
      }
    }
    return points;
  }

  /** Rev 5: lane slots for the falling rot — midpoints of the gaps between
   * the Row-3 fruits, plus the outer gaps. A slot must clear every Row-3
   * fruit, every already-placed falling fruit and every burst sparkle by
   * >= 24 px; among the slots that clear, the nearest to the fruit's own
   * hang point wins. Falls back to the roomiest slot if none clears. */
  function laneSlots(state, region) {
    const points = hangPoints(region);
    const row3 = [8, 9, 10, 11].map((i) => ({
      x: points[i].x, y: points[i].y, r: CFG.FRUIT_RADIUS[state.fruits[i].ripe],
    }));
    const cols = row3.map((f) => f.x).sort((a, b) => a - b);
    const candidates = [];
    for (let i = 0; i < cols.length - 1; i += 1) candidates.push((cols[i] + cols[i + 1]) / 2);
    candidates.push(cols[0] - (cols[1] - cols[0]) / 2, cols[cols.length - 1] + (cols[cols.length - 1] - cols[cols.length - 2]) / 2);
    const sparkles = burstSparklePoints(state);
    const regionRight = region === 'title' ? 790 : CFG.FIELD.width;
    const clearanceAt = (x, placed) => {
      let clearance = Infinity;
      for (const f of row3) clearance = Math.min(clearance, Math.hypot(x - f.x, CFG.LANE_Y - f.y) - (f.r + CFG.FALLING_RADIUS));
      for (const p of placed) clearance = Math.min(clearance, Math.abs(x - p) - 2 * CFG.FALLING_RADIUS);
      for (const s of sparkles) clearance = Math.min(clearance, Math.hypot(x - s.x, CFG.LANE_Y - s.y) - (CFG.FALLING_RADIUS + s.r));
      return clearance;
    };
    const placed = [];
    const result = new Map();
    const entries = [...state.falling].sort((a, b) => points[a.index].x - points[b.index].x);
    for (const entry of entries) {
      const hangX = points[entry.index].x;
      const inLane = (x) => x - CFG.FALLING_RADIUS >= 16 && x + CFG.FALLING_RADIUS <= regionRight - 16;
      const ordered = [...candidates].sort((a, b) => Math.abs(a - hangX) - Math.abs(b - hangX));
      let best = null;
      let bestScore = -Infinity;
      for (const x of ordered) {
        if (!inLane(x)) continue;
        const clearance = clearanceAt(x, placed);
        if (clearance < 24) continue;
        const score = clearance - Math.abs(x - hangX) * 0.01;
        if (score > bestScore) { bestScore = score; best = x; }
      }
      if (best === null) {
        let widest = -Infinity;
        for (const x of candidates) {
          if (!inLane(x)) continue;
          const clearance = clearanceAt(x, placed);
          if (clearance > widest) { widest = clearance; best = x; }
        }
      }
      if (best === null) best = hangX;
      result.set(entry.index, best);
      placed.push(best);
    }
    return result;
  }

  function drawFalling(state, region) {
    // Rev 5: every rotten fruit falls into the dedicated grass lane
    // (cy LANE_Y = 516) — never wedged between rows, never on the crate.
    // The label says ROTTED: rot costs the harvest opportunity, never
    // points. It rides beside the fruit, flipping side at the region edge.
    // No trail: the lane itself reads as the fall.
    const regionRight = region === 'title' ? 790 : CFG.FIELD.width;
    const slots = laneSlots(state, region);
    for (const entry of state.falling) {
      const radius = CFG.FALLING_RADIUS;
      const fx = slots.get(entry.index);
      const fy = CFG.LANE_Y;
      // Rev 10: a bold vertical dashed drop trail from the withered stem
      // spot on the row-2 bough above straight down into the fallen
      // fruit, so the rot reads as fallen, not parked. The old faint
      // dotted cap (a small arch above the fruit) read as a halo at
      // 256x160 and never connected the fruit to the tree. The trail runs
      // in the clear gap between the row-2 fruits, with a crisp
      // downward arrowhead into the fruit's crown.
      const bx0 = region === 'title' ? 30 : 60;
      const bx1 = region === 'title' ? 790 : 1220;
      const boughTop = boughYAt(2, fx, bx0, bx1, region);
      const trailTop = boughTop + 6;
      const trailBottom = fy - CFG.FALLING_RADIUS - 10;
      context.strokeStyle = 'rgba(232, 213, 184, 0.85)';
      context.lineWidth = 4;
      context.setLineDash([7, 6]);
      context.beginPath();
      context.moveTo(fx, trailTop);
      context.lineTo(fx, trailBottom - 16);
      context.stroke();
      context.setLineDash([]);
      // Withered stem stub where the fruit tore off the bough.
      context.strokeStyle = 'rgba(46, 33, 19, 0.8)';
      context.lineWidth = 3;
      context.beginPath();
      context.moveTo(fx, boughTop - 2);
      context.lineTo(fx, boughTop + 8);
      context.stroke();
      // Downward arrowhead into the fallen fruit's crown.
      context.fillStyle = 'rgba(232, 213, 184, 0.9)';
      context.beginPath();
      context.moveTo(fx, trailBottom);
      context.lineTo(fx - 8, trailBottom - 16);
      context.lineTo(fx + 8, trailBottom - 16);
      context.closePath();
      context.fill();
      record({ kind: 'falling', origin: entry.index, cx: fx, cy: fy, r: radius });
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
      // ROTTED label: beside the fruit, right by default; left near the
      // region edge, or when the right side is crowded by another fall.
      const label = 'ROTTED';
      const w = textWidth(label, 13, 'bold ');
      const crowdedRight = state.falling.some((other) => {
        if (other.index === entry.index) return false;
        const ox = slots.get(other.index);
        return ox > fx && ox - fx < 34 + w + CFG.FALLING_RADIUS + 24;
      });
      let box;
      if (fx + 34 + w <= regionRight - 16 && !crowdedRight) {
        text(label, fx + 34, fy + 5, 13, '#e8d5b8', 'left', 'bold ');
        box = { x: fx + 34, y: fy - 8, w, h: 13 };
      } else {
        text(label, fx - 34, fy + 5, 13, '#e8d5b8', 'right', 'bold ');
        box = { x: fx - 34 - w, y: fy - 8, w, h: 13 };
      }
      record({ kind: 'label', text: label, origin: entry.index, x: box.x, y: box.y, w: box.w, h: box.h });
    }
  }

  function drawHud(state) {
    context.fillStyle = 'rgba(16, 24, 10, 0.5)';
    context.fillRect(0, 0, CFG.FIELD.width, 84);
    record({ kind: 'hud', x: 0, y: 0, w: CFG.FIELD.width, h: 84 });
    const roundShown = state.burst !== null ? state.burst.round : Math.min(state.round, 10);
    context.textBaseline = 'top';
    // Rev 9: the top bar reads ~15% heavier — SCORE up a size, ROUND and
    // PAR up a size and in a brighter tint, so the strip punches at 250 px.
    text(`SCORE ${state.score}`, 24, 16, 38, CFG.PALETTE.cream, 'left', 'bold ');
    text(`ROUND ${roundShown} / 10`, CFG.FIELD.width / 2, 18, 31, '#eef3d8', 'center', 'bold ');
    for (let dot = 0; dot < 10; dot += 1) {
      const x = CFG.FIELD.width / 2 - 90 + dot * 20;
      context.fillStyle = dot < roundShown - (state.over ? 0 : 1) || (state.over && dot < 10) ? CFG.PALETTE.gold : '#2e4a33';
      context.beginPath();
      context.arc(x, 62, 6, 0, Math.PI * 2);
      context.fill();
    }
    text(`PAR ${CFG.PAR.three}`, CFG.FIELD.width - 24, 18, 31, '#eef3d8', 'right', 'bold ');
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
    // The headline preview is the TOTAL including the LONG bonus, so it
    // matches the end ledger verbatim (2-play +41 = 4-end COMMENT +41).
    // It shows on the cover too: the live demo word's +18 is the payoff
    // the cover demonstrates. On the play crate it sits before the
    // buttons; on the narrower cover crate it rides the right edge.
    const word = state.picked.map((index) => state.fruits[index].letter).join('');
    const previewX = withButtons ? 836 : box.x + box.w - 24;
    if (word.length > 0) {
      let total = 0;
      for (const index of state.picked) {
        const fruit = state.fruits[index];
        total += CFG.LETTER_VALUE[fruit.letter] * CFG.MULT[fruit.ripe];
      }
      const bonus = word.length >= CFG.LONG_WORD ? CFG.LONG_BONUS : 0;
      const contributions = state.picked.map((index) => {
        const fruit = state.fruits[index];
        return String(CFG.LETTER_VALUE[fruit.letter] * CFG.MULT[fruit.ripe]);
      }).join('+');
      context.textBaseline = 'alphabetic';
      if (!withButtons) {
        // The cover's demo summary: a vertically centred crimson pill naming
        // the payoff multiplier beside a larger golden total, with the
        // per-letter contributions underneath — Rev 8's tiny top-aligned
        // equation collapsed into an unreadable faint gray line at 256x160.
        const maxMult = Math.max(...state.picked.map((index) => CFG.MULT[state.fruits[index].ripe]));
        const pillLabel = maxMult >= 3 ? 'OVERRIPE ×3' : maxMult >= 2 ? 'RIPE ×2' : null;
        let summaryX = x + 12;
        if (pillLabel !== null) {
          const pillW = textWidth(pillLabel, 15, 'bold ') + 24;
          const pillY = box.y + (box.h - 28) / 2;
          context.fillStyle = maxMult >= 3 ? CFG.PALETTE.crimson : CFG.PALETTE.goldDeep;
          roundRect(summaryX, pillY, pillW, 28, 10);
          context.fill();
          context.strokeStyle = maxMult >= 3 ? '#7e1a12' : '#8a6a1f';
          context.lineWidth = 2;
          roundRect(summaryX, pillY, pillW, 28, 10);
          context.stroke();
          text(pillLabel, summaryX + pillW / 2, pillY + 20, 15, CFG.PALETTE.cream, 'center', 'bold ');
          summaryX += pillW + 12;
        }
        text(`+${total + bonus}`, summaryX, box.y + 56, 34, CFG.PALETTE.gold, 'left', 'bold ');
        const sub = bonus > 0 ? `${contributions} + ${bonus} LONG` : contributions;
        text(sub, summaryX, box.y + 76, 13, '#e8d5b8', 'left');
        return;
      }
      const breakdown = state.picked.map((index) => {
        const fruit = state.fruits[index];
        return `${fruit.letter}${CFG.LETTER_VALUE[fruit.letter]}×${CFG.MULT[fruit.ripe]}`;
      }).join(' + ');
      context.font = `14px ${CFG.FONT}`;
      const breakdownX = x + 12;
      if (context.measureText(breakdown).width < previewX - 12 - breakdownX) {
        text(breakdown, breakdownX, box.y + 30, 14, '#e8d5b8', 'left');
      }
      text(`+${total + bonus}`, previewX, box.y + 56, 30, CFG.PALETTE.gold, 'right', 'bold ');
      if (bonus > 0) {
        text(`${total} + ${bonus} LONG`, previewX, box.y + 78, 14, CFG.PALETTE.gold, 'right', 'bold ');
      }
    }
    if (!withButtons) return;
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
    // Rev 5: the ribbon is drawn FIRST, so the sparkles below can skip
    // against its recorded box — no burst ever clips behind it again.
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
    const main = `${burst.text} · ${burst.word}${burst.overripe ? ' · ×3 OVERRIPE' : ''}`;
    const mainW = textWidth(main, 30, 'bold ', CFG.SERIF);
    const badgeText = burst.bonus > 0 ? `+${burst.bonus} LONG` : null;
    const badgeW = badgeText ? textWidth(badgeText, 20, 'bold ') + 30 : 0;
    const totalW = mainW + (badgeText ? 18 + badgeW : 0);
    let tx = CFG.FIELD.width / 2 - totalW / 2;
    text(main, tx, by + 30, 30, '#2e2113', 'left', 'bold ', CFG.SERIF);
    if (badgeText) {
      const badgeX = tx + mainW + 18;
      context.fillStyle = '#1d3a24';
      roundRect(badgeX, by + 5, badgeW, 26, 10);
      context.fill();
      text(badgeText, badgeX + badgeW / 2, by + 26, 20, CFG.PALETTE.gold, 'center', 'bold ');
      record({ kind: 'badge', x: badgeX, y: by + 5, w: badgeW, h: 26 });
    }
    record({ kind: 'ribbon', x: bx, y: by, w: bw, h: bh });
    // Rev 6: cell-bounded sparkle bursts — a soft glow disc plus 6 crisp
    // gold star flares and 3 tiny floating leaf petals per harvested
    // fruit, every point inside fruitRadius + 16 px of its own fruit. A
    // point is skipped when it would touch any other sprite (fruit, chip,
    // pill, label, ribbon, falling rot, bough or edge), so the burst reads
    // as crisp glints, never as overlapping rings or a collision.
    const points = hangPoints('play');
    for (const index of burst.at) {
      const center = points[index];
      const radius = CFG.FRUIT_RADIUS[state.fruits[index].ripe];
      // Rev 10: the glow disc is clamped on row 0 like the overripe halo,
      // so its top stays 16 px clear of the ribbon — the old unclamped
      // disc was the outer glow pixel that grazed the gold band. It is
      // recorded as a halo with its fruit, so the ribbon-clearance
      // assertion tests the OUTERMOST glow pixel, not just the bough.
      const glowMax = center.row === 0
        ? center.y - (CFG.RIBBON.y + CFG.RIBBON.h) - 16
        : Infinity;
      const glowR = Math.min(radius + 10, glowMax);
      context.fillStyle = 'rgba(242, 193, 78, 0.18)';
      context.beginPath();
      context.arc(center.x, center.y, glowR, 0, Math.PI * 2);
      context.fill();
      record({ kind: 'halo', origin: index, cx: center.x, cy: center.y, r: glowR });
    }
    const sparkleBlocked = (sparkle) => {
      if (sparkle.x - sparkle.r < 16 || sparkle.x + sparkle.r > 1264
        || sparkle.y - sparkle.r < 16 || sparkle.y + sparkle.r > 704) return true;
      for (const item of layout) {
        if (item.kind === 'fruit' || item.kind === 'falling') {
          if (item.kind === 'fruit' && item.index === sparkle.origin) continue;
          if (Math.hypot(sparkle.x - item.cx, sparkle.y - item.cy) < sparkle.r + item.r + 2) return true;
        } else if (item.kind === 'halo' || item.kind === 'leaf') {
          // A sparkle never sits on another fruit's glow or leaf tuft; its
          // own fruit's halo and leaves are its own glint, so they are skipped.
          if (item.origin === sparkle.origin) continue;
          if (Math.hypot(sparkle.x - item.cx, sparkle.y - item.cy) < sparkle.r + item.r + 2) return true;
        } else if (item.kind === 'sparkle') {
          if (Math.hypot(sparkle.x - item.cx, sparkle.y - item.cy) < sparkle.r + item.r + 2) return true;
        } else if (item.kind !== 'trail') {
          if (circleBoxDist(sparkle.x, sparkle.y, sparkle.r, item) < sparkle.r + 2) return true;
        }
      }
      return false;
    };
    for (const sparkle of burstSparklePoints(state)) {
      if (sparkleBlocked(sparkle)) continue;
      if (sparkle.kind === 'petal') {
        drawLeaf(sparkle.x, sparkle.y, 6, sparkle.angle + 0.6, CFG.PALETTE.leaf);
      } else {
        context.fillStyle = CFG.PALETTE.gold;
        context.beginPath();
        for (let p = 0; p < 8; p += 1) {
          const a = (p / 8) * Math.PI * 2 + 0.5;
          const rr = p % 2 === 0 ? sparkle.r : 3;
          const px = sparkle.x + Math.cos(a) * rr;
          const py = sparkle.y + Math.sin(a) * rr;
          if (p === 0) context.moveTo(px, py);
          else context.lineTo(px, py);
        }
        context.closePath();
        context.fill();
      }
      record({
        kind: 'sparkle', origin: sparkle.origin, cx: sparkle.x, cy: sparkle.y,
        r: sparkle.r, bound: sparkle.bound, ox: sparkle.ox, oy: sparkle.oy,
      });
    }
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
    // The panel narrows and moves right (px 820, w 420) so the orchard
    // can span 30..790 with staggered 190 px columns — the cover's
    // balance shifts from text block toward orchard.
    const px = 820;
    const py = 44;
    const pw = 420;
    const ph = 560;
    drawParchmentPanel(px, py, pw, ph);
    record({ kind: 'panel', x: px, y: py, w: pw, h: ph });
    const cx = px + pw / 2;
    context.textBaseline = 'alphabetic';
    text('WORD ORCHARD', cx, py + 66, 40, CFG.PALETTE.ink, 'center', 'bold ', CFG.SERIF);
    context.fillStyle = CFG.PALETTE.goldDeep;
    context.fillRect(cx - 110, py + 80, 220, 3);
    text('Harvest ripe letters before they rot.', cx, py + 106, 18, CFG.PALETTE.inkSoft, 'center', 'italic ');
    // Lifecycle strip: the four stages as a 256px-readable visual strip —
    // big stage fruit (r36), bold dark-espresso chevrons between them, and
    // a high-contrast bold pill badge (22 px) beneath each fruit, so the
    // whole progression (green ×1 ▶ yellow ×2 ▶ red ×3! ▶ brown ↓ ROT)
    // reads instantaneously at 256x160 even when the body copy blurs.
    // Rev 9's hairline 1 px arrows vanished at thumbnail scale and the twist
    // stayed inferred; the strip now carries it without prose. The pills
    // are panel decoration (not recorded — they sit inside the panel box).
    const stripY = py + 164;
    const stripX = [px + 52, px + 152, px + 252, px + 352];
    const stages = [CFG.RIPE.UNRIPE, CFG.RIPE.RIPE, CFG.RIPE.OVERRIPE, CFG.RIPE.ROTTEN];
    const stageLetters = ['A', 'B', 'C', 'D'];
    const stagePills = [
      ['×1', '#3f7a2e', '#fff8e6'],
      ['×2', '#c98f1f', '#2e2113'],
      ['×3!', '#b3271e', '#fff8e6'],
      ['↓ ROT', '#6b4a35', '#f7efda'],
    ];
    for (let i = 0; i < 4; i += 1) {
      drawFruitBody(stripX[i], stripY, 36, stages[i], stageLetters[i], nowMs);
      const pillW = textWidth(stagePills[i][0], 22, 'bold ') + 24;
      context.fillStyle = stagePills[i][1];
      roundRect(stripX[i] - pillW / 2, stripY + 52, pillW, 28, 10);
      context.fill();
      text(stagePills[i][0], stripX[i], stripY + 73, 22, stagePills[i][2], 'center', 'bold ');
      if (i < 3) text('▶', stripX[i] + 50, stripY + 6, 18, '#2e2113', 'center', 'bold ');
    }
    // Three icon-led rules replace the prose wall: a fruit icon per rule,
    // one line each, then a single-line controls bar. The button and the
    // best harvest sit below with breathing room — no redundant footer.
    context.fillStyle = CFG.PALETTE.goldDeep;
    context.fillRect(cx - 110, py + 252, 220, 3);
    const rules = [
      [CFG.RIPE.UNRIPE, 'P', 'Pick fruit to spell words'],
      [CFG.RIPE.RIPE, 'H', 'Each harvest ripens all fruit'],
      [CFG.RIPE.OVERRIPE, '★', 'Beat par 240 in 10 rounds for ★★★'],
    ];
    for (let i = 0; i < rules.length; i += 1) {
      const ruleY = py + 286 + i * 44;
      // Rev 9: the overripe icon on rule 3 draws with NO halo — Rev 8's
      // glow bled behind the "B" of "Beat", unbalancing the bullet.
      drawFruitBody(px + 52, ruleY, 15, rules[i][0], rules[i][1], nowMs, undefined, i !== 2);
      text(rules[i][2], px + 78, ruleY + 6, 17, CFG.PALETTE.ink, 'left', 'bold ');
    }
    text('Click or type · Enter submits · Backspace undoes', cx, py + 402, 14, CFG.PALETTE.inkSoft, 'center');
    context.fillStyle = CFG.PALETTE.button;
    roundRect(cx - 150, py + 426, 300, 58, 12);
    context.fill();
    context.strokeStyle = CFG.PALETTE.buttonEdge;
    context.lineWidth = 2;
    roundRect(cx - 150, py + 426, 300, 58, 12);
    context.stroke();
    text('PLAY SEASON  [Space]', cx, py + 464, 22, CFG.PALETTE.cream, 'center', 'bold ');
    // The cover shows the full-season harvest with its stars — a
    // mid-season 77 never appears on the hero again.
    const stars = best >= CFG.PAR.three ? '★★★' : best >= CFG.PAR.two ? '★★' : best >= CFG.PAR.one ? '★' : '';
    text(stars === '' ? `BEST HARVEST ${best}` : `BEST HARVEST ${best} ${stars}`, cx, py + 522, 18, CFG.PALETTE.inkSoft, 'center', 'bold ');
  }

  function drawOver(state, best) {
    const stars = '★'.repeat(state.stars) + '☆'.repeat(3 - state.stars);
    // The ledger fills the card in three columns at 32 px bold, and
    // the best word + telemetry ride in high-contrast tinted summary pills
    // — no more ~250 px blank centre gulf, and the whole end-screen story
    // reads at 256x160.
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
    const pillA = `Best word: ${state.best.word || '—'}  +${state.best.score}`;
    const pillB = `×3 Picks: ${state.overripePicks}  ·  Rotted: ${state.rotted}  ·  Resown: ${state.resprouted}`;
    const wA = textWidth(pillA, 24, 'bold ') + 36;
    const wB = textWidth(pillB, 24, 'bold ') + 36;
    const pillY = py + 196;
    const pillH = 42;
    const totalW = wA + 20 + wB;
    let pillX = cx - totalW / 2;
    // The pills live inside the modal panel (recorded, occludes the board),
    // so they are not recorded as sprites themselves — the assertion checks
    // the panel, and the pills sit side by side with a 20 px gap by
    // construction.
    context.fillStyle = '#f2c14e';
    roundRect(pillX, pillY, wA, pillH, 12);
    context.fill();
    text(pillA, pillX + wA / 2, pillY + 30, 24, '#2e2113', 'center', 'bold ');
    pillX += wA + 20;
    context.fillStyle = '#2fbfa8';
    roundRect(pillX, pillY, wB, pillH, 12);
    context.fill();
    text(pillB, pillX + wB / 2, pillY + 30, 24, '#0b2b26', 'center', 'bold ');
    const colX = [px + 70, px + 415, px + 760];
    for (let i = 0; i < state.ledger.length; i += 1) {
      const entry = state.ledger[i];
      const col = i < 4 ? 0 : i < 7 ? 1 : 2;
      const row = col === 0 ? i : col === 1 ? i - 4 : i - 7;
      const y = py + 288 + row * 44;
      text(`${i + 1}. ${entry.word} +${entry.score}`, colX[col], y, 32, CFG.PALETTE.ink, 'left', 'bold ');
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
    const x0 = region === 'title' ? 30 : 60;
    const x1 = region === 'title' ? 790 : 1220;
    for (let row = 0; row < 3; row += 1) drawBough(row, x0, x1, region);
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
    drawBackground(screen);
    if (screen === SCREEN_TITLE) {
      drawTitle(state, best, now);
      return;
    }
    // Rev 5: the end screen is the parchment ledger alone on the sky — the
    // orchard behind it used to leave truncated bough ends and twig stubs
    // poking out beside the card, so it is not drawn here at all.
    if (screen === SCREEN_OVER) {
      drawOver(state, best);
      return;
    }
    drawOrchard(state, 'play', now);
    drawHud(state);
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
