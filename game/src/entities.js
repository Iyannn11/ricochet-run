// RICOCHET RUN — entities.js
// The things that live in the arena: the player dart, bullets that bounce
// off the walls, four enemy kinds, score pickups and explosion particles.
// Pure data + movement; the world owns collisions and scoring.

import { ARENA, PLAYER, ENEMIES } from './config.js';

export function makePlayer() {
  return {
    x: ARENA.width / 2,
    y: ARENA.height / 2,
    vx: 0,
    vy: 0,
    radius: PLAYER.radius,
    angle: -Math.PI / 2,
    lives: PLAYER.startLives,
    invuln: 0,
    shield: false, // one free hit from a shield pickup
    rapidUntil: 0, // timestamp until which fire rate doubles
    fireTimer: 0,
    alive: true,
  };
}

export function makeBullet(x, y, angle, bouncesLeft) {
  return {
    x, y,
    vx: Math.cos(angle) * PLAYER.bulletSpeed,
    vy: Math.sin(angle) * PLAYER.bulletSpeed,
    radius: PLAYER.bulletRadius,
    bounces: bouncesLeft,
    bounced: false, // became true after the first wall bounce (ricochet!)
    dead: false,
  };
}

// Move a bullet one step; bounce off the arena walls. Returns 'bounce'
// when it hit a wall, 'dead' when its bounces ran out, else null.
// A corner hit in one step counts as ONE bounce, not two: the bullet
// flips both axes but only spends one bounce, which keeps corner shots fair.
export function stepBullet(b, dt) {
  b.x += b.vx * dt;
  b.y += b.vy * dt;
  const m = ARENA.wall;
  let event = null;
  if (b.x - b.radius < m) { b.x = m + b.radius; b.vx = Math.abs(b.vx); event = 'bounce'; }
  if (b.x + b.radius > ARENA.width - m) { b.x = ARENA.width - m - b.radius; b.vx = -Math.abs(b.vx); event = 'bounce'; }
  if (b.y - b.radius < m) { b.y = m + b.radius; b.vy = Math.abs(b.vy); event = 'bounce'; }
  if (b.y + b.radius > ARENA.height - m) { b.y = ARENA.height - m - b.radius; b.vy = -Math.abs(b.vy); event = 'bounce'; }
  if (event === 'bounce') {
    b.bounced = true;
    b.bounces -= 1;
    if (b.bounces < 0) { b.dead = true; return 'dead'; }
  }
  return event;
}

let nextEnemyId = 1;

export function makeEnemy(kind, x, y, rand) {
  const spec = ENEMIES[kind];
  const angle = rand ? rand() * Math.PI * 2 : 0;
  return {
    id: nextEnemyId++,
    kind,
    x, y,
    vx: Math.cos(angle) * spec.speed,
    vy: Math.sin(angle) * spec.speed,
    radius: spec.radius,
    hp: spec.hp,
    maxHp: spec.hp,
    speed: spec.speed,
    points: spec.points,
    color: spec.color,
    fireTimer: 2 + (rand ? rand() * 2 : 0), // snipers only
    wobble: rand ? rand() * Math.PI * 2 : 0,
    dead: false,
  };
}

export function makeEnemyBullet(x, y, tx, ty) {
  const dx = tx - x;
  const dy = ty - y;
  const len = Math.hypot(dx, dy) || 1;
  return {
    x, y,
    vx: (dx / len) * 190,
    vy: (dy / len) * 190,
    radius: 7,
    dead: false,
  };
}

export function makePickup(kind, x, y) {
  return { kind, x, y, radius: 12, life: 9, dead: false };
}

export function makeParticles(x, y, color, count, speed) {
  const parts = [];
  for (let i = 0; i < count; i++) {
    const a = Math.random() * Math.PI * 2;
    const s = speed * (0.3 + Math.random() * 0.7);
    parts.push({
      x, y,
      vx: Math.cos(a) * s,
      vy: Math.sin(a) * s,
      life: 0.5 + Math.random() * 0.4,
      age: 0,
      radius: 2 + Math.random() * 3,
      color,
    });
  }
  return parts;
}

export function stepParticles(parts, dt) {
  for (const p of parts) {
    p.age += dt;
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.vx *= 0.98;
    p.vy *= 0.98;
  }
  return parts.filter((p) => p.age < p.life);
}
