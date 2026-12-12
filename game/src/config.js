// LENTERA LABIRIN — shared constants: canvas, tile size, the three levels and the night palette.
export const VIEW_W = 1280;
export const VIEW_H = 720;
export const TILE = 48;

// Three levels, each a bigger bamboo garden. Wisps and fog grow with the maze.
export const LEVELS = [
  { name: 'KEBUN', sub: 'The Garden', cols: 19, rows: 13, wisps: 1, loops: 5, fog: 0.60 },
  { name: 'RUMPUN', sub: 'The Thicket', cols: 25, rows: 17, wisps: 2, loops: 8, fog: 0.66 },
  { name: 'GERBANG FAJAR', sub: 'The Dawn Gate', cols: 31, rows: 21, wisps: 3, loops: 11, fog: 0.72 },
];

export const RUNES_PER_LEVEL = 3;
export const PLAYER_SPEED = 178;      // px/s walking
export const SPRINT_SPEED = 272;      // px/s with Shift while stamina lasts
export const PLAYER_RADIUS = 14;
export const COMPASS_TIME = 2.6;      // seconds the lantern compass needle stays lit
export const COMPASS_COOLDOWN = 6;    // seconds before it can be lit again
export const WISP_PENALTY = 5;        // seconds added when a wisp catches you

export const PALETTE = {
  night: '#050a14', deepBlue: '#0a1626',
  floorA: '#1d3325', floorB: '#243d2a', stone: '#3a4a42', moss: '#2e5d3a',
  bamboo: '#4d8a4f', bambooDark: '#2c5a33', bambooLight: '#7dbb6a', leaf: '#3f7d46',
  lantern: '#ffb84d', lanternCore: '#ffe9b0', gold: '#ffd34d', goldDeep: '#c98a1b',
  wisp: '#59c2ff', wispCore: '#dff4ff', rune: '#7dffd4',
  ink: '#0b1220', paper: '#fff3d6', muted: '#b8c7b0',
};

export function formatTime(seconds) {
  const s = Math.max(0, Math.floor(seconds));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
}
export function clamp(v, lo, hi) { return Math.max(lo, Math.min(hi, v)); }
export function dist(ax, ay, bx, by) { return Math.hypot(bx - ax, by - ay); }
