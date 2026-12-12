// Rendering the night garden: mossy stone floor, procedural bamboo walls with falling
// shadows, the golden dawn gate, glowing runes, blue wisps, the hooded keeper with his
// swinging lantern, fireflies, drifting leaves, lantern light and fog-of-exploration.
import { TILE, VIEW_W, VIEW_H, PALETTE as P, clamp } from './config.js';
import { tileHash } from './random.js';
import { key } from './maze.js';

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function drawFloorTile(ctx, tx, ty, sx, sy) {
  const h = tileHash(tx, ty);
  ctx.fillStyle = (tx + ty) % 2 === 0 ? P.floorA : P.floorB;
  ctx.fillRect(sx, sy, TILE, TILE);
  // Moss patches and worn stone slabs, seeded per tile so they never flicker.
  ctx.fillStyle = 'rgba(46,93,58,0.55)';
  ctx.beginPath(); ctx.ellipse(sx + 10 + h * 28, sy + 12 + tileHash(tx, ty, 3) * 24, 11 + h * 8, 6 + h * 4, h * 3, 0, Math.PI * 2); ctx.fill();
  if (h > 0.45) {
    ctx.fillStyle = 'rgba(90,110,98,0.5)';
    roundRect(ctx, sx + 7 + h * 14, sy + 26 + tileHash(tx, ty, 5) * 8, 22, 12, 5); ctx.fill();
    ctx.strokeStyle = 'rgba(20,34,24,0.6)'; ctx.lineWidth = 1; ctx.stroke();
  }
  if (h < 0.3) { // tiny pale flowers catching lantern light
    ctx.fillStyle = 'rgba(255,230,170,0.8)';
    for (let i = 0; i < 3; i++) {
      ctx.beginPath();
      ctx.arc(sx + 8 + tileHash(tx, ty, 10 + i) * 32, sy + 8 + tileHash(tx, ty, 20 + i) * 32, 1.8, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.strokeStyle = 'rgba(8,16,12,0.35)'; ctx.lineWidth = 1;
  ctx.strokeRect(sx + 0.5, sy + 0.5, TILE - 1, TILE - 1);
}

function drawBambooWall(ctx, tx, ty, sx, sy, grid) {
  const h = tileHash(tx, ty, 7);
  // Cast shadow onto the path below/right.
  ctx.fillStyle = 'rgba(2,6,10,0.45)';
  ctx.fillRect(sx + 4, sy + TILE - 6, TILE, 10);
  ctx.fillStyle = '#17301f';
  ctx.fillRect(sx, sy, TILE, TILE);
  // Three bamboo culms per tile with node rings and a lit edge.
  for (let i = 0; i < 3; i++) {
    const bx = sx + 3 + i * 15 + (tileHash(tx, ty, 30 + i) - 0.5) * 3;
    const bw = 12;
    const grad = ctx.createLinearGradient(bx, 0, bx + bw, 0);
    grad.addColorStop(0, P.bambooDark); grad.addColorStop(0.35, P.bamboo);
    grad.addColorStop(0.55, P.bambooLight); grad.addColorStop(1, P.bambooDark);
    ctx.fillStyle = grad;
    roundRect(ctx, bx, sy - 4, bw, TILE + 8, 6); ctx.fill();
    ctx.strokeStyle = 'rgba(18,42,24,0.75)'; ctx.lineWidth = 2;
    for (let n = 0; n < 3; n++) {
      const ny = sy + 8 + n * 16 + tileHash(tx, ty, 40 + i * 3 + n) * 5;
      ctx.beginPath(); ctx.moveTo(bx + 1, ny); ctx.lineTo(bx + bw - 1, ny); ctx.stroke();
    }
  }
  // Leaves spilling over the top where the wall meets open path.
  const belowOpen = ty + 1 < grid.length && grid[ty + 1][tx] === 0;
  if (belowOpen || h > 0.6) {
    ctx.fillStyle = P.leaf;
    for (let i = 0; i < 5; i++) {
      const lx = sx + 6 + tileHash(tx, ty, 50 + i) * 36;
      const ly = sy + 2 + tileHash(tx, ty, 60 + i) * 12;
      ctx.save(); ctx.translate(lx, ly); ctx.rotate(tileHash(tx, ty, 70 + i) * 2.4 - 1.2);
      ctx.beginPath(); ctx.ellipse(0, 0, 9, 3.2, 0, 0, Math.PI * 2); ctx.fill(); ctx.restore();
    }
  }
  // Mossy stone at the base of some walls.
  if (h > 0.72) {
    ctx.fillStyle = P.stone;
    ctx.beginPath(); ctx.ellipse(sx + 12 + h * 22, sy + TILE - 7, 11, 7, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = 'rgba(70,140,80,0.7)';
    ctx.beginPath(); ctx.ellipse(sx + 10 + h * 22, sy + TILE - 11, 8, 4, 0, 0, Math.PI * 2); ctx.fill();
  }
}

export function drawGate(ctx, gx, gy, open, time) {
  const pulse = 0.75 + Math.sin(time * 2.6) * 0.25;
  // Golden glow halo — the way out is worth finding and impossible to miss up close.
  const halo = ctx.createRadialGradient(gx, gy, 6, gx, gy, 105);
  halo.addColorStop(0, `rgba(255,211,77,${open ? 0.55 : 0.30 * pulse})`);
  halo.addColorStop(1, 'rgba(255,211,77,0)');
  ctx.fillStyle = halo;
  ctx.beginPath(); ctx.arc(gx, gy, 105, 0, Math.PI * 2); ctx.fill();
  // Portal light between the pillars.
  const portal = ctx.createLinearGradient(gx, gy - 46, gx, gy + 34);
  portal.addColorStop(0, open ? 'rgba(255,240,190,0.95)' : 'rgba(150,140,110,0.45)');
  portal.addColorStop(1, open ? 'rgba(255,170,60,0.85)' : 'rgba(90,85,70,0.35)');
  ctx.fillStyle = portal;
  roundRect(ctx, gx - 26, gy - 44, 52, 80, 24); ctx.fill();
  if (!open) { // barred while runes are missing
    ctx.strokeStyle = 'rgba(60,45,20,0.85)'; ctx.lineWidth = 5;
    for (const bx of [-16, 0, 16]) { ctx.beginPath(); ctx.moveTo(gx + bx, gy - 42); ctx.lineTo(gx + bx, gy + 34); ctx.stroke(); }
  }
  // Bamboo pillars wrapped in gold bands + double top beam.
  for (const side of [-1, 1]) {
    const px = gx + side * 34;
    const grad = ctx.createLinearGradient(px - 8, 0, px + 8, 0);
    grad.addColorStop(0, P.goldDeep); grad.addColorStop(0.5, P.gold); grad.addColorStop(1, P.goldDeep);
    ctx.fillStyle = grad;
    roundRect(ctx, px - 8, gy - 52, 16, 92, 7); ctx.fill();
    ctx.fillStyle = 'rgba(120,70,10,0.8)';
    for (const by of [-34, -6, 22]) ctx.fillRect(px - 8, gy + by, 16, 4);
  }
  ctx.fillStyle = P.gold;
  roundRect(ctx, gx - 56, gy - 66, 112, 13, 6); ctx.fill();
  ctx.fillStyle = P.goldDeep;
  roundRect(ctx, gx - 46, gy - 48, 92, 9, 4); ctx.fill();
  // Hanging paper lanterns on the beam.
  for (const side of [-1, 1]) {
    const lx = gx + side * 46, ly = gy - 40 + Math.sin(time * 2 + side) * 2;
    ctx.strokeStyle = 'rgba(80,55,15,0.9)'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(lx, gy - 53); ctx.lineTo(lx, ly - 9); ctx.stroke();
    const lg = ctx.createRadialGradient(lx, ly, 1, lx, ly, 15);
    lg.addColorStop(0, '#fff6d8'); lg.addColorStop(1, 'rgba(255,160,50,0.15)');
    ctx.fillStyle = lg;
    ctx.beginPath(); ctx.ellipse(lx, ly, 9, 11, 0, 0, Math.PI * 2); ctx.fill();
  }
  // Name plate.
  ctx.font = 'bold 15px Georgia, serif'; ctx.textAlign = 'center';
  const label = open ? 'GERBANG FAJAR — OPEN' : 'GERBANG FAJAR';
  const w = ctx.measureText(label).width + 22;
  ctx.fillStyle = 'rgba(30,20,5,0.88)';
  roundRect(ctx, gx - w / 2, gy + 44, w, 24, 8); ctx.fill();
  ctx.strokeStyle = P.gold; ctx.lineWidth = 1.5; ctx.stroke();
  ctx.fillStyle = P.gold;
  ctx.fillText(label, gx, gy + 61);
}

export function drawRune(ctx, x, y, time, phase) {
  const bob = Math.sin(time * 2.2 + phase) * 5;
  const halo = ctx.createRadialGradient(x, y + bob, 2, x, y + bob, 46);
  halo.addColorStop(0, 'rgba(125,255,212,0.55)'); halo.addColorStop(1, 'rgba(125,255,212,0)');
  ctx.fillStyle = halo;
  ctx.beginPath(); ctx.arc(x, y + bob, 46, 0, Math.PI * 2); ctx.fill();
  // Ground ring so it reads as a goal, not decoration.
  ctx.strokeStyle = 'rgba(125,255,212,0.75)'; ctx.lineWidth = 2.5;
  ctx.beginPath(); ctx.ellipse(x, y + 18, 20 + Math.sin(time * 3 + phase) * 3, 7, 0, 0, Math.PI * 2); ctx.stroke();
  ctx.save(); ctx.translate(x, y + bob); ctx.rotate(Math.sin(time * 1.6 + phase) * 0.35);
  const grad = ctx.createLinearGradient(0, -20, 0, 20);
  grad.addColorStop(0, '#eafff6'); grad.addColorStop(0.5, P.rune); grad.addColorStop(1, '#1fae86');
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.moveTo(0, -21); ctx.lineTo(13, 0); ctx.lineTo(0, 21); ctx.lineTo(-13, 0);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = '#0d5c46'; ctx.lineWidth = 2; ctx.stroke();
  ctx.fillStyle = '#ffffff';
  ctx.beginPath(); ctx.arc(0, 0, 4, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
}

export function drawWisp(ctx, w, time) {
  // Particle tail.
  w.trail.forEach((t, i) => {
    const a = 0.30 * (1 - i / w.trail.length);
    ctx.fillStyle = `rgba(89,194,255,${a})`;
    ctx.beginPath(); ctx.arc(t.x, t.y + Math.sin(time * 3 + i) * 2, 11 - i * 0.55, 0, Math.PI * 2); ctx.fill();
  });
  const bob = Math.sin(time * 2.8 + w.phase) * 4;
  const halo = ctx.createRadialGradient(w.x, w.y + bob, 2, w.x, w.y + bob, 52);
  halo.addColorStop(0, `rgba(89,194,255,${0.5 + w.alert * 0.3})`); halo.addColorStop(1, 'rgba(89,194,255,0)');
  ctx.fillStyle = halo;
  ctx.beginPath(); ctx.arc(w.x, w.y + bob, 52, 0, Math.PI * 2); ctx.fill();
  // Flame body.
  const grad = ctx.createRadialGradient(w.x, w.y + bob - 4, 2, w.x, w.y + bob, 20);
  grad.addColorStop(0, P.wispCore); grad.addColorStop(0.55, P.wisp); grad.addColorStop(1, 'rgba(30,90,200,0.25)');
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.moveTo(w.x, w.y + bob - 24);
  ctx.quadraticCurveTo(w.x + 16, w.y + bob - 2, w.x + 10, w.y + bob + 13);
  ctx.quadraticCurveTo(w.x, w.y + bob + 20, w.x - 10, w.y + bob + 13);
  ctx.quadraticCurveTo(w.x - 16, w.y + bob - 2, w.x, w.y + bob - 24);
  ctx.fill();
  // Eyes: calm dots, angry slits when alert.
  ctx.fillStyle = '#06263f';
  if (w.alert > 0.5) {
    ctx.strokeStyle = '#06263f'; ctx.lineWidth = 3; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(w.x - 9, w.y + bob - 6); ctx.lineTo(w.x - 2, w.y + bob - 2); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(w.x + 9, w.y + bob - 6); ctx.lineTo(w.x + 2, w.y + bob - 2); ctx.stroke();
  } else {
    ctx.beginPath(); ctx.arc(w.x - 5, w.y + bob - 3, 2.6, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(w.x + 5, w.y + bob - 3, 2.6, 0, Math.PI * 2); ctx.fill();
  }
}

export function drawKeeper(ctx, p, time) {
  const bob = p.moving ? Math.abs(Math.sin(p.walkPhase)) * 3.5 : Math.sin(time * 2) * 1.2;
  const blink = p.invulnerable > 0 && Math.floor(time * 12) % 2 === 0;
  ctx.save();
  if (blink) ctx.globalAlpha = 0.45;
  // Light ring at the feet + soft shadow.
  ctx.strokeStyle = 'rgba(255,184,77,0.65)'; ctx.lineWidth = 2.5;
  ctx.beginPath(); ctx.ellipse(p.x, p.y + 20, 24, 8.5, 0, 0, Math.PI * 2); ctx.stroke();
  ctx.fillStyle = 'rgba(0,0,0,0.45)';
  ctx.beginPath(); ctx.ellipse(p.x, p.y + 21, 17, 6.5, 0, 0, Math.PI * 2); ctx.fill();
  const y = p.y - bob;
  // Cloak body.
  const cloak = ctx.createLinearGradient(p.x, y - 26, p.x, y + 22);
  cloak.addColorStop(0, '#7a4a2b'); cloak.addColorStop(1, '#4a2c17');
  ctx.fillStyle = cloak;
  ctx.beginPath();
  ctx.moveTo(p.x, y - 27);
  ctx.quadraticCurveTo(p.x + 19, y - 12, p.x + 16, y + 20);
  ctx.quadraticCurveTo(p.x, y + 26, p.x - 16, y + 20);
  ctx.quadraticCurveTo(p.x - 19, y - 12, p.x, y - 27);
  ctx.fill();
  ctx.strokeStyle = 'rgba(30,16,6,0.8)'; ctx.lineWidth = 2; ctx.stroke();
  // Gold trim + belt.
  ctx.strokeStyle = P.gold; ctx.lineWidth = 2.5;
  ctx.beginPath(); ctx.moveTo(p.x - 13, y + 15); ctx.quadraticCurveTo(p.x, y + 20, p.x + 13, y + 15); ctx.stroke();
  ctx.fillStyle = '#2c1a0c'; ctx.fillRect(p.x - 12, y + 4, 24, 5);
  ctx.fillStyle = P.gold; ctx.fillRect(p.x - 3, y + 4, 6, 5);
  // Hood and shadowed face with warm eyes.
  ctx.fillStyle = '#8a5a33';
  ctx.beginPath(); ctx.arc(p.x, y - 22, 15, Math.PI * 0.95, Math.PI * 2.05); ctx.fill();
  ctx.fillStyle = '#241407';
  ctx.beginPath(); ctx.ellipse(p.x + p.facing * 2, y - 19, 9.5, 10.5, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#ffd98a';
  ctx.beginPath(); ctx.arc(p.x + p.facing * 2 - 3.5, y - 20, 1.9, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(p.x + p.facing * 2 + 3.5, y - 20, 1.9, 0, Math.PI * 2); ctx.fill();
  // Scarf.
  ctx.fillStyle = '#b8433a';
  roundRect(ctx, p.x - 11, y - 11, 22, 7, 3.5); ctx.fill();
  ctx.fillRect(p.x - p.facing * 13 - 3, y - 6, 6, 13 + Math.sin(p.walkPhase) * 2);
  // Arm + swinging paper lantern on a stick.
  const swing = Math.sin(p.lanternSwing) * 0.38;
  const handX = p.x + p.facing * 15, handY = y - 2;
  const stickEndX = handX + p.facing * 17, stickEndY = handY - 13;
  const lx = stickEndX + Math.sin(swing) * 13, ly = stickEndY + 17 + Math.cos(swing) * 3;
  ctx.strokeStyle = '#5a3a1c'; ctx.lineWidth = 3.5; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(handX, handY); ctx.lineTo(stickEndX, stickEndY); ctx.stroke();
  ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(stickEndX, stickEndY); ctx.lineTo(lx, ly - 12); ctx.stroke();
  const lg = ctx.createRadialGradient(lx, ly, 1, lx, ly, 30);
  lg.addColorStop(0, 'rgba(255,246,216,0.95)'); lg.addColorStop(0.4, 'rgba(255,184,77,0.75)');
  lg.addColorStop(1, 'rgba(255,150,40,0)');
  ctx.fillStyle = lg;
  ctx.beginPath(); ctx.arc(lx, ly, 30, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#ffdf9e';
  ctx.beginPath(); ctx.ellipse(lx, ly, 10.5, 12.5, 0, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#a8641c'; ctx.lineWidth = 1.6;
  for (const off of [-6, 0, 6]) { ctx.beginPath(); ctx.ellipse(lx + off * 0.4, ly, Math.abs(10.5 - Math.abs(off)), 12.5, 0, 0, Math.PI * 2); ctx.stroke(); }
  ctx.fillStyle = '#7a4a12';
  ctx.fillRect(lx - 6, ly - 15, 12, 4); ctx.fillRect(lx - 6, ly + 11, 12, 4);
  ctx.restore();
  return { lanternX: lx, lanternY: ly };
}

// Full world render. game: { level, player, wisps, explored, cam, time, gateOpen,
// marker, compass:{active,angle}, fireflies, leaves, fog }
export function drawWorld(ctx, game) {
  const { level, cam, time } = game;
  ctx.fillStyle = P.night;
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  ctx.save();
  ctx.translate(-cam.x, -cam.y);
  const tx0 = Math.max(0, Math.floor(cam.x / TILE) - 1);
  const ty0 = Math.max(0, Math.floor(cam.y / TILE) - 1);
  const tx1 = Math.min(level.cols - 1, Math.ceil((cam.x + VIEW_W) / TILE) + 1);
  const ty1 = Math.min(level.rows - 1, Math.ceil((cam.y + VIEW_H) / TILE) + 1);
  for (let ty = ty0; ty <= ty1; ty++) for (let tx = tx0; tx <= tx1; tx++) {
    drawFloorTile(ctx, tx, ty, tx * TILE, ty * TILE);
  }
  // Start clearing marker.
  const sc = { x: (level.start.tx + 0.5) * TILE, y: (level.start.ty + 0.5) * TILE };
  ctx.strokeStyle = 'rgba(255,243,214,0.5)'; ctx.lineWidth = 2; ctx.setLineDash([6, 6]);
  ctx.beginPath(); ctx.arc(sc.x, sc.y, 19, 0, Math.PI * 2); ctx.stroke(); ctx.setLineDash([]);
  // Marker pin (mouse click destination).
  if (game.marker) {
    const m = game.marker, bobM = Math.sin(time * 4) * 3;
    ctx.strokeStyle = 'rgba(255,211,77,0.8)'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.ellipse(m.x, m.y, 15, 6, 0, 0, Math.PI * 2); ctx.stroke();
    ctx.fillStyle = P.gold;
    ctx.beginPath();
    ctx.moveTo(m.x, m.y - 2); ctx.lineTo(m.x - 8, m.y - 22 + bobM); ctx.lineTo(m.x + 8, m.y - 22 + bobM);
    ctx.closePath(); ctx.fill();
    ctx.beginPath(); ctx.arc(m.x, m.y - 24 + bobM, 8, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#7a4a12';
    ctx.beginPath(); ctx.arc(m.x, m.y - 24 + bobM, 3.4, 0, Math.PI * 2); ctx.fill();
  }
  for (let ty = ty0; ty <= ty1; ty++) for (let tx = tx0; tx <= tx1; tx++) {
    if (level.grid[ty][tx] === 1) drawBambooWall(ctx, tx, ty, tx * TILE, ty * TILE, level.grid);
  }
  for (const rune of level.runes) {
    if (!rune.taken) drawRune(ctx, (rune.tx + 0.5) * TILE, (rune.ty + 0.5) * TILE, time, rune.phase);
  }
  drawGate(ctx, (level.gate.tx + 0.5) * TILE, (level.gate.ty + 0.5) * TILE, game.gateOpen, time);
  for (const w of game.wisps) drawWisp(ctx, w, time);
  const lantern = drawKeeper(ctx, game.player, time);
  // Compass needle: a pulsing golden arrow orbiting the keeper toward the gate.
  if (game.compass.active > 0) {
    const a = game.compass.angle;
    const ax = game.player.x + Math.cos(a) * 58, ay = game.player.y + Math.sin(a) * 58;
    ctx.save(); ctx.translate(ax, ay); ctx.rotate(a);
    const s = 1 + Math.sin(time * 9) * 0.16;
    ctx.scale(s, s);
    ctx.fillStyle = P.gold;
    ctx.strokeStyle = 'rgba(90,55,5,0.9)'; ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(20, 0); ctx.lineTo(-6, -11); ctx.lineTo(-1, 0); ctx.lineTo(-6, 11);
    ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.restore();
    ctx.strokeStyle = `rgba(255,211,77,${0.35 + Math.sin(time * 9) * 0.2})`; ctx.lineWidth = 2.5;
    ctx.beginPath(); ctx.arc(game.player.x, game.player.y, 58, a - 0.5, a + 0.5); ctx.stroke();
  }
  // Fireflies and falling leaves.
  for (const f of game.fireflies) {
    const tw = 0.35 + 0.65 * Math.abs(Math.sin(time * f.speed + f.phase));
    ctx.fillStyle = `rgba(255,240,170,${tw})`;
    ctx.beginPath(); ctx.arc(f.x, f.y, 2.2, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = `rgba(255,220,120,${tw * 0.25})`;
    ctx.beginPath(); ctx.arc(f.x, f.y, 6, 0, Math.PI * 2); ctx.fill();
  }
  ctx.fillStyle = 'rgba(96,160,90,0.85)';
  for (const leaf of game.leaves) {
    ctx.save(); ctx.translate(leaf.x, leaf.y); ctx.rotate(leaf.rot);
    ctx.beginPath(); ctx.ellipse(0, 0, 7, 2.8, 0, 0, Math.PI * 2); ctx.fill(); ctx.restore();
  }
  // Fog of exploration: unexplored tiles stay dark, explored tiles keep a dim trail,
  // tiles near the lantern are fully lit. This is the map filling in on the main screen.
  const px = game.player.x / TILE, py = game.player.y / TILE;
  for (let ty = ty0; ty <= ty1; ty++) for (let tx = tx0; tx <= tx1; tx++) {
    const d = Math.hypot(tx + 0.5 - px, ty + 0.5 - py);
    let alpha;
    if (d <= 2.2) alpha = 0;
    else if (d <= 3.4) alpha = (d - 2.2) / 1.2 * 0.30;
    else alpha = game.explored.has(key(tx, ty)) ? 0.34 : game.fog;
    if (alpha > 0.01) {
      ctx.fillStyle = `rgba(4,9,20,${alpha})`;
      ctx.fillRect(tx * TILE, ty * TILE, TILE, TILE);
    }
  }
  // Warm lantern light pool.
  const light = ctx.createRadialGradient(lantern.lanternX, lantern.lanternY, 10, lantern.lanternX, lantern.lanternY, 215);
  light.addColorStop(0, 'rgba(255,196,92,0.34)');
  light.addColorStop(0.55, 'rgba(255,170,70,0.14)');
  light.addColorStop(1, 'rgba(255,160,60,0)');
  ctx.fillStyle = light;
  ctx.beginPath(); ctx.arc(lantern.lanternX, lantern.lanternY, 215, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
  // Vignette.
  const vig = ctx.createRadialGradient(VIEW_W / 2, VIEW_H / 2, VIEW_H * 0.42, VIEW_W / 2, VIEW_H / 2, VIEW_H * 0.95);
  vig.addColorStop(0, 'rgba(0,0,0,0)'); vig.addColorStop(1, 'rgba(2,5,12,0.55)');
  ctx.fillStyle = vig;
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
}

export { roundRect, clamp };
