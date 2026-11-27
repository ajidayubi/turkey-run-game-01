// Gobble Getaway — the pure game world. No DOM, no canvas, no audio here:
// Node can import this file and simulate whole runs, which is how the entry
// is tested headlessly before any screenshot is taken.
//
// Coordinates: the turkey sits at a fixed screen x (TURKEY_X) and the farm
// scrolls left under it. Obstacles and pickups live in world x; their screen
// x is worldX - scrollX. Distance in metres is scrollX / PX_PER_M.
import {
  GROUND_Y, TURKEY_X, TURKEY_W, TURKEY_H, TURKEY_SLIDE_H, PX_PER_M, GOAL_M,
  GRAVITY, JUMP_V, BASE_SPEED, MAX_SPEED, SPEED_RAMP, START_LIVES,
  FARMER_GAP_START, FARMER_GAP_HIT, FARMER_GAP_RECOVER, INVULN_S, SLIDE_S,
  CORN_SCORE, FEATHER_SCORE, FEATHER_BURST_S, SPAWN_X,
} from './config.js';
import { mulberry32, range, pick, chance } from './random.js';

export function createWorld(seed = 1) {
  const rng = mulberry32(seed);
  const world = {
    seed,
    rng,
    mode: 'title', // title | play | caught | escaped
    t: 0,
    scrollX: 0,
    distanceM: 0,
    score: 0,
    bonus: 0,
    lives: START_LIVES,
    farmerGap: FARMER_GAP_START,
    burstT: 0,
    turkey: {
      y: GROUND_Y - TURKEY_H, vy: 0, grounded: true,
      sliding: false, slideT: 0, invulnT: 0, stumbleT: 0, runPhase: 0,
    },
    obstacles: [],
    pickups: [],
    particles: [],
    events: [],
    lastSpawnX: 0,
    nextGap: 520,
    spawnCount: 0,
  };
  return world;
}

export function startRun(world) {
  const seed = world.seed;
  const fresh = createWorld(seed);
  Object.assign(world, fresh);
  world.mode = 'play';
}

export function turkeyBox(world) {
  const tk = world.turkey;
  const h = tk.sliding ? TURKEY_SLIDE_H : TURKEY_H;
  return { x: TURKEY_X, y: tk.y + (TURKEY_H - h), w: TURKEY_W, h };
}

export function obstacleScreenX(ob, world) {
  return ob.worldX - world.scrollX;
}

// Hazard boxes of one obstacle, in screen coordinates. A fence is jumped or
// slid under: its rails leave a gap the sliding turkey (34px tall) fits
// through. An oven's flames add 24px on top of its 110px body. A knife's
// danger is the swinging blade tip, handled separately as a circle.
export function obstacleBoxes(ob, world) {
  const x = obstacleScreenX(ob, world);
  if (ob.kind === 'bale') {
    return [{ x, y: GROUND_Y - 64, w: 70, h: 64 }];
  }
  if (ob.kind === 'fence') {
    return [
      { x, y: GROUND_Y - 96, w: 26, h: 18 }, // top rail
      { x, y: GROUND_Y - 58, w: 26, h: 12 }, // middle rail
      { x, y: GROUND_Y - 20, w: 26, h: 20 }, // bottom post block
    ];
  }
  if (ob.kind === 'oven') {
    return [
      { x, y: GROUND_Y - 90, w: 70, h: 90 },
      { x: x + 10, y: GROUND_Y - 110, w: 50, h: 20 }, // flames
    ];
  }
  return [];
}

// The swinging carving knife: hung from a low branch at y=340, blade 200px
// long, swinging like a pendulum. The tip sweeps head height (y 515-540),
// so a standing turkey is hit, a sliding turkey (top 586) ducks under it,
// and a jumping turkey clears it — slide, jump, or time the swing.
export function knifeTip(ob, world) {
  const x = obstacleScreenX(ob, world) + 13;
  const angle = 0.5 * Math.sin(world.t * 2.4 + ob.phase);
  return {
    x: x + Math.sin(angle) * 200,
    y: 340 + Math.cos(angle) * 200,
  };
}

function boxesOverlap(a, b) {
  return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
}

function circleHitsBox(cx, cy, r, b) {
  const nx = Math.max(b.x, Math.min(cx, b.x + b.w));
  const ny = Math.max(b.y, Math.min(cy, b.y + b.h));
  const dx = cx - nx;
  const dy = cy - ny;
  return dx * dx + dy * dy < r * r;
}

function burstParticles(world, x, y, kind, n) {
  for (let i = 0; i < n; i += 1) {
    world.particles.push({
      x, y,
      vx: range(world.rng, -140, 140),
      vy: range(world.rng, -260, -40),
      life: range(world.rng, 0.4, 0.9),
      maxLife: 0.9,
      kind,
      size: range(world.rng, 3, 7),
    });
  }
}

function spawnPattern(world) {
  const at = world.scrollX + SPAWN_X;
  const kind = pick(world.rng, [
    'bale', 'bale', 'fence', 'fence', 'oven', 'knife',
    'baleCorn', 'double', 'feather', 'cornRow',
  ]);
  const mk = (k, dx, extra = {}) => ({
    kind: k, worldX: at + dx, phase: range(world.rng, 0, 6.28), hit: false, ...extra,
  });
  if (kind === 'bale') world.obstacles.push(mk('bale', 0));
  else if (kind === 'fence') world.obstacles.push(mk('fence', 0));
  else if (kind === 'oven') world.obstacles.push(mk('oven', 0));
  else if (kind === 'knife') world.obstacles.push(mk('knife', 0));
  else if (kind === 'baleCorn') {
    world.obstacles.push(mk('bale', 0));
    for (let i = 0; i < 5; i += 1) {
      world.pickups.push({
        kind: 'corn', worldX: at - 60 + i * 35,
        y: GROUND_Y - 118 - (2 - Math.abs(i - 2)) * 22, taken: false,
        bob: range(world.rng, 0, 6.28),
      });
    }
  } else if (kind === 'double') {
    world.obstacles.push(mk('bale', 0));
    world.obstacles.push(mk('fence', 380));
  } else if (kind === 'feather') {
    world.pickups.push({
      kind: 'feather', worldX: at, y: GROUND_Y - 170, taken: false, bob: 0,
    });
  } else if (kind === 'cornRow') {
    for (let i = 0; i < 5; i += 1) {
      world.pickups.push({
        kind: 'corn', worldX: at + i * 44, y: GROUND_Y - 46, taken: false,
        bob: range(world.rng, 0, 6.28),
      });
    }
  }
  world.lastSpawnX = at;
  // Gap grows with speed so there is always ~1.1 s between hazards.
  const gapBase = 420 + currentSpeed(world) * 0.35;
  world.nextGap = range(world.rng, gapBase, gapBase + 260);
  world.spawnCount += 1;
}

function hitObstacle(world, ob) {
  if (ob.hit) return;
  ob.hit = true;
  const tk = world.turkey;
  world.lives -= 1;
  world.farmerGap -= FARMER_GAP_HIT;
  tk.invulnT = INVULN_S;
  tk.stumbleT = 0.6;
  world.events.push('hit');
  burstParticles(world, TURKEY_X + 32, tk.y + 30, 'feather', 14);
  if (world.lives <= 0 || world.farmerGap <= 0) {
    world.mode = 'caught';
    world.events.push('caught');
    burstParticles(world, TURKEY_X + 32, tk.y + 30, 'feather', 26);
  }
}

export function currentSpeed(world) {
  let s = Math.min(MAX_SPEED, BASE_SPEED + (world.distanceM / 10) * SPEED_RAMP);
  if (world.turkey.stumbleT > 0) s *= 0.55;
  if (world.burstT > 0) s *= 1.25;
  return s;
}

export function update(world, input, dt) {
  world.t += dt;
  if (world.mode !== 'play') {
    // Title / end screens still animate leaves and particles.
    for (const p of world.particles) {
      p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 300 * dt; p.life -= dt;
    }
    world.particles = world.particles.filter((p) => p.life > 0);
    return;
  }
  const tk = world.turkey;
  const speed = currentSpeed(world);
  world.scrollX += speed * dt;
  world.distanceM = world.scrollX / PX_PER_M;
  world.score = Math.floor(world.distanceM) + world.bonus;
  tk.runPhase += speed * dt * 0.045;

  if (tk.invulnT > 0) tk.invulnT -= dt;
  if (tk.stumbleT > 0) tk.stumbleT -= dt;
  if (world.burstT > 0) world.burstT -= dt;
  if (world.farmerGap < FARMER_GAP_START) {
    world.farmerGap = Math.min(FARMER_GAP_START, world.farmerGap + FARMER_GAP_RECOVER * dt);
  }

  // Jump / slide input.
  if (input.jumpPressed && tk.grounded && !tk.sliding) {
    tk.vy = JUMP_V;
    tk.grounded = false;
    world.events.push('jump');
  }
  if (input.slideHeld && tk.grounded && !tk.sliding) {
    tk.sliding = true;
    tk.slideT = SLIDE_S;
    tk.y += TURKEY_H - TURKEY_SLIDE_H; // drop the body, feet stay planted
  }
  if (tk.sliding) {
    tk.slideT -= dt;
    if (tk.slideT <= 0 || !tk.grounded) {
      if (tk.grounded) tk.y -= TURKEY_H - TURKEY_SLIDE_H; // stand back up
      tk.sliding = false;
    }
  }
  tk.vy += GRAVITY * dt;
  tk.y += tk.vy * dt;
  const h = tk.sliding ? TURKEY_SLIDE_H : TURKEY_H;
  if (tk.y >= GROUND_Y - h) {
    tk.y = GROUND_Y - h;
    tk.vy = 0;
    tk.grounded = true;
  } else {
    tk.grounded = false;
  }

  // Spawn ahead, cull behind.
  if (world.scrollX - world.lastSpawnX > world.nextGap) spawnPattern(world);
  world.obstacles = world.obstacles.filter((o) => obstacleScreenX(o, world) > -260);
  world.pickups = world.pickups.filter((p) => p.worldX - world.scrollX > -80 && !p.taken);

  // Collisions.
  if (tk.invulnT <= 0) {
    const tb = turkeyBox(world);
    for (const ob of world.obstacles) {
      if (ob.hit) continue;
      if (ob.kind === 'knife') {
        const tip = knifeTip(ob, world);
        if (circleHitsBox(tip.x, tip.y, 26, tb)) hitObstacle(world, ob);
      } else {
        for (const b of obstacleBoxes(ob, world)) {
          if (boxesOverlap(tb, b)) { hitObstacle(world, ob); break; }
        }
      }
      if (world.mode !== 'play') break;
    }
  }
  if (world.mode === 'play') {
    const tb = turkeyBox(world);
    for (const p of world.pickups) {
      if (p.taken) continue;
      const px = p.worldX - world.scrollX;
      const py = p.y + Math.sin(world.t * 3 + p.bob) * 4;
      const pr = p.kind === 'feather' ? 20 : 12;
      if (circleHitsBox(px, py, pr, tb)) {
        p.taken = true;
        if (p.kind === 'corn') {
          world.bonus += CORN_SCORE;
          world.events.push('pickup');
        } else {
          world.bonus += FEATHER_SCORE;
          world.burstT = FEATHER_BURST_S;
          world.events.push('feather');
        }
        burstParticles(world, px, py, p.kind === 'corn' ? 'corn' : 'gold', 8);
      }
    }
  }

  // Farmer catches up the moment the gap closes.
  if (world.farmerGap <= 0 && world.mode === 'play') {
    world.mode = 'caught';
    world.events.push('caught');
  }
  // Reaching the forest wins.
  if (world.mode === 'play' && world.distanceM >= GOAL_M) {
    world.mode = 'escaped';
    world.events.push('escaped');
    burstParticles(world, TURKEY_X + 32, tk.y + 20, 'gold', 30);
  }

  for (const p of world.particles) {
    p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 300 * dt; p.life -= dt;
  }
  world.particles = world.particles.filter((p) => p.life > 0);
}
