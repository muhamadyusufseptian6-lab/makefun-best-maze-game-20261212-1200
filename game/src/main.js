// main.js — Wren's shift: the loop, the keys, the click-to-walk chart.
import { createRun, startVault } from './world.js';
import { tryStep, enterCell, tickTide, nextVault, retryVault, pathTo } from './rules.js';
import { render } from './render.js';
import { directionForKey, canvasPoint, cellAtPoint, pointOnBoard } from './input.js';
import { playSound, toggleMute, isMuted } from './audio.js';
import { seedFromUrl } from './random.js';
import { applyShot } from './shots.js';
import { cellX, cellY } from './maze.js';

const canvas = document.getElementById('game');
document.getElementById('fallback').style.display = 'none';
const ctx = canvas.getContext('2d');
const params = new URLSearchParams(location.search);
const shot = params.get('shot');
let seed = seedFromUrl(location.search);
let run = createRun(seed);
startVault(run, 0);
const ui = { help: false, paused: false, muted: false };
if (shot) applyShot(run, shot);

const held = new Set();
let lastHeldStep = 0;
let queueTimer = 0;
let lastFrame = performance.now();

function sound(name) {
  if (!shot) playSound(name);
}

function stepDirection(dir) {
  run.vault.queue = [];
  if (tryStep(run, dir, sound)) sound('step');
}

window.addEventListener('keydown', (event) => {
  const dir = directionForKey(event.code);
  if (dir >= 0) {
    event.preventDefault();
    if (run.phase === 'play' && !ui.paused && !ui.help) {
      if (!held.has(dir)) stepDirection(dir);
      held.add(dir);
    }
    return;
  }
  if (event.code === 'Enter' || event.code === 'Space') {
    event.preventDefault();
    advance();
  } else if (event.code === 'KeyR') {
    retryVault(run);
  } else if (event.code === 'KeyN') {
    seed = (seed * 1103515245 + 12345) % 100000000;
    run = createRun(seed);
    startVault(run, 0);
  } else if (event.code === 'KeyP') {
    ui.paused = !ui.paused;
  } else if (event.code === 'KeyH') {
    ui.help = !ui.help;
  } else if (event.code === 'KeyM') {
    ui.muted = toggleMute();
  }
});
window.addEventListener('keyup', (event) => {
  const dir = directionForKey(event.code);
  if (dir >= 0) held.delete(dir);
});

function advance() {
  if (run.phase === 'vault-done') nextVault(run);
  else if (run.phase === 'drowned') retryVault(run);
  else if (run.phase === 'won') {
    seed = (seed * 1103515245 + 12345) % 100000000;
    run = createRun(seed);
    startVault(run, 0);
  }
}

canvas.addEventListener('mousemove', (event) => {
  if (run.phase !== 'play') return;
  const point = canvasPoint(canvas, event);
  if (!pointOnBoard(point)) { run.vault.hoverPath = null; return; }
  const cell = cellAtPoint(run.vault, point);
  if (cell < 0 || cell === run.vault.player) { run.vault.hoverPath = null; return; }
  run.vault.hoverCell = cell;
  run.vault.hoverPath = pathTo(run, cell);
});

canvas.addEventListener('click', (event) => {
  if (run.phase !== 'play') { advance(); return; }
  if (ui.paused || ui.help) return;
  const point = canvasPoint(canvas, event);
  if (!pointOnBoard(point)) return;
  const cell = cellAtPoint(run.vault, point);
  if (cell < 0) return;
  const path = pathTo(run, cell);
  if (path && path.length > 1) {
    run.vault.queue = path.slice(1);
    queueTimer = 0;
  }
});

function easeActors(dt) {
  const v = run.vault;
  const k = Math.min(1, dt * 14);
  v.px += (cellX(v.cols, v.player) - v.px) * k;
  v.py += (cellY(v.cols, v.player) - v.py) * k;
  for (const hound of v.hounds) {
    hound.px += (cellX(v.cols, hound.at) - hound.px) * k;
    hound.py += (cellY(v.cols, hound.at) - hound.py) * k;
  }
  v.shake = Math.max(0, v.shake - dt);
  v.flash = Math.max(0, v.flash - dt);
}

function frame(now) {
  const dt = Math.min(0.05, (now - lastFrame) / 1000);
  lastFrame = now;
  const t = shot ? 12.5 : now / 1000;
  if (!shot && !ui.paused && !ui.help) {
    tickTide(run, dt, sound);
    // Held keys walk at a steady wading pace; clicks queue a whole route.
    if (held.size && run.phase === 'play' && now - lastHeldStep > 145) {
      lastHeldStep = now;
      stepDirection([...held][held.size - 1]);
    }
    if (run.vault.queue.length && run.phase === 'play') {
      queueTimer += dt;
      if (queueTimer > 0.11) {
        queueTimer = 0;
        const next = run.vault.queue.shift();
        if (enterCell(run, next, sound)) sound('step');
      }
    }
    easeActors(dt);
  } else if (shot) {
    const v = run.vault;
    v.px = cellX(v.cols, v.player);
    v.py = cellY(v.cols, v.player);
    for (const hound of v.hounds) {
      hound.px = cellX(v.cols, hound.at);
      hound.py = cellY(v.cols, hound.at);
    }
  }
  ctx.save();
  if (run.vault.shake > 0 && !shot) {
    const s = run.vault.shake * 7;
    ctx.translate((Math.random() - 0.5) * s, (Math.random() - 0.5) * s);
  }
  render(ctx, run, t, { ...ui, muted: isMuted() });
  ctx.restore();
  requestAnimationFrame(frame);
}


requestAnimationFrame(frame);
