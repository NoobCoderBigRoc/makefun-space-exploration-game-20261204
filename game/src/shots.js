// Spiral Reach Survey - deterministic screenshot scenes.
// The entry's screenshots must be real renders of the game in a browser,
// never edited composites. Loading the game with ?shot=<name> parks it in
// a fixed, seeded mid-game state so each screenshot reproduces exactly:
// cover (exploration in progress), title, scan (a scan mid-way) and finish
// (the completion screen). Normal play never passes a shot parameter.

import { createShip } from './ship.js';
import { logEvent } from './scan.js';

// Apply a named scene to the live game object. `game` is the state bundle
// main.js owns: { mode, world, ship, log, elapsed }.
export function applyShot(game, name) {
  const { world, ship, log } = game;
  if (name === 'title') {
    game.mode = 'title';
    return;
  }
  if (name === 'cover' || name === 'scan') {
    // Two sites already charted, the log shows the voyage so far, and the
    // ship sits in VERDANCE's scan ring with a scan under way.
    const ice = world.sites.find((s) => s.id === 'ice');
    ice.scanned = true;
    ship.data += ice.data;
    ship.ore += ice.ore;
    logEvent(log, `FOUND ${ice.name}: ${ice.note}`);
    const jungle = world.sites.find((s) => s.id === 'jungle');
    // Parked inside the scan ring (ring radius 71) but clear of the planet
    // itself, so the ship reads as its own silhouette beside VERDANCE.
    ship.x = jungle.x - 56;
    ship.y = jungle.y + 30;
    ship.vx = 0;
    ship.vy = 0;
    ship.heading = -0.4;
    ship.fuel = 71;
    ship.hull = 91;
    game.elapsed = 74;
    if (name === 'scan') {
      jungle.scanProgress = 0.62;
      ship.scanTargetId = 'jungle';
      logEvent(log, 'SCANNING VERDANCE: hold position…');
    } else {
      logEvent(log, 'Course set: VERDANCE scan next');
    }
    game.mode = 'play';
    game.staticShot = true; // main.js renders this scene without simulating
    return;
  }
  if (name === 'finish') {
    for (const site of world.sites) {
      site.scanned = true;
      ship.data += site.data;
      ship.ore += site.ore;
    }
    logEvent(log, 'FOUND SPIRAL BEACON: star chart, DATA +60');
    logEvent(log, 'SURVEY COMPLETE - all 6 sites charted');
    ship.x = 1120;
    ship.y = 130;
    ship.fuel = 18;
    ship.hull = 73;
    game.elapsed = 246;
    game.mode = 'finish';
    game.won = true;
    return;
  }
  game.mode = 'title';
}

// A fresh ship for scenes that need one (kept here so main.js stays lean).
export function shotShip() {
  return createShip();
}
