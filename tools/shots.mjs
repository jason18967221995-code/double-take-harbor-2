// Double Take Harbor · 双生港湾 — headless-Chrome playtest + screenshot driver.
//
// Serves game/ locally, drives the real page over CDP with real mouse and key
// events, asserts the state transitions through the game's read-only hook, and
// captures the four 1280x720 screenshots into screenshots/. Exits non-zero if
// any check fails. Usage: node tools/shots.mjs

import { spawn } from 'node:child_process';
import { createServer } from 'node:http';
import { readFile, writeFile, readdir } from 'node:fs/promises';
import { extname, join, normalize } from 'node:path';
import { fileURLToPath } from 'node:url';
import { homedir } from 'node:os';

const here = fileURLToPath(new URL('.', import.meta.url));
const root = join(here, '..');
const gameDir = join(root, 'game');
const shotsDir = join(root, 'screenshots');

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

let passed = 0;
let failed = 0;
function check(name, ok, extra = '') {
  if (ok) { passed++; console.log(`  PASS ${name}`); }
  else { failed++; console.log(`  FAIL ${name} ${extra}`); }
}

// ---------- static server ----------
const types = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json' };
const server = createServer(async (req, res) => {
  try {
    const url = new URL(req.url ?? '/', 'http://localhost');
    let path = decodeURIComponent(url.pathname);
    if (path === '/') path = '/index.html';
    const file = normalize(join(gameDir, path));
    if (!file.startsWith(gameDir)) throw new Error('outside');
    const body = await readFile(file);
    res.writeHead(200, { 'content-type': types[extname(file)] ?? 'application/octet-stream' });
    res.end(body);
  } catch {
    res.writeHead(404); res.end('not found');
  }
});
await new Promise((r) => server.listen(0, '127.0.0.1', r));
const pageUrl = `http://127.0.0.1:${server.address().port}/`;

// ---------- chrome ----------
async function chromeBinary() {
  const base = join(homedir(), '.cache/hyperframes/chrome/chrome-headless-shell');
  const versions = (await readdir(base)).sort();
  const latest = versions[versions.length - 1];
  return join(base, latest, 'chrome-headless-shell-linux64', 'chrome-headless-shell');
}

const chrome = spawn(await chromeBinary(), [
  '--remote-debugging-port=0',
  '--no-sandbox',
  '--disable-gpu',
  '--hide-scrollbars',
  '--mute-audio',
  '--force-device-scale-factor=1',
  '--window-size=1280,720',
  `--user-data-dir=/tmp/dth-chrome-${process.pid}`,
  'about:blank',
], { stdio: ['ignore', 'pipe', 'pipe'] });

const wsUrl = await new Promise((resolve, reject) => {
  let buf = '';
  chrome.stderr.on('data', (chunk) => {
    buf += chunk;
    const m = buf.match(/DevTools listening on (ws:\/\/\S+)/);
    if (m) resolve(m[1]);
  });
  chrome.on('exit', () => reject(new Error('chrome exited early: ' + buf)));
  setTimeout(() => reject(new Error('no DevTools line: ' + buf)), 15000);
});

// The browser-level socket only speaks Target; find the page target over HTTP.
const httpBase = wsUrl.replace(/^ws:/, 'http:').replace(/\/devtools\/.*$/, '');
let pageWs = null;
for (let i = 0; i < 40 && !pageWs; i++) {
  const targets = await (await fetch(`${httpBase}/json/list`)).json();
  const page = targets.find((t) => t.type === 'page');
  if (page) pageWs = page.webSocketDebuggerUrl;
  else await sleep(150);
}
if (!pageWs) throw new Error('no page target');

const ws = new WebSocket(pageWs);
await new Promise((resolve, reject) => {
  ws.addEventListener('open', resolve, { once: true });
  ws.addEventListener('error', reject, { once: true });
});

let nextId = 1;
const pending = new Map();
const consoleErrors = [];
ws.addEventListener('message', (event) => {
  const msg = JSON.parse(event.data);
  if (msg.id && pending.has(msg.id)) {
    const { resolve, reject } = pending.get(msg.id);
    pending.delete(msg.id);
    if (msg.error) reject(new Error(JSON.stringify(msg.error)));
    else resolve(msg.result);
  } else if (msg.method === 'Runtime.exceptionThrown') {
    consoleErrors.push(msg.params.exceptionDetails?.text ?? 'exception');
  } else if (msg.method === 'Runtime.consoleAPICalled' && msg.params.type === 'error') {
    consoleErrors.push('console.error');
  } else if (msg.method === 'Log.entryAdded' && msg.params.entry.level === 'error') {
    consoleErrors.push(msg.params.entry.text);
  }
});

function cdp(method, params = {}) {
  const id = nextId++;
  return new Promise((resolve, reject) => {
    pending.set(id, { resolve, reject });
    ws.send(JSON.stringify({ id, method, params }));
  });
}

async function evaluate(expression) {
  const result = await cdp('Runtime.evaluate', {
    expression, returnByValue: true, awaitPromise: true,
  });
  if (result.exceptionDetails) {
    throw new Error('evaluate failed: ' + JSON.stringify(result.exceptionDetails));
  }
  return result.result.value;
}

const state = () => evaluate('window.DoubleTakeHarbor.state()');

async function canvasRects() {
  return evaluate(`(() => {
    const r = (id) => { const b = document.getElementById(id).getBoundingClientRect();
      return { left: b.left, top: b.top, width: b.width, height: b.height }; };
    return { left: r('cv-left'), right: r('cv-right') };
  })()`);
}

async function clickPage(x, y) {
  await cdp('Input.dispatchMouseEvent', { type: 'mousePressed', x, y, button: 'left', clickCount: 1 });
  await cdp('Input.dispatchMouseEvent', { type: 'mouseReleased', x, y, button: 'left', clickCount: 1 });
  await sleep(160);
}

// Click a scene point (560x420 coords) on the given panel.
async function clickScene(panel, sx, sy) {
  const rects = await canvasRects();
  const r = rects[panel];
  await clickPage(r.left + (sx / 560) * r.width, r.top + (sy / 420) * r.height);
}

async function clickDiff(panel, diff) {
  await clickScene(panel, diff.x, diff.y);
}

async function clickElement(id) {
  const c = await evaluate(`(() => { const b = document.getElementById('${id}').getBoundingClientRect();
    return { x: b.left + b.width / 2, y: b.top + b.height / 2 }; })()`);
  await clickPage(c.x, c.y);
  await sleep(250);
}

async function key(k, code, vk) {
  await cdp('Input.dispatchKeyEvent', { type: 'keyDown', key: k, code, windowsVirtualKeyCode: vk });
  await cdp('Input.dispatchKeyEvent', { type: 'keyUp', key: k, code, windowsVirtualKeyCode: vk });
  await sleep(180);
}

async function screenshot(name) {
  await sleep(420); // let markers pop and the scene settle
  const { data } = await cdp('Page.captureScreenshot', {
    format: 'jpeg', quality: 82, captureBeyondViewport: false,
  });
  const buf = Buffer.from(data, 'base64');
  await writeFile(join(shotsDir, name), buf);
  console.log(`  shot ${name} (${buf.length} bytes)`);
  check(`${name} within 256 KiB`, buf.length <= 262144, `(${buf.length})`);
}

// ---------- playtest ----------
console.log('Double Take Harbor playtest');
await cdp('Page.enable');
await cdp('Runtime.enable');
await cdp('Log.enable');
await cdp('Emulation.setDeviceMetricsOverride', {
  width: 1280, height: 720, deviceScaleFactor: 1, mobile: false,
});
await cdp('Page.navigate', { url: pageUrl });
await sleep(900);

let s = await state();
check('title phase on load', s.phase === 'title', JSON.stringify(s));
await screenshot('2-title.jpg');

await key('Enter', 'Enter', 13);
s = await state();
check('Enter starts level 1 with 5 left', s.phase === 'playing' && s.level === 0 && s.left === 5, JSON.stringify(s));

// Find one on the right panel, one on the left: combo should build.
const d0 = s.differences[0];
await clickDiff('right', d0);
s = await state();
check('right-panel click finds', s.found.includes(d0.id) && s.left === 4 && s.score === 100, JSON.stringify(s));

const d1 = s.differences.find((d) => !d.found);
await clickDiff('left', d1);
s = await state();
check('left-panel click finds with combo bonus', s.left === 3 && s.combo === 2 && s.score === 220, JSON.stringify(s));

// Cover shot: two markers, three still hidden, counter showing.
await screenshot('1-play.jpg');

// A deliberate miss in open water.
await clickScene('right', 300, 408);
s = await state();
check('miss registers mistake + penalty', s.mistakes === 1 && s.score === 195 && s.combo === 0, JSON.stringify(s));

// Hint costs 40 and spends one hint.
await key('h', 'KeyH', 72);
s = await state();
check('hint spends and charges', s.hintsLeft === 2 && s.score === 155, JSON.stringify(s));

// Pause and resume.
await key('p', 'KeyP', 80);
s = await state();
check('P pauses', s.phase === 'paused', JSON.stringify(s));
await key('p', 'KeyP', 80);
s = await state();
check('P resumes', s.phase === 'playing', JSON.stringify(s));

// Keyboard crosshair marking at scene centre is a miss on this level.
await key('ArrowRight', 'ArrowRight', 39);
await key(' ', 'Space', 32);
s = await state();
check('Space marks at crosshair (miss here)', s.mistakes === 2, JSON.stringify(s));

// Magnifier toggles.
await key('m', 'KeyM', 77);
s = await state();
check('M toggles magnifier', s.zoom === true, JSON.stringify(s));
await key('m', 'KeyM', 77);

// Finish level 1.
for (const d of s.differences.filter((d) => !d.found)) await clickDiff('right', d);
s = await state();
check('level 1 clear overlay', s.phase === 'clear' && s.left === 0, JSON.stringify(s));
await screenshot('4-clear.jpg');

await clickElement('btn-next');
s = await state();
check('Next advances to level 2 with 7 left', s.phase === 'playing' && s.level === 1 && s.left === 7, JSON.stringify(s));

// Clear level 2 by clicking every difference (alternate panels).
let flip = false;
for (const d of s.differences) { await clickDiff(flip ? 'left' : 'right', d); flip = !flip; }
s = await state();
check('level 2 clear overlay', s.phase === 'clear' && s.left === 0, JSON.stringify(s));

await clickElement('btn-next');
s = await state();
check('Next advances to level 3 with 9 left', s.phase === 'playing' && s.level === 2 && s.left === 9, JSON.stringify(s));

// Dusk shot with three found, six remaining.
for (const d of s.differences.slice(0, 3)) await clickDiff('right', d);
s = await state();
check('level 3 partial finds', s.left === 6, JSON.stringify(s));
await screenshot('3-dusk.jpg');

// Finish the game.
for (const d of s.differences.filter((d) => !d.found)) await clickDiff('left', d);
s = await state();
check('victory after level 3', s.phase === 'victory' && s.left === 0 && s.score > 0, JSON.stringify(s));
console.log(`  final score ${s.score}, mistakes ${s.mistakes}`);

check('no console errors', consoleErrors.length === 0, consoleErrors.join(' | '));

ws.close();
chrome.kill('SIGKILL');
server.close();

console.log(`\n${passed} passed, ${failed} failed`);
process.exit(failed === 0 ? 0 : 1);
