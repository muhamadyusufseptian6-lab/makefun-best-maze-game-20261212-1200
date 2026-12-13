// input.js — keyboard and mouse, both answering at once.
import { BOARD, boardGeometry } from './art.js';
import { cellAt } from './maze.js';

const KEY_DIRS = {
  ArrowUp: 0, KeyW: 0, ArrowRight: 1, KeyD: 1,
  ArrowDown: 2, KeyS: 2, ArrowLeft: 3, KeyA: 3,
};

export function directionForKey(code) {
  return code in KEY_DIRS ? KEY_DIRS[code] : -1;
}

export function canvasPoint(canvas, event) {
  const rect = canvas.getBoundingClientRect();
  return {
    x: (event.clientX - rect.left) * (canvas.width / rect.width),
    y: (event.clientY - rect.top) * (canvas.height / rect.height),
  };
}

export function cellAtPoint(vault, point) {
  const geo = boardGeometry(vault);
  const cx = Math.floor((point.x - geo.x) / geo.cell);
  const cy = Math.floor((point.y - geo.y) / geo.cell);
  if (cx < 0 || cy < 0 || cx >= vault.cols || cy >= vault.rows) return -1;
  return cellAt(vault.cols, cx, cy);
}

export function pointOnBoard(point) {
  return point.x >= BOARD.x && point.x <= BOARD.x + BOARD.w &&
    point.y >= BOARD.y && point.y <= BOARD.y + BOARD.h;
}
