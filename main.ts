// Spiral Reach Survey - entry program (Node 22, standard library only).
// The game itself is the static file set in game/: game/index.html opens in
// desktop Chrome and plays offline, loading only ES modules from game/src.
// This program hands the entry in: it copies game/ and screenshots/ from
// beside this file into the output directory and writes dossier.json there
// with buildDossier from the vendored make.fun library, byte for byte the
// dossier the scorer rebuilds and compares.
// Run it locally the same way the grader does:
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
// Serve the game for play with: node serve.ts  (http://localhost:8080)

import { cpSync, existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, type DossierCaps } from './vendor/makefun-game.ts';

const here = fileURLToPath(new URL('.', import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

// Copy the playable game exactly as it sits in the repository.
mkdirSync(out, { recursive: true });
cpSync(join(here, 'game'), join(out, 'game'), { recursive: true });

// Copy the screenshots (3 or 4, first by name is the cover).
mkdirSync(join(out, 'screenshots'), { recursive: true });
if (existsSync(join(here, 'screenshots'))) {
  cpSync(join(here, 'screenshots'), join(out, 'screenshots'), { recursive: true });
}

// The dossier caps mirror the scorer's gate: screenshot count and size,
// game tree size and path length. buildDossier throws when a cap is
// exceeded, which fails this program before anything is submitted.
const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

const dossier = buildDossier(out, caps);
writeFileSync(join(out, 'dossier.json'), dossier);
console.log(`Spiral Reach Survey handed in: dossier ${dossier.length} bytes -> ${out}`);
