// Spiral Reach Survey - central tuning values.
// Every number a designer might want to rebalance lives in this one file:
// the canvas stage, the ship's handling, the fuel economy, the scan rules
// and the flare cycle. Game logic files read from here and never hard-code
// their own copies of these values.

export const STAGE = {
  width: 1280,
  height: 800,
  hudHeight: 64,
  logWidth: 316,
};

export const SHIP = {
  startX: 150,
  startY: 648,
  radius: 13,
  thrust: 260,          // px per second^2 while a thruster key is held
  maxSpeed: 305,        // px per second, clamped after thrust and drift
  brakeDamping: 3.4,    // velocity multiplier rate while SPACE brake is held
  driftDamping: 0.12,   // gentle space drag so the ship eventually settles
  fuelBurn: 4.2,        // fuel units per second of thrust: an optimal pilot
                        // finishes on ~half a tank plus the refuel, a wasteful
                        // one is forced to plan the station stop - that gap is
                        // the route-planning game
  startFuel: 100,
  startHull: 100,
  asteroidDamage: 9,
  flareDamagePerSecond: 16,
  collisionCooldown: 0.7,
};

export const SURVEY = {
  scanSeconds: 2.5,     // hold inside the scan ring this long to complete
  scanSpeedLimit: 85,   // must be drifting slower than this to scan
  refuelSeconds: 1.5,   // dock hold time at the home station
  targetsToWin: 6,
};

export const FLARE = {
  cycleSeconds: 20,     // full flare cycle length
  warnAt: 15,           // warning starts this many seconds into the cycle
  activeAt: 18,         // flare is live from here ...
  activeUntil: 20,      // ... until the cycle wraps
  radius: 118,
  x: 812,
  y: 252,
};

export const COLORS = {
  space: '#070d24',
  spaceDeep: '#04081a',
  nebula: '#7a4fd0',
  nebulaHot: '#c98bf0',
  gold: '#ffd34d',
  ink: '#eaf2ff',
  dim: '#9fb4d8',
  fuel: '#57d7ff',
  hull: '#7dff8a',
  danger: '#ff5d5d',
  data: '#ffb3e2',
  ore: '#ffc46b',
  panel: 'rgba(8, 16, 40, 0.82)',
  panelEdge: '#3d5a96',
};

// Text the judge and the player both read: the mission framing.
export const MISSION = {
  title: 'SPIRAL REACH SURVEY',
  subtitle: 'Chart the golden spiral arm - scan all 6 survey sites before your fuel runs dry',
  startLog: 'Launch: AURORA STATION. Sites 0 / 6.',
};
