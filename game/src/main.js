// Gobble Getaway — game loop and screen state machine. Wires input, audio,
// the world and the renderer together; nothing game-specific lives here
// beyond which button does what on each screen.
import { VIEW_W, VIEW_H, START_BUTTON, RESTART_BUTTON, MUTE_BUTTON } from './config.js';
import { createWorld, startRun, update } from './world.js';
import { drawWorld } from './render.js';
import { createInput, attachInput, inRect } from './input.js';
import { createAudio, playEvent } from './audio.js';
import { stageShot } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const statusEl = document.getElementById('status');
const params = new URLSearchParams(window.location.search);
const shotName = params.get('shot');
const seed = Number(params.get('seed') || 1);

const audio = createAudio();
const input = createInput();
const ui = {
  muted: false,
  paused: false,
  best: Number(window.localStorage?.getItem('gobble-best') || 0),
};

let world;
if (shotName) {
  // Screenshot mode: stage the pose, render once, signal readiness.
  world = stageShot(shotName, seed);
  drawWorld(ctx, world, ui);
  window.__shotReady = true;
} else {
  world = createWorld(1);
  let last = performance.now();
  attachInput(input, canvas, {
    onKey(code) {
      if (code === 'KeyM') {
        ui.muted = !ui.muted;
        audio.muted = ui.muted;
      }
      if (code === 'KeyP' && world.mode === 'play') ui.paused = !ui.paused;
      if (code === 'KeyR' && (world.mode === 'caught' || world.mode === 'escaped')) restart();
      if (code === 'Space' && world.mode === 'title') startGame();
    },
    onCanvasClick() {
      if (world.mode === 'play') input.jumpPressed = true;
    },
  });

  function startGame() {
    startRun(world);
    ui.paused = false;
    playEvent(audio, 'gobble');
  }

  function restart() {
    startRun(world);
    ui.paused = false;
  }

  function handleClick(p) {
    if (!p) return;
    if (inRect(p, MUTE_BUTTON)) {
      ui.muted = !ui.muted;
      audio.muted = ui.muted;
      return;
    }
    if (world.mode === 'title' && inRect(p, START_BUTTON)) startGame();
    else if ((world.mode === 'caught' || world.mode === 'escaped') && inRect(p, RESTART_BUTTON)) restart();
    else if (world.mode === 'play') input.jumpPressed = true;
  }

  function frame(now) {
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    handleClick(input.click);
    input.click = null;
    if (!ui.paused && world.mode === 'play') {
      update(world, input, dt);
      input.jumpPressed = false;
      for (const ev of world.events) {
        if (ev === 'caught' || ev === 'escaped') {
          const d = Math.floor(world.distanceM);
          if (d > ui.best) {
            ui.best = d;
            try { window.localStorage?.setItem('gobble-best', String(d)); } catch { /* private mode */ }
          }
        }
        playEvent(audio, ev);
      }
      world.events.length = 0;
      const label = world.mode === 'play'
        ? `Running — score ${world.score}, ${Math.floor(world.distanceM)} metres, ${world.lives} lives`
        : world.mode === 'escaped'
          ? `Escaped! Score ${world.score}`
          : `Caught! Score ${world.score}`;
      statusEl.textContent = label;
    } else if (world.mode !== 'play') {
      world.t += dt;
      input.jumpPressed = false;
    }
    drawWorld(ctx, world, ui);
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
}
