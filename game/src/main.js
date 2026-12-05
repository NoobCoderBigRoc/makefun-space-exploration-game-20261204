// Spiral Reach Survey - game loop and state machine.
// States: title (with attract-mode autopilot flying the route behind the
// panel) -> countdown -> play -> paused / finish / failed. This file wires
// the modules together: input feeds physics, physics feeds scanning and
// docking, hazards tick on the flare clock, and render + hud paint it all.

import { FLARE, MISSION, STAGE } from './config.js';
import { createWorld } from './starmap.js';
import { createShip, resetShip, isDestroyed, isOutOfFuel } from './ship.js';
import { stepShip, insideFlare } from './physics.js';
import { createLog, logEvent, stepScan, stepDock, surveyComplete } from './scan.js';
import { createInput } from './input.js';
import { createAudio } from './audio.js';
import { drawWorld } from './render.js';
import { drawHud, drawTitle, drawCountdown, drawPaused, drawEnd } from './hud.js';
import { applyShot } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
canvas.width = STAGE.width;
canvas.height = STAGE.height;
const status = document.getElementById('status');

const input = createInput(canvas);
const audio = createAudio();

const game = {
  mode: 'title',
  world: createWorld(),
  ship: createShip(),
  log: createLog(),
  elapsed: 0,
  countdown: 0,
  lastCount: 4,
  won: false,
  failReason: '',
  flareWarned: false,
};
logEvent(game.log, MISSION.startLog);

const particles = [];
function spawnSparks(x, y, color, count) {
  for (let i = 0; i < count; i++) {
    const a = Math.random() * Math.PI * 2;
    const sp = 30 + Math.random() * 90;
    particles.push({ x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, r: 2 + Math.random() * 2, color, life: 0.55, maxLife: 0.55 });
  }
}
function stepParticles(dt) {
  for (let i = particles.length - 1; i >= 0; i--) {
    const p = particles[i];
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.life -= dt;
    if (p.life <= 0) particles.splice(i, 1);
  }
  // Engine exhaust while thrusting.
  if (game.ship.thrusting && game.mode === 'play') {
    const s = game.ship;
    particles.push({
      x: s.x - Math.cos(s.heading) * 16, y: s.y - Math.sin(s.heading) * 16,
      vx: -s.vx * 0.25 + (Math.random() - 0.5) * 22, vy: -s.vy * 0.25 + (Math.random() - 0.5) * 22,
      r: 2.4, color: '#ffb35c', life: 0.34, maxLife: 0.34,
    });
  }
}

function startRun() {
  game.world = createWorld();
  resetShip(game.ship);
  game.log = createLog();
  logEvent(game.log, MISSION.startLog);
  game.elapsed = 0;
  game.won = false;
  game.failReason = '';
  game.countdown = 3.2;
  game.lastCount = 4;
  game.mode = 'countdown';
  particles.length = 0;
}

function endRun(won, reason) {
  game.won = won;
  game.failReason = reason;
  game.mode = won ? 'finish' : 'failed';
  if (won) audio.win(); else audio.lose();
  if (status) status.textContent = won ? 'Survey complete' : `Survey failed: ${reason}`;
}

// Attract mode: a simple autopilot tours the sites behind the title panel
// so the title screen itself shows real exploration.
const attract = { targetIndex: 0, timer: 0 };
function stepAttract(dt) {
  const ship = game.ship;
  const site = game.world.sites[attract.targetIndex % game.world.sites.length];
  const dx = site.x - ship.x;
  const dy = site.y - ship.y;
  const d = Math.sqrt(dx * dx + dy * dy) || 1;
  if (d < 60) { attract.targetIndex++; return; }
  const fake = { thrustX: dx / d, thrustY: dy / d, brake: d < 110 };
  const fuelBefore = ship.fuel;
  stepShip(ship, game.world, fake, dt);
  ship.fuel = fuelBefore; // the demo never burns the real tank
  ship.hull = 100;
  ship.thrusting = true;
}

function flarePhase() {
  return game.elapsed % FLARE.cycleSeconds;
}

function stepPlay(dt) {
  game.elapsed += dt;
  const axes = input.axes();
  const events = stepShip(game.ship, game.world, { thrustX: axes.x, thrustY: axes.y, brake: input.brake() }, dt);

  if (events.includes('asteroid-hit')) {
    audio.hit();
    spawnSparks(game.ship.x, game.ship.y, '#ffd34d', 10);
    logEvent(game.log, 'HULL HIT: asteroid collision - HULL -9');
  }

  // Scanning and docking both run off the ship's position this frame.
  const scanState = stepScan(game.ship, game.world, game.log, input.scanHeld(), dt);
  if (scanState === 'scanning' && Math.floor(game.elapsed * 3) !== Math.floor((game.elapsed - dt) * 3)) audio.scanTick();
  if (scanState === 'scanned') {
    audio.scanned();
    const site = game.world.sites.find((s) => s.id === game.ship.scanTargetId) || game.world.sites.find((s) => s.scanned);
    if (site) spawnSparks(site.x, site.y, '#7dff8a', 16);
  }
  const dockState = stepDock(game.ship, game.world, game.log, dt);
  if (dockState === 'refuelled') audio.docked();

  // Solar flare: warn once per cycle, then burn any ship caught inside.
  const phase = flarePhase();
  if (phase >= FLARE.warnAt && phase < FLARE.activeAt && !game.flareWarned) {
    game.flareWarned = true;
    audio.warn();
    logEvent(game.log, 'WARNING: flare building - clear red zone!');
  }
  if (phase < FLARE.warnAt) game.flareWarned = false;
  if (phase >= FLARE.activeAt && insideFlare(game.ship, game.world)) {
    game.ship.hull = Math.max(0, game.ship.hull - FLARESecondsDamage(dt));
    if (Math.random() < 0.4) spawnSparks(game.ship.x, game.ship.y, '#ff5d5d', 3);
  }

  audio.engine(Math.sqrt(game.ship.vx ** 2 + game.ship.vy ** 2), game.ship.thrusting);

  if (surveyComplete(game.world)) { endRun(true, ''); return; }
  if (isDestroyed(game.ship)) { endRun(false, 'Your hull was breached - the survey ship broke apart.'); return; }
  if (isOutOfFuel(game.ship)) { endRun(false, 'Out of fuel and adrift - the survey ended in deep space.'); return; }
}

function FLARESecondsDamage(dt) {
  return 16 * dt;
}

function handleClicks() {
  const clicks = input.takeClicks();
  if (!clicks.length) return;
  audio.unlock();
  if (game.mode === 'title') startRun();
  else if (game.mode === 'finish' || game.mode === 'failed') startRun();
}

let lastTs = 0;
let time = 0;
function frame(ts) {
  const dt = Math.min(0.05, lastTs ? (ts - lastTs) / 1000 : 0.016);
  lastTs = ts;
  time += dt;

  handleClicks();

  if (game.mode === 'title') {
    stepAttract(dt);
    if (input.anyConfirm()) { audio.unlock(); startRun(); }
  } else if (game.mode === 'countdown') {
    game.countdown -= dt;
    const count = Math.ceil(game.countdown);
    if (count !== game.lastCount && count >= 0) { game.lastCount = count; audio.countdown(count === 0); }
    if (game.countdown <= 0) game.mode = 'play';
  } else if (game.mode === 'play') {
    if (input.wasPressed('KeyP')) game.mode = 'paused';
    else if (!game.staticShot) stepPlay(dt); // ?shot= scenes stay frozen
  } else if (game.mode === 'paused') {
    if (input.wasPressed('KeyP') || input.anyConfirm()) game.mode = 'play';
    if (input.wasPressed('KeyR')) startRun();
  } else if (game.mode === 'finish' || game.mode === 'failed') {
    if (input.wasPressed('KeyR') || input.anyConfirm()) startRun();
  }
  if (game.mode === 'play' && input.wasPressed('KeyR')) startRun();
  if (input.wasPressed('KeyM')) audio.setMuted(!audio.isMuted());
  input.clearPresses();
  stepParticles(dt);

  drawWorld(ctx, game.world, game.ship, particles, time, game.mode === 'play' || game.mode === 'paused' ? flarePhase() : 4);
  if (game.mode !== 'title') drawHud(ctx, game.ship, game.world, game.log, game.elapsed, flarePhase());
  if (game.mode === 'title') { drawHudTitleless(); drawTitle(ctx, time); }
  if (game.mode === 'countdown') drawCountdown(ctx, Math.ceil(game.countdown));
  if (game.mode === 'paused') drawPaused(ctx);
  if (game.mode === 'finish') drawEnd(ctx, game.ship, game.world, game.elapsed, true, '');
  if (game.mode === 'failed') drawEnd(ctx, game.ship, game.world, game.elapsed, false, game.failReason);

  requestAnimationFrame(frame);
}

// On the title screen the log still shows, so a title screenshot carries
// the mission framing; the HUD bar itself waits for launch.
function drawHudTitleless() {
  // Intentionally minimal: drawTitle paints the title panel over the
  // attract-mode flight; the discovery log is part of that picture.
  const log = game.log;
  if (log.length && status) status.textContent = log[log.length - 1];
}

// Screenshot scenes: ?shot=cover|title|scan|finish parks the game in a
// fixed state (see shots.js). Any other load starts at the title screen.
const shotName = new URLSearchParams(window.location.search).get('shot');
if (shotName) applyShot(game, shotName);

requestAnimationFrame(frame);
