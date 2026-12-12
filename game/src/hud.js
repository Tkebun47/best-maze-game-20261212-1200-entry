// HUD and screens: timer + step counter + rune icons + stamina + compass cooldown,
// the minimap that fills tile by tile as you explore, title / pause / level-complete /
// final-result screens. Everything is drawn big enough to read in a small screenshot.
import { VIEW_W, VIEW_H, PALETTE as P, LEVELS, RUNES_PER_LEVEL, formatTime, clamp } from './config.js';
import { roundRect } from './render.js';
import { key } from './maze.js';

export const TITLE_BTN = { x: VIEW_W / 2 - 150, y: 512, w: 300, h: 62 };
export const NEXT_BTN = { x: VIEW_W / 2 - 150, y: 486, w: 300, h: 60 };
export const AGAIN_BTN = { x: VIEW_W / 2 - 205, y: 540, w: 410, h: 62 };

function panel(ctx, x, y, w, h, alpha = 0.82) {
  ctx.fillStyle = `rgba(7,14,24,${alpha})`;
  roundRect(ctx, x, y, w, h, 14); ctx.fill();
  ctx.strokeStyle = 'rgba(255,211,77,0.55)'; ctx.lineWidth = 1.6; ctx.stroke();
}

function runeIcon(ctx, x, y, lit, time) {
  ctx.save(); ctx.translate(x, y);
  if (lit) {
    const halo = ctx.createRadialGradient(0, 0, 1, 0, 0, 20);
    halo.addColorStop(0, 'rgba(125,255,212,0.7)'); halo.addColorStop(1, 'rgba(125,255,212,0)');
    ctx.fillStyle = halo; ctx.beginPath(); ctx.arc(0, 0, 20, 0, Math.PI * 2); ctx.fill();
  }
  ctx.fillStyle = lit ? P.rune : 'rgba(120,140,130,0.35)';
  ctx.strokeStyle = lit ? '#0d5c46' : 'rgba(150,170,160,0.6)'; ctx.lineWidth = 1.8;
  ctx.beginPath();
  ctx.moveTo(0, -13); ctx.lineTo(9, 0); ctx.lineTo(0, 13); ctx.lineTo(-9, 0);
  ctx.closePath(); ctx.fill(); ctx.stroke();
  ctx.restore();
}

// Minimap: only explored tiles are drawn, so the map visibly fills as you walk.
export function drawMinimap(ctx, game, x, y, w) {
  const { level } = game;
  const cell = Math.min(w / level.cols, 168 / level.rows);
  const mw = cell * level.cols, mh = cell * level.rows;
  panel(ctx, x - 10, y - 34, mw + 20, mh + 46);
  ctx.font = 'bold 15px Georgia, serif'; ctx.textAlign = 'left';
  ctx.fillStyle = P.gold;
  ctx.fillText('PETA · MAP', x, y - 12);
  const pct = Math.round(100 * game.explored.size / (level.cols * level.rows));
  ctx.textAlign = 'right'; ctx.fillStyle = P.muted;
  ctx.fillText(`${pct}% explored`, x + mw, y - 12);
  ctx.fillStyle = 'rgba(10,22,38,0.9)';
  ctx.fillRect(x, y, mw, mh);
  for (let ty = 0; ty < level.rows; ty++) for (let tx = 0; tx < level.cols; tx++) {
    if (!game.explored.has(key(tx, ty))) continue;
    ctx.fillStyle = level.grid[ty][tx] === 1 ? '#2c5a33' : '#c9b98a';
    ctx.fillRect(x + tx * cell, y + ty * cell, Math.ceil(cell), Math.ceil(cell));
  }
  // Gate / runes / wisps appear once their tile has been explored (or compass lit).
  const dot = (tx, ty, color, r) => {
    ctx.fillStyle = color;
    ctx.beginPath(); ctx.arc(x + (tx + 0.5) * cell, y + (ty + 0.5) * cell, r, 0, Math.PI * 2); ctx.fill();
  };
  for (const rune of level.runes) {
    if (!rune.taken && game.explored.has(key(rune.tx, rune.ty))) dot(rune.tx, rune.ty, P.rune, Math.max(3, cell * 0.42));
  }
  if (game.explored.has(key(level.gate.tx, level.gate.ty)) || game.compass.active > 0) {
    dot(level.gate.tx, level.gate.ty, P.gold, Math.max(4, cell * 0.55));
    ctx.strokeStyle = '#fff3d6'; ctx.lineWidth = 1.6;
    ctx.beginPath(); ctx.arc(x + (level.gate.tx + 0.5) * cell, y + (level.gate.ty + 0.5) * cell, Math.max(6, cell * 0.8), 0, Math.PI * 2); ctx.stroke();
  }
  for (const w of game.wisps) {
    const tx = Math.floor(w.x / 48), ty = Math.floor(w.y / 48);
    if (game.explored.has(key(tx, ty))) dot(tx, ty, P.wisp, Math.max(3, cell * 0.4));
  }
  // Keeper: white dot with pulsing ring.
  const px = x + (game.player.x / 48) * cell, py = y + (game.player.y / 48) * cell;
  ctx.fillStyle = '#ffffff';
  ctx.beginPath(); ctx.arc(px, py, Math.max(3.5, cell * 0.45), 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = P.lantern; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.arc(px, py, Math.max(6, cell * 0.8) + Math.sin(game.time * 5) * 1.5, 0, Math.PI * 2); ctx.stroke();
  return { w: mw + 20, h: mh + 46 };
}

export function drawHud(ctx, game) {
  const spec = LEVELS[game.levelIndex];
  // Left panel: level, timer, steps, runes.
  panel(ctx, 16, 14, 330, 118);
  ctx.textAlign = 'left';
  ctx.font = 'bold 19px Georgia, serif'; ctx.fillStyle = P.gold;
  ctx.fillText(`TINGKAT ${game.levelIndex + 1}/3 · ${spec.name}`, 32, 44);
  ctx.font = 'bold 34px Georgia, serif'; ctx.fillStyle = '#ffffff';
  ctx.fillText(`⏱ ${formatTime(game.runTime)}`, 32, 84);
  ctx.font = 'bold 21px Georgia, serif'; ctx.fillStyle = P.paper;
  ctx.fillText(`👣 ${game.steps} steps`, 196, 84);
  ctx.font = 'bold 15px Georgia, serif'; ctx.fillStyle = P.muted;
  ctx.fillText('RUNA CAHAYA', 32, 114);
  for (let i = 0; i < RUNES_PER_LEVEL; i++) {
    runeIcon(ctx, 158 + i * 36, 108, i < game.runesGot, game.time);
  }
  ctx.fillStyle = P.paper; ctx.font = 'bold 17px Georgia, serif';
  ctx.fillText(`${game.runesGot}/${RUNES_PER_LEVEL}`, 272, 114);
  // Stamina + compass bars under the panel.
  panel(ctx, 16, 142, 330, 58, 0.72);
  ctx.font = 'bold 13px Georgia, serif'; ctx.fillStyle = P.muted;
  ctx.fillText('STAMINA (Shift)', 32, 164);
  ctx.fillStyle = 'rgba(255,255,255,0.16)';
  roundRect(ctx, 160, 152, 168, 12, 6); ctx.fill();
  ctx.fillStyle = game.player.exhausted ? '#e05a4d' : '#8fd45e';
  roundRect(ctx, 160, 152, 168 * clamp(game.player.stamina, 0, 1), 12, 6); ctx.fill();
  ctx.fillStyle = P.muted;
  ctx.fillText('KOMPAS (Space)', 32, 190);
  ctx.fillStyle = 'rgba(255,255,255,0.16)';
  roundRect(ctx, 160, 178, 168, 12, 6); ctx.fill();
  const ready = game.compass.cooldown <= 0;
  ctx.fillStyle = ready ? P.gold : '#8a7a4d';
  roundRect(ctx, 160, 178, 168 * (ready ? 1 : 1 - game.compass.cooldown / 6), 12, 6); ctx.fill();
  if (ready) { ctx.fillStyle = '#0b1220'; ctx.font = 'bold 11px Georgia, serif'; ctx.fillText('READY', 222, 188); }
  // Objective banner, top centre.
  const objective = game.gateOpen
    ? '✦ GERBANG FAJAR IS OPEN — reach the golden gate! ✦'
    : `Gather ${RUNES_PER_LEVEL - game.runesGot} more light rune${RUNES_PER_LEVEL - game.runesGot === 1 ? '' : 's'} to open the dawn gate`;
  ctx.font = 'bold 20px Georgia, serif';
  const ow = ctx.measureText(objective).width + 44;
  panel(ctx, VIEW_W / 2 - ow / 2, 14, ow, 44, game.gateOpen ? 0.9 : 0.78);
  ctx.textAlign = 'center';
  ctx.fillStyle = game.gateOpen ? P.gold : P.paper;
  ctx.fillText(objective, VIEW_W / 2, 43);
  // Minimap top-right.
  drawMinimap(ctx, game, VIEW_W - 236, 48, 196);
  // Bottom hint bar.
  panel(ctx, VIEW_W / 2 - 430, VIEW_H - 44, 860, 34, 0.68);
  ctx.font = 'bold 15.5px Georgia, serif'; ctx.fillStyle = P.paper; ctx.textAlign = 'center';
  ctx.fillText('WASD / Arrows move · Shift sprint · Space lantern compass · Click mark · Right-click compass · P pause · R restart · M mute', VIEW_W / 2, VIEW_H - 22);
  // Toast message.
  if (game.toast && game.toast.until > game.time) {
    ctx.font = 'bold 26px Georgia, serif';
    const tw = ctx.measureText(game.toast.text).width + 52;
    panel(ctx, VIEW_W / 2 - tw / 2, 76, tw, 52, 0.92);
    ctx.fillStyle = game.toast.color || P.gold;
    ctx.fillText(game.toast.text, VIEW_W / 2, 111);
  }
  if (game.muted) {
    ctx.font = 'bold 15px Georgia, serif'; ctx.fillStyle = P.muted; ctx.textAlign = 'left';
    ctx.fillText('🔇 muted (M)', 20, VIEW_H - 56);
  }
}

function bigButton(ctx, btn, label, time) {
  const pulse = 1 + Math.sin(time * 3.2) * 0.015;
  ctx.save();
  ctx.translate(btn.x + btn.w / 2, btn.y + btn.h / 2); ctx.scale(pulse, pulse);
  const grad = ctx.createLinearGradient(0, -btn.h / 2, 0, btn.h / 2);
  grad.addColorStop(0, '#ffd34d'); grad.addColorStop(1, '#e09a1f');
  ctx.fillStyle = grad;
  roundRect(ctx, -btn.w / 2, -btn.h / 2, btn.w, btn.h, 16); ctx.fill();
  ctx.strokeStyle = '#7a4a12'; ctx.lineWidth = 3; ctx.stroke();
  ctx.font = 'bold 27px Georgia, serif'; ctx.textAlign = 'center';
  ctx.fillStyle = '#3a2405';
  ctx.fillText(label, 0, 10);
  ctx.restore();
}

export function drawTitle(ctx, game) {
  ctx.fillStyle = 'rgba(3,7,15,0.55)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  ctx.textAlign = 'center';
  ctx.font = 'bold 30px Georgia, serif'; ctx.fillStyle = P.rune;
  ctx.fillText('🏮  A LANTERN-LIT BAMBOO MAZE  🏮', VIEW_W / 2, 108);
  ctx.font = 'bold 92px Georgia, serif';
  ctx.fillStyle = 'rgba(0,0,0,0.6)';
  ctx.fillText('LENTERA LABIRIN', VIEW_W / 2 + 4, 202);
  const grad = ctx.createLinearGradient(0, 120, 0, 205);
  grad.addColorStop(0, '#fff3d6'); grad.addColorStop(0.55, P.gold); grad.addColorStop(1, '#e09a1f');
  ctx.fillStyle = grad;
  ctx.fillText('LENTERA LABIRIN', VIEW_W / 2, 198);
  ctx.font = 'italic 23px Georgia, serif'; ctx.fillStyle = P.paper;
  ctx.fillText('Guide the little keeper through the night garden. Gather 3 light runes,', VIEW_W / 2, 248);
  ctx.fillText('dodge the blue wisps, and reach the golden GERBANG FAJAR before dawn.', VIEW_W / 2, 280);
  panel(ctx, VIEW_W / 2 - 360, 306, 720, 172, 0.88);
  ctx.font = 'bold 20px Georgia, serif'; ctx.fillStyle = P.paper;
  const lines = [
    'WASD / Arrow keys — walk        Shift — sprint (stamina)',
    'Space / Right-click — lantern compass points to the gate',
    'Left-click — drop a golden marker pin',
    'Blue wisp touch — back to your last rune, +5 seconds',
    'Your lantern fills the map as you explore · 3 levels, timed & step-counted',
  ];
  lines.forEach((line, i) => ctx.fillText(line, VIEW_W / 2, 342 + i * 31));
  bigButton(ctx, TITLE_BTN, '▶  MULAI · START', game.time);
  ctx.font = 'bold 16px Georgia, serif'; ctx.fillStyle = P.muted;
  ctx.fillText('or press Enter', VIEW_W / 2, TITLE_BTN.y + TITLE_BTN.h + 30);
}

export function drawPause(ctx) {
  ctx.fillStyle = 'rgba(3,7,15,0.62)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  ctx.textAlign = 'center';
  ctx.font = 'bold 64px Georgia, serif'; ctx.fillStyle = P.paper;
  ctx.fillText('⏸ PAUSED', VIEW_W / 2, 320);
  ctx.font = 'bold 22px Georgia, serif'; ctx.fillStyle = P.muted;
  ctx.fillText('P / Esc resume · R restart level · M mute', VIEW_W / 2, 372);
}

export function drawLevelComplete(ctx, game) {
  ctx.fillStyle = 'rgba(3,7,15,0.55)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  const spec = LEVELS[game.levelIndex];
  panel(ctx, VIEW_W / 2 - 340, 150, 680, 300, 0.94);
  ctx.textAlign = 'center';
  ctx.font = 'bold 54px Georgia, serif'; ctx.fillStyle = P.gold;
  ctx.fillText('✦ TINGKAT SELESAI! ✦', VIEW_W / 2, 228);
  ctx.font = 'bold 26px Georgia, serif'; ctx.fillStyle = P.paper;
  ctx.fillText(`Level ${game.levelIndex + 1} · ${spec.name} cleared`, VIEW_W / 2, 272);
  ctx.font = 'bold 30px Georgia, serif';
  ctx.fillText(`⏱ Time  ${formatTime(game.levelStats.time)}`, VIEW_W / 2, 330);
  ctx.fillText(`👣 Steps  ${game.levelStats.steps}      ◆ Runes  ${game.levelStats.runes}/${RUNES_PER_LEVEL}`, VIEW_W / 2, 378);
  ctx.font = 'italic 20px Georgia, serif'; ctx.fillStyle = P.muted;
  ctx.fillText(`Next: ${LEVELS[game.levelIndex + 1].name} — a bigger garden, more wisps…`, VIEW_W / 2, 420);
  bigButton(ctx, NEXT_BTN, 'LANJUT · NEXT LEVEL ▶', game.time);
}

export function drawResult(ctx, game) {
  ctx.fillStyle = 'rgba(3,7,15,0.58)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  panel(ctx, VIEW_W / 2 - 380, 96, 760, 420, 0.95);
  ctx.textAlign = 'center';
  ctx.font = 'bold 58px Georgia, serif'; ctx.fillStyle = P.gold;
  ctx.fillText('🌅 FAJAR TIBA!', VIEW_W / 2, 178);
  ctx.font = 'bold 24px Georgia, serif'; ctx.fillStyle = P.paper;
  ctx.fillText('Dawn breaks over the bamboo garden — all 3 levels cleared!', VIEW_W / 2, 220);
  // Stars.
  for (let i = 0; i < 3; i++) {
    const x = VIEW_W / 2 + (i - 1) * 92, y = 292;
    ctx.font = '72px Georgia, serif';
    ctx.fillStyle = i < game.stars ? P.gold : 'rgba(150,150,140,0.35)';
    ctx.fillText('★', x, y);
  }
  ctx.font = 'bold 32px Georgia, serif'; ctx.fillStyle = '#ffffff';
  ctx.fillText(`⏱ Total time  ${formatTime(game.totalTime)}`, VIEW_W / 2, 366);
  ctx.fillText(`👣 Total steps  ${game.totalSteps}      ◆ Runes  ${game.totalRunes}/${RUNES_PER_LEVEL * 3}`, VIEW_W / 2, 416);
  ctx.font = 'italic 21px Georgia, serif'; ctx.fillStyle = P.muted;
  ctx.fillText(game.stars === 3 ? 'A flawless lantern run, keeper!' : game.stars === 2 ? 'A fine run — dawn is proud of you.' : 'You made it before sunrise. Try a faster seed!', VIEW_W / 2, 464);
  bigButton(ctx, AGAIN_BTN, '↻ MAIN LAGI · NEW SEED', game.time);
}

export function pointInButton(btn, x, y) {
  return x >= btn.x && x <= btn.x + btn.w && y >= btn.y && y <= btn.y + btn.h;
}
