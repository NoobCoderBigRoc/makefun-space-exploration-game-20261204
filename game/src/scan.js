// Spiral Reach Survey - scanning, collecting and the discovery log.
// A site is not collected by flying past it: the ship must be inside the
// site's scan ring, drifting slowly, with SPACE held, for a full scan
// duration. Completed scans pay out data and ore and append a line to the
// discovery log, which is the game's memory of the voyage.

import { SURVEY } from './config.js';
import { speedOf } from './ship.js';
import { distance } from './starmap.js';

export function createLog() {
  return [];
}

export function logEvent(log, text) {
  log.push(text);
  while (log.length > 6) log.shift();
}

export function scannedCount(world) {
  return world.sites.filter((s) => s.scanned).length;
}

// The unscanned site whose scan ring the ship currently sits in, or null.
export function siteInRange(ship, world) {
  for (const site of world.sites) {
    if (site.scanned) continue;
    if (distance(ship.x, ship.y, site.x, site.y) < site.radius + 42) return site;
  }
  return null;
}

// Advance scanning by dt. Returns 'scanned' on the frame a scan completes,
// 'scanning' while one is progressing, otherwise null.
export function stepScan(ship, world, log, holdingScan, dt) {
  const site = siteInRange(ship, world);
  ship.scanTargetId = site ? site.id : null;
  if (!site) return null;
  if (!holdingScan || speedOf(ship) > SURVEY.scanSpeedLimit) {
    site.scanProgress = Math.max(0, site.scanProgress - dt * 0.7);
    return null;
  }
  site.scanProgress += dt / SURVEY.scanSeconds;
  if (site.scanProgress >= 1) {
    site.scanProgress = 1;
    site.scanned = true;
    ship.data += site.data;
    ship.ore += site.ore;
    logEvent(log, `FOUND ${site.name}: ${site.note}`);
    return 'scanned';
  }
  return 'scanning';
}

// Docking at the home station: hold position inside its ring to take the
// one-time refuel. Returns 'refuelled' on completion, 'docking' while the
// dock is progressing, otherwise null.
export function stepDock(ship, world, log, dt) {
  const station = world.station;
  if (station.refuelUsed) return null;
  const near = distance(ship.x, ship.y, station.x, station.y) < station.radius + 40;
  if (!near || speedOf(ship) > SURVEY.scanSpeedLimit) {
    station.dockProgress = Math.max(0, station.dockProgress - dt);
    return null;
  }
  station.dockProgress += dt / SURVEY.refuelSeconds;
  if (station.dockProgress >= 1) {
    station.refuelUsed = true;
    station.dockProgress = 0;
    ship.fuel = 100;
    logEvent(log, 'AURORA STATION: refuelled, FUEL 100');
    return 'refuelled';
  }
  return 'docking';
}

export function surveyComplete(world) {
  return scannedCount(world) >= SURVEY.targetsToWin;
}
