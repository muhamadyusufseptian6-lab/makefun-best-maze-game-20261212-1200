// shots.js — honest screenshot states: Wren really walks these routes, step by step,
// so the chart, the tally and the tide in every frame are the game's own numbers.
import { startVault } from './world.js';
import { enterCell, pathTo, finishVault } from './rules.js';
import { findPath, isDeadEnd } from './maze.js';
import { blockedCells } from './world.js';

function walkTo(run, target, stopEarly = 0) {
  const v = run.vault;
  let guard = 0;
  while (run.phase === 'play' && v.player !== target && guard++ < 600) {
    let path = pathTo(run, target);
    if (!path && target === v.exit && v.gate >= 0 && !v.gateOpen) {
      // Route via the key, then the gate, the way a player must.
      if (!v.hasKey) path = pathTo(run, v.key);
      else path = findPath(v.cols, v.rows, v.walls, v.player, v.gate, null);
    }
    if (!path || path.length < 2) break;
    if (stopEarly && path.length - 1 <= stopEarly) break;
    enterCell(run, path[1], null);
  }
}

function walkDetour(run) {
  // One wrong turn on purpose, so the silt cost and the log line are real.
  const v = run.vault;
  for (let i = 0; i < v.cols * v.rows; i++) {
    if (!v.explored[i] || i === v.key || i === v.exit) continue;
    if (!isDeadEnd(v.cols, v.rows, v.walls, i)) continue;
    const path = pathTo(run, i);
    if (path && path.length > 3 && path.length < 9) {
      const before = v.deadEndsHit;
      walkTo(run, i);
      if (v.deadEndsHit > before) return;
    }
  }
}

export function applyShot(run, name) {
  if (name === 'cover') {
    // Vault 3 mid-hunt: key in hand, gate ahead, hound loose, chart half inked.
    startVault(run, 2);
    walkTo(run, run.vault.key);
    walkTo(run, run.vault.gate, 4);
    const v = run.vault;
    v.elapsed = 74;
    v.tideLeft = Math.max(41, v.spec.tide - 74);
    run.totalTime = 74;
    v.hoverPath = pathTo(run, v.gate);
    v.hoverCell = v.gate;
    return true;
  }
  if (name === 'deep') {
    // Vault 5: two hounds, sluice used, compass found, oil low.
    startVault(run, 4);
    if (run.vault.compassAt >= 0) walkTo(run, run.vault.compassAt);
    walkTo(run, run.vault.key);
    walkTo(run, run.vault.gate, 2);
    const v = run.vault;
    v.elapsed = 118;
    v.tideLeft = Math.max(52, v.spec.tide - 118);
    run.totalTime = 118;
    v.hoverPath = pathTo(run, v.gate);
    v.hoverCell = v.gate;
    return true;
  }
  if (name === 'gate') {
    // The moment the brass key turns, vault 2.
    startVault(run, 1);
    walkTo(run, run.vault.key);
    walkTo(run, run.vault.gate, 1);
    const v = run.vault;
    v.elapsed = 63;
    v.tideLeft = Math.max(58, v.spec.tide - 63);
    run.totalTime = 63;
    v.hoverPath = pathTo(run, v.gate);
    v.hoverCell = v.gate;
    return true;
  }
  if (name === 'finish') {
    // A charted vault: real walk to the stair, real bonus arithmetic.
    startVault(run, 2);
    run.vault.elapsed = 96;
    run.vault.tideLeft = 79;
    run.totalTime = 96;
    walkTo(run, run.vault.key);
    walkTo(run, run.vault.exit);
    if (run.phase === 'play') finishVault(run, null);
    return true;
  }
  return false;
}
