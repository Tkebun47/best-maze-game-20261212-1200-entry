// LENTERA LABIRIN — a lantern-lit bamboo maze at night.
// Guide the hooded keeper through three procedural gardens: gather 3 light runes to
// open the golden GERBANG FAJAR, dodge the blue guardian wisps, and let your lantern
// fill the map as you explore. Every run is timed and step-counted.
// Controls: WASD/arrows move, Shift sprint, Space/right-click lantern compass,
// left-click marker pin, P/Esc pause, R restart level, M mute.
import { VIEW_W, VIEW_H, TILE, LEVELS, RUNES_PER_LEVEL, COMPASS_TIME, COMPASS_COOLDOWN, WISP_PENALTY, clamp, dist } from './config.js';
import { makeRng } from './random.js';
import { buildLevel, tileCenter } from './maze.js';
import { makePlayer, updatePlayer, stepsOf, revealAround } from './player.js';
import { makeWisps, updateWisps, wispTouchingPlayer } from './wisps.js';
import { drawWorld } from './render.js';
import { drawHud, drawTitle, drawPause, drawLevelComplete, drawResult, TITLE_BTN, NEXT_BTN, AGAIN_BTN, pointInButton } from './hud.js';
import { Input } from './input.js';
import { LanternAudio } from './audio.js';
import { applyShot } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
canvas.width = VIEW_W; canvas.height = VIEW_H;
const statusEl = document.getElementById('status');

const params = new URLSearchParams(location.search);
const shotName = params.get('shot');
let seed = Number(params.get('seed')) || Math.floor(Math.random() * 1e9);

const audio = new LanternAudio();
const input = new Input(canvas, VIEW_W, VIEW_H);
input.onFirstGesture = () => audio.ensure();

const game = {
  phase: 'title', // title | play | pause | levelDone | result
  levelIndex: 0, level: null, player: null, wisps: [], explored: new Set(),
  cam: { x: 0, y: 0 }, time: 0, runTime: 0, levelTime: 0, steps: 0,
  runesGot: 0, gateOpen: false, marker: null, toast: null, muted: false, fog: 0.6,
  compass: { active: 0, cooldown: 0, angle: 0 },
  fireflies: [], leaves: [],
  levelStats: { time: 0, steps: 0, runes: 0 },
  totalTime: 0, totalSteps: 0, totalRunes: 0, stars: 0,
  gateToastAt: -99, rng: makeRng(seed),
  startRun, snapCamera, updateCompassAngle,
};

function announce(text) { if (statusEl) statusEl.textContent = text; }
function toast(text, color = '#ffd34d', seconds = 2.6) {
  game.toast = { text, color, until: game.time + seconds };
}

function scatterParticles() {
  const rng = game.rng, w = game.level.cols * TILE, h = game.level.rows * TILE;
  game.fireflies = Array.from({ length: 46 }, () => ({
    x: rng() * w, y: rng() * h, phase: rng() * Math.PI * 2,
    speed: 0.8 + rng() * 1.6, drift: rng() * Math.PI * 2,
  }));
  game.leaves = Array.from({ length: 26 }, () => ({
    x: rng() * w, y: rng() * h, rot: rng() * Math.PI * 2,
    fall: 14 + rng() * 22, sway: rng() * Math.PI * 2,
  }));
}

function loadLevel(index) {
  game.levelIndex = index;
  const spec = LEVELS[index];
  game.rng = makeRng(seed + index * 7919);
  game.level = buildLevel(game.rng, spec);
  game.player = makePlayer(game.level.start);
  game.wisps = makeWisps(game.rng, game.level, 1 + index * 0.16);
  game.explored = new Set();
  game.runesGot = 0; game.gateOpen = false; game.marker = null;
  game.levelTime = 0; game.fog = spec.fog;
  game.compass = { active: 0, cooldown: 0, angle: 0 };
  revealAround(game.explored, game.level.grid, game.player.x, game.player.y, 3.4);
  scatterParticles();
  snapCamera();
}

function startRun(fromLevel = 0) {
  game.runTime = 0; game.totalTime = 0; game.totalSteps = 0; game.totalRunes = 0; game.stars = 0;
  loadLevel(fromLevel);
  game.phase = 'play';
  toast(`🏮 TINGKAT ${fromLevel + 1} · ${LEVELS[fromLevel].name} — gather ${RUNES_PER_LEVEL} light runes!`, '#ffd34d', 3.2);
  announce(`Level ${fromLevel + 1}, ${LEVELS[fromLevel].name}. Gather three light runes.`);
}

function snapCamera() {
  const w = game.level.cols * TILE, h = game.level.rows * TILE;
  game.cam.x = w <= VIEW_W ? (w - VIEW_W) / 2 : clamp(game.player.x - VIEW_W / 2, 0, w - VIEW_W);
  game.cam.y = h <= VIEW_H ? (h - VIEW_H) / 2 : clamp(game.player.y - VIEW_H / 2, 0, h - VIEW_H);
}

function updateCamera(dt) {
  if (game.camLock) return; // screenshot staging holds a composed frame
  const w = game.level.cols * TILE, h = game.level.rows * TILE;
  const targetX = w <= VIEW_W ? (w - VIEW_W) / 2 : clamp(game.player.x - VIEW_W / 2, 0, w - VIEW_W);
  const targetY = h <= VIEW_H ? (h - VIEW_H) / 2 : clamp(game.player.y - VIEW_H / 2, 0, h - VIEW_H);
  const ease = 1 - Math.exp(-dt * 6);
  game.cam.x += (targetX - game.cam.x) * ease;
  game.cam.y += (targetY - game.cam.y) * ease;
}

function updateCompassAngle() {
  const g = tileCenter(game.level.gate.tx, game.level.gate.ty);
  game.compass.angle = Math.atan2(g.y - game.player.y, g.x - game.player.x);
}

function lightCompass() {
  if (game.phase !== 'play') return;
  if (game.compass.cooldown > 0) { toast(`🧭 Compass recharging… ${Math.ceil(game.compass.cooldown)}s`, '#b8c7b0', 1.2); return; }
  game.compass.active = COMPASS_TIME;
  game.compass.cooldown = COMPASS_COOLDOWN;
  updateCompassAngle();
  audio.compassPing();
  toast('🧭 Lantern compass → GERBANG FAJAR', '#ffd34d', 1.8);
}

function finishLevel() {
  game.levelStats = { time: game.levelTime, steps: stepsOf(game.player), runes: game.runesGot };
  game.totalTime += game.levelTime;
  game.totalSteps += game.levelStats.steps;
  game.totalRunes += game.runesGot;
  audio.levelFanfare();
  if (game.levelIndex >= LEVELS.length - 1) {
    game.stars = game.totalTime <= 300 ? 3 : game.totalTime <= 480 ? 2 : 1;
    game.phase = 'result';
    announce(`Dawn! All levels cleared in ${Math.round(game.totalTime)} seconds.`);
  } else {
    game.phase = 'levelDone';
    announce(`Level ${game.levelIndex + 1} cleared.`);
  }
}

function handleActions() {
  for (const action of input.drainActions()) {
    if (action === 'mute') { game.muted = audio.toggleMute(); continue; }
    if (action === 'pause') {
      if (game.phase === 'play') game.phase = 'pause';
      else if (game.phase === 'pause') game.phase = 'play';
      continue;
    }
    if (action === 'compass') { lightCompass(); continue; }
    if (action === 'restart' && (game.phase === 'play' || game.phase === 'pause')) {
      const keepRun = game.runTime - game.levelTime;
      loadLevel(game.levelIndex);
      game.runTime = keepRun; game.phase = 'play';
      toast('↻ Level restarted — fresh bamboo, same seed', '#b8c7b0');
      continue;
    }
    if (action === 'confirm') {
      if (game.phase === 'title') { audio.ensure(); audio.click(); startRun(0); }
      else if (game.phase === 'levelDone') { audio.click(); loadLevel(game.levelIndex + 1); game.phase = 'play'; toast(`🏮 TINGKAT ${game.levelIndex + 1} · ${LEVELS[game.levelIndex].name}`, '#ffd34d', 3); }
      else if (game.phase === 'result') { seed = Math.floor(Math.random() * 1e9); startRun(0); }
      continue;
    }
    if (action && action.type === 'rightclick') { lightCompass(); continue; }
    if (action && action.type === 'click') {
      audio.ensure();
      if (game.phase === 'title' && pointInButton(TITLE_BTN, action.x, action.y)) { audio.click(); startRun(0); }
      else if (game.phase === 'levelDone' && pointInButton(NEXT_BTN, action.x, action.y)) {
        audio.click(); loadLevel(game.levelIndex + 1); game.phase = 'play';
        toast(`🏮 TINGKAT ${game.levelIndex + 1} · ${LEVELS[game.levelIndex].name}`, '#ffd34d', 3);
      } else if (game.phase === 'result' && pointInButton(AGAIN_BTN, action.x, action.y)) {
        audio.click(); seed = Math.floor(Math.random() * 1e9); startRun(0);
      } else if (game.phase === 'play') {
        // Drop a golden marker pin in the world.
        game.marker = { x: action.x + game.cam.x, y: action.y + game.cam.y };
        audio.click();
        toast('📍 Marker pinned', '#ffd34d', 1.1);
      }
    }
  }
}

function updatePlay(dt) {
  game.runTime += dt; game.levelTime += dt;
  const move = input.moveVector();
  if (updatePlayer(game.player, game.level.grid, move, input.sprinting, dt)) {
    audio.footstep(game.player.sprinting);
  }
  game.steps = stepsOf(game.player);
  revealAround(game.explored, game.level.grid, game.player.x, game.player.y);
  updateWisps(game.wisps, game.rng, game.level, game.player, dt, game.time);
  game.compass.active = Math.max(0, game.compass.active - dt);
  game.compass.cooldown = Math.max(0, game.compass.cooldown - dt);
  if (game.compass.active > 0) updateCompassAngle();
  audio.ambience(dt);

  // Rune pickup.
  for (const rune of game.level.runes) {
    if (rune.taken) continue;
    const c = tileCenter(rune.tx, rune.ty);
    if (dist(game.player.x, game.player.y, c.x, c.y) < 36) {
      rune.taken = true; game.runesGot++;
      game.player.respawn = { x: c.x, y: c.y };
      audio.runeChime(game.runesGot);
      revealAround(game.explored, game.level.grid, c.x, c.y, 4.2);
      if (game.runesGot >= RUNES_PER_LEVEL) {
        game.gateOpen = true;
        audio.gateOpen();
        toast('✦ GERBANG FAJAR IS OPEN! Follow the gold! ✦', '#ffd34d', 3.4);
        announce('All runes gathered. The dawn gate is open.');
      } else {
        toast(`◆ Light rune ${game.runesGot}/${RUNES_PER_LEVEL} — the lantern grows brighter`, '#7dffd4', 2.4);
      }
    }
  }
  // Wisp touch: back to the last rune with a time penalty, never game over.
  const wisp = wispTouchingPlayer(game.wisps, game.player);
  if (wisp) {
    audio.wispSigh();
    game.player.x = game.player.respawn.x; game.player.y = game.player.respawn.y;
    game.player.vx = 0; game.player.vy = 0; game.player.invulnerable = 2.2;
    game.runTime += WISP_PENALTY; game.levelTime += WISP_PENALTY;
    toast(`👻 The wisp sighs you back to your last rune · +${WISP_PENALTY}s`, '#59c2ff', 2.8);
    snapCamera();
  }
  // Gate.
  const gate = tileCenter(game.level.gate.tx, game.level.gate.ty);
  if (dist(game.player.x, game.player.y, gate.x, gate.y) < 42) {
    if (game.gateOpen) finishLevel();
    else if (game.time - game.gateToastAt > 3) {
      game.gateToastAt = game.time;
      toast(`🔒 Sealed — ${RUNES_PER_LEVEL - game.runesGot} light rune(s) still missing`, '#ffb84d', 2.4);
    }
  }
  updateCamera(dt);
}

function updateAmbient(dt) {
  const w = game.level.cols * TILE, h = game.level.rows * TILE;
  for (const f of game.fireflies) {
    f.drift += dt * 0.4;
    f.x += Math.cos(f.drift + f.phase) * 12 * dt;
    f.y += Math.sin(f.drift * 1.3 + f.phase) * 9 * dt;
    f.x = clamp(f.x, 8, w - 8); f.y = clamp(f.y, 8, h - 8);
  }
  for (const leaf of game.leaves) {
    leaf.y += leaf.fall * dt;
    leaf.x += Math.sin(game.time * 1.4 + leaf.sway) * 22 * dt;
    leaf.rot += dt * 1.6;
    if (leaf.y > h + 12) { leaf.y = -12; leaf.x = game.rng() * w; }
  }
}

// Boot: title over a live level-1 garden (or a staged screenshot state).
loadLevel(0);
game.phase = 'title';
if (shotName) applyShot(game, shotName);

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  game.time += dt;
  handleActions();
  if (game.phase === 'play') updatePlay(dt);
  else if (game.phase === 'title') {
    // Gentle title drift across the garden behind the title.
    game.cam.x = clamp(game.cam.x + dt * 14, 0, Math.max(0, game.level.cols * TILE - VIEW_W));
    if (game.cam.x >= game.level.cols * TILE - VIEW_W - 1) game.cam.x = 0;
    updateWisps(game.wisps, game.rng, game.level, game.player, dt, game.time);
  }
  if (game.phase !== 'pause') updateAmbient(dt);
  game.steps = stepsOf(game.player);
  drawWorld(ctx, game);
  if (game.phase === 'title') drawTitle(ctx, game);
  else {
    drawHud(ctx, game);
    if (game.phase === 'pause') drawPause(ctx);
    if (game.phase === 'levelDone') drawLevelComplete(ctx, game);
    if (game.phase === 'result') drawResult(ctx, game);
  }
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

// Small handle for automated play-testing (read state, start runs); not used by the game.
window.__lentera = { game, startRun, loadLevel, LEVELS };
