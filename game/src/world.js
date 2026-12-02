// RICOCHET RUN — world.js
// The game itself: states (title / playing / paused / gameover), wave
// spawning, movement, collisions, combo scoring, lives and pickups.
// Rendering lives in render.js; input in input.js; sound in audio.js.

import { ARENA, PLAYER, ENEMIES, SCORING, PICKUPS, wavePlan } from './config.js';
import { mulberry32, edgePoint, range } from './random.js';
import {
  makePlayer, makeBullet, stepBullet, makeEnemy, makeEnemyBullet,
  makePickup, makeParticles, stepParticles,
} from './entities.js';

export class World {
  constructor(sound) {
    this.sound = sound;
    this.state = 'title'; // title | playing | paused | gameover
    this.time = 0;
    this.score = 0;
    this.wave = 1;
    this.kills = 0;
    this.combo = 0;
    this.comboTimer = 0;
    this.bestCombo = 0;
    this.shake = 0;
    this.flash = 0;
    this.player = makePlayer();
    this.bullets = [];
    this.enemyBullets = [];
    this.enemies = [];
    this.pickups = [];
    this.particles = [];
    this.spawnQueue = [];
    this.spawnTimer = 0;
    this.waveBanner = 0; // seconds left showing "WAVE N"
    this.waveBannerText = '';
    this.causeOfDeath = '';
    this.rand = mulberry32((Date.now() % 2147483647) || 1);
    this.finalScore = 0;
  }

  startGame() {
    this.score = 0;
    this.wave = 1;
    this.kills = 0;
    this.combo = 0;
    this.bestCombo = 0;
    this.player = makePlayer();
    this.bullets = [];
    this.enemyBullets = [];
    this.enemies = [];
    this.pickups = [];
    this.particles = [];
    this.finalScore = 0;
    this.causeOfDeath = '';
    this.beginWave(1);
    this.state = 'playing';
    this.sound.ensure();
    this.sound.startMusic();
  }

  beginWave(n) {
    this.wave = n;
    const plan = wavePlan(n);
    this.spawnQueue = plan.mix.slice();
    this.spawnTimer = 0.4;
    this.waveBanner = 2.2;
    this.waveBannerText = 'WAVE ' + n;
  }

  togglePause() {
    if (this.state === 'playing') this.state = 'paused';
    else if (this.state === 'paused') this.state = 'playing';
  }

  update(dt, input) {
    this.time += dt;
    if (this.shake > 0) this.shake = Math.max(0, this.shake - dt * 3);
    if (this.flash > 0) this.flash = Math.max(0, this.flash - dt * 2.5);
    if (this.waveBanner > 0) this.waveBanner -= dt;

    if (this.state === 'title') {
      this.particles = stepParticles(this.particles, dt);
      if (input.pressed('enter') || input.mouse.down) this.startGame();
      return;
    }
    if (this.state === 'paused') {
      if (input.pressed('p') || input.pressed('escape')) this.togglePause();
      return;
    }
    if (this.state === 'gameover') {
      this.particles = stepParticles(this.particles, dt);
      if (input.pressed('r') || input.pressed('enter')) this.startGame();
      return;
    }

    // --- playing ---
    if (input.pressed('p') || input.pressed('escape')) { this.togglePause(); return; }
    if (input.pressed('m')) this.sound.toggleMute();

    const p = this.player;
    if (this.comboTimer > 0) {
      this.comboTimer -= dt;
      if (this.comboTimer <= 0) this.combo = 0;
    }
    if (p.invuln > 0) p.invuln -= dt;

    // Move the player.
    const mv = input.moveVector();
    p.x += mv.x * PLAYER.speed * dt;
    p.y += mv.y * PLAYER.speed * dt;
    const m = ARENA.wall + p.radius;
    p.x = Math.max(m, Math.min(ARENA.width - m, p.x));
    p.y = Math.max(m, Math.min(ARENA.height - m, p.y));
    p.angle = Math.atan2(input.mouse.y - p.y, input.mouse.x - p.x);

    // Fire.
    p.fireTimer -= dt;
    const cooldown = p.rapidUntil > this.time ? PLAYER.fireCooldown / 2 : PLAYER.fireCooldown;
    if (input.firing() && p.fireTimer <= 0) {
      p.fireTimer = cooldown;
      const nx = p.x + Math.cos(p.angle) * (p.radius + 8);
      const ny = p.y + Math.sin(p.angle) * (p.radius + 8);
      this.bullets.push(makeBullet(nx, ny, p.angle, PLAYER.maxBounces));
      this.sound.shoot();
    }

    // Spawn the wave, one enemy at a time.
    if (this.spawnQueue.length > 0) {
      this.spawnTimer -= dt;
      if (this.spawnTimer <= 0) {
        this.spawnTimer = wavePlan(this.wave).spawnInterval;
        const kind = this.spawnQueue.shift();
        const pt = edgePoint(this.rand, ARENA.width, ARENA.height, 60, p);
        this.enemies.push(makeEnemy(kind, pt.x, pt.y, this.rand));
      }
    }

    // Move bullets (they bounce off walls).
    for (const b of this.bullets) {
      const ev = stepBullet(b, dt);
      if (ev === 'bounce') this.sound.bounce();
    }
    this.bullets = this.bullets.filter((b) => !b.dead);

    // Move enemy bullets (no bounce — they fade at the wall).
    for (const eb of this.enemyBullets) {
      eb.x += eb.vx * dt;
      eb.y += eb.vy * dt;
      if (eb.x < ARENA.wall || eb.x > ARENA.width - ARENA.wall ||
          eb.y < ARENA.wall || eb.y > ARENA.height - ARENA.wall) eb.dead = true;
    }
    this.enemyBullets = this.enemyBullets.filter((b) => !b.dead);

    // Move enemies by kind.
    for (const e of this.enemies) {
      e.wobble += dt * 2;
      if (e.kind === 'drifter') {
        e.x += e.vx * dt;
        e.y += e.vy * dt;
        if (e.x - e.radius < ARENA.wall || e.x + e.radius > ARENA.width - ARENA.wall) e.vx *= -1;
        if (e.y - e.radius < ARENA.wall || e.y + e.radius > ARENA.height - ARENA.wall) e.vy *= -1;
      } else if (e.kind === 'chaser') {
        const dx = p.x - e.x;
        const dy = p.y - e.y;
        const len = Math.hypot(dx, dy) || 1;
        e.vx += (dx / len) * 260 * dt;
        e.vy += (dy / len) * 260 * dt;
        const sp = Math.hypot(e.vx, e.vy) || 1;
        const cap = e.speed * 1.6;
        if (sp > cap) { e.vx = (e.vx / sp) * cap; e.vy = (e.vy / sp) * cap; }
        e.x += e.vx * dt;
        e.y += e.vy * dt;
      } else if (e.kind === 'splitter') {
        e.x += e.vx * dt + Math.cos(e.wobble) * 24 * dt;
        e.y += e.vy * dt + Math.sin(e.wobble) * 24 * dt;
        if (e.x - e.radius < ARENA.wall || e.x + e.radius > ARENA.width - ARENA.wall) e.vx *= -1;
        if (e.y - e.radius < ARENA.wall || e.y + e.radius > ARENA.height - ARENA.wall) e.vy *= -1;
      } else if (e.kind === 'sniper') {
        // Keep a mid distance from the player, strafe, and shoot.
        const dx = p.x - e.x;
        const dy = p.y - e.y;
        const dist = Math.hypot(dx, dy) || 1;
        const want = 320;
        const toward = dist > want + 40 ? 1 : (dist < want - 40 ? -1 : 0);
        e.x += (dx / dist) * toward * e.speed * dt + Math.cos(e.wobble) * 30 * dt;
        e.y += (dy / dist) * toward * e.speed * dt + Math.sin(e.wobble) * 30 * dt;
        e.x = Math.max(ARENA.wall + e.radius, Math.min(ARENA.width - ARENA.wall - e.radius, e.x));
        e.y = Math.max(ARENA.wall + e.radius, Math.min(ARENA.height - ARENA.wall - e.radius, e.y));
        e.fireTimer -= dt;
        if (e.fireTimer <= 0 && dist < 560) {
          e.fireTimer = 2.6;
          this.enemyBullets.push(makeEnemyBullet(e.x, e.y, p.x, p.y));
          this.sound.blip(300, 0.1, 'sawtooth', 0.1, 140);
        }
      }
    }

    this.collideBullets();
    this.collidePlayer();
    this.updatePickups(dt);

    this.particles = stepParticles(this.particles, dt);

    // Wave cleared: bonus, then the next wave. The bonus pays for the
    // wave just cleared (this.wave is still the old number here), then
    // beginWave increments it — so the banner and the bonus agree.
    if (this.enemies.length === 0 && this.spawnQueue.length === 0 && this.state === 'playing') {
      const bonus = SCORING.waveClearBonus * this.wave;
      this.score += bonus;
      this.sound.waveClear();
      this.beginWave(this.wave + 1);
    }
  }

  collideBullets() {
    for (const b of this.bullets) {
      if (b.dead) continue;
      for (const e of this.enemies) {
        if (e.dead) continue;
        const dx = b.x - e.x;
        const dy = b.y - e.y;
        const rr = b.radius + e.radius;
        if (dx * dx + dy * dy < rr * rr) {
          b.dead = true;
          e.hp -= 1;
          this.sound.hit();
          this.particles.push(...makeParticles(b.x, b.y, '#ffe66d', 4, 120));
          if (e.hp <= 0) this.killEnemy(e, b);
          break;
        }
      }
    }
    this.bullets = this.bullets.filter((b) => !b.dead);
    this.enemies = this.enemies.filter((e) => !e.dead);
  }

  killEnemy(e, bullet) {
    e.dead = true;
    this.kills += 1;
    this.combo += 1;
    this.comboTimer = SCORING.comboWindow;
    if (this.combo > this.bestCombo) this.bestCombo = this.combo;
    const mult = Math.min(this.combo, SCORING.comboMax);
    let pts = e.points * mult;
    let ricochet = false;
    if (bullet && bullet.bounced) {
      pts *= SCORING.ricochetMultiplier;
      ricochet = true;
    }
    this.score += pts;
    this.sound.explode();
    this.particles.push(...makeParticles(e.x, e.y, e.color, 16, 260));
    this.particles.push(...makeParticles(e.x, e.y, '#ffffff', 6, 160));
    if (ricochet) this.flash = 0.25;

    // Splitters burst into two drifters.
    if (e.kind === 'splitter') {
      for (let i = 0; i < 2; i++) {
        const child = makeEnemy('drifter', e.x + (i === 0 ? -20 : 20), e.y, this.rand);
        this.enemies.push(child);
      }
    }

    // Drops.
    const roll = this.rand();
    if (roll < PICKUPS.starChance) this.pickups.push(makePickup('star', e.x, e.y));
    else if (roll < PICKUPS.starChance + PICKUPS.shieldChance) this.pickups.push(makePickup('shield', e.x, e.y));
    else if (roll < PICKUPS.starChance + PICKUPS.shieldChance + PICKUPS.rapidChance) this.pickups.push(makePickup('rapid', e.x, e.y));
  }

  collidePlayer() {
    const p = this.player;
    if (!p.alive || p.invuln > 0) return;
    for (const e of this.enemies) {
      const dx = p.x - e.x;
      const dy = p.y - e.y;
      const rr = p.radius + e.radius - 4;
      if (dx * dx + dy * dy < rr * rr) {
        this.hurtPlayer('RAMMED BY A ' + e.kind.toUpperCase());
        return;
      }
    }
    for (const eb of this.enemyBullets) {
      const dx = p.x - eb.x;
      const dy = p.y - eb.y;
      const rr = p.radius + eb.radius - 2;
      if (dx * dx + dy * dy < rr * rr) {
        eb.dead = true;
        this.hurtPlayer('SNIPER ORB');
        return;
      }
    }
  }

  hurtPlayer(cause) {
    const p = this.player;
    if (p.shield) {
      p.shield = false;
      p.invuln = PLAYER.invulnSeconds;
      this.sound.hit();
      this.particles.push(...makeParticles(p.x, p.y, '#2de2e6', 18, 240));
      return;
    }
    p.lives -= 1;
    p.invuln = PLAYER.invulnSeconds;
    this.combo = 0;
    this.comboTimer = 0;
    this.shake = 1;
    this.sound.hurt();
    this.particles.push(...makeParticles(p.x, p.y, '#ff5d8f', 22, 300));
    if (p.lives <= 0) {
      p.alive = false;
      this.finalScore = this.score;
      this.causeOfDeath = cause;
      this.state = 'gameover';
      this.sound.stopMusic();
      this.sound.gameOver();
      this.particles.push(...makeParticles(p.x, p.y, '#ffffff', 40, 380));
    }
  }

  updatePickups(dt) {
    const p = this.player;
    for (const pk of this.pickups) {
      pk.life -= dt;
      if (pk.life <= 0) { pk.dead = true; continue; }
      const dx = p.x - pk.x;
      const dy = p.y - pk.y;
      const rr = p.radius + pk.radius + 6;
      if (dx * dx + dy * dy < rr * rr) {
        pk.dead = true;
        this.sound.pickup();
        if (pk.kind === 'star') this.score += SCORING.pickupStar;
        if (pk.kind === 'shield') p.shield = true;
        if (pk.kind === 'rapid') p.rapidUntil = this.time + PICKUPS.rapidSeconds;
        this.particles.push(...makeParticles(pk.x, pk.y, '#ffe66d', 10, 180));
      }
    }
    this.pickups = this.pickups.filter((pk) => !pk.dead);
  }
}
