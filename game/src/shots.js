// RICOCHET RUN — shots.js
// Deterministic screenshot setups, driven by ?shot= in the URL.
// Each setup builds a REAL game state through the same code paths the
// live game uses (same spawn, same movement, same render) with a fixed
// seed, so a screenshot is reproducible frame for frame:
//   ?shot=title    — the title screen over a quiet arena
//   ?shot=action   — wave 2 mid-fight: bullets in the air, ricochet trail
//   ?shot=wave     — wave 5, dense: many enemies, combo running, a pickup
//   ?shot=gameover — the game-over screen with a real final score
// Without ?shot= the game starts normally on the title screen.

import { ARENA } from './config.js';
import { mulberry32, edgePoint } from './random.js';
import { makeEnemy, makeBullet, makePickup } from './entities.js';

export function applyShot(world, shot, seed) {
  const rand = mulberry32(seed || 1337);
  world.rand = rand;

  if (shot === 'title') {
    world.state = 'title';
    seedArena(world, rand, 5, 'drifter');
    return;
  }

  if (shot === 'action') {
    world.startGame();
    world.wave = 2;
    world.score = 1240;
    world.kills = 18;
    world.combo = 3;
    world.comboTimer = 2.0;
    world.waveBanner = 0;
    seedArena(world, rand, 7, null);
    fireDemoBullets(world);
    return;
  }

  if (shot === 'wave') {
    world.startGame();
    world.wave = 5;
    world.score = 4860;
    world.kills = 61;
    world.combo = 5;
    world.comboTimer = 2.6;
    world.waveBanner = 0;
    seedArena(world, rand, 12, null);
    fireDemoBullets(world);
    world.pickups.push(makePickup('star', 880, 300));
    world.pickups.push(makePickup('shield', 420, 480));
    return;
  }

  if (shot === 'gameover') {
    world.startGame();
    world.wave = 4;
    world.score = 3120;
    world.kills = 44;
    world.bestCombo = 4;
    world.finalScore = 3120;
    world.causeOfDeath = 'RAMMED BY A CHASER';
    world.player.lives = 0;
    world.player.alive = false;
    world.state = 'gameover';
    seedArena(world, rand, 4, 'drifter');
  }
}

function seedArena(world, rand, count, forceKind) {
  const kinds = ['drifter', 'chaser', 'splitter', 'sniper'];
  for (let i = 0; i < count; i++) {
    const kind = forceKind || kinds[Math.floor(rand() * kinds.length)];
    const pt = edgePoint(rand, ARENA.width, ARENA.height, 70, world.player);
    world.enemies.push(makeEnemy(kind, pt.x, pt.y, rand));
  }
  // Nudge enemies toward the middle so the frame reads busy, not empty.
  for (const e of world.enemies) {
    e.x = e.x * 0.7 + ARENA.width * 0.15 + (rand() - 0.5) * 160;
    e.y = e.y * 0.7 + ARENA.height * 0.15 + (rand() - 0.5) * 120;
  }
}

function fireDemoBullets(world) {
  const p = world.player;
  p.x = ARENA.width / 2;
  p.y = ARENA.height / 2 + 60;
  const angles = [-0.6, -1.2, -2.0, -2.6, 0.4];
  for (const a of angles) {
    const b = makeBullet(
      p.x + Math.cos(a) * 40,
      p.y + Math.sin(a) * 40,
      a,
      3,
    );
    // Two of the demo bullets start pre-bounced so the screenshot shows
    // the ricochet trail (the glowing line) — the game's signature visual.
    if (a === -1.2 || a === -2.6) b.bounced = true;
    world.bullets.push(b);
  }
}
