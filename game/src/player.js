// The lantern keeper: smooth continuous movement with circle-vs-bamboo collision,
// sprint stamina, step counting and the explored-tile trail the map fills from.
import { TILE, PLAYER_SPEED, SPRINT_SPEED, PLAYER_RADIUS, clamp } from './config.js';
import { isWall, key } from './maze.js';

export function makePlayer(startTile) {
  return {
    x: (startTile.tx + 0.5) * TILE, y: (startTile.ty + 0.5) * TILE,
    vx: 0, vy: 0, facing: 1, walkPhase: 0, moving: false, sprinting: false,
    stamina: 1, exhausted: false, distance: 0, stepAcc: 0,
    respawn: { x: (startTile.tx + 0.5) * TILE, y: (startTile.ty + 0.5) * TILE },
    invulnerable: 0, lanternSwing: 0,
  };
}

function collides(grid, x, y) {
  const r = PLAYER_RADIUS;
  const x0 = Math.floor((x - r) / TILE), x1 = Math.floor((x + r) / TILE);
  const y0 = Math.floor((y - r) / TILE), y1 = Math.floor((y + r) / TILE);
  for (let ty = y0; ty <= y1; ty++) for (let tx = x0; tx <= x1; tx++) {
    if (!isWall(grid, tx, ty)) continue;
    const nearX = clamp(x, tx * TILE, (tx + 1) * TILE);
    const nearY = clamp(y, ty * TILE, (ty + 1) * TILE);
    if (Math.hypot(x - nearX, y - nearY) < r) return true;
  }
  return false;
}

// Returns true when a footstep sound is due.
export function updatePlayer(p, grid, move, wantSprint, dt) {
  p.sprinting = wantSprint && (move.x || move.y) && !p.exhausted && p.stamina > 0;
  if (p.sprinting) {
    p.stamina = Math.max(0, p.stamina - dt / 2.6);
    if (p.stamina === 0) p.exhausted = true;
  } else {
    p.stamina = Math.min(1, p.stamina + dt / 3.2);
    if (p.exhausted && p.stamina > 0.35) p.exhausted = false;
  }
  const speed = p.sprinting ? SPRINT_SPEED : PLAYER_SPEED;
  const tx = move.x * speed, ty = move.y * speed;
  const ease = 1 - Math.exp(-dt * 14); // smooth accel, no tile hopping
  p.vx += (tx - p.vx) * ease;
  p.vy += (ty - p.vy) * ease;
  const ox = p.x, oy = p.y;
  if (!collides(grid, p.x + p.vx * dt, p.y)) p.x += p.vx * dt; else p.vx = 0;
  if (!collides(grid, p.x, p.y + p.vy * dt)) p.y += p.vy * dt; else p.vy = 0;
  const moved = Math.hypot(p.x - ox, p.y - oy);
  p.moving = moved > 0.4;
  p.distance += moved;
  if (Math.abs(p.vx) > 12) p.facing = Math.sign(p.vx);
  p.walkPhase += moved * 0.055;
  p.lanternSwing += dt * (p.moving ? (p.sprinting ? 9 : 6.5) : 2.2);
  p.invulnerable = Math.max(0, p.invulnerable - dt);
  p.stepAcc += moved;
  if (p.stepAcc >= (p.sprinting ? 52 : 42)) { p.stepAcc = 0; return true; }
  return false;
}

export function playerTile(p) { return { tx: Math.floor(p.x / TILE), ty: Math.floor(p.y / TILE) }; }
export function stepsOf(p) { return Math.floor(p.distance / TILE); }

// Reveal tiles around the keeper: the lantern lights a radius, explored tiles stay
// dimly visible forever — this set is what fills both the world and the minimap.
export function revealAround(explored, grid, px, py, radiusTiles = 3.1) {
  const cx = px / TILE, cy = py / TILE;
  const r = Math.ceil(radiusTiles);
  for (let ty = Math.floor(cy) - r; ty <= Math.floor(cy) + r; ty++) {
    for (let tx = Math.floor(cx) - r; tx <= Math.floor(cx) + r; tx++) {
      if (ty < 0 || tx < 0 || ty >= grid.length || tx >= grid[0].length) continue;
      if (Math.hypot(tx + 0.5 - cx, ty + 0.5 - cy) <= radiusTiles) explored.add(key(tx, ty));
    }
  }
}
