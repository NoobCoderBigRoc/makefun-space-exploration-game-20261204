// Spiral Reach Survey - movement and collision physics.
// Inertia is the feel of this game: the ship accelerates under thrust,
// keeps drifting when the keys come up, and needs its brake to stop inside
// a scan ring. This file steps the ship one frame, burns fuel, bounces it
// off asteroids and the map edge, and reports what it hit.

import { SHIP, STAGE } from './config.js';
import { damageShip, speedOf } from './ship.js';
import { distance } from './starmap.js';

// Advance the ship by dt seconds. `input` carries thrustX / thrustY in
// -1..1 and a brake flag. Returns a list of event strings for the caller
// ('asteroid-hit', 'edge-bump') so main.js can play sounds and spawn sparks.
export function stepShip(ship, world, input, dt) {
  const events = [];
  ship.thrusting = (input.thrustX !== 0 || input.thrustY !== 0) && ship.fuel > 0;
  ship.braking = Boolean(input.brake);

  if (ship.thrusting) {
    const len = Math.sqrt(input.thrustX ** 2 + input.thrustY ** 2) || 1;
    ship.vx += (input.thrustX / len) * SHIP.thrust * dt;
    ship.vy += (input.thrustY / len) * SHIP.thrust * dt;
    ship.fuel = Math.max(0, ship.fuel - SHIP.fuelBurn * dt);
    ship.heading = Math.atan2(input.thrustY, input.thrustX);
  }

  // Braking is strong drag; drifting is a whisper of drag.
  const drag = ship.braking ? SHIP.brakeDamping : SHIP.driftDamping;
  const keep = Math.max(0, 1 - drag * dt);
  ship.vx *= keep;
  ship.vy *= keep;

  // Clamp to the ship's top speed so long burns stay controllable.
  const speed = speedOf(ship);
  if (speed > SHIP.maxSpeed) {
    ship.vx = (ship.vx / speed) * SHIP.maxSpeed;
    ship.vy = (ship.vy / speed) * SHIP.maxSpeed;
  }
  if (!ship.thrusting && speed > 6) {
    ship.heading = Math.atan2(ship.vy, ship.vx);
  }

  ship.x += ship.vx * dt;
  ship.y += ship.vy * dt;

  // The map edge is a soft wall: bounce and bleed a little speed.
  const top = STAGE.hudHeight + ship.radius + 2;
  if (ship.x < ship.radius) { ship.x = ship.radius; ship.vx = Math.abs(ship.vx) * 0.55; events.push('edge-bump'); }
  if (ship.x > STAGE.width - ship.radius) { ship.x = STAGE.width - ship.radius; ship.vx = -Math.abs(ship.vx) * 0.55; events.push('edge-bump'); }
  if (ship.y < top) { ship.y = top; ship.vy = Math.abs(ship.vy) * 0.55; events.push('edge-bump'); }
  if (ship.y > STAGE.height - ship.radius) { ship.y = STAGE.height - ship.radius; ship.vy = -Math.abs(ship.vy) * 0.55; events.push('edge-bump'); }

  // Asteroids: solid grey rocks. The bounce always applies, but hull
  // damage only lands on a real impact - closing on the rock faster than
  // 40 px/s. Resting against a rock or scraping it slowly is free, so a
  // careful pilot can nudge through the belt without bleeding hull.
  for (const rock of world.asteroids) {
    const d = distance(ship.x, ship.y, rock.x, rock.y);
    const minD = rock.r + ship.radius - 2;
    if (d < minD && d > 0.01) {
      const nx = (ship.x - rock.x) / d;
      const ny = (ship.y - rock.y) / d;
      ship.x = rock.x + nx * minD;
      ship.y = rock.y + ny * minD;
      const dot = ship.vx * nx + ship.vy * ny;
      const impactSpeed = -dot;
      ship.vx -= 1.6 * dot * nx;
      ship.vy -= 1.6 * dot * ny;
      if (impactSpeed > 40 && damageShip(ship, SHIP.asteroidDamage)) events.push('asteroid-hit');
    }
  }

  if (ship.damageCooldown > 0) ship.damageCooldown -= dt;
  return events;
}

// Is the ship inside the solar-flare danger circle right now?
export function insideFlare(ship, world) {
  return distance(ship.x, ship.y, world.flare.x, world.flare.y) < world.flare.radius;
}
