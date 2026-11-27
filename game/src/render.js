// Gobble Getaway — every pixel is drawn here, no image assets. The farm is
// a dusk scene: purple-orange sky, low sun, two parallax hill layers, a barn
// silhouette, scrolling fence posts and grass. The turkey, the farmer, the
// oven and the knife are all flat vector shapes drawn from the world state,
// so a screenshot is always a true render of the running game.
import {
  VIEW_W, VIEW_H, GROUND_Y, TURKEY_X, TURKEY_W, TURKEY_H, TURKEY_SLIDE_H,
  GOAL_M, START_BUTTON, RESTART_BUTTON, MUTE_BUTTON,
} from './config.js';
import { obstacleScreenX, obstacleBoxes, knifeTip, turkeyBox } from './world.js';

function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function ellipse(ctx, x, y, rx, ry) {
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
  ctx.fill();
}

function drawSky(ctx, world) {
  const g = ctx.createLinearGradient(0, 0, 0, VIEW_H);
  g.addColorStop(0, '#2e1a3e');
  g.addColorStop(0.45, '#7a3a52');
  g.addColorStop(0.72, '#e07840');
  g.addColorStop(1, '#f7b267');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  // Low sun.
  ctx.fillStyle = '#ffd98a';
  ellipse(ctx, 1060, 430, 54, 54);
  ctx.fillStyle = 'rgba(255, 217, 138, 0.25)';
  ellipse(ctx, 1060, 430, 84, 84);
  // Drifting clouds.
  ctx.fillStyle = 'rgba(255, 214, 180, 0.5)';
  for (let i = 0; i < 4; i += 1) {
    const cx = ((i * 340 - world.scrollX * 0.08) % 1400 + 1400) % 1400 - 60;
    ellipse(ctx, cx, 90 + i * 42, 70, 18);
    ellipse(ctx, cx + 44, 98 + i * 42, 52, 14);
  }
}

function drawHills(ctx, world) {
  // Far hills (slow parallax), then near hills with the barn.
  ctx.fillStyle = '#5d2f4d';
  ctx.beginPath();
  ctx.moveTo(0, GROUND_Y);
  for (let x = 0; x <= VIEW_W; x += 40) {
    const wx = x + world.scrollX * 0.25;
    ctx.lineTo(x, 520 + Math.sin(wx * 0.004) * 34 + Math.sin(wx * 0.011) * 12);
  }
  ctx.lineTo(VIEW_W, GROUND_Y);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#452238';
  ctx.beginPath();
  ctx.moveTo(0, GROUND_Y);
  for (let x = 0; x <= VIEW_W; x += 40) {
    const wx = x + world.scrollX * 0.5;
    ctx.lineTo(x, 566 + Math.sin(wx * 0.006 + 2) * 26);
  }
  ctx.lineTo(VIEW_W, GROUND_Y);
  ctx.closePath();
  ctx.fill();
  // Barn silhouette, fixed in the far distance.
  const bx = 980 - (world.scrollX * 0.5 % 2600);
  ctx.fillStyle = '#3a1c2e';
  ctx.fillRect(bx, 470, 150, 150);
  ctx.beginPath();
  ctx.moveTo(bx - 12, 472);
  ctx.lineTo(bx + 75, 410);
  ctx.lineTo(bx + 162, 472);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#f7b267';
  ctx.fillRect(bx + 58, 540, 34, 80);
}

function drawGround(ctx, world) {
  ctx.fillStyle = '#4a2c1a';
  ctx.fillRect(0, GROUND_Y, VIEW_W, VIEW_H - GROUND_Y);
  ctx.fillStyle = '#6b4423';
  ctx.fillRect(0, GROUND_Y, VIEW_W, 10);
  ctx.fillStyle = '#7d9b3a';
  ctx.fillRect(0, GROUND_Y, VIEW_W, 4);
  // Grass tufts scrolling past.
  ctx.strokeStyle = '#7d9b3a';
  ctx.lineWidth = 2;
  for (let i = 0; i < 22; i += 1) {
    const gx = ((i * 173 - world.scrollX) % 1400 + 1400) % 1400 - 60;
    const gy = GROUND_Y + 14 + ((i * 37) % 70);
    ctx.beginPath();
    ctx.moveTo(gx, gy);
    ctx.lineTo(gx - 4, gy - 10);
    ctx.moveTo(gx + 3, gy);
    ctx.lineTo(gx + 6, gy - 9);
    ctx.stroke();
  }
  // Falling leaves.
  ctx.fillStyle = 'rgba(224, 122, 47, 0.8)';
  for (let i = 0; i < 12; i += 1) {
    const lx = ((i * 211 - world.scrollX * 0.7 + world.t * 30) % 1400 + 1400) % 1400 - 60;
    const ly = 120 + ((i * 97 + world.t * 40) % 460);
    ctx.save();
    ctx.translate(lx, ly);
    ctx.rotate(Math.sin(world.t * 2 + i) * 0.6);
    ctx.fillRect(-5, -2, 10, 4);
    ctx.restore();
  }
}

function drawTurkey(ctx, world, x, y, scale, opts = {}) {
  const { sliding = false, runPhase = 0, flash = false } = opts;
  if (flash && Math.floor(world.t * 14) % 2 === 0) return; // invulnerable blink
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);
  const legSwing = Math.sin(runPhase) * 10;
  // Legs.
  ctx.strokeStyle = '#e07840';
  ctx.lineWidth = 5;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(-6, -8);
  ctx.lineTo(-6 + legSwing, 0);
  ctx.moveTo(8, -8);
  ctx.lineTo(8 - legSwing, 0);
  ctx.stroke();
  // Tail fan (five feathers).
  const tailColors = ['#8a5a2b', '#a06a33', '#c98a3f', '#a06a33', '#8a5a2b'];
  for (let i = 0; i < 5; i += 1) {
    const a = -0.9 + i * 0.45;
    ctx.save();
    ctx.translate(-26, -34);
    ctx.rotate(a);
    ctx.fillStyle = tailColors[i];
    ctx.beginPath();
    ctx.ellipse(0, -20, 9, 22, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#e8c07a';
    ctx.beginPath();
    ctx.ellipse(0, -34, 4, 8, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
  // Body.
  ctx.fillStyle = sliding ? '#6b4423' : '#7a4a22';
  ctx.beginPath();
  ctx.ellipse(0, -34, sliding ? 34 : 28, sliding ? 16 : 30, sliding ? -0.15 : 0, 0, Math.PI * 2);
  ctx.fill();
  // Wing.
  ctx.fillStyle = '#5d3a1a';
  ctx.beginPath();
  ctx.ellipse(-4, -32, 16, 12, -0.4, 0, Math.PI * 2);
  ctx.fill();
  // Neck + head.
  ctx.fillStyle = '#8a5a2b';
  ctx.fillRect(18, -72, 12, 34);
  ctx.fillStyle = '#a06a33';
  ellipse(ctx, 26, -76, 13, 12);
  // Beak + wattle.
  ctx.fillStyle = '#e07840';
  ctx.beginPath();
  ctx.moveTo(36, -78);
  ctx.lineTo(50, -73);
  ctx.lineTo(36, -70);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#d23b3b';
  ellipse(ctx, 30, -64, 4, 7);
  // Eye.
  ctx.fillStyle = '#1a1210';
  ellipse(ctx, 29, -79, 2.5, 2.5);
  ctx.restore();
}

function drawFarmer(ctx, world) {
  const gap = world.farmerGap;
  const x = TURKEY_X - gap;
  const y = GROUND_Y;
  const phase = world.t * 11;
  const legSwing = Math.sin(phase) * 12;
  ctx.save();
  ctx.translate(x, y);
  // Legs (blue overalls).
  ctx.strokeStyle = '#2e4a7a';
  ctx.lineWidth = 9;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(0, -52);
  ctx.lineTo(-8 + legSwing, 0);
  ctx.moveTo(0, -52);
  ctx.lineTo(8 - legSwing, 0);
  ctx.stroke();
  // Body: red shirt + overalls.
  ctx.fillStyle = '#b03a2e';
  rr(ctx, -16, -96, 32, 48, 8);
  ctx.fill();
  ctx.fillStyle = '#2e4a7a';
  ctx.fillRect(-14, -66, 28, 16);
  // Arms: pumping, or reaching when close.
  ctx.strokeStyle = '#b03a2e';
  ctx.lineWidth = 7;
  ctx.beginPath();
  if (gap < 90) {
    ctx.moveTo(12, -88);
    ctx.lineTo(44, -84); // reaching for the turkey
  } else {
    ctx.moveTo(-14, -88);
    ctx.lineTo(-26, -66 + legSwing * 0.5);
    ctx.moveTo(14, -88);
    ctx.lineTo(26, -66 - legSwing * 0.5);
  }
  ctx.stroke();
  // Head + straw hat.
  ctx.fillStyle = '#e8b98a';
  ellipse(ctx, 0, -106, 12, 12);
  ctx.fillStyle = '#e8c07a';
  ellipse(ctx, 0, -114, 22, 6);
  ctx.fillRect(-8, -128, 16, 12);
  ctx.restore();
}

function drawBale(ctx, x) {
  ctx.fillStyle = '#d9a441';
  rr(ctx, x, GROUND_Y - 64, 70, 64, 10);
  ctx.fill();
  ctx.strokeStyle = '#a8762a';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(x + 12, GROUND_Y - 64);
  ctx.lineTo(x + 12, GROUND_Y);
  ctx.moveTo(x + 35, GROUND_Y - 64);
  ctx.lineTo(x + 35, GROUND_Y);
  ctx.moveTo(x + 58, GROUND_Y - 64);
  ctx.lineTo(x + 58, GROUND_Y);
  ctx.stroke();
}

function drawFence(ctx, x) {
  ctx.fillStyle = '#6b4423';
  ctx.fillRect(x, GROUND_Y - 110, 10, 110);
  ctx.fillRect(x + 16, GROUND_Y - 110, 10, 110);
  ctx.fillStyle = '#8a5a2b';
  ctx.fillRect(x - 8, GROUND_Y - 96, 42, 18);
  ctx.fillRect(x - 8, GROUND_Y - 58, 42, 12);
  ctx.fillRect(x - 8, GROUND_Y - 20, 42, 20);
}

function drawOven(ctx, x, t) {
  // A farmhouse oven, dragged out to block the road, door glowing hot.
  ctx.fillStyle = '#3a3a42';
  rr(ctx, x, GROUND_Y - 90, 70, 90, 8);
  ctx.fill();
  ctx.fillStyle = '#23232a';
  ctx.fillRect(x + 6, GROUND_Y - 84, 58, 16);
  const glow = 0.75 + Math.sin(t * 6) * 0.25;
  ctx.fillStyle = `rgba(255, ${Math.floor(120 + glow * 60)}, 40, ${0.85})`;
  rr(ctx, x + 11, GROUND_Y - 62, 48, 40, 6);
  ctx.fill();
  ctx.strokeStyle = '#1a1a20';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(x + 11, GROUND_Y - 42);
  ctx.lineTo(x + 59, GROUND_Y - 42);
  ctx.stroke();
  // Chimney + flames licking the top.
  ctx.fillStyle = '#2a2a32';
  ctx.fillRect(x + 48, GROUND_Y - 112, 16, 22);
  ctx.fillStyle = '#ff7a28';
  for (let i = 0; i < 3; i += 1) {
    const fx = x + 14 + i * 18;
    const fh = 15 + Math.sin(t * 9 + i * 2) * 5;
    ctx.beginPath();
    ctx.moveTo(fx, GROUND_Y - 90);
    ctx.quadraticCurveTo(fx + 6, GROUND_Y - 90 - fh, fx + 12, GROUND_Y - 90);
    ctx.closePath();
    ctx.fill();
  }
  ctx.fillStyle = '#ffd23b';
  ctx.beginPath();
  ctx.moveTo(x + 28, GROUND_Y - 90);
  ctx.quadraticCurveTo(x + 34, GROUND_Y - 105, x + 40, GROUND_Y - 90);
  ctx.closePath();
  ctx.fill();
}

function drawKnife(ctx, ob, world) {
  const x = obstacleScreenX(ob, world);
  // Low branch across the turkey's path, with leaves.
  ctx.strokeStyle = '#4a2c1a';
  ctx.lineWidth = 10;
  ctx.beginPath();
  ctx.moveTo(x - 40, 330);
  ctx.lineTo(x + 66, 330);
  ctx.stroke();
  ctx.fillStyle = '#5d8a3a';
  ellipse(ctx, x - 30, 326, 16, 8);
  ellipse(ctx, x + 56, 326, 16, 8);
  // Rope + swinging blade.
  const tip = knifeTip(ob, world);
  const pivotX = x + 13;
  ctx.strokeStyle = '#c9b18a';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(pivotX, 334);
  ctx.lineTo(tip.x, tip.y);
  ctx.stroke();
  const angle = Math.atan2(tip.y - 340, tip.x - pivotX) + Math.PI / 2;
  ctx.save();
  ctx.translate(tip.x, tip.y);
  ctx.rotate(angle);
  ctx.fillStyle = '#8a6a3a';
  ctx.fillRect(-4, -26, 8, 26);
  ctx.fillStyle = '#d8dce2';
  ctx.beginPath();
  ctx.moveTo(-9, -26);
  ctx.lineTo(9, -26);
  ctx.lineTo(0, 26);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

function drawPickup(ctx, p, world) {
  const px = p.worldX - world.scrollX;
  const py = p.y + Math.sin(world.t * 3 + p.bob) * 4;
  if (p.kind === 'corn') {
    ctx.fillStyle = '#f7c948';
    ctx.beginPath();
    ctx.ellipse(px, py, 9, 13, 0.3, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#d9a441';
    for (let i = -1; i <= 1; i += 1) {
      ellipse(ctx, px + i * 5, py - 5, 1.6, 1.6);
      ellipse(ctx, px + i * 5, py + 1, 1.6, 1.6);
    }
    ctx.fillStyle = '#5d8a3a';
    ctx.beginPath();
    ctx.moveTo(px - 8, py + 10);
    ctx.lineTo(px + 8, py + 10);
    ctx.lineTo(px, py + 18);
    ctx.closePath();
    ctx.fill();
  } else {
    // Golden feather.
    ctx.save();
    ctx.translate(px, py);
    ctx.rotate(Math.sin(world.t * 2 + p.bob) * 0.3);
    ctx.fillStyle = '#ffd23b';
    ctx.beginPath();
    ctx.ellipse(0, 0, 8, 20, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#e8a91c';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(0, -18);
    ctx.lineTo(0, 20);
    ctx.stroke();
    ctx.restore();
  }
}

function drawParticles(ctx, world) {
  for (const p of world.particles) {
    const a = Math.max(0, p.life / p.maxLife);
    ctx.globalAlpha = a;
    ctx.fillStyle = p.kind === 'gold' ? '#ffd23b' : p.kind === 'corn' ? '#f7c948' : '#e8c07a';
    ctx.save();
    ctx.translate(p.x, p.y);
    ctx.rotate(p.life * 6);
    ctx.fillRect(-p.size / 2, -p.size / 4, p.size, p.size / 2);
    ctx.restore();
  }
  ctx.globalAlpha = 1;
}

function drawHud(ctx, world, ui) {
  ctx.fillStyle = 'rgba(20, 10, 20, 0.55)';
  rr(ctx, 16, 14, 300, 84, 10);
  ctx.fill();
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 26px sans-serif';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText(`SCORE ${world.score}`, 32, 42);
  ctx.font = '18px sans-serif';
  ctx.fillStyle = '#ffd98a';
  ctx.fillText(`DIST ${Math.floor(world.distanceM)} / ${GOAL_M} m`, 32, 74);
  // Progress bar to the forest.
  ctx.fillStyle = 'rgba(20, 10, 20, 0.55)';
  rr(ctx, 340, 22, 600, 26, 13);
  ctx.fill();
  const prog = Math.min(1, world.distanceM / GOAL_M);
  ctx.fillStyle = '#7d9b3a';
  rr(ctx, 344, 26, 592 * prog, 18, 9);
  ctx.fill();
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 15px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('🦃  ESCAPE  →  🌲 FREEDOM FOREST', 640, 35);
  // Lives as feathers.
  ctx.textAlign = 'left';
  for (let i = 0; i < 3; i += 1) {
    ctx.fillStyle = i < world.lives ? '#ffd23b' : 'rgba(255,255,255,0.25)';
    ctx.save();
    ctx.translate(1000 + i * 40, 40);
    ctx.rotate(0.5);
    ctx.beginPath();
    ctx.ellipse(0, 0, 7, 16, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
  // Farmer proximity bar (bottom).
  const gapFrac = Math.max(0, Math.min(1, world.farmerGap / 260));
  ctx.fillStyle = 'rgba(20, 10, 20, 0.55)';
  rr(ctx, 16, VIEW_H - 44, 420, 28, 14);
  ctx.fill();
  ctx.fillStyle = gapFrac > 0.5 ? '#7d9b3a' : gapFrac > 0.25 ? '#e07840' : '#d23b3b';
  rr(ctx, 20, VIEW_H - 40, 412 * gapFrac, 20, 10);
  ctx.fill();
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 14px sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('FARMER', 452, VIEW_H - 30);
  if (world.burstT > 0) {
    ctx.fillStyle = '#ffd23b';
    ctx.font = 'bold 20px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('GOLDEN FEATHER — SPEED BURST!', 640, 130);
  }
  // Mute button.
  ctx.fillStyle = 'rgba(20, 10, 20, 0.55)';
  rr(ctx, MUTE_BUTTON.x, MUTE_BUTTON.y, MUTE_BUTTON.w, MUTE_BUTTON.h, 8);
  ctx.fill();
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 14px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(ui.muted ? 'MUTED' : 'SOUND', MUTE_BUTTON.x + MUTE_BUTTON.w / 2, MUTE_BUTTON.y + 19);
}

function drawButton(ctx, rect, label) {
  ctx.fillStyle = '#e07840';
  rr(ctx, rect.x, rect.y, rect.w, rect.h, 12);
  ctx.fill();
  ctx.strokeStyle = '#fff';
  ctx.lineWidth = 3;
  rr(ctx, rect.x, rect.y, rect.w, rect.h, 12);
  ctx.stroke();
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 28px sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(label, rect.x + rect.w / 2, rect.y + rect.h / 2 + 1);
}

function drawTitle(ctx, world, ui) {
  ctx.fillStyle = 'rgba(20, 8, 24, 0.45)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  // The turkey, centre stage, with the farmer looming behind.
  drawTurkey(ctx, world, 330, GROUND_Y, 2.1, { runPhase: 0 });
  drawFarmer(ctx, { ...world, farmerGap: 150, t: world.t });
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffd98a';
  ctx.font = 'bold 84px sans-serif';
  ctx.fillText('GOBBLE GETAWAY', 640, 150);
  ctx.fillStyle = '#fff';
  ctx.font = '28px sans-serif';
  ctx.fillText('The turkey escapes Thanksgiving dinner — outrun the farmer!', 640, 205);
  ctx.font = '20px sans-serif';
  ctx.fillStyle = '#ffd98a';
  ctx.fillText('Jump the hay bales, fences and the hot oven. Time the carving knife.', 640, 240);
  ctx.fillText('Grab corn (+25) and golden feathers (+100). Reach the forest at 1500 m.', 640, 270);
  drawButton(ctx, START_BUTTON, '▶  START THE ESCAPE');
  ctx.fillStyle = '#fff';
  ctx.font = '18px sans-serif';
  ctx.fillText('SPACE / ↑ / click — jump      ↓ / S — slide      P — pause      M — mute', 640, 620);
  if (ui.best > 0) {
    ctx.fillStyle = '#ffd98a';
    ctx.font = 'bold 18px sans-serif';
    ctx.fillText(`Best escape so far: ${ui.best} m`, 640, 650);
  }
}

function drawEnd(ctx, world, ui) {
  const escaped = world.mode === 'escaped';
  ctx.fillStyle = escaped ? 'rgba(20, 60, 30, 0.55)' : 'rgba(40, 8, 8, 0.6)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  if (!escaped) {
    // The farmer holds the turkey up by its feet.
    ctx.save();
    ctx.translate(640, 300);
    ctx.rotate(Math.PI);
    drawTurkey(ctx, world, 0, 0, 1.6, { runPhase: 0 });
    ctx.restore();
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 20px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('The farmer got you...', 640, 470);
  } else {
    drawTurkey(ctx, world, 640, GROUND_Y - 40, 2.0, { runPhase: 0 });
    ctx.fillStyle = '#a8e063';
    ctx.font = 'bold 20px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('Free at last — no Thanksgiving table for this bird!', 640, 400);
  }
  ctx.textAlign = 'center';
  ctx.fillStyle = escaped ? '#a8e063' : '#ff8a7a';
  ctx.font = 'bold 72px sans-serif';
  ctx.fillText(escaped ? 'ESCAPED!' : 'CAUGHT!', 640, 150);
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 30px sans-serif';
  ctx.fillText(`Score ${world.score}    •    Distance ${Math.floor(world.distanceM)} m`, 640, 210);
  if (ui.best > 0) {
    ctx.fillStyle = '#ffd98a';
    ctx.font = '20px sans-serif';
    ctx.fillText(`Best escape: ${ui.best} m`, 640, 250);
  }
  drawButton(ctx, RESTART_BUTTON, '↻  RUN AGAIN  (R)');
}

export function drawWorld(ctx, world, ui) {
  ctx.clearRect(0, 0, VIEW_W, VIEW_H);
  drawSky(ctx, world);
  drawHills(ctx, world);
  drawGround(ctx, world);
  if (world.mode === 'title') {
    drawTitle(ctx, world, ui);
    return;
  }
  // Playfield (shared by play, pause, and both end screens).
  for (const ob of world.obstacles) {
    const x = obstacleScreenX(ob, world);
    if (x < -260 || x > VIEW_W + 120) continue;
    if (ob.kind === 'bale') drawBale(ctx, x);
    else if (ob.kind === 'fence') drawFence(ctx, x);
    else if (ob.kind === 'oven') drawOven(ctx, x, world.t);
    else if (ob.kind === 'knife') drawKnife(ctx, ob, world);
  }
  for (const p of world.pickups) {
    if (!p.taken) drawPickup(ctx, p, world);
  }
  drawFarmer(ctx, world);
  const tk = world.turkey;
  const flash = tk.invulnT > 0 && world.mode === 'play';
  // drawTurkey is anchored at the feet: feet y = tk.y + TURKEY_H.
  drawTurkey(ctx, world, TURKEY_X + TURKEY_W / 2, tk.y + TURKEY_H, 1, {
    sliding: tk.sliding, runPhase: tk.grounded ? tk.runPhase : 0, flash,
  });
  drawParticles(ctx, world);
  drawHud(ctx, world, ui);
  if (world.mode === 'caught' || world.mode === 'escaped') {
    drawEnd(ctx, world, ui);
  } else if (ui.paused) {
    ctx.fillStyle = 'rgba(20, 8, 24, 0.6)';
    ctx.fillRect(0, 0, VIEW_W, VIEW_H);
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 64px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('PAUSED', 640, 330);
    ctx.font = '22px sans-serif';
    ctx.fillText('Press P to keep running', 640, 380);
  }
}
