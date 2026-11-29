// main.ts — Tumbleworks entry program (Node 22, standard library only).
// It hands the game in: copies game/ to /output, renders the four screenshots
// headlessly from the game's own code with a seeded, fixed-step simulation
// (so two runs write byte-identical bytes), and writes /output/dossier.json
// with the vendored make.fun library.
//
// Outside the grader, MAKEFUN_OUTPUT_DIR stands in for /output:
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts

import { cpSync, mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DossierError, type DossierCaps } from './vendor/makefun-game.ts';
import { buildShot, SHOT_NAMES } from './game/src/shots.js';
import { drawWorld } from './game/src/render.js';
import { SoftCanvas, encodePng } from './softcanvas.js';

const here = fileURLToPath(new URL('.', import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

mkdirSync(out, { recursive: true });
cpSync(join(here, 'game'), join(out, 'game'), { recursive: true });

// Screenshots: render each deterministic scene with the game's own renderer,
// on a 1280x480 software canvas, and encode as PNG. Seeded RNG, fixed timestep
// and no clock or Math.random anywhere in this path, so both runs agree byte
// for byte.
const shotsDir = join(out, 'screenshots');
mkdirSync(shotsDir, { recursive: true });
for (let i = 0; i < SHOT_NAMES.length; i++) {
  const { world, ui } = buildShot(i);
  const canvas = new SoftCanvas(1280, 480);
  drawWorld(canvas, world, ui);
  writeFileSync(join(shotsDir, SHOT_NAMES[i]), encodePng(canvas));
}

const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};
try {
  writeFileSync(join(out, 'dossier.json'), buildDossier(out, caps));
} catch (err) {
  if (err instanceof DossierError) {
    console.error(`main.ts: no dossier.json written: ${err.message}`);
    process.exitCode = 1;
  } else {
    throw err;
  }
}
