// RICOCHET RUN — random.js
// Small seeded RNG (mulberry32) so a screenshot setup can be reproduced
// exactly from a seed, plus helpers for picking spawn points and angles.

export function mulberry32(seed) {
  let a = seed >>> 0;
  return function next() {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function pick(array, rand) {
  return array[Math.floor(rand() * array.length)];
}

export function range(rand, min, max) {
  return min + rand() * (max - min);
}

export function angle(rand) {
  return rand() * Math.PI * 2;
}

// A point on the arena edge, away from the given keep-out circle
// (so enemies never spawn on top of the player). The 220 px keep-out
// radius is about a third of the arena height: far enough to react,
// close enough that the edge still feels dangerous.
export function edgePoint(rand, width, height, margin, keepOut) {
  for (let tries = 0; tries < 12; tries++) {
    const side = Math.floor(rand() * 4);
    let x = margin;
    let y = margin;
    if (side === 0) { x = range(rand, margin, width - margin); y = margin; }
    if (side === 1) { x = range(rand, margin, width - margin); y = height - margin; }
    if (side === 2) { x = margin; y = range(rand, margin, height - margin); }
    if (side === 3) { x = width - margin; y = range(rand, margin, height - margin); }
    const dx = x - keepOut.x;
    const dy = y - keepOut.y;
    if (dx * dx + dy * dy > 220 * 220) return { x, y };
  }
  return { x: margin, y: margin };
}
