// Moonpetal Garden — a make.fun best-gardening-game entry (Node 22,
// standard library only). This program hands the game in: it copies
// game/ and screenshots/ from beside this file into the output directory
// and writes /output/dossier.json with buildDossier from the kit's
// vendored library. It runs twice and both runs must write identical
// bytes, so nothing here reads the clock, the environment, or randomness.
//
// Outside the grader, MAKEFUN_OUTPUT_DIR stands in for /output:
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts

import { cpSync, existsSync, mkdirSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DossierError } from './vendor/makefun-game.ts';

const repoRoot = fileURLToPath(new URL('.', import.meta.url));
const outDir = resolve(process.env.MAKEFUN_OUTPUT_DIR ?? '/output');
const gameDir = join(repoRoot, 'game');
const shotsDir = join(repoRoot, 'screenshots');

// The gate's own limits, restated here so a bad entry fails loudly in
// our own run instead of silently at grading time.
const dossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

function fail(message) {
  console.error(`main.ts: ${message}`);
  process.exitCode = 1;
}

// Refuse to hand in a game that is not really there.
if (!existsSync(join(gameDir, 'index.html'))) {
  fail('game/index.html is missing — nothing to hand in.');
  process.exit(1);
}
const shotNames = existsSync(shotsDir)
  ? readdirSync(shotsDir).filter((name) => !name.startsWith('.'))
  : [];
if (shotNames.length < 3 || shotNames.length > 4) {
  fail(`screenshots/ must hold 3 or 4 images, found ${shotNames.length}.`);
  process.exit(1);
}
for (const name of shotNames) {
  const bytes = statSync(join(shotsDir, name)).size;
  if (bytes > 262144) {
    fail(`screenshots/${name} is ${bytes} bytes, over the 256 KiB cap.`);
    process.exit(1);
  }
}

mkdirSync(outDir, { recursive: true });
mkdirSync(join(outDir, 'game'), { recursive: true });
mkdirSync(join(outDir, 'screenshots'), { recursive: true });
cpSync(gameDir, join(outDir, 'game'), { recursive: true });
cpSync(shotsDir, join(outDir, 'screenshots'), { recursive: true });

let dossier;
try {
  dossier = buildDossier(outDir, dossierCaps);
} catch (err) {
  if (err instanceof DossierError) {
    fail(`no dossier.json written: ${err.message}`);
    process.exit(1);
  }
  throw err;
}
writeFileSync(join(outDir, 'dossier.json'), dossier);
console.log(`main.ts: wrote ${join(outDir, 'dossier.json')} (${dossier.length} bytes)`);
