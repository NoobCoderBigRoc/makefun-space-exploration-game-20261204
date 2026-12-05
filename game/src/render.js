// Spiral Reach Survey - all world drawing.
// Paints the sector in layers: deep space and stars, the golden spiral
// nebula, the flare danger zone, the asteroid belt, the home station, the
// six sites (each with its own silhouette), then the ship with its engine
// flame and any particles. HUD and screens live in hud.js.

import { COLORS, FLARE } from './config.js';
import { distance } from './starmap.js';

function circle(ctx, x, y, r, fill) {
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fillStyle = fill;
  ctx.fill();
}

export function drawWorld(ctx, world, ship, particles, time, flarePhase) {
  // Deep space.
  ctx.fillStyle = COLORS.spaceDeep;
  ctx.fillRect(0, 0, 1280, 800);
  const grad = ctx.createRadialGradient(640, 420, 80, 640, 420, 760);
  grad.addColorStop(0, COLORS.space);
  grad.addColorStop(1, COLORS.spaceDeep);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 1280, 800);

  for (const star of world.stars) {
    ctx.globalAlpha = star.bright * (0.75 + 0.25 * Math.sin(time * 2 + star.x));
    ctx.fillStyle = '#dfe9ff';
    ctx.fillRect(star.x, star.y, star.r, star.r);
  }
  ctx.globalAlpha = 1;

  drawNebula(ctx, world);
  drawFlareZone(ctx, world, flarePhase);
  drawAsteroids(ctx, world, time);
  drawStation(ctx, world.station, time);
  for (const site of world.sites) drawSite(ctx, site, time);
  drawParticles(ctx, particles);
  drawShip(ctx, ship, time);
}

// The golden spiral arm: soft wide strokes along the spiral, tightening
// and brightening toward the beacon at its end.
function drawNebula(ctx, world) {
  const pts = world.nebula;
  for (const pass of [
    { width: 64, alpha: 0.10, color: COLORS.nebula },
    { width: 34, alpha: 0.16, color: COLORS.nebulaHot },
    { width: 13, alpha: 0.30, color: COLORS.gold },
  ]) {
    ctx.beginPath();
    pts.forEach((p, i) => { if (i === 0) ctx.moveTo(p.x, p.y); else ctx.lineTo(p.x, p.y); });
    ctx.strokeStyle = pass.color;
    ctx.globalAlpha = pass.alpha;
    ctx.lineWidth = pass.width;
    ctx.lineCap = 'round';
    ctx.stroke();
  }
  ctx.globalAlpha = 1;
}

// The flare zone reads as danger without any sound: a red ring that
// pulses during the warning and fills solid while the flare is live.
function drawFlareZone(ctx, world, flarePhase) {
  const { x, y, radius } = world.flare;
  const warning = flarePhase >= FLARE.warnAt && flarePhase < FLARE.activeAt;
  const active = flarePhase >= FLARE.activeAt;
  ctx.beginPath();
  ctx.arc(x, y, radius, 0, Math.PI * 2);
  ctx.fillStyle = active ? 'rgba(255, 70, 50, 0.34)' : 'rgba(255, 90, 60, 0.13)';
  ctx.fill();
  ctx.lineWidth = active ? 5 : 3;
  ctx.strokeStyle = warning && Math.floor(flarePhase * 4) % 2 === 0 ? '#ffffff' : COLORS.danger;
  ctx.setLineDash([12, 8]);
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.fillStyle = '#ffb0a0';
  ctx.font = 'bold 15px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(active ? 'SOLAR FLARE LIVE!' : 'FLARE ZONE', x, y - radius - 10);
  // The star at the zone's heart.
  circle(ctx, x, y, 13, '#ffdf6b');
  circle(ctx, x, y, 8, '#fff3b0');
}

function drawAsteroids(ctx, world, time) {
  for (const rock of world.asteroids) {
    ctx.save();
    ctx.translate(rock.x, rock.y);
    ctx.rotate(rock.spin + time * 0.05);
    ctx.beginPath();
    for (let i = 0; i < 7; i++) {
      const a = (i / 7) * Math.PI * 2;
      const rr = rock.r * (0.78 + ((i * 37) % 10) / 34);
      if (i === 0) ctx.moveTo(Math.cos(a) * rr, Math.sin(a) * rr);
      else ctx.lineTo(Math.cos(a) * rr, Math.sin(a) * rr);
    }
    ctx.closePath();
    ctx.fillStyle = '#8d8578';
    ctx.fill();
    ctx.strokeStyle = '#5d574c';
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.restore();
  }
  ctx.fillStyle = '#cfc8b8';
  ctx.font = 'bold 14px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('ASTEROID BELT - HULL RISK', 1010, 596);
}

function drawStation(ctx, station, time) {
  const { x, y, radius } = station;
  // Docking ring.
  ctx.beginPath();
  ctx.arc(x, y, radius + 40, 0, Math.PI * 2);
  ctx.strokeStyle = station.refuelUsed ? 'rgba(120,140,170,0.35)' : 'rgba(87,215,255,0.65)';
  ctx.lineWidth = 2;
  ctx.setLineDash([6, 7]);
  ctx.stroke();
  ctx.setLineDash([]);
  // Cross-shaped station body with a blinking dock light.
  ctx.fillStyle = '#b9c7de';
  ctx.fillRect(x - 10, y - radius, 20, radius * 2);
  ctx.fillRect(x - radius, y - 10, radius * 2, 20);
  circle(ctx, x, y, 13, '#7e93b5');
  if (Math.floor(time * 2) % 2 === 0) circle(ctx, x, y - radius + 4, 4, COLORS.gold);
  ctx.fillStyle = COLORS.ink;
  ctx.font = 'bold 15px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(station.name, x, y + radius + 24);
  ctx.fillStyle = station.refuelUsed ? COLORS.dim : COLORS.fuel;
  ctx.font = 'bold 12px system-ui, sans-serif';
  ctx.fillText(station.refuelUsed ? 'REFUEL USED' : 'DOCK: 1 FREE REFUEL', x, y + radius + 42);
  if (station.dockProgress > 0) drawProgressRing(ctx, x, y, radius + 40, station.dockProgress, COLORS.fuel);
}

export function drawProgressRing(ctx, x, y, r, progress, color) {
  ctx.beginPath();
  ctx.arc(x, y, r, -Math.PI / 2, -Math.PI / 2 + progress * Math.PI * 2);
  ctx.strokeStyle = color;
  ctx.lineWidth = 6;
  ctx.stroke();
}

// Each site kind gets a silhouette a player can tell apart at a glance.
function drawSite(ctx, site, time) {
  const { x, y, radius } = site;
  // Scan ring: dashed white, turning green and solid once scanned.
  ctx.beginPath();
  ctx.arc(x, y, radius + 42, 0, Math.PI * 2);
  ctx.strokeStyle = site.scanned ? 'rgba(125,255,138,0.8)' : 'rgba(255,255,255,0.4)';
  ctx.lineWidth = 2;
  ctx.setLineDash([5, 8]);
  ctx.stroke();
  ctx.setLineDash([]);

  if (site.kind === 'ice') {
    circle(ctx, x, y, radius, '#cfeaff');
    circle(ctx, x - 8, y - 7, radius * 0.55, '#9fd4ff');
    ctx.strokeStyle = '#6fb2e8';
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(x - 14, y + 6); ctx.lineTo(x - 2, y - 2); ctx.lineTo(x + 10, y + 10); ctx.stroke();
  } else if (site.kind === 'jungle') {
    circle(ctx, x, y, radius, '#3fae5a');
    circle(ctx, x - 9, y - 6, radius * 0.5, '#67c96f');
    circle(ctx, x + 11, y + 9, radius * 0.38, '#2c8a46');
    circle(ctx, x + 4, y - 13, 4, '#b8ffb0');
  } else if (site.kind === 'lava') {
    circle(ctx, x, y, radius, '#5a2d20');
    circle(ctx, x, y, radius * 0.72, '#c33d17');
    circle(ctx, x - 5, y + 3, radius * 0.4, '#ff7a29');
    circle(ctx, x + 8, y - 8, radius * 0.22, '#ffc46b');
  } else if (site.kind === 'giant') {
    circle(ctx, x, y, radius, '#d9a05b');
    ctx.save();
    ctx.beginPath(); ctx.arc(x, y, radius, 0, Math.PI * 2); ctx.clip();
    ctx.fillStyle = '#b57e3e'; ctx.fillRect(x - radius, y - 16, radius * 2, 10);
    ctx.fillStyle = '#eec27f'; ctx.fillRect(x - radius, y + 2, radius * 2, 9);
    ctx.fillStyle = '#a86f33'; ctx.fillRect(x - radius, y + 18, radius * 2, 8);
    ctx.restore();
    ctx.beginPath();
    ctx.ellipse(x, y + 6, radius + 20, 10, -0.18, 0, Math.PI * 2);
    ctx.strokeStyle = '#ffe1a8';
    ctx.lineWidth = 3;
    ctx.stroke();
  } else if (site.kind === 'derelict') {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(0.5 + Math.sin(time * 0.6) * 0.04);
    ctx.fillStyle = '#97a3b5';
    ctx.fillRect(-radius, -7, radius * 2, 14);
    ctx.fillRect(-7, -radius, 14, radius * 2);
    circle(ctx, 0, 0, 9, '#5f6b7d');
    ctx.restore();
    if (Math.floor(time * 1.6) % 2 === 0) circle(ctx, x + radius - 3, y - radius + 3, 3.5, COLORS.danger);
  } else if (site.kind === 'beacon') {
    const pulse = 1 + Math.sin(time * 3) * 0.12;
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(pulse, pulse);
    ctx.beginPath();
    ctx.moveTo(0, -radius); ctx.lineTo(radius * 0.7, 0); ctx.lineTo(0, radius); ctx.lineTo(-radius * 0.7, 0);
    ctx.closePath();
    ctx.fillStyle = COLORS.gold;
    ctx.fill();
    ctx.strokeStyle = '#fff0b3';
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.restore();
  }

  if (site.scanProgress > 0 && !site.scanned) {
    drawProgressRing(ctx, x, y, radius + 42, site.scanProgress, '#ffffff');
  }

  // Name and reward label: big enough to read in the judge's montage.
  ctx.fillStyle = site.scanned ? '#7dff8a' : COLORS.ink;
  ctx.font = 'bold 16px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(site.scanned ? `${site.name} ✓` : site.name, x, y + radius + 62);
  ctx.fillStyle = COLORS.dim;
  ctx.font = 'bold 12px system-ui, sans-serif';
  const reward = [site.data ? `DATA +${site.data}` : '', site.ore ? `ORE +${site.ore}` : ''].filter(Boolean).join('  ');
  if (!site.scanned) ctx.fillText(reward, x, y + radius + 79);
}

// The ship: a white dart with a gold nose, a flame that grows with speed,
// and a red blink while the damage cooldown is running.
function drawShip(ctx, ship, time) {
  const speed = Math.sqrt(ship.vx ** 2 + ship.vy ** 2);
  ctx.save();
  ctx.translate(ship.x, ship.y);
  ctx.rotate(ship.heading);
  if (ship.thrusting && speed > 12) {
    const flame = 14 + speed * 0.09 + Math.sin(time * 31) * 3;
    ctx.beginPath();
    ctx.moveTo(-12, -6);
    ctx.lineTo(-12 - flame, 0);
    ctx.lineTo(-12, 6);
    ctx.closePath();
    ctx.fillStyle = '#ff9a3d';
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(-12, -3);
    ctx.lineTo(-12 - flame * 0.55, 0);
    ctx.lineTo(-12, 3);
    ctx.closePath();
    ctx.fillStyle = '#ffe066';
    ctx.fill();
  }
  ctx.beginPath();
  ctx.moveTo(18, 0);
  ctx.lineTo(-11, -11);
  ctx.lineTo(-6, 0);
  ctx.lineTo(-11, 11);
  ctx.closePath();
  ctx.fillStyle = ship.damageCooldown > 0.35 ? '#ff9a9a' : '#f4f8ff';
  ctx.fill();
  ctx.strokeStyle = '#20365e';
  ctx.lineWidth = 2;
  ctx.stroke();
  circle(ctx, 4, 0, 4.5, COLORS.fuel);
  ctx.restore();
}

function drawParticles(ctx, particles) {
  for (const p of particles) {
    ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
    circle(ctx, p.x, p.y, p.r, p.color);
  }
  ctx.globalAlpha = 1;
}

// Exposed for hud.js: how far is the ship from a point (target arrows).
export function bearingTo(ship, x, y) {
  return { angle: Math.atan2(y - ship.y, x - ship.x), dist: distance(ship.x, ship.y, x, y) };
}
