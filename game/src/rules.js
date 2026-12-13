// rules.js — one step of Wren's life: move, collect, pay for wrong turns, be hunted.
import { SCORE, SILT_PENALTY_SECONDS, HOUND_PENALTY_OIL, OIL_PER_STEP, FLASK_OIL, VAULTS } from './config.js';
import { DIRS, cellX, cellY, findPath, isDeadEnd } from './maze.js';
import { revealAround, say, blockedCells, startVault } from './world.js';

export function tryStep(run, dirIndex, sound) {
  const v = run.vault;
  if (!v || run.phase !== 'play') return false;
  const d = DIRS[dirIndex];
  if (v.walls[v.player] & d.bit) {
    if (sound) sound('bump');
    v.shake = Math.max(v.shake, 0.12);
    return false;
  }
  const nx = cellX(v.cols, v.player) + d.dx;
  const ny = cellY(v.cols, v.player) + d.dy;
  const target = ny * v.cols + nx;
  return enterCell(run, target, sound);
}

export function enterCell(run, target, sound) {
  const v = run.vault;
  if (target === v.gate && !v.gateOpen) {
    if (!v.hasKey) {
      say(v, "Wren: 'Locked. Brass key first — dead ends hide it.'");
      if (sound) sound('locked');
      v.shake = Math.max(v.shake, 0.2);
      v.queue = [];
      return false;
    }
    v.gateOpen = true;
    run.score += SCORE.gate;
    say(v, `The brass key turns. Tide-gate open. +${SCORE.gate}`);
    if (sound) sound('gate');
  }
  v.facing = Math.sign(cellX(v.cols, target) - cellX(v.cols, v.player)) || v.facing;
  v.player = target;
  v.steps++;
  run.totalSteps++;
  v.oil = Math.max(0, v.oil - OIL_PER_STEP * (v.oil > 0 ? 1 : 0));
  const fresh = revealAround(v, target);
  run.score += fresh * SCORE.newCell;

  collect(run, target, sound);
  payForWrongTurn(run, target, sound);
  rideSluice(run, target, sound);
  if (run.phase !== 'play') return true;
  if (target === v.exit) { finishVault(run, sound); return true; }
  if (v.steps % 2 === 0) moveHounds(run, sound);
  return true;
}

function collect(run, target, sound) {
  const v = run.vault;
  if (target === v.key && !v.hasKey) {
    v.hasKey = true;
    run.score += SCORE.key;
    say(v, `Brass key in hand. The gate will open now. +${SCORE.key}`);
    if (sound) sound('key');
  }
  for (const chest of v.chests) {
    if (chest.at === target && !chest.taken) {
      chest.taken = true;
      run.chestsFound++;
      run.score += SCORE.chest;
      say(v, `Salvage chest: charts, coin, dry socks. +${SCORE.chest}`);
      if (sound) sound('chest');
    }
  }
  for (const flask of v.flasks) {
    if (flask.at === target && !flask.taken) {
      flask.taken = true;
      v.oil = Math.min(100, v.oil + FLASK_OIL);
      run.score += SCORE.flask;
      say(v, `Lantern oil +${FLASK_OIL}. The chart brightens.`);
      if (sound) sound('flask');
    }
  }
  if (target === v.compassAt && !v.hasCompass) {
    v.hasCompass = true;
    run.score += SCORE.compass;
    say(v, 'Compass rose: the stair and gate now mark your chart.');
    if (sound) sound('compass');
  }
}

function payForWrongTurn(run, target, sound) {
  const v = run.vault;
  if (target === v.start || target === v.exit || v.silted[target]) return;
  if (!isDeadEnd(v.cols, v.rows, v.walls, target)) return;
  const hasPrize = target === v.key || target === v.compassAt ||
    v.chests.some((c) => c.at === target) || v.sluices.includes(target);
  if (hasPrize) return;
  v.silted[target] = 1;
  v.deadEndsHit++;
  v.tideLeft = Math.max(0, v.tideLeft - SILT_PENALTY_SECONDS);
  say(v, `Dead end — soft silt. Wading out costs ${SILT_PENALTY_SECONDS}s of tide.`);
  if (sound) sound('silt');
}

function rideSluice(run, target, sound) {
  const v = run.vault;
  const which = v.sluices.indexOf(target);
  if (which < 0) return;
  const other = v.sluices[1 - which];
  v.player = other;
  v.px = cellX(v.cols, other);
  v.py = cellY(v.cols, other);
  run.score += SCORE.sluice;
  revealAround(v, other);
  say(v, `Sluice-grate! The drain swaps you across the vault. +${SCORE.sluice}`);
  if (sound) sound('sluice');
}

function moveHounds(run, sound) {
  const v = run.vault;
  for (const hound of v.hounds) {
    if (hound.stun > 0) { hound.stun--; continue; }
    const path = findPath(v.cols, v.rows, v.walls, hound.at, v.player, blockedCells(v, true));
    if (!path || path.length < 2) continue;
    hound.at = path[1];
    if (hound.at === v.player) {
      v.caught++;
      v.oil = Math.max(0, v.oil - HOUND_PENALTY_OIL);
      v.flash = 0.5;
      v.shake = 0.45;
      hound.at = hound.home;
      hound.px = cellX(v.cols, hound.home);
      hound.py = cellY(v.cols, hound.home);
      hound.stun = 6;
      say(v, `Silt hound! It shakes the lantern: oil -${HOUND_PENALTY_OIL}. It flees to its den.`);
      if (sound) sound('hound');
    }
  }
}

export function finishVault(run, sound) {
  const v = run.vault;
  const tideBonus = Math.round(v.tideLeft) * SCORE.tideSecondLeft;
  const parBonus = v.steps <= v.par ? SCORE.parBonus : 0;
  run.score += SCORE.vault + tideBonus + parBonus;
  run.vaultsCharted = v.index + 1;
  v.lastBonus = { base: SCORE.vault, tideBonus, parBonus };
  if (sound) sound('win');
  run.phase = v.index >= VAULTS.length - 1 ? 'won' : 'vault-done';
  say(v, `Stair reached in ${v.steps} steps. Tide bonus +${tideBonus}${parBonus ? `, under par +${parBonus}` : ''}.`);
}

export function tickTide(run, dt, sound) {
  const v = run.vault;
  if (!v || run.phase !== 'play') return;
  v.elapsed += dt;
  run.totalTime += dt;
  v.tideLeft -= dt * (v.oil > 0 ? 1 : 1.6);
  if (v.tideLeft <= 0) {
    v.tideLeft = 0;
    run.phase = 'drowned';
    say(v, 'The tide takes the vault. The chart washes blank.');
    if (sound) sound('drown');
  }
}

export function nextVault(run) {
  const next = Math.min(VAULTS.length - 1, run.vaultIndex + 1);
  startVault(run, next);
}

export function retryVault(run) {
  startVault(run, run.vaultIndex);
}

export function pathTo(run, target) {
  const v = run.vault;
  // Clicking the shut gate with the key in hand routes through it; without, to its face.
  const blocked = blockedCells(v);
  let path = findPath(v.cols, v.rows, v.walls, v.player, target, blocked);
  if (!path && target === v.gate && !v.gateOpen) {
    path = findPath(v.cols, v.rows, v.walls, v.player, target, null);
  }
  return path;
}

export function ratingFor(run) {
  if (run.phase === 'won') {
    if (run.score >= 5200) return 'Tidewarden Supreme — Old Tam salutes you';
    if (run.score >= 4200) return 'Master of the Seven Charts';
    return 'Warden of Port Sable';
  }
  return `${run.vaultsCharted} of ${VAULTS.length} vaults charted`;
}
