// Deterministic screenshot staging (?shot=cover|rune|deep|result&seed=N): each shot
// arranges a real mid-run state — keeper on a genuine explored path, minimap partly
// filled, HUD live — so screenshots are honest renders of actual gameplay.
import { TILE } from './config.js';
import { bfs, pathTo, tileCenter } from './maze.js';
import { revealAround } from './player.js';

// Walk the explored trail along the true solution path up to a fraction of it,
// leaving the keeper standing there with the map filled behind him.
function stageOnPath(game, fraction, revealRadius = 2.4) {
  const { level } = game;
  const { parent } = bfs(level.grid, level.start.tx, level.start.ty);
  const path = pathTo(parent, level.start.tx, level.start.ty, level.gate.tx, level.gate.ty) || [];
  // Pick a path point near the fraction but away from maze edges, so the keeper
  // lands mid-screen instead of hiding under the HUD.
  let upto = Math.max(1, Math.floor(path.length * fraction)), bestScore = 1e9;
  path.forEach(([tx, ty], i) => {
    const edge = Math.min(tx, ty, level.cols - 1 - tx, level.rows - 1 - ty);
    const score = Math.abs(i / path.length - fraction) * 3 + (edge < 4 ? (4 - edge) * 0.35 : 0);
    if (score < bestScore) { bestScore = score; upto = i; }
  });
  for (let i = 0; i <= upto && i < path.length; i++) {
    const c = tileCenter(path[i][0], path[i][1]);
    revealAround(game.explored, level.grid, c.x, c.y, revealRadius);
  }
  const [tx, ty] = path[Math.min(upto, path.length - 1)];
  const c = tileCenter(tx, ty);
  game.player.x = c.x; game.player.y = c.y;
  game.player.facing = 1;
  game.snapCamera();
  return path;
}

function placeWispNear(game, index, dxTiles, dyTiles) {
  const w = game.wisps[index];
  if (!w) return;
  // Find the nearest open tile to the desired offset so the wisp never sits in bamboo.
  const ptx = Math.floor(game.player.x / TILE), pty = Math.floor(game.player.y / TILE);
  let best = null, bestD = 1e9;
  for (let y = 1; y < game.level.rows - 1; y++) for (let x = 1; x < game.level.cols - 1; x++) {
    if (game.level.grid[y][x] !== 0) continue;
    const d = Math.hypot(x - (ptx + dxTiles), y - (pty + dyTiles));
    if (d < bestD) { bestD = d; best = { tx: x, ty: y }; }
  }
  const c = tileCenter(best.tx, best.ty);
  w.x = c.x; w.y = c.y; w.tx = best.tx; w.ty = best.ty;
  w.path = []; w.pathIndex = 0; w.wait = 999; w.alert = 0.8;
  w.trail = Array.from({ length: 14 }, (_, i) => ({ x: c.x - i * 5, y: c.y + Math.sin(i) * 3 }));
}

export function applyShot(game, name) {
  if (name === 'cover') {
    // Mid-run in level 2: wide maze, lantern keeper centre, map half filled.
    game.startRun(1);
    stageOnPath(game, 0.42);
    game.level.runes[0].taken = true; game.runesGot = 1;
    game.runTime = 84; game.levelTime = 84; game.player.distance = 96 * TILE;
    placeWispNear(game, 0, 6, -3);
    game.toast = null;
  } else if (name === 'rune') {
    // Keeper about to claim the last rune beside the golden gate, wisp closing in.
    game.startRun(0);
    const { level } = game;
    const { parent } = bfs(level.grid, level.start.tx, level.start.ty);
    const path = pathTo(parent, level.start.tx, level.start.ty, level.gate.tx, level.gate.ty) || [];
    for (const [tx, ty] of path) {
      const c = tileCenter(tx, ty);
      revealAround(game.explored, level.grid, c.x, c.y, 2.6);
    }
    // Put the final rune two tiles before the gate on the solution path.
    const runeTile = path[Math.max(0, path.length - 3)];
    level.runes[2].tx = runeTile[0]; level.runes[2].ty = runeTile[1];
    level.runes[0].taken = true; level.runes[1].taken = true; game.runesGot = 2;
    const playerTile = path[Math.max(0, path.length - 5)];
    const c = tileCenter(playerTile[0], playerTile[1]);
    game.player.x = c.x; game.player.y = c.y; game.player.facing = 1;
    game.runTime = 67; game.levelTime = 67; game.player.distance = 74 * TILE;
    placeWispNear(game, 0, -5, 3);
    game.snapCamera();
    game.cam.y -= 96; // bring the gate and keeper below the objective banner
    game.cam.x = (game.player.x + (level.gate.tx + 0.5) * TILE) / 2 - 640;
    game.cam.x -= 130;
    game.camLock = true;
    game.toast = { text: '◆ One rune left — the gate is near!', until: game.time + 999, color: '#7dffd4' };
  } else if (name === 'deep') {
    // Level 3 thicket: explored trail vs dark unknown, compass needle lit.
    game.startRun(2);
    stageOnPath(game, 0.5, 2.2);
    game.level.runes[0].taken = true; game.level.runes[1].taken = true; game.runesGot = 2;
    game.runTime = 196; game.levelTime = 88; game.player.distance = 231 * TILE;
    game.compass.active = 999; game.compass.cooldown = 3.4;
    game.updateCompassAngle();
    placeWispNear(game, 0, 5, 4);
    placeWispNear(game, 1, -7, -4);
    game.toast = { text: '🧭 Lantern compass → GERBANG FAJAR', until: game.time + 999, color: '#ffd34d' };
  } else if (name === 'result') {
    game.startRun(2);
    stageOnPath(game, 0.85, 3);
    game.level.runes.forEach((r) => { r.taken = true; });
    game.runesGot = 3; game.gateOpen = true;
    game.totalTime = 252; game.totalSteps = 486; game.totalRunes = 9; game.stars = 3;
    game.runTime = 252; game.player.distance = 486 * TILE;
    game.phase = 'result';
    game.toast = null;
  }
  game.phase = name === 'result' ? 'result' : 'play';
}
