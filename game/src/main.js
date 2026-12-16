// Double Take Harbor · 双生港湾 — game state, input, scoring and rendering.
//
// Two canvases show the same harbor; the right one is painted with the level's
// variant set (the differences). Clicking either picture marks a difference:
// found ones get a teal ring and check badge on both pictures, the counter of
// how many remain ticks down, and clearing a level banks a time bonus and stars.

import { drawScene, ANCHORS, SCENE_W, SCENE_H } from './scene.js';
import { LEVELS } from './levels.js';
import { sfx } from './sound.js';

const $ = (id) => document.getElementById(id);
const cvLeft = $('cv-left');
const cvRight = $('cv-right');
const ctxLeft = cvLeft.getContext('2d');
const ctxRight = cvRight.getContext('2d');
// Offscreen copies of each panel, so the magnifier lens can blit a zoomed region.
const offLeft = document.createElement('canvas');
const offRight = document.createElement('canvas');
offLeft.width = offRight.width = SCENE_W;
offLeft.height = offRight.height = SCENE_H;

const FIND_POINTS = 100;
const COMBO_STEP = 20;
const MISS_PENALTY = 25;
const HINT_COST = 40;

const game = {
  phase: 'title', // title | playing | paused | clear | victory
  levelIndex: 0,
  found: new Set(),
  foundAt: new Map(),
  mistakes: 0,
  combo: 0,
  hintsLeft: LEVELS[0].hints,
  score: 0,
  levelStartScore: 0,
  levelScore: 0,
  elapsed: 0, // seconds spent on this level, paused time excluded
  lastTick: performance.now(),
  hintId: null,
  hintStart: 0,
  misses: [], // {x, y, panel, at}
  crosshair: { x: SCENE_W / 2, y: SCENE_H / 2, shown: false },
  zoom: false,
  mouse: null, // {x, y, panel} in scene coords
  starsTotal: 0,
  startedAt: 0,
};

const level = () => LEVELS[game.levelIndex];
const remaining = () => level().differences.filter((id) => !game.found.has(id));

function fmtTime(seconds) {
  const s = Math.floor(seconds);
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
}

function showOverlay(id) {
  for (const oid of ['ov-title', 'ov-clear', 'ov-victory', 'ov-pause']) {
    $(oid).classList.toggle('show', oid === id);
  }
}

function refreshHud() {
  $('hud-level').textContent = `${game.levelIndex + 1} / ${LEVELS.length}`;
  $('hud-left').textContent = String(remaining().length);
  $('hud-score').textContent = String(game.score);
  const timeEl = $('hud-time');
  timeEl.textContent = fmtTime(game.elapsed);
  timeEl.classList.toggle('warn', game.elapsed > level().parSeconds);
  $('hud-miss').textContent = String(game.mistakes);
  $('hint-count').textContent = String(game.hintsLeft);
  $('btn-hint').disabled = game.phase !== 'playing' || game.hintsLeft <= 0;
  $('combo').textContent = game.combo >= 2 ? `连击 ×${game.combo} Combo!` : '';
  const dots = $('dots');
  dots.innerHTML = '';
  for (const id of level().differences) {
    const d = document.createElement('div');
    d.className = 'dot' + (game.found.has(id) ? ' on' : '');
    dots.appendChild(d);
  }
}

function startLevel(index) {
  game.levelIndex = index;
  game.found = new Set();
  game.foundAt = new Map();
  game.mistakes = 0;
  game.combo = 0;
  game.hintsLeft = level().hints;
  game.elapsed = 0;
  game.levelScore = 0;
  game.levelStartScore = game.score;
  game.hintId = null;
  game.misses = [];
  game.crosshair.shown = false;
  game.phase = 'playing';
  showOverlay(null);
  refreshHud();
}

function startGame() {
  game.score = 0;
  game.starsTotal = 0;
  game.startedAt = performance.now();
  startLevel(0);
}

function starsForLevel() {
  if (game.mistakes <= 1 && game.elapsed <= level().parSeconds) return 3;
  if (game.mistakes <= 4) return 2;
  return 1;
}

function starRow(n) {
  return '★'.repeat(n) + '<span class="off">' + '★'.repeat(3 - n) + '</span>';
}

function clearLevel() {
  const timeBonus = Math.max(0, Math.round(level().parSeconds - game.elapsed)) * 5;
  game.score += timeBonus;
  game.levelScore += timeBonus;
  const stars = starsForLevel();
  game.starsTotal += stars;
  const last = game.levelIndex === LEVELS.length - 1;
  if (last) {
    game.phase = 'victory';
    const avg = game.starsTotal / LEVELS.length;
    $('victory-stars').innerHTML = starRow(Math.round(avg));
    $('victory-line').textContent = `总分 ${game.score} · Total score`;
    $('victory-detail').textContent =
      `三关全部找齐，用时 ${fmtTime((performance.now() - game.startedAt) / 1000)}。` +
      ` All ${LEVELS.reduce((n, l) => n + l.differences.length, 0)} differences found — sharp eyes, harbor master!`;
    showOverlay('ov-victory');
    sfx.victory();
  } else {
    game.phase = 'clear';
    $('clear-title').textContent = `${level().nameCn} 过关啦！`;
    $('clear-stars').innerHTML = starRow(stars);
    $('clear-line').textContent = `本关得分 ${game.levelScore} · Level score`;
    $('clear-detail').textContent =
      `用时 ${fmtTime(game.elapsed)}，失误 ${game.mistakes} 次，时间奖励 +${timeBonus}。` +
      ` Next: ${LEVELS[game.levelIndex + 1].nameCn} ${LEVELS[game.levelIndex + 1].nameEn}, ` +
      `${LEVELS[game.levelIndex + 1].differences.length} 处不同。`;
    showOverlay('ov-clear');
    sfx.clear();
  }
  refreshHud();
}

function markAt(x, y, panel) {
  if (game.phase !== 'playing') return;
  let best = null;
  let bestDist = Infinity;
  for (const id of remaining()) {
    const a = ANCHORS[id];
    const d = Math.hypot(x - a.x, y - a.y);
    if (d <= a.r && d < bestDist) { best = id; bestDist = d; }
  }
  if (best) {
    game.found.add(best);
    game.foundAt.set(best, performance.now());
    game.combo += 1;
    const points = FIND_POINTS + COMBO_STEP * Math.min(game.combo - 1, 5);
    game.score += points;
    game.levelScore += points;
    if (game.hintId === best) game.hintId = null;
    sfx.find(game.combo);
    refreshHud();
    if (remaining().length === 0) clearLevel();
  } else {
    game.mistakes += 1;
    game.combo = 0;
    const penalty = Math.min(MISS_PENALTY, game.score);
    game.score -= penalty;
    game.levelScore -= penalty;
    game.misses.push({ x, y, panel, at: performance.now() });
    sfx.miss();
    refreshHud();
  }
}

function useHint() {
  if (game.phase !== 'playing' || game.hintsLeft <= 0) return;
  const left = remaining();
  if (left.length === 0) return;
  game.hintsLeft -= 1;
  const penalty = Math.min(HINT_COST, game.score);
  game.score -= penalty;
  game.levelScore -= penalty;
  game.hintId = left[Math.floor(Math.random() * left.length)];
  game.hintStart = performance.now();
  sfx.hint();
  refreshHud();
}

function togglePause() {
  if (game.phase === 'playing') {
    game.phase = 'paused';
    showOverlay('ov-pause');
  } else if (game.phase === 'paused') {
    game.phase = 'playing';
    showOverlay(null);
  }
  refreshHud();
}

function restartLevel() {
  if (game.phase === 'title' || game.phase === 'victory') return;
  game.score = game.levelStartScore;
  startLevel(game.levelIndex);
  sfx.click();
}

// ---------- rendering ----------

function drawMarker(ctx, a, at, now) {
  const age = (now - at) / 1000;
  const pop = age < 0.35 ? 1 + Math.sin((age / 0.35) * Math.PI) * 0.35 : 1;
  const r = Math.max(20, a.r * 0.82) * pop;
  ctx.beginPath();
  ctx.arc(a.x, a.y, r, 0, Math.PI * 2);
  ctx.strokeStyle = '#0bbf8a';
  ctx.lineWidth = 4.5;
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(a.x, a.y, r, 0, Math.PI * 2);
  ctx.strokeStyle = 'rgba(255,255,255,0.85)';
  ctx.lineWidth = 1.6;
  ctx.stroke();
  // check badge at the ring's top-right
  const bx = a.x + r * 0.72;
  const by = a.y - r * 0.72;
  ctx.beginPath();
  ctx.arc(bx, by, 10, 0, Math.PI * 2);
  ctx.fillStyle = '#0bbf8a';
  ctx.fill();
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(bx - 4.5, by + 0.5);
  ctx.lineTo(bx - 1.2, by + 4);
  ctx.lineTo(bx + 5, by - 4);
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 2.6;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.stroke();
}

function drawPanel(ctx, off, panel, now) {
  ctx.drawImage(off, 0, 0);
  for (const id of game.found) {
    drawMarker(ctx, ANCHORS[id], game.foundAt.get(id) ?? 0, now);
  }
  if (game.hintId && game.phase === 'playing') {
    const a = ANCHORS[game.hintId];
    const age = (now - game.hintStart) / 1000;
    if (age < 1.8) {
      const pulse = 0.5 + 0.5 * Math.sin(age * Math.PI * 3);
      ctx.beginPath();
      ctx.arc(a.x, a.y, a.r * (0.9 + pulse * 0.45), 0, Math.PI * 2);
      ctx.strokeStyle = `rgba(255,183,3,${0.95 - age / 2.2})`;
      ctx.lineWidth = 5;
      ctx.stroke();
    } else {
      game.hintId = null;
    }
  }
  game.misses = game.misses.filter((m) => now - m.at < 550);
  for (const m of game.misses) {
    if (m.panel !== panel) continue;
    const fade = 1 - (now - m.at) / 550;
    ctx.strokeStyle = `rgba(230,57,70,${fade})`;
    ctx.lineWidth = 5;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(m.x - 11, m.y - 11); ctx.lineTo(m.x + 11, m.y + 11);
    ctx.moveTo(m.x + 11, m.y - 11); ctx.lineTo(m.x - 11, m.y + 11);
    ctx.stroke();
  }
  if (game.crosshair.shown && game.phase === 'playing') {
    const { x, y } = game.crosshair;
    ctx.beginPath();
    ctx.arc(x, y, 17, 0, Math.PI * 2);
    ctx.setLineDash([6, 5]);
    ctx.strokeStyle = 'rgba(255,255,255,0.95)';
    ctx.lineWidth = 2.5;
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.beginPath();
    ctx.arc(x, y, 2.6, 0, Math.PI * 2);
    ctx.fillStyle = '#ffffff';
    ctx.fill();
  }
  // Magnifier lens over the hovered panel.
  if (game.zoom && game.mouse && game.mouse.panel === panel && game.phase === 'playing') {
    const { x, y } = game.mouse;
    const lensR = 72;
    const zoom = 2.1;
    ctx.save();
    ctx.beginPath();
    ctx.arc(x, y, lensR, 0, Math.PI * 2);
    ctx.clip();
    ctx.drawImage(off,
      x - lensR / zoom, y - lensR / zoom, (lensR * 2) / zoom, (lensR * 2) / zoom,
      x - lensR, y - lensR, lensR * 2, lensR * 2);
    ctx.restore();
    ctx.beginPath();
    ctx.arc(x, y, lensR, 0, Math.PI * 2);
    ctx.strokeStyle = '#ffd166';
    ctx.lineWidth = 5;
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(x, y, lensR + 3, 0, Math.PI * 2);
    ctx.strokeStyle = 'rgba(13,61,85,0.8)';
    ctx.lineWidth = 2;
    ctx.stroke();
  }
}

function frame(now) {
  const dt = Math.min(0.1, (now - game.lastTick) / 1000);
  game.lastTick = now;
  if (game.phase === 'playing') {
    game.elapsed += dt;
    if (Math.floor(game.elapsed * 4) !== Math.floor((game.elapsed - dt) * 4)) refreshHud();
  }
  const t = now / 1000;
  const pal = level().palette;
  drawScene(offLeft.getContext('2d'), pal, new Set(), t);
  drawScene(offRight.getContext('2d'), pal, new Set(level().differences), t);
  drawPanel(ctxLeft, offLeft, 'left', now);
  drawPanel(ctxRight, offRight, 'right', now);
  requestAnimationFrame(frame);
}

// ---------- input ----------

function sceneCoords(canvas, event) {
  const rect = canvas.getBoundingClientRect();
  return {
    x: ((event.clientX - rect.left) / rect.width) * SCENE_W,
    y: ((event.clientY - rect.top) / rect.height) * SCENE_H,
  };
}

for (const [canvas, panel] of [[cvLeft, 'left'], [cvRight, 'right']]) {
  canvas.addEventListener('pointerdown', (event) => {
    const { x, y } = sceneCoords(canvas, event);
    markAt(x, y, panel);
  });
  canvas.addEventListener('pointermove', (event) => {
    const { x, y } = sceneCoords(canvas, event);
    game.mouse = { x, y, panel };
  });
  canvas.addEventListener('pointerleave', () => { game.mouse = null; });
}

window.addEventListener('keydown', (event) => {
  const key = event.key;
  if (key === 'Enter') {
    if (game.phase === 'title') { sfx.click(); startGame(); }
    else if (game.phase === 'clear') { sfx.click(); startLevel(game.levelIndex + 1); }
    else if (game.phase === 'victory') { sfx.click(); startGame(); }
    else if (game.phase === 'paused') togglePause();
    return;
  }
  if (key === 'h' || key === 'H') { useHint(); return; }
  if (key === 'p' || key === 'P' || key === 'Escape') { togglePause(); return; }
  if (key === 'r' || key === 'R') { restartLevel(); return; }
  if (key === 'm' || key === 'M') { game.zoom = !game.zoom; sfx.click(); return; }
  const step = event.shiftKey ? 3 : 14;
  const ch = game.crosshair;
  if (key === 'ArrowLeft') { ch.x = Math.max(0, ch.x - step); ch.shown = true; event.preventDefault(); }
  else if (key === 'ArrowRight') { ch.x = Math.min(SCENE_W, ch.x + step); ch.shown = true; event.preventDefault(); }
  else if (key === 'ArrowUp') { ch.y = Math.max(0, ch.y - step); ch.shown = true; event.preventDefault(); }
  else if (key === 'ArrowDown') { ch.y = Math.min(SCENE_H, ch.y + step); ch.shown = true; event.preventDefault(); }
  else if (key === ' ' && game.phase === 'playing') {
    ch.shown = true;
    markAt(ch.x, ch.y, 'left');
    event.preventDefault();
  }
});

$('btn-start').addEventListener('click', () => { sfx.click(); startGame(); });
$('btn-next').addEventListener('click', () => { sfx.click(); startLevel(game.levelIndex + 1); });
$('btn-again').addEventListener('click', () => { sfx.click(); startGame(); });
$('btn-resume').addEventListener('click', togglePause);
$('btn-hint').addEventListener('click', useHint);
$('btn-pause').addEventListener('click', togglePause);
$('btn-restart').addEventListener('click', restartLevel);
$('btn-zoom').addEventListener('click', () => { game.zoom = !game.zoom; sfx.click(); });

// Read-only state hook: lets automated playtests click real differences and
// assert transitions without reaching into closures.
window.DoubleTakeHarbor = {
  state() {
    return {
      phase: game.phase,
      level: game.levelIndex,
      levelName: level().nameEn,
      left: remaining().length,
      found: [...game.found],
      score: game.score,
      mistakes: game.mistakes,
      combo: game.combo,
      hintsLeft: game.hintsLeft,
      elapsed: Math.round(game.elapsed * 10) / 10,
      zoom: game.zoom,
      differences: level().differences.map((id) => ({
        id, ...ANCHORS[id], found: game.found.has(id),
      })),
    };
  },
};

refreshHud();
requestAnimationFrame(frame);
