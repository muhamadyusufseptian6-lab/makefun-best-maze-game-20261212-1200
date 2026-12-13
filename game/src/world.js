// world.js — placing the key, the tide-gate, the stair, hounds and salvage in a vault.
// Placement is proven, not hoped: the key is reachable with the gate shut, and the
// stair is reachable once the gate opens. The autopilot test replays that proof.
import { VAULTS } from './config.js';
import { makeRandom } from './random.js';
import {
  carveMaze, bfsDistances, findPath, isDeadEnd, farthestCell, cellAt,
} from './maze.js';

export function createRun(seed) {
  return {
    seed, vaultIndex: 0, score: 0, totalSteps: 0, totalTime: 0,
    chestsFound: 0, vaultsCharted: 0, phase: 'play', vault: null,
    message: '', log: [], finishedAt: null,
  };
}

export function startVault(run, vaultIndex) {
  const spec = VAULTS[vaultIndex];
  const rng = makeRandom(run.seed * 7919 + vaultIndex * 104729 + 17);
  const { cols, rows } = spec;
  const walls = carveMaze(cols, rows, rng, 0.05 + vaultIndex * 0.012);
  const start = cellAt(cols, 0, rows - 1);
  const distFromStart = bfsDistances(cols, rows, walls, start, null);
  const exit = farthestCell(distFromStart, new Set([start]));
  const solution = findPath(cols, rows, walls, start, exit, null);

  // The tide-gate sits ON the honest route, a little past halfway, so it cannot be
  // walked around without a long detour — and the key waits in a dead end before it.
  let gate = -1, key = -1;
  if (vaultIndex >= 1 && solution.length > 14) {
    const gateAt = Math.floor(solution.length * 0.58);
    gate = solution[gateAt];
    const shut = new Set([gate]);
    const reachable = bfsDistances(cols, rows, walls, start, shut);
    const deadEnds = [];
    for (let i = 0; i < cols * rows; i++) {
      if (i === start || i === exit || i === gate) continue;
      if (reachable[i] > 6 && isDeadEnd(cols, rows, walls, i)) deadEnds.push(i);
    }
    deadEnds.sort((a, b) => reachable[b] - reachable[a]);
    const pool = deadEnds.slice(0, Math.max(1, Math.ceil(deadEnds.length / 2)));
    key = pool.length ? pool[rng.int(pool.length)] : farthestCell(reachable, new Set([start, gate]));
  }

  const taken = new Set([start, exit, gate, key].filter((i) => i >= 0));
  const distAll = bfsDistances(cols, rows, walls, start, null);
  const deadEnds = [];
  const openCells = [];
  for (let i = 0; i < cols * rows; i++) {
    if (taken.has(i) || distAll[i] < 5) continue;
    (isDeadEnd(cols, rows, walls, i) ? deadEnds : openCells).push(i);
  }
  const shuffledDead = rng.shuffle(deadEnds);
  const shuffledOpen = rng.shuffle(openCells);
  const place = (list) => {
    while (list.length) {
      const i = list.pop();
      if (!taken.has(i)) { taken.add(i); return i; }
    }
    return -1;
  };

  const chests = [];
  for (let n = 0; n < spec.chests; n++) {
    const at = place(shuffledDead);
    if (at >= 0) chests.push({ at, taken: false });
  }
  const flasks = [];
  for (let n = 0; n < 2 + (vaultIndex > 3 ? 1 : 0); n++) {
    const at = place(shuffledOpen.length ? shuffledOpen : shuffledDead);
    if (at >= 0) flasks.push({ at, taken: false });
  }
  const compassAt = vaultIndex >= 2 ? place(shuffledDead) : -1;

  let sluices = [];
  if (spec.sluice) {
    const a = place(shuffledDead);
    const b = place(shuffledDead);
    if (a >= 0 && b >= 0) sluices = [a, b];
  }

  const hounds = [];
  const farCells = [];
  for (let i = 0; i < cols * rows; i++) {
    if (!taken.has(i) && distAll[i] > solution.length * 0.55) farCells.push(i);
  }
  const shuffledFar = rng.shuffle(farCells);
  for (let n = 0; n < spec.hounds; n++) {
    const at = place(shuffledFar);
    if (at >= 0) hounds.push({ at, home: at, px: at % cols, py: Math.floor(at / cols), stun: 0 });
  }

  const vault = {
    spec, index: vaultIndex, cols, rows, walls, start, exit, gate, key,
    gateOpen: gate < 0, hasKey: gate < 0, chests, flasks, compassAt,
    hasCompass: false, sluices, hounds,
    player: start, px: start % cols, py: Math.floor(start / cols), facing: 1,
    explored: new Uint8Array(cols * rows), silted: new Uint8Array(cols * rows),
    steps: 0, par: solution.length - 1 + (key >= 0 ? 12 : 0),
    tideLeft: spec.tide, oil: spec.oil, elapsed: 0,
    queue: [], hoverPath: null, hoverCell: -1, shake: 0, flash: 0,
    caught: 0, deadEndsHit: 0, log: [],
  };
  revealAround(vault, start);
  run.vault = vault;
  run.vaultIndex = vaultIndex;
  run.phase = 'play';
  say(vault, `Vault ${vaultIndex + 1}: ${spec.name}. ${spec.why}`);
  if (gate >= 0) say(vault, "Wren: 'Brass gate on the route. Key first, then the stair.'");
  else say(vault, "Wren: 'No gate here. Chart it clean and climb.'");
  return vault;
}

export function revealAround(vault, centre) {
  const radius = vault.oil > 0 ? vault.spec.dark : 1.6;
  const cx = centre % vault.cols, cy = Math.floor(centre / vault.cols);
  const r = Math.ceil(radius);
  let fresh = 0;
  for (let y = Math.max(0, cy - r); y <= Math.min(vault.rows - 1, cy + r); y++) {
    for (let x = Math.max(0, cx - r); x <= Math.min(vault.cols - 1, cx + r); x++) {
      if (Math.hypot(x - cx, y - cy) > radius + 0.4) continue;
      const i = y * vault.cols + x;
      if (!vault.explored[i]) { vault.explored[i] = 1; fresh++; }
    }
  }
  return fresh;
}

export function exploredPercent(vault) {
  let seen = 0;
  for (let i = 0; i < vault.explored.length; i++) seen += vault.explored[i];
  return Math.round((seen / vault.explored.length) * 100);
}

export function say(vault, line) {
  vault.log.push(line);
  if (vault.log.length > 5) vault.log.shift();
}

export function blockedCells(vault, forHound = false) {
  // Hounds slip through the gate's bars; Wren needs the key.
  if (forHound || vault.gateOpen || vault.gate < 0) return null;
  return new Set([vault.gate]);
}
