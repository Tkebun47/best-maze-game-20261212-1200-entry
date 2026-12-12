// Blue guardian wisps: they patrol the maze along BFS paths between far tiles, drifting
// toward the keeper when he strays close. A touch sends him back to his last rune.
import { TILE, dist } from './config.js';
import { bfs, pathTo, tileCenter } from './maze.js';

export function makeWisps(rng, level, speedScale = 1) {
  return level.anchors.map((anchor, i) => {
    const c = tileCenter(anchor.tx, anchor.ty);
    return {
      x: c.x, y: c.y, tx: anchor.tx, ty: anchor.ty,
      path: [], pathIndex: 0, wait: i * 0.7, phase: rng() * Math.PI * 2,
      speed: (62 + i * 9) * speedScale, trail: [], alert: 0,
    };
  });
}

function pickPatrolTarget(rng, level, wisp, playerTilePos) {
  // Prefer a tile a good walk away, sometimes (when alert) the keeper's own tile.
  const { distMap, parent } = bfs(level.grid, wisp.tx, wisp.ty);
  let target = null;
  if (wisp.alert > 0 && playerTilePos) target = playerTilePos;
  else {
    const far = [];
    for (let y = 1; y < level.rows - 1; y++) for (let x = 1; x < level.cols - 1; x++) {
      if (level.grid[y][x] === 0 && (distMap.get(`${x},${y}`) ?? 0) >= 7) far.push({ tx: x, ty: y });
    }
    if (far.length) target = far[Math.floor(rng() * far.length)];
  }
  if (!target) return;
  const path = pathTo(parent, wisp.tx, wisp.ty, target.tx, target.ty);
  if (path && path.length > 1) { wisp.path = path.slice(1); wisp.pathIndex = 0; }
}

export function updateWisps(wisps, rng, level, player, dt, time) {
  const pTile = { tx: Math.floor(player.x / TILE), ty: Math.floor(player.y / TILE) };
  for (const w of wisps) {
    const nearPlayer = dist(w.x, w.y, player.x, player.y) < TILE * 4.2;
    w.alert = nearPlayer ? Math.min(1, w.alert + dt * 1.5) : Math.max(0, w.alert - dt * 0.4);
    w.trail.unshift({ x: w.x, y: w.y });
    if (w.trail.length > 16) w.trail.pop();
    if (w.wait > 0) { w.wait -= dt; continue; }
    if (w.pathIndex >= w.path.length) { pickPatrolTarget(rng, level, w, pTile); w.wait = 0.25; continue; }
    const [tx, ty] = w.path[w.pathIndex];
    const c = tileCenter(tx, ty);
    const bob = Math.sin(time * 2.4 + w.phase) * 3;
    const dx = c.x - w.x, dy = (c.y + bob * 0.2) - w.y;
    const d = Math.hypot(dx, dy);
    const speed = w.speed * (1 + w.alert * 0.55);
    if (d < 5) { w.tx = tx; w.ty = ty; w.pathIndex++; }
    else { w.x += (dx / d) * speed * dt; w.y += (dy / d) * speed * dt; }
    // Re-path toward the keeper while alert so the chase feels alive.
    if (w.alert > 0.6 && Math.random() < dt * 0.5) { w.path = []; w.pathIndex = 0; }
  }
}

export function wispTouchingPlayer(wisps, player) {
  if (player.invulnerable > 0) return null;
  return wisps.find((w) => dist(w.x, w.y, player.x, player.y) < 30) || null;
}
