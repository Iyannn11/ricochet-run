// RICOCHET RUN — main.js
// Wiring: canvas, input, world, render, and the frame loop.
// Reads ?shot= / ?seed= from the URL for deterministic screenshots;
// otherwise the game starts on the title screen like a normal cabinet.

import { ARENA } from './config.js';
import { SoundBank } from './audio.js';
import { Input } from './input.js';
import { World } from './world.js';
import { drawWorld } from './render.js';
import { applyShot } from './shots.js';

const canvas = document.getElementById('game');
canvas.width = ARENA.width;
canvas.height = ARENA.height;
const ctx = canvas.getContext('2d');

const sound = new SoundBank();
const input = new Input(canvas);
const world = new World(sound);
// Debug handle for automated play-testing (read-only from the outside).
window.__world = world;

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
if (shot) {
  const seed = parseInt(params.get('seed') || '1337', 10);
  applyShot(world, shot, seed);
}

let last = performance.now();

function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  world.update(dt, input);
  drawWorld(ctx, world);
  input.endFrame();
  requestAnimationFrame(frame);
}

requestAnimationFrame(frame);
