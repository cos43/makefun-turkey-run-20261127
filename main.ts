// Turkey Run — the hand-in program (Node 22, standard library only).
// It copies game/ and screenshots/ from this repository into the output
// directory and writes the dossier the gate compares against its own build.
// Run it anywhere with:  mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
// The grader runs it twice; both runs must write the same bytes, so there is
// no clock, no randomness and no network here — only files and the dossier.
import { cpSync, existsSync, mkdirSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-game.ts';

const here = fileURLToPath(new URL('.', import.meta.url));
const outDir = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

function countEntries(dir) {
  let n = 0;
  for (const name of readdirSync(dir)) {
    const p = join(dir, name);
    n += statSync(p).isDirectory() ? countEntries(p) : 1;
  }
  return n;
}

function fail(message) {
  console.error(`main.ts: ${message}`);
  process.exit(1);
}

mkdirSync(outDir, { recursive: true });

const gameDir = join(here, 'game');
if (!existsSync(join(gameDir, 'index.html'))) fail('game/index.html is missing');
cpSync(gameDir, join(outDir, 'game'), { recursive: true });

const shotsDir = join(here, 'screenshots');
const shotsOut = join(outDir, 'screenshots');
mkdirSync(shotsOut, { recursive: true });
if (existsSync(shotsDir)) {
  const shots = readdirSync(shotsDir).filter((f) => !f.startsWith('.'));
  if (shots.length < 3 || shots.length > 4) fail(`expected 3 or 4 screenshots, found ${shots.length}`);
  cpSync(shotsDir, shotsOut, { recursive: true });
} else {
  fail('screenshots/ is missing');
}

// The gate's own caps, so a bad hand-in fails here instead of on the server.
const gameEntries = countEntries(join(outDir, 'game'));
if (gameEntries > 993) fail(`game/ holds ${gameEntries} entries, over the 993 cap`);

writeFileSync(
  join(outDir, 'dossier.json'),
  buildDossier(outDir, {
    text_max_bytes: 163840,
    screenshots: { max: 4, max_bytes: 262144 },
    game_max_files: 993,
    game_max_bytes: 50331648,
    game_path_max_bytes: 1000,
  }),
);

console.log(`main.ts: handed in ${gameEntries} game files + screenshots to ${outDir}`);
