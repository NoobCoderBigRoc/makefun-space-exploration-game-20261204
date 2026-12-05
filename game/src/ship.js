// Spiral Reach Survey - the survey ship.
// Owns the ship's state: position, velocity, heading, fuel, hull and cargo
// totals. Movement maths lives in physics.js; this file only creates and
// resets the ship and applies damage with its brief invulnerability window.

import { SHIP } from './config.js';

export function createShip() {
  return {
    x: SHIP.startX,
    y: SHIP.startY,
    vx: 0,
    vy: 0,
    heading: -Math.PI / 4, // nose pointing up and to the right, toward the arm
    radius: SHIP.radius,
    fuel: SHIP.startFuel,
    hull: SHIP.startHull,
    data: 0,
    ore: 0,
    thrusting: false,
    braking: false,
    damageCooldown: 0,
    scanTargetId: null,
  };
}

export function resetShip(ship) {
  const fresh = createShip();
  Object.assign(ship, fresh);
  return ship;
}

export function speedOf(ship) {
  return Math.sqrt(ship.vx * ship.vx + ship.vy * ship.vy);
}

// Apply damage, respecting the short cooldown so one asteroid cannot
// shred the hull in a single pass. Returns true when damage landed.
export function damageShip(ship, amount) {
  if (ship.damageCooldown > 0) return false;
  ship.hull = Math.max(0, ship.hull - amount);
  ship.damageCooldown = SHIP.collisionCooldown;
  return true;
}

export function isDestroyed(ship) {
  return ship.hull <= 0;
}

export function isOutOfFuel(ship) {
  return ship.fuel <= 0 && speedOf(ship) < 4;
}
