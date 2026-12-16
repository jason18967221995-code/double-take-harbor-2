// Double Take Harbor · 双生港湾 — procedural harbor scene.
//
// drawScene paints the whole picture on a 560x420 canvas from a palette, a set of
// "variant" ids (the differences: the right-hand picture is painted with the level's
// variant set, the left-hand one with an empty set) and a time in seconds for the
// idle motion (bobbing boats, drifting clouds, flapping gulls, water sparkle).
// Both panels receive the same time, so animated parts line up exactly and only the
// variant details differ. ANCHORS records where each variant shows, which is where
// the player clicks to mark it found.

export const SCENE_W = 560;
export const SCENE_H = 420;

export const ANCHORS = {
  sun:        { x: 72,  y: 62,  r: 36 },
  moon:       { x: 72,  y: 62,  r: 36 },
  cloud:      { x: 330, y: 44,  r: 38 },
  shooting:   { x: 404, y: 72,  r: 32 },
  beam:       { x: 402, y: 134, r: 38 },
  lamp:       { x: 498, y: 125, r: 27 },
  stripes:    { x: 498, y: 222, r: 34 },
  bunting:    { x: 114, y: 212, r: 30 },
  window:     { x: 176, y: 214, r: 19 },
  docklamp:   { x: 318, y: 214, r: 19 },
  awning:     { x: 262, y: 238, r: 34 },
  awning2:    { x: 378, y: 236, r: 30 },
  hookcrate:  { x: 366, y: 266, r: 28 },
  sign:       { x: 449, y: 248, r: 34 },
  crate:      { x: 19,  y: 254, r: 30 },
  barrel:     { x: 478, y: 280, r: 28 },
  sailstripe: { x: 146, y: 318, r: 33 },
  sailstar:   { x: 146, y: 318, r: 33 },
  flag:       { x: 382, y: 302, r: 24 },
  fish:       { x: 262, y: 372, r: 35 },
};

// Small deterministic PRNG so stars and sparkles sit in the same place every frame.
function mulberry32(seed) {
  let a = seed >>> 0;
  return () => {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const rng = mulberry32(20261216);
const STARS = Array.from({ length: 90 }, () => ({
  x: rng() * SCENE_W, y: rng() * 190, r: 0.8 + rng() * 1.6, ph: rng() * Math.PI * 2,
}));
const SPARKLES = Array.from({ length: 70 }, () => ({
  x: 8 + rng() * (SCENE_W - 16), y: 340 + rng() * 72, w: 8 + rng() * 20, ph: rng() * Math.PI * 2,
}));

function circle(ctx, x, y, r, fill) {
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fillStyle = fill;
  ctx.fill();
}

function ellipse(ctx, x, y, rx, ry, fill) {
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
  ctx.fillStyle = fill;
  ctx.fill();
}

function rect(ctx, x, y, w, h, fill) {
  ctx.fillStyle = fill;
  ctx.fillRect(x, y, w, h);
}

function rrect(ctx, x, y, w, h, r, fill) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
  ctx.fillStyle = fill;
  ctx.fill();
}

function poly(ctx, points, fill) {
  ctx.beginPath();
  ctx.moveTo(points[0][0], points[0][1]);
  for (let i = 1; i < points.length; i++) ctx.lineTo(points[i][0], points[i][1]);
  ctx.closePath();
  ctx.fillStyle = fill;
  ctx.fill();
}

function line(ctx, x1, y1, x2, y2, stroke, width) {
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.lineTo(x2, y2);
  ctx.strokeStyle = stroke;
  ctx.lineWidth = width;
  ctx.lineCap = 'round';
  ctx.stroke();
}

function star(ctx, cx, cy, r, fill) {
  ctx.beginPath();
  for (let i = 0; i < 10; i++) {
    const rad = i % 2 === 0 ? r : r * 0.45;
    const ang = -Math.PI / 2 + (i * Math.PI) / 5;
    const x = cx + Math.cos(ang) * rad;
    const y = cy + Math.sin(ang) * rad;
    if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
  }
  ctx.closePath();
  ctx.fillStyle = fill;
  ctx.fill();
}

function drawSky(ctx, pal, variants, t) {
  const grad = ctx.createLinearGradient(0, 0, 0, 300);
  grad.addColorStop(0, pal.skyTop);
  grad.addColorStop(1, pal.skyBottom);
  rect(ctx, 0, 0, SCENE_W, 330, grad);

  if (pal.stars) {
    for (const s of STARS) {
      const a = 0.35 + 0.65 * Math.abs(Math.sin(t * 1.4 + s.ph));
      ctx.globalAlpha = a;
      circle(ctx, s.x, s.y, s.r, '#ffffff');
    }
    ctx.globalAlpha = 1;
    if (!variants.has('shooting')) {
      const grad2 = ctx.createLinearGradient(372, 52, 436, 92);
      grad2.addColorStop(0, 'rgba(255,255,255,0)');
      grad2.addColorStop(1, 'rgba(255,255,255,0.95)');
      line(ctx, 372, 52, 436, 92, grad2, 3);
      circle(ctx, 436, 92, 3.4, '#ffffff');
    }
  }

  // Sun (day levels) or moon (dusk). The variant swaps the face / the phase.
  if (pal.moon) {
    circle(ctx, 72, 62, 30, 'rgba(247,243,217,0.22)');
    circle(ctx, 72, 62, 25, '#f7f3d9');
    circle(ctx, 63, 54, 5, '#e6dfc2');
    circle(ctx, 80, 72, 4, '#e6dfc2');
    if (variants.has('moon')) circle(ctx, 88, 50, 21, pal.skyTop);
  } else {
    circle(ctx, 72, 62, 40, 'rgba(255,217,59,0.30)');
    circle(ctx, 72, 62, 28, pal.sun);
    if (!variants.has('sun')) {
      circle(ctx, 62, 57, 3.2, '#8a5a00');
      circle(ctx, 82, 57, 3.2, '#8a5a00');
      ctx.beginPath();
      ctx.arc(72, 64, 11, 0.15 * Math.PI, 0.85 * Math.PI);
      ctx.strokeStyle = '#8a5a00';
      ctx.lineWidth = 3;
      ctx.lineCap = 'round';
      ctx.stroke();
      circle(ctx, 55, 68, 4.5, 'rgba(255,140,105,0.75)');
      circle(ctx, 89, 68, 4.5, 'rgba(255,140,105,0.75)');
    }
  }

  // Clouds drift slowly; both panels share t so they stay aligned.
  const drift = Math.sin(t * 0.11) * 9;
  drawCloud(ctx, 190 + drift, 56, 1, pal.cloud);
  drawCloud(ctx, 330 - drift, 44, 1.12, pal.cloud);
  if (variants.has('cloud')) drawCloud(ctx, 330 - drift, 20, 0.72, pal.cloud);
  drawCloud(ctx, 458 + drift * 0.7, 74, 0.85, pal.cloud);

  // Gulls: two arcs that flap.
  const gulls = [[248, 96], [298, 76], [152, 116]];
  for (let i = 0; i < gulls.length; i++) {
    const [gx, gy] = gulls[i];
    const flap = Math.sin(t * 5 + i * 1.7) * 5;
    ctx.beginPath();
    ctx.moveTo(gx - 13, gy + flap);
    ctx.quadraticCurveTo(gx - 4, gy - 6, gx, gy);
    ctx.quadraticCurveTo(gx + 4, gy - 6, gx + 13, gy + flap);
    ctx.strokeStyle = pal.gull;
    ctx.lineWidth = 2.6;
    ctx.lineCap = 'round';
    ctx.stroke();
  }

  // Distant hills behind the town.
  ctx.beginPath();
  ctx.moveTo(0, 262);
  ctx.quadraticCurveTo(90, 214, 190, 238);
  ctx.quadraticCurveTo(300, 262, 400, 226);
  ctx.quadraticCurveTo(490, 196, 560, 238);
  ctx.lineTo(560, 330);
  ctx.lineTo(0, 330);
  ctx.closePath();
  ctx.fillStyle = pal.hills;
  ctx.fill();
}

function drawCloud(ctx, x, y, s, fill) {
  ellipse(ctx, x, y, 34 * s, 15 * s, fill);
  circle(ctx, x - 20 * s, y + 3 * s, 14 * s, fill);
  circle(ctx, x + 4 * s, y - 9 * s, 18 * s, fill);
  circle(ctx, x + 24 * s, y + 3 * s, 13 * s, fill);
}

function drawHouse(ctx, pal, x, y, w, h, wall, roof, litWindows, variantLit) {
  rect(ctx, x, y, w, h, wall);
  poly(ctx, [[x - 7, y + 2], [x + w / 2, y - 36], [x + w + 7, y + 2]], roof);
  rect(ctx, x + w / 2 - 4, y - 44, 9, 16, '#9c6644'); // chimney
  const win = (wx, wy, lit) => {
    rrect(ctx, wx, wy, 17, 17, 3, lit ? '#ffd166' : pal.glass);
    line(ctx, wx + 8.5, wy + 1, wx + 8.5, wy + 16, 'rgba(20,60,80,0.45)', 2);
    line(ctx, wx + 1, wy + 8.5, wx + 16, wy + 8.5, 'rgba(20,60,80,0.45)', 2);
  };
  win(x + 12, y + 18, litWindows);
  win(x + w - 29, y + 18, litWindows || variantLit);
  win(x + 12, y + 52, litWindows);
  rrect(ctx, x + w - 32, y + h - 42, 22, 42, 4, pal.door);
  circle(ctx, x + w - 15, y + h - 21, 2.4, '#ffd166');
}

function drawStall(ctx, pal, x, awningA, awningB, goods) {
  // posts + counter
  rect(ctx, x + 6, 240, 6, 56, '#8a5a3b');
  rect(ctx, x + 92, 240, 6, 56, '#8a5a3b');
  rect(ctx, x, 264, 104, 10, '#a9714b');
  rect(ctx, x + 4, 274, 96, 22, '#8a5a3b');
  // goods: little heaps of fruit / jars on the counter
  for (let i = 0; i < goods.length; i++) {
    const gx = x + 16 + i * 24;
    circle(ctx, gx, 258, 8, goods[i]);
    circle(ctx, gx + 9, 261, 7, goods[i]);
    circle(ctx, gx + 4, 251, 7, goods[i]);
  }
  // striped awning with a scalloped hem
  const top = 226, hem = 246, left = x - 6, width = 116, stripes = 8;
  for (let i = 0; i < stripes; i++) {
    const sx = left + (width / stripes) * i;
    rect(ctx, sx, top, width / stripes + 1, hem - top, i % 2 === 0 ? awningA : awningB);
    ctx.beginPath();
    ctx.arc(sx + width / stripes / 2, hem, width / stripes / 2, 0, Math.PI);
    ctx.fillStyle = i % 2 === 0 ? awningA : awningB;
    ctx.fill();
  }
  line(ctx, left, top, left + width, top, 'rgba(0,0,0,0.15)', 3);
}

function drawLighthouse(ctx, pal, variants) {
  // Light beam first, so the tower paints over its root.
  if (pal.beam && !variants.has('beam')) {
    const grad = ctx.createLinearGradient(486, 124, 318, 134);
    grad.addColorStop(0, 'rgba(255,224,130,0.55)');
    grad.addColorStop(1, 'rgba(255,224,130,0)');
    poly(ctx, [[486, 116], [318, 88], [318, 180], [486, 134]], grad);
  }
  // rocks
  ellipse(ctx, 498, 302, 54, 19, pal.rock);
  ellipse(ctx, 466, 308, 30, 13, pal.rock);
  ellipse(ctx, 532, 308, 28, 12, pal.rock);
  // tower with bands; the variant drops one band
  const bands = variants.has('stripes') ? 3 : 4;
  const topY = 150, baseY = 298, topHalf = 14, baseHalf = 23, cx = 498;
  for (let i = 0; i < bands; i++) {
    const y0 = topY + ((baseY - topY) / bands) * i;
    const y1 = topY + ((baseY - topY) / bands) * (i + 1);
    const h0 = topHalf + (baseHalf - topHalf) * (i / bands);
    const h1 = topHalf + (baseHalf - topHalf) * ((i + 1) / bands);
    poly(ctx, [[cx - h0, y0], [cx + h0, y0], [cx + h1, y1], [cx - h1, y1]],
      i % 2 === 0 ? pal.lighthouseBand : '#ffffff');
  }
  rrect(ctx, cx - 7, 262, 14, 36, 6, pal.door);
  circle(ctx, cx, 196, 6, pal.glass);
  // gallery + lamp room + cap
  rect(ctx, cx - 21, 140, 42, 9, '#37505e');
  const lampLit = !variants.has('lamp');
  if (lampLit && pal.beam) circle(ctx, cx, 125, 24, 'rgba(255,224,130,0.35)');
  rrect(ctx, cx - 12, 112, 24, 28, 3, lampLit ? '#ffe082' : '#5b7183');
  line(ctx, cx, 112, cx, 140, 'rgba(20,60,80,0.5)', 2.5);
  poly(ctx, [[cx - 17, 113], [cx, 90], [cx + 17, 113]], pal.lighthouseBand);
  circle(ctx, cx, 88, 4, '#37505e');
}

function drawCrane(ctx, pal, variants) {
  rect(ctx, 430, 150, 11, 146, pal.crane);
  line(ctx, 435, 150, 350, 180, pal.crane, 9);
  line(ctx, 435, 150, 470, 196, pal.crane, 5);
  line(ctx, 435, 196, 392, 168, pal.crane, 4);
  rect(ctx, 424, 288, 24, 8, pal.crane);
  // cable + hook; the crate hangs low, in front of the second stall's counter,
  // clear of the awning so the two click targets never overlap
  line(ctx, 366, 173, 366, 252, '#37505e', 2.5);
  if (!variants.has('hookcrate')) {
    rrect(ctx, 349, 252, 34, 28, 3, '#c98d54');
    line(ctx, 349, 252, 383, 280, '#a9714b', 3);
    line(ctx, 383, 252, 349, 280, '#a9714b', 3);
    line(ctx, 366, 252, 366, 242, '#37505e', 3);
  } else {
    ctx.beginPath();
    ctx.arc(366, 258, 7, Math.PI * 0.9, Math.PI * 2.1);
    ctx.strokeStyle = '#37505e';
    ctx.lineWidth = 3.5;
    ctx.stroke();
  }
  circle(ctx, 435, 150, 7, '#37505e');
}

function drawTown(ctx, pal, variants) {
  drawHouse(ctx, pal, 26, 202, 86, 94, pal.houseA, pal.roofA, pal.windowsLit, false);
  drawHouse(ctx, pal, 122, 186, 78, 110, pal.houseB, pal.roofB, pal.windowsLit, variants.has('window'));

  // Bunting strung across the house fronts; one flag changes colour in the variant.
  const p0 = [18, 196], p1 = [206, 204], sag = 26;
  ctx.beginPath();
  ctx.moveTo(p0[0], p0[1]);
  ctx.quadraticCurveTo((p0[0] + p1[0]) / 2, Math.max(p0[1], p1[1]) + sag, p1[0], p1[1]);
  ctx.strokeStyle = 'rgba(55,80,94,0.8)';
  ctx.lineWidth = 2;
  ctx.stroke();
  const flagColors = ['#ff6b6b', '#ffd166', '#2ee6a8', '#4fb3ff', '#ff9f68'];
  for (let i = 0; i < 9; i++) {
    const u = (i + 0.5) / 9;
    const x = (1 - u) * (1 - u) * p0[0] + 2 * (1 - u) * u * ((p0[0] + p1[0]) / 2) + u * u * p1[0];
    const y = (1 - u) * (1 - u) * p0[1] + 2 * (1 - u) * u * (Math.max(p0[1], p1[1]) + sag) + u * u * p1[1];
    let color = flagColors[i % flagColors.length];
    if (i === 4 && variants.has('bunting')) color = '#b388ff';
    poly(ctx, [[x - 8, y], [x + 8, y], [x, y + 17]], color);
  }

  drawStall(ctx, pal, 214, variants.has('awning') ? '#14b8a6' : '#ff6b6b', '#ffffff',
    ['#ff9f1c', '#e63946', '#80b918', '#ffb703']);
  drawStall(ctx, pal, 326, variants.has('awning2') ? '#ff6b6b' : '#14b8a6', '#ffffff',
    ['#4fb3ff', '#ffd166', '#ff70a6', '#2ee6a8']);

  drawCrane(ctx, pal, variants);
  drawLighthouse(ctx, pal, variants);

  // Dock lamp post between the two market stalls, clear of both awnings.
  rect(ctx, 315, 224, 6, 72, '#37505e');
  const dockLit = pal.beam && !variants.has('docklamp');
  if (dockLit) circle(ctx, 318, 214, 22, 'rgba(255,224,130,0.4)');
  circle(ctx, 318, 214, 10, dockLit || !pal.beam ? '#ffe082' : '#5b7183');
  poly(ctx, [[305, 208], [318, 196], [331, 208]], '#37505e');

  // Signpost by the crane; the variant flips the arrow.
  rect(ctx, 446, 240, 6, 56, '#8a5a3b');
  const flip = variants.has('sign');
  const bx = flip ? 408 : 414;
  ctx.save();
  ctx.translate(449, 248);
  ctx.scale(flip ? -1 : 1, 1);
  poly(ctx, [[-4, -9], [26, -9], [38, 0], [26, 9], [-4, 9]], '#ffb703');
  ctx.restore();
  ctx.fillStyle = '#7a4a00';
  ctx.font = 'bold 11px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('港', flip ? bx + 18 : 449 + 13, 252);
}

function drawDock(ctx, pal, variants) {
  // deck planks
  rect(ctx, 0, 296, SCENE_W, 34, pal.dock);
  for (let x = 0; x < SCENE_W; x += 28) line(ctx, x, 297, x, 329, 'rgba(0,0,0,0.18)', 2);
  line(ctx, 0, 296, SCENE_W, 296, 'rgba(255,255,255,0.35)', 2);
  rect(ctx, 0, 326, SCENE_W, 5, 'rgba(0,0,0,0.25)');
  // posts into the water
  for (const px of [40, 170, 300, 430, 530]) rect(ctx, px, 330, 10, 26, '#7a4a2b');

  // Crate stack at the left end; the variant removes the top crate.
  const crate = (x, y) => {
    rrect(ctx, x, y, 32, 28, 3, '#c98d54');
    line(ctx, x + 2, y + 2, x + 30, y + 26, '#a9714b', 3);
    line(ctx, x + 30, y + 2, x + 2, y + 26, '#a9714b', 3);
  };
  crate(4, 268);
  if (!variants.has('crate')) crate(4, 240);
  crate(40, 268);

  // Barrels near the lighthouse; the variant removes one.
  const barrel = (x) => {
    rrect(ctx, x, 266, 24, 30, 7, '#9c6644');
    line(ctx, x + 1, 274, x + 23, 274, '#6f4518', 3);
    line(ctx, x + 1, 288, x + 23, 288, '#6f4518', 3);
  };
  barrel(452);
  if (!variants.has('barrel')) barrel(480);

  // Coiled rope + bucket for texture.
  ctx.beginPath();
  ctx.arc(150, 288, 11, 0, Math.PI * 2);
  ctx.strokeStyle = '#d9b382';
  ctx.lineWidth = 5;
  ctx.stroke();
  poly(ctx, [[286, 278], [306, 278], [302, 296], [290, 296]], '#4fb3ff');
}

function drawWater(ctx, pal, variants, t) {
  const grad = ctx.createLinearGradient(0, 330, 0, SCENE_H);
  grad.addColorStop(0, pal.waterTop);
  grad.addColorStop(1, pal.waterBottom);
  rect(ctx, 0, 330, SCENE_W, SCENE_H - 330, grad);
  for (const s of SPARKLES) {
    const a = 0.12 + 0.3 * Math.abs(Math.sin(t * 1.8 + s.ph));
    ctx.globalAlpha = a;
    line(ctx, s.x, s.y, s.x + s.w, s.y, '#ffffff', 2.4);
  }
  ctx.globalAlpha = 1;

  // Jumping fish (absent in the variant).
  if (!variants.has('fish')) {
    const hop = Math.abs(Math.sin(t * 1.6)) * 14;
    ctx.save();
    ctx.translate(262, 380 - hop);
    ctx.rotate(-0.5 + Math.sin(t * 1.6) * 0.35);
    ellipse(ctx, 0, 0, 17, 8, '#ffb703');
    poly(ctx, [[-15, 0], [-26, -9], [-26, 9]], '#fb8500');
    circle(ctx, 9, -2, 2.4, '#173f35');
    ctx.restore();
    ctx.beginPath();
    ctx.ellipse(262, 396, 20 + hop, 4.5, 0, 0, Math.PI * 2);
    ctx.strokeStyle = 'rgba(255,255,255,0.55)';
    ctx.lineWidth = 2;
    ctx.stroke();
  }
}

function drawBoats(ctx, pal, variants, t) {
  // Sailboat, left of centre, bobbing gently.
  const bob1 = Math.sin(t * 1.3) * 3;
  ctx.save();
  ctx.translate(128, 366 + bob1);
  ctx.rotate(Math.sin(t * 1.3 + 0.6) * 0.02);
  line(ctx, 0, -98, 0, -12, '#8a5a3b', 5); // mast
  poly(ctx, [[4, -92], [4, -18], [42, -18]], '#ffffff'); // main sail
  if (variants.has('sailstripe')) {
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(4, -92); ctx.lineTo(4, -18); ctx.lineTo(42, -18); ctx.closePath();
    ctx.clip();
    rect(ctx, 0, -58, 46, 13, '#ff6b6b');
    ctx.restore();
  }
  // At dusk the sail carries a star emblem; the variant adds it to one picture only.
  if (variants.has('sailstar')) star(ctx, 17, -48, 11, '#ffb703');
  poly(ctx, [[-4, -84], [-4, -18], [-36, -18]], '#ffe8d6'); // jib
  poly(ctx, [[0, -98], [20, -92], [0, -86]], '#ff6b6b'); // pennant
  poly(ctx, [[-46, -14], [46, -14], [34, 12], [-32, 12]], '#e63946'); // hull
  rect(ctx, -46, -14, 92, 6, '#ffffff');
  circle(ctx, -18, 0, 5, '#ffffff');
  circle(ctx, 2, 0, 5, '#ffffff');
  circle(ctx, 22, 0, 5, '#ffffff');
  ctx.restore();
  ellipse(ctx, 128, 384 + bob1 * 0.4, 52, 5, 'rgba(255,255,255,0.35)');

  // Fishing boat, right of centre, bobbing out of phase.
  const bob2 = Math.sin(t * 1.1 + 2.2) * 3;
  ctx.save();
  ctx.translate(400, 372 + bob2);
  ctx.rotate(Math.sin(t * 1.1 + 2.8) * 0.018);
  poly(ctx, [[-54, -16], [54, -16], [42, 12], [-40, 12]], '#14b8a6'); // hull
  rect(ctx, -54, -16, 108, 6, '#0f766e');
  rrect(ctx, -12, -50, 42, 34, 4, '#ffffff'); // cabin
  rrect(ctx, -4, -44, 12, 12, 2, pal.beam ? '#ffd166' : pal.glass);
  rrect(ctx, 14, -44, 12, 12, 2, pal.beam ? '#ffd166' : pal.glass);
  rect(ctx, -18, -56, 54, 7, '#e63946'); // cabin roof
  line(ctx, -34, -72, -34, -16, '#8a5a3b', 5); // mast
  poly(ctx, [[-34, -72], [-8, -66], [-34, -60]], variants.has('flag') ? '#4fb3ff' : '#ffd166');
  circle(ctx, -34, -2, 5, '#ffffff');
  circle(ctx, 38, -2, 5, '#ffffff');
  ctx.restore();
  ellipse(ctx, 400, 390 + bob2 * 0.4, 60, 5, 'rgba(255,255,255,0.35)');
}

export function drawScene(ctx, pal, variants, t) {
  drawSky(ctx, pal, variants, t);
  drawTown(ctx, pal, variants);
  drawDock(ctx, pal, variants);
  drawWater(ctx, pal, variants, t);
  drawBoats(ctx, pal, variants, t);
}
