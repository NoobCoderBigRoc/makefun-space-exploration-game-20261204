// Spiral Reach Survey - the star map itself.
// Builds one fixed, seeded sector: a golden spiral nebula arm, six survey
// sites with distinct silhouettes and rewards, the home station with its
// one-time refuel, a red solar-flare zone and a grey asteroid belt that
// guards the derelict site. The seed never changes, so every run and every
// screenshot shows the same memorable map.

import { FLARE } from './config.js';

// Small deterministic random generator (mulberry32). Using our own seeded
// generator means the map layout is identical on every machine and the
// entry's screenshots reproduce exactly.
export function makeRng(seed) {
  let state = seed >>> 0;
  return function next() {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// The six survey sites. `kind` selects the silhouette the renderer draws,
// `data` and `ore` are the rewards, `note` is the discovery-log flavour.
export const SITES = [
  {
    id: 'ice', name: 'FROSTVEIL', kind: 'ice', x: 348, y: 528, radius: 27,
    data: 10, ore: 40, note: 'ice minerals, ORE +40',
  },
  {
    id: 'jungle', name: 'VERDANCE', kind: 'jungle', x: 566, y: 408, radius: 29,
    data: 30, ore: 10, note: 'life samples, DATA +30',
  },
  {
    id: 'lava', name: 'EMBERFALL', kind: 'lava', x: 806, y: 356, radius: 26,
    data: 20, ore: 80, note: 'rare metal, ORE +80',
  },
  {
    id: 'derelict', name: 'RELIC STATION', kind: 'derelict', x: 1004, y: 452, radius: 24,
    data: 100, ore: 0, note: 'ancient archive, DATA +100',
  },
  {
    id: 'giant', name: 'HALCYON GIANT', kind: 'giant', x: 1052, y: 176, radius: 43,
    data: 40, ore: 90, note: 'helium-3, ORE +90',
  },
  {
    id: 'beacon', name: 'SPIRAL BEACON', kind: 'beacon', x: 1186, y: 96, radius: 20,
    data: 60, ore: 0, note: 'star chart, DATA +60',
  },
];

export const STATION = { x: 140, y: 648, radius: 30, name: 'AURORA STATION' };

// Points along the golden spiral arm, used to paint the nebula band.
// The arm is a smooth Catmull-Rom curve through the survey route itself -
// station, then site to site, ending at the beacon - so the nebula reads
// as the road the player actually flies, sweeping the whole map.
export function spiralPoints() {
  const route = [
    { x: 96, y: 690 }, { x: 140, y: 648 }, { x: 250, y: 592 },
    { x: 348, y: 528 }, { x: 462, y: 468 }, { x: 566, y: 408 },
    { x: 690, y: 372 }, { x: 806, y: 356 }, { x: 928, y: 292 },
    { x: 1052, y: 176 }, { x: 1186, y: 96 }, { x: 1246, y: 62 },
  ];
  const points = [];
  for (let i = 0; i < route.length - 1; i++) {
    const p0 = route[Math.max(0, i - 1)];
    const p1 = route[i];
    const p2 = route[i + 1];
    const p3 = route[Math.min(route.length - 1, i + 2)];
    for (let j = 0; j < 14; j++) {
      const t = j / 14;
      const t2 = t * t;
      const t3 = t2 * t;
      points.push({
        x: 0.5 * ((2 * p1.x) + (-p0.x + p2.x) * t + (2 * p0.x - 5 * p1.x + 4 * p2.x - p3.x) * t2 + (-p0.x + 3 * p1.x - 3 * p2.x + p3.x) * t3),
        y: 0.5 * ((2 * p1.y) + (-p0.y + p2.y) * t + (2 * p0.y - 5 * p1.y + 4 * p2.y - p3.y) * t2 + (-p0.y + 3 * p1.y - 3 * p2.y + p3.y) * t3),
        t: (i + t) / (route.length - 1),
      });
    }
  }
  points.push({ ...route[route.length - 1], t: 1 });
  return points;
}

// Build the whole world for one run: stars, asteroids and fresh site state.
export function createWorld() {
  const rng = makeRng(20261205);
  const stars = [];
  for (let i = 0; i < 210; i++) {
    stars.push({
      x: Math.floor(rng() * 1280),
      y: 70 + Math.floor(rng() * 720),
      r: rng() < 0.82 ? 1 : 2,
      bright: 0.35 + rng() * 0.65,
    });
  }
  // The asteroid belt: a diagonal grey band guarding the derelict site.
  // Rocks are kept out of a pocket around the derelict itself and away
  // from every other site, so a careful pilot can always dock and scan -
  // the belt threatens the approach, never the destination.
  const derelict = SITES.find((s) => s.id === 'derelict');
  const asteroids = [];
  let placed = 0;
  let guard = 0;
  while (placed < 26 && guard < 4000) {
    guard++;
    const t = rng();
    const rock = {
      x: 862 + t * 320 + (rng() - 0.5) * 100,
      y: 526 - t * 156 + (rng() - 0.5) * 112,
      r: 7 + rng() * 13,
      spin: rng() * Math.PI * 2,
    };
    if (distance(rock.x, rock.y, derelict.x, derelict.y) < 104) continue;
    if (SITES.some((s) => s.id !== 'derelict' && distance(rock.x, rock.y, s.x, s.y) < 84)) continue;
    if (distance(rock.x, rock.y, STATION.x, STATION.y) < 90) continue;
    // Rocks never touch or overlap each other, and the band is thin
    // enough to skirt around its ends, so the belt is a slalom hazard,
    // never a solid wall. Slow scrapes are damage-free (see physics.js),
    // so threading a tight gap is a skill move, not a death sentence.
    if (asteroids.some((o) => distance(rock.x, rock.y, o.x, o.y) < rock.r + o.r + 16)) continue;
    asteroids.push(rock);
    placed++;
  }
  const sites = SITES.map((s) => ({ ...s, scanned: false, scanProgress: 0 }));
  return {
    stars,
    asteroids,
    sites,
    station: { ...STATION, refuelUsed: false, dockProgress: 0 },
    flare: { x: FLARE.x, y: FLARE.y, radius: FLARE.radius },
    nebula: spiralPoints(),
  };
}

// Distance helper shared by physics, scanning and rendering.
export function distance(ax, ay, bx, by) {
  const dx = ax - bx;
  const dy = ay - by;
  return Math.sqrt(dx * dx + dy * dy);
}
