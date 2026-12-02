// RICOCHET RUN — config.js
// One place for every tunable number: arena size, player feel, enemy stats,
// wave escalation, scoring. Nothing here loads over the network.

export const ARENA = {
  width: 1280,
  height: 720,
  wall: 14, // wall thickness in px; bullets bounce inside this frame
};

export const PLAYER = {
  radius: 16,
  speed: 340, // px per second
  fireCooldown: 0.16, // seconds between shots
  bulletSpeed: 640,
  bulletRadius: 5,
  maxBounces: 3, // a bullet dies after this many wall bounces
  startLives: 3,
  invulnSeconds: 2.0, // brief shield after taking a hit
};

export const ENEMIES = {
  drifter: { radius: 18, speed: 70, hp: 1, points: 10, color: '#ff5d8f' },
  chaser: { radius: 16, speed: 130, hp: 2, points: 25, color: '#ff9f1c' },
  splitter: { radius: 22, speed: 55, hp: 2, points: 30, color: '#b388ff' },
  sniper: { radius: 17, speed: 60, hp: 2, points: 50, color: '#2ec4b6' },
};

// Wave N spawns 4 + 2*N enemies. The mix shifts as waves climb:
// early waves are drifters, chasers join at wave 2, splitters at wave 3,
// snipers at wave 4. Spawn interval tightens each wave.
export function wavePlan(wave) {
  const count = 4 + 2 * wave;
  const mix = [];
  for (let i = 0; i < count; i++) {
    const roll = Math.random();
    let kind = 'drifter';
    if (wave >= 4 && roll < 0.18) kind = 'sniper';
    else if (wave >= 3 && roll < 0.38) kind = 'splitter';
    else if (wave >= 2 && roll < 0.62) kind = 'chaser';
    mix.push(kind);
  }
  return { count, mix, spawnInterval: Math.max(0.35, 1.1 - wave * 0.08) };
}

export const SCORING = {
  ricochetMultiplier: 2, // THE rule the whole game hangs on: a kill by a
  // bounced bullet pays double, so aiming at the wall is a real tactic.
  comboWindow: 3.0, // seconds: kills inside the window raise the combo
  comboMax: 5, // combo multiplier caps at x5
  waveClearBonus: 100, // times the wave number
  pickupStar: 50,
  nearMissBonus: 5, // bullet passing close to the player without hitting
};

export const PICKUPS = {
  starChance: 0.16, // chance an enemy drops a star on death
  shieldChance: 0.08, // chance an enemy drops a shield
  rapidChance: 0.08, // chance an enemy drops rapid fire
  rapidSeconds: 8,
  starRadius: 12,
};

export const COLORS = {
  background: '#0b1026',
  grid: '#1b2350',
  wall: '#2de2e6',
  wallGlow: '#0ff0ff',
  player: '#2de2e6',
  playerCore: '#ffffff',
  bullet: '#ffe66d',
  text: '#f4f7ff',
  dimText: '#9aa7d8',
  danger: '#ff5d8f',
  combo: '#ffe66d',
};
