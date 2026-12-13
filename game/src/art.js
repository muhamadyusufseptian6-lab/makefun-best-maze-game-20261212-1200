// art.js — drawing the flooded vault: stone, water, brass, and Wren's lantern.
import { PALETTE } from './config.js';
import { cellX, cellY } from './maze.js';

export const BOARD = { x: 24, y: 92, w: 884, h: 552 };

export function boardGeometry(vault) {
  const cell = Math.min(BOARD.w / vault.cols, BOARD.h / vault.rows);
  const w = cell * vault.cols, h = cell * vault.rows;
  return { cell, x: BOARD.x + (BOARD.w - w) / 2, y: BOARD.y + (BOARD.h - h) / 2, w, h };
}
export const cellCentre = (geo, cols, i) => ({
  x: geo.x + (cellX(cols, i) + 0.5) * geo.cell,
  y: geo.y + (cellY(cols, i) + 0.5) * geo.cell,
});

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}
export { roundRect };

export function drawVaultFloor(ctx, vault, geo, t) {
  // Board backing: wet slate with a brass chart-frame.
  ctx.fillStyle = '#081d24';
  roundRect(ctx, BOARD.x - 6, BOARD.y - 6, BOARD.w + 12, BOARD.h + 12, 12);
  ctx.fill();
  ctx.strokeStyle = 'rgba(201,162,75,.55)';
  ctx.lineWidth = 2;
  ctx.stroke();

  for (let y = 0; y < vault.rows; y++) {
    for (let x = 0; x < vault.cols; x++) {
      const i = y * vault.cols + x;
      const px = geo.x + x * geo.cell, py = geo.y + y * geo.cell;
      const seen = vault.explored[i];
      const checker = (x + y) % 2 === 0;
      ctx.fillStyle = !seen ? '#0a232c' : checker ? '#d9c491' : '#cdb582';
      ctx.fillRect(px, py, geo.cell + 0.5, geo.cell + 0.5);
      if (seen && (x * 7 + y * 13) % 9 === 0) {
        // Puddles catch the lantern; they shimmer so the floor feels flooded.
        ctx.fillStyle = `rgba(64,145,160,${0.35 + 0.12 * Math.sin(t * 2 + x + y)})`;
        ctx.beginPath();
        ctx.ellipse(px + geo.cell * 0.5, py + geo.cell * 0.62, geo.cell * 0.3, geo.cell * 0.13, 0, 0, Math.PI * 2);
        ctx.fill();
      }
      if (seen && vault.silted[i]) drawSilt(ctx, px, py, geo.cell);
    }
  }
}

function drawSilt(ctx, px, py, cell) {
  ctx.fillStyle = 'rgba(122,96,58,.75)';
  ctx.beginPath();
  ctx.ellipse(px + cell / 2, py + cell * 0.66, cell * 0.34, cell * 0.16, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#6b532e';
  ctx.lineWidth = Math.max(1.5, cell * 0.05);
  ctx.beginPath();
  ctx.moveTo(px + cell * 0.34, py + cell * 0.34);
  ctx.lineTo(px + cell * 0.66, py + cell * 0.58);
  ctx.moveTo(px + cell * 0.66, py + cell * 0.34);
  ctx.lineTo(px + cell * 0.34, py + cell * 0.58);
  ctx.stroke();
}

export function drawWalls(ctx, vault, geo) {
  const thick = Math.max(5, geo.cell * 0.22);
  ctx.lineCap = 'round';
  for (let y = 0; y < vault.rows; y++) {
    for (let x = 0; x < vault.cols; x++) {
      const i = y * vault.cols + x;
      const px = geo.x + x * geo.cell, py = geo.y + y * geo.cell;
      const w = vault.walls[i];
      // Stone shadow first, then the lit top edge: walls read as raised blocks.
      const segments = [];
      if (w & 1) segments.push([px, py, px + geo.cell, py]);
      if (w & 2) segments.push([px + geo.cell, py, px + geo.cell, py + geo.cell]);
      if (w & 4) segments.push([px, py + geo.cell, px + geo.cell, py + geo.cell]);
      if (w & 8) segments.push([px, py, px, py + geo.cell]);
      for (const [x1, y1, x2, y2] of segments) {
        ctx.strokeStyle = '#0d2f3a';
        ctx.lineWidth = thick + 3;
        ctx.beginPath(); ctx.moveTo(x1, y1 + 2); ctx.lineTo(x2, y2 + 2); ctx.stroke();
        ctx.strokeStyle = '#1d5a6b';
        ctx.lineWidth = thick;
        ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke();
        ctx.strokeStyle = 'rgba(127,209,192,.5)';
        ctx.lineWidth = Math.max(1.5, thick * 0.28);
        ctx.beginPath(); ctx.moveTo(x1, y1 - thick * 0.22); ctx.lineTo(x2, y2 - thick * 0.22); ctx.stroke();
      }
    }
  }
}

export function drawExitStair(ctx, vault, geo, t) {
  const { x, y } = cellCentre(geo, vault.cols, vault.exit);
  const c = geo.cell;
  // A pillar of harbour light: the way out is marked even through fog.
  const glow = ctx.createRadialGradient(x, y, 2, x, y, c * 2.1);
  glow.addColorStop(0, `rgba(240,199,94,${0.55 + 0.15 * Math.sin(t * 3)})`);
  glow.addColorStop(1, 'rgba(240,199,94,0)');
  ctx.fillStyle = glow;
  ctx.beginPath(); ctx.arc(x, y, c * 2.1, 0, Math.PI * 2); ctx.fill();
  // Arch + steps.
  ctx.fillStyle = '#7a5a1e';
  roundRect(ctx, x - c * 0.42, y - c * 0.46, c * 0.84, c * 0.92, c * 0.3);
  ctx.fill();
  ctx.fillStyle = '#f7e3a1';
  roundRect(ctx, x - c * 0.3, y - c * 0.36, c * 0.6, c * 0.74, c * 0.22);
  ctx.fill();
  ctx.fillStyle = '#b98a2e';
  for (let s = 0; s < 3; s++) {
    ctx.fillRect(x - c * (0.26 - s * 0.05), y + c * (0.22 - s * 0.17), c * (0.52 - s * 0.1), c * 0.09);
  }
  const stairLabelY = Math.floor(vault.exit / vault.cols) === 0 ? y + c * 0.66 : y - c * 0.62;
  label(ctx, 'STAIR ↑', x, stairLabelY, Math.max(11, c * 0.34), '#f0c75e');
}

export function drawGate(ctx, vault, geo) {
  if (vault.gate < 0) return;
  const { x, y } = cellCentre(geo, vault.cols, vault.gate);
  const c = geo.cell;
  ctx.fillStyle = vault.gateOpen ? 'rgba(90,70,30,.35)' : '#4a3a14';
  roundRect(ctx, x - c * 0.46, y - c * 0.46, c * 0.92, c * 0.92, 4);
  ctx.fill();
  ctx.strokeStyle = PALETTE.brassBright;
  ctx.lineWidth = Math.max(2, c * 0.07);
  for (let b = -2; b <= 2; b++) {
    ctx.beginPath();
    ctx.moveTo(x + b * c * 0.17, y - c * 0.42);
    ctx.lineTo(x + b * c * 0.17, y + (vault.gateOpen ? -c * 0.05 : c * 0.42));
    ctx.stroke();
  }
  if (!vault.gateOpen) {
    ctx.fillStyle = PALETTE.brassBright;
    ctx.beginPath(); ctx.arc(x, y, c * 0.17, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#4a3a14';
    ctx.beginPath(); ctx.arc(x, y - c * 0.03, c * 0.06, 0, Math.PI * 2); ctx.fill();
    ctx.fillRect(x - c * 0.025, y, c * 0.05, c * 0.1);
  }
  const gateLabelY = Math.floor(vault.gate / vault.cols) === 0 ? y + c * 0.66 : y - c * 0.62;
  label(ctx, vault.gateOpen ? 'GATE OPEN' : 'TIDE-GATE', x, gateLabelY, Math.max(10, c * 0.3), '#f0c75e');
}

export function drawKey(ctx, x, y, c, t) {
  const bob = Math.sin(t * 3.2) * c * 0.05;
  ctx.save();
  ctx.translate(x, y + bob);
  ctx.rotate(-0.6);
  ctx.strokeStyle = '#8a6414';
  ctx.lineWidth = c * 0.13;
  ctx.beginPath(); ctx.arc(-c * 0.18, 0, c * 0.17, 0, Math.PI * 2); ctx.stroke();
  ctx.strokeStyle = PALETTE.brassBright;
  ctx.lineWidth = c * 0.09;
  ctx.beginPath(); ctx.arc(-c * 0.18, 0, c * 0.17, 0, Math.PI * 2); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(c * 0.42, 0); ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(c * 0.3, 0); ctx.lineTo(c * 0.3, c * 0.17);
  ctx.moveTo(c * 0.42, 0); ctx.lineTo(c * 0.42, c * 0.22);
  ctx.stroke();
  ctx.restore();
}

export function drawChest(ctx, x, y, c) {
  ctx.fillStyle = '#6e4a22';
  roundRect(ctx, x - c * 0.34, y - c * 0.2, c * 0.68, c * 0.44, 4);
  ctx.fill();
  ctx.fillStyle = '#8a5f2c';
  roundRect(ctx, x - c * 0.34, y - c * 0.34, c * 0.68, c * 0.2, 6);
  ctx.fill();
  ctx.fillStyle = PALETTE.brassBright;
  ctx.fillRect(x - c * 0.05, y - c * 0.16, c * 0.1, c * 0.18);
}

export function drawFlask(ctx, x, y, c, t) {
  const bob = Math.sin(t * 2.6 + 1) * c * 0.04;
  ctx.fillStyle = '#e4572e';
  ctx.beginPath();
  ctx.ellipse(x, y + bob + c * 0.08, c * 0.17, c * 0.24, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#f4ecd8';
  ctx.fillRect(x - c * 0.07, y + bob - c * 0.28, c * 0.14, c * 0.14);
  ctx.fillStyle = 'rgba(255,255,255,.65)';
  ctx.beginPath(); ctx.arc(x - c * 0.06, y + bob, c * 0.05, 0, Math.PI * 2); ctx.fill();
}

export function drawCompass(ctx, x, y, c, t) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(t * 0.7);
  for (let k = 0; k < 4; k++) {
    ctx.rotate(Math.PI / 2);
    ctx.fillStyle = k % 2 ? '#175263' : PALETTE.coral;
    ctx.beginPath();
    ctx.moveTo(0, -c * 0.38); ctx.lineTo(c * 0.09, 0); ctx.lineTo(-c * 0.09, 0);
    ctx.closePath(); ctx.fill();
  }
  ctx.restore();
  ctx.fillStyle = PALETTE.brassBright;
  ctx.beginPath(); ctx.arc(x, y, c * 0.08, 0, Math.PI * 2); ctx.fill();
}

export function drawSluice(ctx, x, y, c, t) {
  ctx.strokeStyle = '#2a7d8c';
  ctx.lineWidth = Math.max(2, c * 0.07);
  for (let r = 0; r < 3; r++) {
    ctx.beginPath();
    ctx.arc(x, y, c * (0.14 + r * 0.11), t * (1 + r * 0.4), t * (1 + r * 0.4) + Math.PI * 1.4);
    ctx.stroke();
  }
  label(ctx, 'SLUICE', x, y - c * 0.5, Math.max(9, c * 0.26), '#7fd1c0');
}

export function drawWren(ctx, x, y, c, t, facing) {
  // Lantern light first: it is what the fog is afraid of.
  const glow = ctx.createRadialGradient(x, y, 2, x, y, c * 2.4);
  glow.addColorStop(0, 'rgba(255,214,120,.5)');
  glow.addColorStop(1, 'rgba(255,214,120,0)');
  ctx.fillStyle = glow;
  ctx.beginPath(); ctx.arc(x, y, c * 2.4, 0, Math.PI * 2); ctx.fill();

  const bob = Math.sin(t * 7) * c * 0.03;
  ctx.save();
  ctx.translate(x, y + bob);
  ctx.scale(facing >= 0 ? 1 : -1, 1);
  // Cloak.
  ctx.fillStyle = '#b23a1d';
  ctx.beginPath();
  ctx.moveTo(0, -c * 0.42);
  ctx.quadraticCurveTo(c * 0.34, -c * 0.1, c * 0.3, c * 0.42);
  ctx.quadraticCurveTo(0, c * 0.3, -c * 0.3, c * 0.42);
  ctx.quadraticCurveTo(-c * 0.34, -c * 0.1, 0, -c * 0.42);
  ctx.fill();
  ctx.fillStyle = '#d94f26';
  ctx.beginPath();
  ctx.moveTo(0, -c * 0.42);
  ctx.quadraticCurveTo(c * 0.2, -c * 0.05, c * 0.16, c * 0.36);
  ctx.quadraticCurveTo(0, c * 0.26, -c * 0.05, c * 0.1);
  ctx.quadraticCurveTo(-c * 0.12, -c * 0.2, 0, -c * 0.42);
  ctx.fill();
  // Hood + face.
  ctx.fillStyle = '#f2c894';
  ctx.beginPath(); ctx.arc(c * 0.03, -c * 0.24, c * 0.16, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#7e2a12';
  ctx.beginPath(); ctx.arc(-c * 0.02, -c * 0.3, c * 0.19, Math.PI * 0.9, Math.PI * 2.05); ctx.fill();
  ctx.fillStyle = '#20242a';
  ctx.beginPath(); ctx.arc(c * 0.1, -c * 0.24, c * 0.028, 0, Math.PI * 2); ctx.fill();
  // Chart roll on the back, lantern in the hand.
  ctx.fillStyle = PALETTE.parchment;
  ctx.save();
  ctx.rotate(0.7);
  roundRect(ctx, -c * 0.36, -c * 0.05, c * 0.12, c * 0.44, c * 0.05);
  ctx.fill();
  ctx.restore();
  ctx.strokeStyle = '#5a4310';
  ctx.lineWidth = Math.max(1.5, c * 0.045);
  ctx.beginPath(); ctx.moveTo(c * 0.22, c * 0.02); ctx.lineTo(c * 0.36, c * 0.16); ctx.stroke();
  ctx.fillStyle = '#ffd678';
  roundRect(ctx, c * 0.29, c * 0.14, c * 0.16, c * 0.2, 3);
  ctx.fill();
  ctx.strokeStyle = '#5a4310';
  ctx.stroke();
  ctx.restore();
}

export function drawHound(ctx, x, y, c, t, stunned) {
  const lunge = stunned ? 0 : Math.sin(t * 9) * c * 0.03;
  ctx.save();
  ctx.translate(x + lunge, y);
  ctx.globalAlpha = stunned ? 0.55 : 1;
  ctx.fillStyle = '#232a30';
  ctx.beginPath(); // body
  ctx.ellipse(0, c * 0.08, c * 0.34, c * 0.2, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath(); // head
  ctx.ellipse(c * 0.3, -c * 0.08, c * 0.19, c * 0.15, 0.25, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath(); // ear + tail
  ctx.moveTo(c * 0.2, -c * 0.2); ctx.lineTo(c * 0.3, -c * 0.42); ctx.lineTo(c * 0.38, -c * 0.16);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = '#232a30';
  ctx.lineWidth = c * 0.08;
  ctx.beginPath(); ctx.moveTo(-c * 0.32, 0); ctx.quadraticCurveTo(-c * 0.52, -c * 0.22, -c * 0.46, -c * 0.4); ctx.stroke();
  for (const lx of [-0.2, 0.16]) {
    ctx.beginPath(); ctx.moveTo(c * lx, c * 0.22); ctx.lineTo(c * lx, c * 0.42); ctx.stroke();
  }
  // Silt drips + hunting eyes.
  ctx.fillStyle = 'rgba(122,96,58,.9)';
  ctx.beginPath(); ctx.ellipse(-c * 0.08, c * 0.24, c * 0.2, c * 0.07, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = stunned ? '#9fc3c9' : '#ff5a3c';
  ctx.beginPath(); ctx.arc(c * 0.38, -c * 0.12, c * 0.04, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#f4ecd8';
  for (let tooth = 0; tooth < 3; tooth++) {
    ctx.beginPath();
    const tx = c * (0.36 + tooth * 0.07);
    ctx.moveTo(tx, c * 0.02); ctx.lineTo(tx + c * 0.03, c * 0.02); ctx.lineTo(tx + c * 0.015, c * 0.1);
    ctx.closePath(); ctx.fill();
  }
  ctx.restore();
  label(ctx, stunned ? 'HOUND STUNNED' : 'SILT HOUND', x, y - c * 0.58, Math.max(9, c * 0.27), '#ff8a70');
}

export function label(ctx, text, x, y, size, colour) {
  ctx.font = `700 ${size}px Georgia, serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.lineWidth = Math.max(2, size * 0.22);
  ctx.strokeStyle = 'rgba(6,24,30,.85)';
  ctx.strokeText(text, x, y);
  ctx.fillStyle = colour;
  ctx.fillText(text, x, y);
}
