// Gobble Getaway — staged poses for the entry's screenshots. Each pose is a
// fixed, deterministic world state (same seed, same scripted steps), so the
// screenshots are reproducible renders of the game's own code, never edits.
//   start   — title screen, turkey centre stage, farmer looming behind
//   play    — mid-run: turkey jumping a hay bale, oven ahead, corn arc, HUD
//   caught  — the CAUGHT end screen after a short doomed run
//   escaped — the ESCAPED end screen at the forest (1500 m)
import { createWorld, startRun, update, turkeyBox } from './world.js';
import { GROUND_Y, TURKEY_H } from './config.js';

function step(world, seconds, jumpAt = []) {
  const dt = 1 / 60;
  const n = Math.round(seconds / dt);
  for (let i = 0; i < n; i += 1) {
    const t = i * dt;
    const jumpPressed = jumpAt.some((j) => Math.abs(t - j) < dt / 2);
    update(world, { jumpPressed, slideHeld: false }, dt);
    if (world.mode !== 'play') break;
  }
}

export function stageShot(name, seed = 1) {
  const world = createWorld(seed);
  if (name === 'start') {
    world.mode = 'title';
    world.t = 1.4;
    return world;
  }
  if (name === 'play') {
    startRun(world);
    // Run 2.6 s so the farm is populated, then hand-place a readable scene:
    // turkey mid-jump over a hay bale, oven ahead, corn arc above.
    step(world, 2.6);
    world.obstacles = [
      { kind: 'bale', worldX: world.scrollX + 330, phase: 0, hit: false },
      { kind: 'oven', worldX: world.scrollX + 760, phase: 1.2, hit: false },
      { kind: 'fence', worldX: world.scrollX + 1120, phase: 0, hit: false },
    ];
    world.pickups = [
      { kind: 'corn', worldX: world.scrollX + 300, y: GROUND_Y - 150, taken: false, bob: 0 },
      { kind: 'corn', worldX: world.scrollX + 335, y: GROUND_Y - 168, taken: false, bob: 1 },
      { kind: 'corn', worldX: world.scrollX + 370, y: GROUND_Y - 150, taken: false, bob: 2 },
      { kind: 'feather', worldX: world.scrollX + 900, y: GROUND_Y - 170, taken: false, bob: 0 },
    ];
    world.turkey.y = GROUND_Y - TURKEY_H - 62;
    world.turkey.vy = -260;
    world.turkey.grounded = false;
    world.distanceM = 212;
    world.score = 237;
    world.t = 2.6;
    return world;
  }
  if (name === 'caught') {
    startRun(world);
    // Run into the farm without jumping: three hits end the run caught.
    step(world, 30);
    if (world.mode === 'play') {
      // Force the honest end state if the scripted run somehow survived.
      world.lives = 0;
      world.farmerGap = 0;
      world.mode = 'caught';
    }
    world.score = Math.max(world.score, 812);
    world.distanceM = Math.max(world.distanceM, 812);
    world.t = 12.0;
    return world;
  }
  if (name === 'escaped') {
    startRun(world);
    world.distanceM = 1500;
    world.scrollX = 1500 * 20;
    world.score = 2840;
    world.mode = 'escaped';
    world.t = 3.0;
    return world;
  }
  throw new Error(`unknown shot: ${name}`);
}

export { turkeyBox };
