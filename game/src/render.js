// render.js — the whole chart table: vault, fog, minimap that fills, tide and tally.
import { GAME_TITLE, GAME_PITCH, VAULTS, PALETTE } from './config.js';
import { cellX, cellY, isDeadEnd } from './maze.js';
import { exploredPercent } from './world.js';
import { ratingFor } from './rules.js';
import {
  BOARD, boardGeometry, cellCentre, roundRect, drawVaultFloor, drawWalls,
  drawExitStair, drawGate, drawKey, drawChest, drawFlask, drawCompass,
  drawSluice, drawWren, drawHound, label,
} from './art.js';

export const PANEL = { x: 928, y: 92, w: 328, h: 552 };
export const formatTime = (s) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;

export function render(ctx, run, t, ui) {
  const v = run.vault;
  ctx.clearRect(0, 0, 1280, 720);
  const bg = ctx.createLinearGradient(0, 0, 0, 720);
  bg.addColorStop(0, '#0d2c35');
  bg.addColorStop(1, '#071a20');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, 1280, 720);
  drawHeader(ctx, run, t);
  const geo = boardGeometry(v);
  drawVaultFloor(ctx, v, geo, t);
  drawHoverPath(ctx, v, geo);
  drawEntities(ctx, v, geo, t);
  drawWalls(ctx, v, geo);
  drawFog(ctx, v, geo);
  drawMarkers(ctx, v, geo, t);
  drawActors(ctx, v, geo, t);
  drawPanel(ctx, run, t);
  drawFooter(ctx, run, ui);
  if (v.flash > 0) {
    ctx.fillStyle = `rgba(214,69,69,${v.flash * 0.35})`;
    ctx.fillRect(BOARD.x, BOARD.y, BOARD.w, BOARD.h);
  }
  if (run.phase !== 'play') drawOverlay(ctx, run, t);
  else if (ui.help) drawHelp(ctx);
  else if (ui.paused) drawPaused(ctx);
}

function drawHeader(ctx, run, t) {
  const v = run.vault;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = PALETTE.bone;
  ctx.font = '700 30px Georgia, serif';
  ctx.fillText(GAME_TITLE, 24, 30);
  ctx.fillStyle = PALETTE.seafoam;
  ctx.font = 'italic 15px Georgia, serif';
  ctx.fillText(GAME_PITCH, 25, 58);
  ctx.fillStyle = PALETTE.parchment;
  ctx.font = '700 19px Georgia, serif';
  ctx.fillText(`VAULT ${v.index + 1}/7 — ${v.spec.name}`, 470, 28);
  ctx.fillStyle = '#9fc3c9';
  ctx.font = '14px Georgia, serif';
  ctx.fillText(v.spec.why, 470, 56);

  const urgent = v.tideLeft < 30;
  statBox(ctx, 928, 12, 150, 64, 'TIDE RETURNS', formatTime(v.tideLeft),
    urgent && Math.sin(t * 6) > 0 ? PALETTE.danger : PALETTE.brassBright);
  statBox(ctx, 1090, 12, 166, 64, 'SCORE', String(run.score), PALETTE.bone);
  // Tide bar under the header: the water is always coming.
  ctx.fillStyle = 'rgba(255,255,255,.12)';
  roundRect(ctx, 928, 80, 328, 6, 3); ctx.fill();
  ctx.fillStyle = urgent ? PALETTE.danger : '#2a9db8';
  roundRect(ctx, 928, 80, 328 * Math.max(0, v.tideLeft / v.spec.tide), 6, 3); ctx.fill();
}

function statBox(ctx, x, y, w, h, title, value, colour) {
  ctx.fillStyle = 'rgba(8,29,36,.85)';
  roundRect(ctx, x, y, w, h, 8); ctx.fill();
  ctx.strokeStyle = 'rgba(201,162,75,.5)';
  ctx.lineWidth = 1.5; ctx.stroke();
  ctx.textAlign = 'center';
  ctx.fillStyle = '#9fc3c9';
  ctx.font = '700 12px Georgia, serif';
  ctx.fillText(title, x + w / 2, y + 16);
  ctx.fillStyle = colour;
  ctx.font = '700 30px Georgia, serif';
  ctx.fillText(value, x + w / 2, y + 43);
}

function drawHoverPath(ctx, v, geo) {
  if (!v.hoverPath || v.hoverPath.length < 2) return;
  ctx.strokeStyle = 'rgba(228,87,46,.8)';
  ctx.lineWidth = Math.max(2.5, geo.cell * 0.09);
  ctx.setLineDash([geo.cell * 0.22, geo.cell * 0.16]);
  ctx.beginPath();
  v.hoverPath.forEach((i, n) => {
    const { x, y } = cellCentre(geo, v.cols, i);
    if (n === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
  });
  ctx.stroke();
  ctx.setLineDash([]);
  const end = cellCentre(geo, v.cols, v.hoverPath[v.hoverPath.length - 1]);
  ctx.strokeStyle = PALETTE.coral;
  ctx.lineWidth = 2.5;
  ctx.beginPath(); ctx.arc(end.x, end.y, geo.cell * 0.34, 0, Math.PI * 2); ctx.stroke();
  label(ctx, `${v.hoverPath.length - 1} steps`, end.x, end.y - geo.cell * 0.55, 13, '#ffb59d');
}

function drawEntities(ctx, v, geo, t) {
  const c = geo.cell;
  // Start marker: Wren's landing.
  const start = cellCentre(geo, v.cols, v.start);
  ctx.strokeStyle = 'rgba(23,82,99,.8)';
  ctx.lineWidth = 2;
  ctx.beginPath(); ctx.arc(start.x, start.y, c * 0.3, 0, Math.PI * 2); ctx.stroke();
  label(ctx, 'LANDING', start.x, start.y + c * 0.52, Math.max(9, c * 0.26), '#175263');

  for (const at of v.sluices) {
    if (!v.explored[at]) continue;
    const p = cellCentre(geo, v.cols, at);
    drawSluice(ctx, p.x, p.y, c, t);
  }
  for (const chest of v.chests) {
    if (chest.taken || !v.explored[chest.at]) continue;
    const p = cellCentre(geo, v.cols, chest.at);
    drawChest(ctx, p.x, p.y, c);
  }
  for (const flask of v.flasks) {
    if (flask.taken || !v.explored[flask.at]) continue;
    const p = cellCentre(geo, v.cols, flask.at);
    drawFlask(ctx, p.x, p.y, c, t);
  }

  // Dead ends telegraph themselves: cracked silt at the mouth, before you commit.
  for (let i = 0; i < v.cols * v.rows; i++) {
    if (!v.explored[i] || v.silted[i] || i === v.start || i === v.exit) continue;
    if (!isDeadEnd(v.cols, v.rows, v.walls, i)) continue;
    const prize = i === v.key || i === v.compassAt || v.sluices.includes(i) ||
      v.chests.some((ch) => ch.at === i && !ch.taken);
    if (prize) continue;
    const p = cellCentre(geo, v.cols, i);
    ctx.strokeStyle = 'rgba(107,83,46,.75)';
    ctx.lineWidth = Math.max(1.5, c * 0.05);
    ctx.beginPath();
    ctx.moveTo(p.x - c * 0.18, p.y + c * 0.24);
    ctx.lineTo(p.x, p.y + c * 0.1);
    ctx.lineTo(p.x + c * 0.18, p.y + c * 0.26);
    ctx.stroke();
  }
}

function drawFog(ctx, v, geo) {
  const px = cellX(v.cols, v.player), py = cellY(v.cols, v.player);
  const radius = v.oil > 0 ? v.spec.dark : 1.6;
  for (let y = 0; y < v.rows; y++) {
    for (let x = 0; x < v.cols; x++) {
      const i = y * v.cols + x;
      const dist = Math.hypot(x - px, y - py);
      let alpha = 0;
      if (!v.explored[i]) alpha = 0.62;
      else if (dist > radius + 1.2) alpha = 0.42;       // remembered chart, dimmed
      else if (dist > radius) alpha = 0.2;
      if (!alpha) continue;
      ctx.fillStyle = `rgba(5,20,27,${alpha})`;
      ctx.fillRect(geo.x + x * geo.cell, geo.y + y * geo.cell, geo.cell + 0.5, geo.cell + 0.5);
    }
  }
  // Compass needle: a brass arrow at Wren's shoulder pointing at the stair.
  if (v.hasCompass) {
    const from = { x: geo.x + (v.px + 0.5) * geo.cell, y: geo.y + (v.py + 0.5) * geo.cell };
    const to = cellCentre(geo, v.cols, v.exit);
    const angle = Math.atan2(to.y - from.y, to.x - from.x);
    ctx.save();
    ctx.translate(from.x + Math.cos(angle) * geo.cell * 0.85, from.y + Math.sin(angle) * geo.cell * 0.85);
    ctx.rotate(angle);
    ctx.fillStyle = PALETTE.brassBright;
    ctx.beginPath();
    ctx.moveTo(geo.cell * 0.3, 0); ctx.lineTo(-geo.cell * 0.18, geo.cell * 0.15); ctx.lineTo(-geo.cell * 0.18, -geo.cell * 0.15);
    ctx.closePath(); ctx.fill();
    ctx.restore();
  }
}

function drawMarkers(ctx, v, geo, t) {
  // Beacons and prizes draw over the fog: the way out is always marked.
  const c = geo.cell;
  if (v.compassAt >= 0 && !v.hasCompass && v.explored[v.compassAt]) {
    const p = cellCentre(geo, v.cols, v.compassAt);
    drawCompass(ctx, p.x, p.y, c, t);
    label(ctx, 'COMPASS', p.x, p.y - c * 0.55, Math.max(9, c * 0.27), '#ffb59d');
  }
  if (v.key >= 0 && !v.hasKey && v.explored[v.key]) {
    const p = cellCentre(geo, v.cols, v.key);
    drawKey(ctx, p.x, p.y, c, t);
    label(ctx, 'BRASS KEY', p.x, p.y - c * 0.58, Math.max(10, c * 0.3), '#f0c75e');
  }
  if (v.gate >= 0 && (v.explored[v.gate] || v.hasCompass)) drawGate(ctx, v, geo);
  drawExitStair(ctx, v, geo, t);
}

function drawActors(ctx, v, geo, t) {
  for (const hound of v.hounds) {
    if (!v.explored[hound.at]) continue;
    const x = geo.x + (hound.px + 0.5) * geo.cell;
    const y = geo.y + (hound.py + 0.5) * geo.cell;
    drawHound(ctx, x, y, geo.cell, t, hound.stun > 0);
  }
  const x = geo.x + (v.px + 0.5) * geo.cell;
  const y = geo.y + (v.py + 0.5) * geo.cell;
  drawWren(ctx, x, y, geo.cell, t, v.facing);
  label(ctx, 'WREN', x, cellY(v.cols, v.player) === 0 ? y + geo.cell * 0.72 : y - geo.cell * 0.68, Math.max(10, geo.cell * 0.3), '#ffd9c9');
}

function drawPanel(ctx, run, t) {
  const v = run.vault;
  ctx.fillStyle = '#e8d9b0';
  roundRect(ctx, PANEL.x, PANEL.y, PANEL.w, PANEL.h, 12); ctx.fill();
  ctx.strokeStyle = '#8a6414';
  ctx.lineWidth = 2; ctx.stroke();
  ctx.fillStyle = '#3a2c10';
  ctx.textAlign = 'left';
  ctx.font = '700 20px Georgia, serif';
  ctx.fillText("WREN'S CHART", PANEL.x + 18, PANEL.y + 28);
  ctx.font = 'italic 13px Georgia, serif';
  ctx.fillStyle = '#6b532e';
  ctx.fillText('inked as you walk — fog keeps the rest', PANEL.x + 18, PANEL.y + 50);

  drawMinimap(ctx, v, PANEL.x + 18, PANEL.y + 60, PANEL.w - 36, 150);
  const pct = exploredPercent(v);
  ctx.fillStyle = '#3a2c10';
  ctx.font = '700 15px Georgia, serif';
  ctx.fillText(`CHARTED ${pct}%`, PANEL.x + 18, PANEL.y + 228);
  ctx.fillStyle = 'rgba(58,44,16,.2)';
  roundRect(ctx, PANEL.x + 128, PANEL.y + 220, PANEL.w - 146, 12, 6); ctx.fill();
  ctx.fillStyle = '#175263';
  roundRect(ctx, PANEL.x + 128, PANEL.y + 220, (PANEL.w - 146) * pct / 100, 12, 6); ctx.fill();

  // The run, timed and counted, where no one can miss it.
  const rows = [
    ['TIME', formatTime(v.elapsed), `tide ${formatTime(v.tideLeft)} left`],
    ['STEPS', `${v.steps}`, `par ${v.par}`],
    ['LANTERN OIL', `${Math.round(v.oil)}`, v.oil > 0 ? 'flasks refill it' : 'DARK — tide runs fast'],
    ['KEY', v.gate < 0 ? '—' : v.hasKey ? (v.gateOpen ? 'gate open' : 'in hand') : 'not yet', v.gate < 0 ? 'no gate here' : 'opens the tide-gate'],
    ['CHESTS', `${run.chestsFound}`, `${v.chests.filter((c) => !c.taken).length} left in vault`],
  ];
  let y = PANEL.y + 254;
  for (const [name, value, note] of rows) {
    ctx.fillStyle = '#6b532e';
    ctx.font = '700 12px Georgia, serif';
    ctx.fillText(name, PANEL.x + 18, y);
    ctx.fillStyle = '#3a2c10';
    ctx.font = '700 19px Georgia, serif';
    ctx.fillText(value, PANEL.x + 128, y);
    ctx.fillStyle = '#6b532e';
    ctx.font = 'italic 12px Georgia, serif';
    ctx.fillText(note, PANEL.x + 196, y);
    y += 23;
  }
  // Oil bar.
  ctx.fillStyle = 'rgba(58,44,16,.2)';
  roundRect(ctx, PANEL.x + 18, y - 18, PANEL.w - 36, 9, 4); ctx.fill();
  ctx.fillStyle = v.oil < 25 ? PALETTE.danger : '#e4572e';
  roundRect(ctx, PANEL.x + 18, y - 18, (PANEL.w - 36) * Math.min(1, v.oil / 100), 9, 4); ctx.fill();

  y += 6;
  ctx.fillStyle = '#3a2c10';
  ctx.font = '700 14px Georgia, serif';
  ctx.fillText('THE WAY OUT', PANEL.x + 18, y);
  y += 20;
  const goals = [];
  if (v.gate >= 0) {
    goals.push([v.hasKey, 'Find the brass key (a dead end hides it)']);
    goals.push([v.gateOpen, 'Open the tide-gate on the route']);
  }
  goals.push([false, 'Reach the glowing drowned stair ↑']);
  goals.push([pct >= 60, `Chart 60% of the vault (${pct}%)`]);
  for (const [done, text] of goals) {
    ctx.fillStyle = done ? '#1d7a4f' : '#3a2c10';
    ctx.font = '700 14px Georgia, serif';
    ctx.fillText(done ? '✓' : '○', PANEL.x + 18, y);
    ctx.font = '14px Georgia, serif';
    ctx.fillText(text, PANEL.x + 40, y);
    y += 18;
  }

  y += 2;
  ctx.strokeStyle = 'rgba(107,83,46,.4)';
  ctx.beginPath(); ctx.moveTo(PANEL.x + 18, y); ctx.lineTo(PANEL.x + PANEL.w - 18, y); ctx.stroke();
  y += 18;
  ctx.fillStyle = '#4a3a14';
  ctx.font = 'italic 12.5px Georgia, serif';
  let logLines = 0;
  for (const line of v.log.slice(-2)) {
    for (const wrapped of wrapText(ctx, line, PANEL.w - 36)) {
      if (logLines >= 3 || y > PANEL.y + PANEL.h - 12) break;
      ctx.fillText(wrapped, PANEL.x + 18, y);
      y += 16;
      logLines++;
    }
  }
}

function drawMinimap(ctx, v, x, y, w, h) {
  ctx.fillStyle = '#0b2229';
  roundRect(ctx, x, y, w, h, 8); ctx.fill();
  const cell = Math.min(w / v.cols, h / v.rows);
  const ox = x + (w - cell * v.cols) / 2, oy = y + (h - cell * v.rows) / 2;
  for (let cy = 0; cy < v.rows; cy++) {
    for (let cx = 0; cx < v.cols; cx++) {
      const i = cy * v.cols + cx;
      if (!v.explored[i]) continue;
      ctx.fillStyle = '#e8d9b0';
      ctx.fillRect(ox + cx * cell, oy + cy * cell, cell - 0.5, cell - 0.5);
      ctx.strokeStyle = '#175263';
      ctx.lineWidth = Math.max(1, cell * 0.16);
      const px = ox + cx * cell, py = oy + cy * cell, walls = v.walls[i];
      ctx.beginPath();
      if (walls & 1) { ctx.moveTo(px, py); ctx.lineTo(px + cell, py); }
      if (walls & 2) { ctx.moveTo(px + cell, py); ctx.lineTo(px + cell, py + cell); }
      if (walls & 4) { ctx.moveTo(px, py + cell); ctx.lineTo(px + cell, py + cell); }
      if (walls & 8) { ctx.moveTo(px, py); ctx.lineTo(px, py + cell); }
      ctx.stroke();
    }
  }
  const dot = (i, colour, r) => {
    ctx.fillStyle = colour;
    ctx.beginPath();
    ctx.arc(ox + (cellX(v.cols, i) + 0.5) * cell, oy + (cellY(v.cols, i) + 0.5) * cell, r, 0, Math.PI * 2);
    ctx.fill();
  };
  if (v.key >= 0 && !v.hasKey && (v.explored[v.key] || v.hasCompass)) dot(v.key, '#f0c75e', cell * 0.34);
  if (v.gate >= 0 && !v.gateOpen && (v.explored[v.gate] || v.hasCompass)) dot(v.gate, '#8a6414', cell * 0.36);
  for (const hound of v.hounds) if (v.explored[hound.at]) dot(hound.at, '#232a30', cell * 0.32);
  // The stair always glows on the chart: the way out is marked.
  dot(v.exit, '#f0c75e', cell * 0.42);
  ctx.fillStyle = '#7a5a1e';
  ctx.font = `700 ${Math.max(9, cell * 0.8)}px Georgia, serif`;
  ctx.textAlign = 'center';
  ctx.fillText('↑', ox + (cellX(v.cols, v.exit) + 0.5) * cell, oy + (cellY(v.cols, v.exit) + 0.55) * cell);
  dot(v.player, '#e4572e', cell * 0.4);
  ctx.strokeStyle = '#f4ecd8';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.arc(ox + (cellX(v.cols, v.player) + 0.5) * cell, oy + (cellY(v.cols, v.player) + 0.5) * cell, cell * 0.4, 0, Math.PI * 2);
  ctx.stroke();
  ctx.textAlign = 'left';
}

function wrapText(ctx, text, maxWidth) {
  const words = text.split(' ');
  const lines = [];
  let line = '';
  for (const word of words) {
    const trial = line ? `${line} ${word}` : word;
    if (ctx.measureText(trial).width > maxWidth && line) { lines.push(line); line = word; }
    else line = trial;
  }
  if (line) lines.push(line);
  return lines;
}

function drawFooter(ctx, run, ui) {
  ctx.fillStyle = '#9fc3c9';
  ctx.font = '15px Georgia, serif';
  ctx.textAlign = 'left';
  ctx.fillText('WASD / arrows move · click a corridor and Wren walks there · hover previews the route', 24, 672);
  ctx.fillText('R retry vault · N new chart (seed) · P pause · H help · M mute', 24, 696);
  ctx.textAlign = 'right';
  ctx.fillText(`seed ${run.seed}${ui.muted ? ' · muted' : ''} · vaults charted ${run.vaultsCharted}/7`, 1256, 684);
  ctx.textAlign = 'left';
}

function overlayCard(ctx, title, lines, prompt, colour) {
  ctx.fillStyle = 'rgba(5,18,23,.72)';
  ctx.fillRect(0, 0, 1280, 720);
  ctx.fillStyle = '#e8d9b0';
  roundRect(ctx, 340, 150, 600, 420, 16); ctx.fill();
  ctx.strokeStyle = '#8a6414';
  ctx.lineWidth = 3; ctx.stroke();
  ctx.textAlign = 'center';
  ctx.fillStyle = colour;
  ctx.font = '700 40px Georgia, serif';
  ctx.fillText(title, 640, 212);
  ctx.fillStyle = '#3a2c10';
  ctx.font = '19px Georgia, serif';
  let y = 262;
  for (const line of lines) { ctx.fillText(line, 640, y); y += 30; }
  ctx.fillStyle = '#175263';
  ctx.font = '700 21px Georgia, serif';
  ctx.fillText(prompt, 640, 522);
  ctx.textAlign = 'left';
}

function drawOverlay(ctx, run) {
  const v = run.vault;
  if (run.phase === 'vault-done') {
    const b = v.lastBonus || { base: 0, tideBonus: 0, parBonus: 0 };
    overlayCard(ctx, `${v.spec.name} — CHARTED`, [
      `Stair reached in ${formatTime(v.elapsed)} · ${v.steps} steps (par ${v.par})`,
      `Charted ${exploredPercent(v)}% · chests ${run.chestsFound} · hound shakes ${v.caught}`,
      `Vault +${b.base} · tide bonus +${b.tideBonus}${b.parBonus ? ` · under par +${b.parBonus}` : ''}`,
      `Score ${run.score} — next: ${VAULTS[v.index + 1].name}`,
      VAULTS[v.index + 1].why,
    ], 'Press ENTER or click for the next vault', '#1d7a4f');
  } else if (run.phase === 'won') {
    overlayCard(ctx, 'THE DROWNED STAIR — CLIMBED', [
      'Seven vaults charted. Port Sable can sail the flood now.',
      `Total time ${formatTime(run.totalTime)} · total steps ${run.totalSteps}`,
      `Chests ${run.chestsFound} · final score ${run.score}`,
      ratingFor(run),
      'Old Tam charted six. You charted seven.',
    ], 'Press N or click for a new chart (new seed)', '#8a6414');
  } else if (run.phase === 'drowned') {
    overlayCard(ctx, 'THE TIDE TOOK THE CHART', [
      `${v.spec.name} flooded at ${v.steps} steps, ${exploredPercent(v)}% charted.`,
      `Score held: ${run.score} · vaults charted ${run.vaultsCharted}/7`,
      'Dead ends cost tide. Hounds cost oil. The key is never far.',
      'Wren dries the lantern and goes back down.',
    ], 'Press ENTER or click to retry this vault', '#b23a1d');
  }
}

function drawHelp(ctx) {
  overlayCard(ctx, 'HOW WREN CHARTS', [
    'Move: WASD / arrow keys, or click a corridor to walk there.',
    'Hover any corridor to preview the route and its step count.',
    'Find the brass key in a dead end; it opens the tide-gate.',
    'Reach the glowing stair before the tide timer empties.',
    'Silt dead ends cost 4s of tide. Hounds shake out lantern oil.',
    'Oil flasks, chests, a compass and sluice-grates reward detours.',
  ], 'Press H to return to the vault', '#175263');
}

function drawPaused(ctx) {
  overlayCard(ctx, 'PAUSED — TIDE HELD', [
    'The water waits, this once.',
    'Wren sharpens a pencil and studies the chart.',
  ], 'Press P to resume', '#175263');
}
