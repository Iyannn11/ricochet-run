// RICOCHET RUN — main.ts
// Hand-in program for the make.fun arcade game bounty (Node 22, stdlib only).
// Copies game/ and screenshots/ into the output directory and writes
// dossier.json via the kit's vendored buildDossier. Runs twice and writes
// byte-identical output both times: no clock, no randomness, no network.
// (Determinism is a hard requirement — the grader runs this twice and
// diffs the two outputs, so nothing here may read Date, Math.random,
// or the environment beyond the two MAKEFUN_* directory variables.)

import { cpSync, existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-game.ts';

const here = dirname(fileURLToPath(import.meta.url));
const botDir = process.env.MAKEFUN_BOT_DIR ?? here;
const outDir = process.env.MAKEFUN_OUTPUT_DIR ?? join(botDir, 'output');

function fail(message: string): never {
  process.stderr.write('refusal: ' + message + '\n');
  process.exit(1);
}

function main(): void {
  const gameDir = join(botDir, 'game');
  const shotsDir = join(botDir, 'screenshots');
  if (!existsSync(join(gameDir, 'index.html'))) {
    fail('game/index.html is missing');
  }
  if (!existsSync(shotsDir)) {
    fail('screenshots/ is missing');
  }

  mkdirSync(outDir, { recursive: true });
  cpSync(gameDir, join(outDir, 'game'), { recursive: true });
  cpSync(shotsDir, join(outDir, 'screenshots'), { recursive: true });

  const dossier = buildDossier(outDir, {
    text_max_bytes: 163840,
    screenshots: { max: 4, max_bytes: 262144 },
    game_max_files: 993,
    game_max_bytes: 50331648,
  });
  writeFileSync(join(outDir, 'dossier.json'), dossier);

  const shotList = ['1-action.jpg', '2-title.jpg', '3-wave.jpg', '4-gameover.jpg'];
  for (const name of shotList) {
    const p = join(outDir, 'screenshots', name);
    if (!existsSync(p)) fail('expected screenshot ' + name + ' is missing');
    const bytes = readFileSync(p).length;
    if (bytes > 262144) fail('screenshot ' + name + ' is ' + bytes + ' bytes, over the 256 KiB cap');
  }
  process.stdout.write('handed in RICOCHET RUN: game/ + 4 screenshots + dossier.json\n');
}

main();
