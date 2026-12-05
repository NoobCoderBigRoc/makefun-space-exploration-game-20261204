// Spiral Reach Survey - heads-up display and full-screen states.
// The top bar carries the resource figures the brief demands (fuel, hull,
// data, ore, sites charted, mission clock) in big high-contrast type. The
// discovery log sits bottom-right. Title, countdown, pause and end screens
// are drawn here too, so render.js only ever paints the world.

import { COLORS, MISSION, STAGE, FLARE } from './config.js';
import { scannedCount } from './scan.js';

function bar(ctx, x, y, w, h, frac, color) {
  ctx.fillStyle = 'rgba(255,255,255,0.14)';
  ctx.fillRect(x, y, w, h);
  ctx.fillStyle = color;
  ctx.fillRect(x, y, w * Math.max(0, Math.min(1, frac)), h);
}

function fmtTime(seconds) {
  const m = Math.floor(seconds / 60);
  const s = Math.floor(seconds % 60);
  return `${m}:${s.toString().padStart(2, '0')}`;
}

export function drawHud(ctx, ship, world, log, elapsed, flarePhase) {
  // Top bar.
  ctx.fillStyle = COLORS.panel;
  ctx.fillRect(0, 0, STAGE.width, STAGE.hudHeight);
  ctx.fillStyle = COLORS.panelEdge;
  ctx.fillRect(0, STAGE.hudHeight - 2, STAGE.width, 2);

  ctx.textAlign = 'left';
  ctx.fillStyle = COLORS.fuel;
  ctx.font = 'bold 21px system-ui, sans-serif';
  ctx.fillText(`FUEL ${Math.ceil(ship.fuel)}`, 18, 30);
  bar(ctx, 18, 38, 150, 10, ship.fuel / 100, ship.fuel < 25 ? COLORS.danger : COLORS.fuel);

  ctx.fillStyle = COLORS.hull;
  ctx.fillText(`HULL ${Math.ceil(ship.hull)}`, 196, 30);
  bar(ctx, 196, 38, 130, 10, ship.hull / 100, ship.hull < 30 ? COLORS.danger : COLORS.hull);

  ctx.fillStyle = COLORS.data;
  ctx.fillText(`DATA ${ship.data}`, 356, 41);
  ctx.fillStyle = COLORS.ore;
  ctx.fillText(`ORE ${ship.ore}`, 496, 41);

  ctx.fillStyle = COLORS.ink;
  ctx.fillText(`SITES ${scannedCount(world)} / 6`, 626, 41);

  ctx.fillStyle = COLORS.gold;
  ctx.fillText(`TIME ${fmtTime(elapsed)}`, 786, 41);

  // Flare countdown chip: the danger is readable from the HUD alone.
  const toFlare = Math.ceil(FLARE.activeAt - flarePhase);
  ctx.textAlign = 'right';
  if (flarePhase >= FLARE.activeAt) {
    ctx.fillStyle = COLORS.danger;
    ctx.fillText('⚠ FLARE LIVE', 1262, 41);
  } else if (flarePhase >= FLARE.warnAt) {
    ctx.fillStyle = COLORS.danger;
    ctx.fillText(`⚠ FLARE IN ${toFlare}`, 1262, 41);
  } else {
    ctx.fillStyle = COLORS.dim;
    ctx.fillText(`FLARE IN ${Math.ceil(FLARE.activeAt - flarePhase)}s`, 1262, 41);
  }
  ctx.textAlign = 'left';

  drawLog(ctx, log);
  drawControlsHint(ctx);
}

// The discovery log: the game's record of what was found, newest last.
function drawLog(ctx, log) {
  const w = STAGE.logWidth;
  const x = STAGE.width - w - 12;
  const y = STAGE.height - 158;
  ctx.fillStyle = COLORS.panel;
  ctx.fillRect(x, y, w, 146);
  ctx.strokeStyle = COLORS.panelEdge;
  ctx.lineWidth = 2;
  ctx.strokeRect(x, y, w, 146);
  ctx.fillStyle = COLORS.gold;
  ctx.font = 'bold 15px system-ui, sans-serif';
  ctx.fillText('DISCOVERY LOG', x + 12, y + 24);
  ctx.font = '13px system-ui, sans-serif';
  log.slice(-5).forEach((line, i) => {
    ctx.fillStyle = i === log.slice(-5).length - 1 ? COLORS.ink : COLORS.dim;
    wrapLine(ctx, line, x + 12, y + 48 + i * 20, w - 24);
  });
}

function wrapLine(ctx, text, x, y, maxW) {
  // Log lines are short by construction; clip rather than wrap mid-word.
  let shown = text;
  while (ctx.measureText(shown).width > maxW && shown.length > 4) shown = shown.slice(0, -2);
  if (shown !== text) shown = `${shown.trimEnd()}…`;
  ctx.fillText(shown, x, y);
}

function drawControlsHint(ctx) {
  ctx.fillStyle = 'rgba(10, 20, 46, 0.72)';
  ctx.fillRect(12, STAGE.height - 40, 560, 28);
  ctx.fillStyle = COLORS.dim;
  ctx.font = 'bold 13px system-ui, sans-serif';
  ctx.fillText('WASD / ARROWS thrust · SPACE brake + scan · P pause · R restart · M mute', 22, STAGE.height - 21);
}

function dimScreen(ctx, alpha) {
  ctx.fillStyle = `rgba(3, 6, 18, ${alpha})`;
  ctx.fillRect(0, 0, STAGE.width, STAGE.height);
}

function centerText(ctx, text, y, font, color) {
  ctx.font = font;
  ctx.fillStyle = color;
  ctx.textAlign = 'center';
  ctx.fillText(text, STAGE.width / 2, y);
  ctx.textAlign = 'left';
}

export function drawTitle(ctx, time) {
  dimScreen(ctx, 0.45);
  centerText(ctx, MISSION.title, 218, 'bold 64px system-ui, sans-serif', COLORS.gold);
  centerText(ctx, MISSION.subtitle, 262, 'bold 21px system-ui, sans-serif', COLORS.ink);
  centerText(ctx, 'Fly the spiral arm. Scan 6 sites: ice mines, a living world, a magma giant,', 330, '19px system-ui, sans-serif', COLORS.dim);
  centerText(ctx, 'a derelict station in the asteroid belt, a gas giant and the far beacon.', 356, '19px system-ui, sans-serif', COLORS.dim);
  centerText(ctx, 'Fuel is finite - AURORA STATION refuels you ONCE. Asteroids and flares cost hull.', 382, '19px system-ui, sans-serif', COLORS.dim);
  // Always rendered (soft pulse only): a screenshot must never catch the
  // launch prompt in its blink-off phase.
  ctx.globalAlpha = 0.82 + 0.18 * Math.sin(time * 3);
  centerText(ctx, 'CLICK OR PRESS ENTER TO LAUNCH', 452, 'bold 26px system-ui, sans-serif', '#ffffff');
  ctx.globalAlpha = 1;
  centerText(ctx, 'Attract mode: the survey ship is flying the route behind this panel', 534, '15px system-ui, sans-serif', COLORS.dim);
}

export function drawCountdown(ctx, count) {
  dimScreen(ctx, 0.25);
  centerText(ctx, count > 0 ? String(count) : 'LAUNCH!', 420, 'bold 120px system-ui, sans-serif', COLORS.gold);
  centerText(ctx, 'Survey run starting…', 478, 'bold 22px system-ui, sans-serif', COLORS.ink);
}

export function drawPaused(ctx) {
  dimScreen(ctx, 0.55);
  centerText(ctx, 'PAUSED', 380, 'bold 56px system-ui, sans-serif', COLORS.ink);
  centerText(ctx, 'Press P to resume · R to restart the survey', 430, 'bold 20px system-ui, sans-serif', COLORS.dim);
}

export function drawEnd(ctx, ship, world, elapsed, won, failReason) {
  dimScreen(ctx, 0.62);
  centerText(ctx, won ? 'SURVEY COMPLETE!' : 'SURVEY FAILED', 268, 'bold 58px system-ui, sans-serif', won ? COLORS.hull : COLORS.danger);
  if (!won) centerText(ctx, failReason, 308, 'bold 21px system-ui, sans-serif', COLORS.ink);
  centerText(ctx, `Sites charted: ${scannedCount(world)} / 6`, 366, 'bold 26px system-ui, sans-serif', COLORS.ink);
  centerText(ctx, `DATA collected: ${ship.data}`, 406, 'bold 24px system-ui, sans-serif', COLORS.data);
  centerText(ctx, `ORE collected: ${ship.ore}`, 442, 'bold 24px system-ui, sans-serif', COLORS.ore);
  centerText(ctx, `Mission time: ${fmtTime(elapsed)} · Hull left: ${Math.ceil(ship.hull)} · Fuel left: ${Math.ceil(ship.fuel)}`, 478, 'bold 20px system-ui, sans-serif', COLORS.dim);
  centerText(ctx, 'CLICK OR PRESS R TO FLY AGAIN', 540, 'bold 24px system-ui, sans-serif', COLORS.gold);
}
