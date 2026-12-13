// maze.js — carving flooded vaults and finding honest routes through them.
// A cell is an index y*cols+x. walls[i] is a bitmask: 1 north, 2 east, 4 south, 8 west.
export const DIRS = [
  { dx: 0, dy: -1, bit: 1, opposite: 4, name: 'north' },
  { dx: 1, dy: 0, bit: 2, opposite: 8, name: 'east' },
  { dx: 0, dy: 1, bit: 4, opposite: 1, name: 'south' },
  { dx: -1, dy: 0, bit: 8, opposite: 2, name: 'west' },
];

export const cellX = (cols, i) => i % cols;
export const cellY = (cols, i) => Math.floor(i / cols);
export const cellAt = (cols, x, y) => y * cols + x;

export function carveMaze(cols, rows, rng, braid = 0.07) {
  const walls = new Uint8Array(cols * rows).fill(15);
  const seen = new Uint8Array(cols * rows);
  const stack = [0];
  seen[0] = 1;
  while (stack.length) {
    const cur = stack[stack.length - 1];
    const cx = cellX(cols, cur), cy = cellY(cols, cur);
    const options = [];
    for (const d of DIRS) {
      const nx = cx + d.dx, ny = cy + d.dy;
      if (nx < 0 || ny < 0 || nx >= cols || ny >= rows) continue;
      const ni = cellAt(cols, nx, ny);
      if (!seen[ni]) options.push({ d, ni });
    }
    if (!options.length) { stack.pop(); continue; }
    const { d, ni } = options[rng.int(options.length)];
    walls[cur] &= ~d.bit;
    walls[ni] &= ~d.opposite;
    seen[ni] = 1;
    stack.push(ni);
  }
  // Braiding knocks out a few extra walls: loops give a hunted player a second route,
  // and give the hound one too. That trade is the game.
  const extra = Math.floor(cols * rows * braid);
  for (let n = 0; n < extra; n++) {
    const i = rng.int(cols * rows);
    const d = DIRS[rng.int(4)];
    const nx = cellX(cols, i) + d.dx, ny = cellY(cols, i) + d.dy;
    if (nx < 0 || ny < 0 || nx >= cols || ny >= rows) continue;
    const ni = cellAt(cols, nx, ny);
    walls[i] &= ~d.bit;
    walls[ni] &= ~d.opposite;
  }
  return walls;
}

export function openNeighbours(cols, rows, walls, i, blocked) {
  const x = cellX(cols, i), y = cellY(cols, i);
  const out = [];
  for (const d of DIRS) {
    if (walls[i] & d.bit) continue;
    const nx = x + d.dx, ny = y + d.dy;
    if (nx < 0 || ny < 0 || nx >= cols || ny >= rows) continue;
    const ni = cellAt(cols, nx, ny);
    if (blocked && blocked.has(ni)) continue;
    out.push(ni);
  }
  return out;
}

export function bfsDistances(cols, rows, walls, from, blocked) {
  const dist = new Int32Array(cols * rows).fill(-1);
  const queue = [from];
  dist[from] = 0;
  for (let head = 0; head < queue.length; head++) {
    const cur = queue[head];
    for (const ni of openNeighbours(cols, rows, walls, cur, blocked)) {
      if (dist[ni] !== -1) continue;
      dist[ni] = dist[cur] + 1;
      queue.push(ni);
    }
  }
  return dist;
}

export function findPath(cols, rows, walls, from, to, blocked) {
  if (from === to) return [from];
  const prev = new Int32Array(cols * rows).fill(-2);
  const queue = [from];
  prev[from] = -1;
  for (let head = 0; head < queue.length; head++) {
    const cur = queue[head];
    if (cur === to) break;
    for (const ni of openNeighbours(cols, rows, walls, cur, blocked)) {
      if (prev[ni] !== -2) continue;
      prev[ni] = cur;
      queue.push(ni);
    }
  }
  if (prev[to] === -2) return null;
  const path = [];
  for (let cur = to; cur !== -1; cur = prev[cur]) path.push(cur);
  return path.reverse();
}

export function isDeadEnd(cols, rows, walls, i) {
  return openNeighbours(cols, rows, walls, i, null).length <= 1;
}

export function farthestCell(dist, exclude) {
  let best = -1, bestDist = -1;
  for (let i = 0; i < dist.length; i++) {
    if (exclude && exclude.has(i)) continue;
    if (dist[i] > bestDist) { bestDist = dist[i]; best = i; }
  }
  return best;
}
