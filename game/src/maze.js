// Procedural bamboo maze: recursive-backtracker carving, a few loops knocked through for
// alternate routes, BFS distances for placing the gate, runes and wisp patrols fairly.
import { TILE, RUNES_PER_LEVEL } from './config.js';
import { shuffle } from './random.js';

export const key = (x, y) => `${x},${y}`;
export const tileCenter = (tx, ty) => ({ x: (tx + 0.5) * TILE, y: (ty + 0.5) * TILE });

export function generateMaze(rng, cols, rows, loops) {
  // grid[y][x] = 1 wall, 0 open. Rooms live on odd coordinates.
  const grid = Array.from({ length: rows }, () => Array(cols).fill(1));
  const stack = [[1, 1]];
  grid[1][1] = 0;
  const dirs = [[2, 0], [-2, 0], [0, 2], [0, -2]];
  while (stack.length) {
    const [cx, cy] = stack[stack.length - 1];
    const options = shuffle(rng, dirs).filter(([dx, dy]) => {
      const nx = cx + dx, ny = cy + dy;
      return nx > 0 && ny > 0 && nx < cols - 1 && ny < rows - 1 && grid[ny][nx] === 1;
    });
    if (!options.length) { stack.pop(); continue; }
    const [dx, dy] = options[0];
    grid[cy + dy / 2][cx + dx / 2] = 0;
    grid[cy + dy][cx + dx] = 0;
    stack.push([cx + dx, cy + dy]);
  }
  // Knock through a few interior walls so the garden has loops, not only dead ends.
  let knocked = 0, guard = 0;
  while (knocked < loops && guard++ < 400) {
    const x = 1 + Math.floor(rng() * (cols - 2));
    const y = 1 + Math.floor(rng() * (rows - 2));
    if (grid[y][x] !== 1) continue;
    const horiz = grid[y][x - 1] === 0 && grid[y][x + 1] === 0;
    const vert = grid[y - 1][x] === 0 && grid[y + 1][x] === 0;
    if (horiz !== vert) { grid[y][x] = 0; knocked++; }
  }
  return grid;
}

// BFS over open tiles from (sx, sy): distance map + parent map for path reconstruction.
export function bfs(grid, sx, sy) {
  const rows = grid.length, cols = grid[0].length;
  const distMap = new Map([[key(sx, sy), 0]]);
  const parent = new Map();
  const queue = [[sx, sy]];
  for (let head = 0; head < queue.length; head++) {
    const [x, y] = queue[head];
    const d = distMap.get(key(x, y));
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const nx = x + dx, ny = y + dy;
      if (nx < 0 || ny < 0 || nx >= cols || ny >= rows) continue;
      if (grid[ny][nx] === 1 || distMap.has(key(nx, ny))) continue;
      distMap.set(key(nx, ny), d + 1);
      parent.set(key(nx, ny), [x, y]);
      queue.push([nx, ny]);
    }
  }
  return { distMap, parent };
}

export function pathTo(parent, sx, sy, tx, ty) {
  const path = [];
  let cur = [tx, ty];
  while (cur && !(cur[0] === sx && cur[1] === sy)) {
    path.push(cur);
    cur = parent.get(key(cur[0], cur[1]));
  }
  if (!cur) return null;
  path.push([sx, sy]);
  return path.reverse();
}

// Build one level: start bottom-left, gate at the farthest reachable tile, runes spread
// over distant dead-ish tiles, wisp patrol anchors far from the start.
export function buildLevel(rng, spec) {
  const grid = generateMaze(rng, spec.cols, spec.rows, spec.loops);
  const start = { tx: 1, ty: spec.rows - 2 };
  const { distMap } = bfs(grid, start.tx, start.ty);
  const open = [];
  for (let y = 0; y < spec.rows; y++) for (let x = 0; x < spec.cols; x++) {
    if (grid[y][x] === 0) open.push({ tx: x, ty: y, d: distMap.get(key(x, y)) ?? 0 });
  }
  const byFar = [...open].sort((a, b) => b.d - a.d);
  const gateTile = byFar[0];
  const maxD = gateTile.d || 1;

  // Runes: far tiles, mutually separated, never on the gate or start.
  const runes = [];
  const candidates = shuffle(rng, open.filter((t) => t.d > maxD * 0.35
    && !(t.tx === gateTile.tx && t.ty === gateTile.ty)
    && !(t.tx === start.tx && t.ty === start.ty)));
  candidates.sort((a, b) => b.d - a.d);
  for (const c of candidates) {
    if (runes.length >= RUNES_PER_LEVEL) break;
    if (runes.every((r) => Math.abs(r.tx - c.tx) + Math.abs(r.ty - c.ty) >= 6)) {
      runes.push({ tx: c.tx, ty: c.ty, taken: false, phase: rng() * Math.PI * 2 });
    }
  }
  while (runes.length < RUNES_PER_LEVEL) { // tiny-maze safety net
    const c = candidates[runes.length] || open[open.length - 1];
    runes.push({ tx: c.tx, ty: c.ty, taken: false, phase: 0 });
  }

  // Wisp anchors: open tiles in the far half, spread apart.
  const anchors = [];
  for (const c of shuffle(rng, open.filter((t) => t.d > maxD * 0.45))) {
    if (anchors.length >= spec.wisps) break;
    if (anchors.every((a) => Math.abs(a.tx - c.tx) + Math.abs(a.ty - c.ty) >= 7)) anchors.push(c);
  }
  while (anchors.length < spec.wisps) anchors.push(byFar[anchors.length + 1] || gateTile);

  return { grid, cols: spec.cols, rows: spec.rows, start, gate: gateTile, runes, anchors, openCount: open.length };
}

export function isWall(grid, tx, ty) {
  if (ty < 0 || tx < 0 || ty >= grid.length || tx >= grid[0].length) return true;
  return grid[ty][tx] === 1;
}
