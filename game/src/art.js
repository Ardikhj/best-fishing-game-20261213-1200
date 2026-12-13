// The painter for Lantern Shoal: sky, hills, water, the dock, the angler,
// and every fish, all drawn with canvas paths. No image files anywhere.

import { VIEW, paletteAt, spot } from "./world.js";
import { clamp, lerp, cssColor } from "./rng.js";

const { w: W, h: H, waterY, bedY } = VIEW;

// Deterministic pseudo-random from an integer, for stars and reeds that
// must not shimmer between frames.
function hash(n) {
  let x = Math.sin(n * 127.1 + 311.7) * 43758.5453;
  return x - Math.floor(x);
}

export function drawSky(ctx, game) {
  const pal = paletteAt(game.hour);
  const grad = ctx.createLinearGradient(0, 0, 0, waterY + 40);
  grad.addColorStop(0, cssColor(pal.skyTop));
  grad.addColorStop(1, cssColor(pal.skyLow));
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, W, waterY + 2);

  // Stars fade in with the night.
  if (pal.night > 0.05) {
    for (let i = 0; i < 110; i++) {
      const x = hash(i * 3 + 1) * W;
      const y = hash(i * 3 + 2) * (waterY - 60);
      const tw = 0.5 + 0.5 * Math.sin(game.time * 2 + i);
      ctx.fillStyle = `rgba(255,252,230,${(0.25 + 0.6 * tw) * pal.night})`;
      const r = hash(i * 3 + 3) * 1.6 + 0.5;
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // Sun by day, moon by night: one disc that changes its face.
  const glow = ctx.createRadialGradient(pal.sunX, pal.sunY, 6, pal.sunX, pal.sunY, 130);
  glow.addColorStop(0, cssColor(pal.sun, 0.55));
  glow.addColorStop(1, cssColor(pal.sun, 0));
  ctx.fillStyle = glow;
  ctx.fillRect(pal.sunX - 140, pal.sunY - 140, 280, 280);
  ctx.fillStyle = cssColor(pal.sun);
  ctx.beginPath();
  ctx.arc(pal.sunX, pal.sunY, 30, 0, Math.PI * 2);
  ctx.fill();
  if (pal.night > 0.4) {
    ctx.fillStyle = cssColor(pal.skyTop, pal.night);
    ctx.beginPath();
    ctx.arc(pal.sunX + 14, pal.sunY - 8, 26, 0, Math.PI * 2);
    ctx.fill();
  }

  drawClouds(ctx, game, pal);
  drawHills(ctx, pal);
}

function drawClouds(ctx, game, pal) {
  ctx.fillStyle = cssColor([255, 255, 255], 0.5 - pal.night * 0.32);
  for (let i = 0; i < 6; i++) {
    const speed = 4 + i * 1.7;
    const x = ((hash(i + 40) * (W + 360) + game.time * speed) % (W + 360)) - 180;
    const y = 36 + hash(i + 60) * 110;
    const s = 0.7 + hash(i + 80) * 0.9;
    ctx.beginPath();
    ctx.ellipse(x, y, 62 * s, 17 * s, 0, 0, Math.PI * 2);
    ctx.ellipse(x + 40 * s, y + 5 * s, 44 * s, 13 * s, 0, 0, Math.PI * 2);
    ctx.ellipse(x - 42 * s, y + 6 * s, 40 * s, 12 * s, 0, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawHills(ctx, pal) {
  // Two ridges across the lake, the far one paler.
  for (const [lift, alpha, seed] of [[64, 0.45, 7], [30, 0.8, 13]]) {
    ctx.fillStyle = cssColor(pal.hill, alpha);
    ctx.beginPath();
    ctx.moveTo(0, waterY);
    for (let x = 0; x <= W; x += 32) {
      const y = waterY - lift - Math.sin(x * 0.004 + seed) * 26 - hash(seed * 100 + x / 32) * 14;
      ctx.lineTo(x, y);
    }
    ctx.lineTo(W, waterY);
    ctx.closePath();
    ctx.fill();
  }
  // Pine silhouettes on the near ridge.
  ctx.fillStyle = cssColor(pal.hill, 0.95);
  for (let i = 0; i < 26; i++) {
    const x = 330 + hash(i + 200) * (W - 360);
    const base = waterY - 26 - Math.sin(x * 0.004 + 13) * 26;
    const s = 10 + hash(i + 300) * 16;
    ctx.beginPath();
    ctx.moveTo(x, base - s * 1.7);
    ctx.lineTo(x - s * 0.42, base);
    ctx.lineTo(x + s * 0.42, base);
    ctx.closePath();
    ctx.fill();
  }
}

export function drawWater(ctx, game) {
  const pal = paletteAt(game.hour);
  const grad = ctx.createLinearGradient(0, waterY, 0, H);
  grad.addColorStop(0, cssColor(pal.waterTop, 0.92));
  grad.addColorStop(1, cssColor(pal.waterDeep, 0.97));
  ctx.fillStyle = grad;
  ctx.fillRect(0, waterY, W, H - waterY);

  // Sun glitter path on the surface.
  ctx.fillStyle = cssColor(pal.sun, 0.2);
  for (let i = 0; i < 46; i++) {
    const spread = 26 + (i / 46) * 130;
    const x = pal.sunX + (hash(i * 7 + Math.floor(game.time * 2)) - 0.5) * spread * 2;
    const y = waterY + 4 + (i / 46) * 120;
    const len = 8 + hash(i * 11) * 26 * (1 - i / 60);
    ctx.fillRect(x - len / 2, y, len, 2.2);
  }

  // Drifting light rays under the surface by day.
  if (pal.night < 0.8) {
    ctx.fillStyle = `rgba(255,255,240,${0.05 * (1 - pal.night)})`;
    for (let i = 0; i < 5; i++) {
      const x = 420 + i * 190 + Math.sin(game.time * 0.3 + i * 2) * 24;
      ctx.beginPath();
      ctx.moveTo(x, waterY);
      ctx.lineTo(x + 46, waterY);
      ctx.lineTo(x + 130, bedY);
      ctx.lineTo(x + 30, bedY);
      ctx.closePath();
      ctx.fill();
    }
  }

  drawLakeBed(ctx, game, pal);

  // Surface line with a gentle wave.
  ctx.strokeStyle = cssColor([255, 255, 255], 0.5);
  ctx.lineWidth = 2;
  ctx.beginPath();
  for (let x = 0; x <= W; x += 16) {
    const y = waterY + Math.sin(x * 0.02 + game.time * 1.6) * 1.6;
    if (x === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.stroke();
}

function drawLakeBed(ctx, game, pal) {
  // The bed follows the spot's shelf: shallow sand, then the drop.
  const shelfX = 300 + spot(game).shelf * 900;
  ctx.fillStyle = cssColor(mixBed(pal), 1);
  ctx.beginPath();
  ctx.moveTo(0, H);
  ctx.lineTo(0, waterY + 150);
  ctx.quadraticCurveTo(220, waterY + 210, shelfX - 90, waterY + 250);
  ctx.quadraticCurveTo(shelfX + 60, bedY - 30, W, bedY - 6);
  ctx.lineTo(W, H);
  ctx.closePath();
  ctx.fill();

  // Rocks and weed tufts along the bed.
  for (let i = 0; i < 30; i++) {
    const x = 260 + hash(i + 500) * (W - 300);
    const depth = clamp((x - shelfX + 200) / 500, 0, 1);
    const y = lerp(waterY + 262, bedY - 2, depth) + hash(i + 600) * 8;
    if (i % 3 === 0) {
      ctx.fillStyle = cssColor(pal.hill, 0.55);
      ctx.beginPath();
      ctx.ellipse(x, y, 14 + hash(i) * 18, 7 + hash(i + 9) * 6, 0, Math.PI, 0);
      ctx.fill();
    } else {
      ctx.strokeStyle = `rgba(70,150,110,${0.5 - pal.night * 0.25})`;
      ctx.lineWidth = 2.4;
      for (let b = -1; b <= 1; b++) {
        const sway = Math.sin(game.time * 1.2 + i + b) * 5;
        ctx.beginPath();
        ctx.moveTo(x + b * 4, y);
        ctx.quadraticCurveTo(x + b * 4 + sway, y - 16, x + b * 6 + sway * 1.6, y - 30 - hash(i + b) * 14);
        ctx.stroke();
      }
    }
  }
}

function mixBed(pal) {
  return [
    Math.round(lerp(120, 30, pal.night)),
    Math.round(lerp(112, 40, pal.night)),
    Math.round(lerp(84, 52, pal.night)),
  ];
}

// Concentric ripples where something touched the surface.
export function drawRipple(ctx, x, age, strength = 1) {
  for (let i = 0; i < 3; i++) {
    const t = age * 0.9 - i * 0.22;
    if (t < 0 || t > 1) continue;
    ctx.strokeStyle = `rgba(255,255,255,${(1 - t) * 0.55 * strength})`;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(x, waterY + 2, 6 + t * 52, 2 + t * 9, 0, 0, Math.PI * 2);
    ctx.stroke();
  }
}

// The shore furniture changes with the spot: reeds, pier posts, or the
// lantern post over the deep hole. The angler stands at x=210 either way.
export const ANGLER_X = 212;
export const DOCK_Y = waterY - 26;

export function drawShore(ctx, game) {
  const pal = paletteAt(game.hour);
  const id = spot(game).id;

  // Grassy bank the dock grows out of.
  ctx.fillStyle = cssColor([62, 96, 66].map((c) => Math.round(c * (1 - pal.night * 0.55))));
  ctx.beginPath();
  ctx.moveTo(0, waterY + 90);
  ctx.quadraticCurveTo(90, waterY - 44, 250, DOCK_Y + 4);
  ctx.lineTo(300, waterY + 60);
  ctx.quadraticCurveTo(140, waterY + 130, 0, waterY + 170);
  ctx.closePath();
  ctx.fill();

  // Dock planks.
  const wood = [128, 92, 58].map((c) => Math.round(c * (1 - pal.night * 0.4)));
  ctx.fillStyle = cssColor(wood);
  ctx.fillRect(96, DOCK_Y, 196, 10);
  ctx.fillStyle = cssColor(wood.map((c) => Math.round(c * 0.72)));
  for (let x = 104; x < 288; x += 26) ctx.fillRect(x, DOCK_Y, 3, 10);
  for (const px of [120, 196, 272]) ctx.fillRect(px, DOCK_Y + 8, 9, 74);

  if (id === "reeds") drawReeds(ctx, game, pal);
  if (id === "pier") drawPierPosts(ctx, pal);
  if (id === "hole") drawLanternPost(ctx, game, pal);

  // A bucket and a tackle box keep the angler company.
  ctx.fillStyle = cssColor([176, 84, 60].map((c) => Math.round(c * (1 - pal.night * 0.35))));
  ctx.beginPath();
  ctx.moveTo(258, DOCK_Y);
  ctx.lineTo(262, DOCK_Y - 24);
  ctx.lineTo(284, DOCK_Y - 24);
  ctx.lineTo(288, DOCK_Y);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = cssColor([84, 110, 140].map((c) => Math.round(c * (1 - pal.night * 0.35))));
  ctx.fillRect(150, DOCK_Y - 18, 34, 18);
  ctx.fillStyle = "rgba(255,255,255,0.25)";
  ctx.fillRect(150, DOCK_Y - 18, 34, 4);
}

function drawReeds(ctx, game, pal) {
  for (let i = 0; i < 42; i++) {
    const x = 300 + hash(i + 700) * 330;
    const tall = 60 + hash(i + 800) * 90;
    const sway = Math.sin(game.time * 0.9 + i * 1.3) * 6;
    ctx.strokeStyle = `rgba(74,${140 - pal.night * 60},84,0.9)`;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(x, waterY + 26);
    ctx.quadraticCurveTo(x + sway * 0.4, waterY - tall * 0.5, x + sway, waterY - tall);
    ctx.stroke();
    if (i % 4 === 0) {
      ctx.fillStyle = cssColor([110, 76, 44].map((c) => Math.round(c * (1 - pal.night * 0.4))));
      ctx.beginPath();
      ctx.ellipse(x + sway, waterY - tall - 8, 4, 13, sway * 0.02, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}

function drawPierPosts(ctx, pal) {
  const wood = [104, 76, 50].map((c) => Math.round(c * (1 - pal.night * 0.4)));
  for (const [x, top] of [[470, 58], [640, 44], [830, 66]]) {
    ctx.fillStyle = cssColor(wood);
    ctx.fillRect(x, waterY - top, 13, top + 130);
    ctx.fillStyle = cssColor(wood.map((c) => Math.round(c * 1.25)));
    ctx.fillRect(x - 2, waterY - top, 17, 7);
  }
  // A forgotten rope between two posts.
  ctx.strokeStyle = `rgba(210,190,150,${0.75 - pal.night * 0.3})`;
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.moveTo(483, waterY - 50);
  ctx.quadraticCurveTo(560, waterY - 8, 640, waterY - 38);
  ctx.stroke();
}

function drawLanternPost(ctx, game, pal) {
  const x = 306;
  ctx.fillStyle = cssColor([70, 52, 40].map((c) => Math.round(c * (1 - pal.night * 0.3))));
  ctx.fillRect(x, DOCK_Y - 128, 8, 128);
  ctx.fillRect(x, DOCK_Y - 128, 44, 7);
  const lx = x + 40;
  const ly = DOCK_Y - 104;
  const flicker = 0.9 + Math.sin(game.time * 7) * 0.05 + Math.sin(game.time * 13.7) * 0.05;
  const glowR = (70 + pal.night * 130) * flicker;
  const glow = ctx.createRadialGradient(lx, ly, 4, lx, ly, glowR);
  glow.addColorStop(0, `rgba(255,196,96,${0.5 + pal.night * 0.3})`);
  glow.addColorStop(1, "rgba(255,196,96,0)");
  ctx.fillStyle = glow;
  ctx.fillRect(lx - glowR, ly - glowR, glowR * 2, glowR * 2);
  ctx.fillStyle = "#3a2c20";
  ctx.fillRect(lx - 9, ly - 14, 18, 26);
  ctx.fillStyle = `rgba(255,214,130,${0.85 * flicker})`;
  ctx.fillRect(lx - 6, ly - 10, 12, 18);
}

// The angler and rod. `pose` carries the aim angle (radians, up from
// horizontal), how far the rod bends (0..1), and a little idle breathing.
export function rodGeometry(pose) {
  const handX = ANGLER_X + 26;
  const handY = DOCK_Y - 66;
  const len = 168;
  const tipX = handX + Math.cos(pose.angle) * len;
  const tipY = handY - Math.sin(pose.angle) * len + pose.bend * 46;
  const ctrlX = handX + Math.cos(pose.angle) * len * 0.55;
  const ctrlY = handY - Math.sin(pose.angle) * len * 0.55 + pose.bend * 14;
  return { handX, handY, tipX, tipY, ctrlX, ctrlY };
}

export function drawAngler(ctx, game, pose) {
  const pal = paletteAt(game.hour);
  const dim = 1 - pal.night * 0.35;
  const bob = Math.sin(game.time * 1.8) * 1.4;
  const x = ANGLER_X;
  const feet = DOCK_Y + bob * 0.2;
  const hipY = feet - 52;
  const shoulderY = feet - 96 + bob;

  const coat = cssColor([196, 92, 56].map((c) => Math.round(c * dim)));
  const trousers = cssColor([64, 74, 96].map((c) => Math.round(c * dim)));
  const skin = cssColor([238, 190, 152].map((c) => Math.round(c * dim)));

  // Legs and boots.
  ctx.strokeStyle = trousers;
  ctx.lineWidth = 11;
  ctx.lineCap = "round";
  ctx.beginPath();
  ctx.moveTo(x, hipY);
  ctx.lineTo(x - 10, feet - 4);
  ctx.moveTo(x, hipY);
  ctx.lineTo(x + 13, feet - 4);
  ctx.stroke();
  ctx.fillStyle = cssColor([52, 40, 32].map((c) => Math.round(c * dim)));
  ctx.fillRect(x - 19, feet - 6, 17, 6);
  ctx.fillRect(x + 6, feet - 6, 18, 6);

  // Coat with a belt, leaning into the cast.
  const lean = pose.lean ?? 0;
  ctx.fillStyle = coat;
  ctx.beginPath();
  ctx.moveTo(x - 15, hipY + 8);
  ctx.quadraticCurveTo(x - 17 + lean * 10, shoulderY + 16, x - 9 + lean * 16, shoulderY);
  ctx.lineTo(x + 13 + lean * 16, shoulderY + 2);
  ctx.quadraticCurveTo(x + 17 + lean * 8, hipY - 6, x + 14, hipY + 10);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = "rgba(0,0,0,0.22)";
  ctx.fillRect(x - 15, hipY - 4, 30, 6);

  // Head, scarf, and a wide-brimmed hat.
  const headX = x + 2 + lean * 16;
  const headY = shoulderY - 15;
  ctx.fillStyle = skin;
  ctx.beginPath();
  ctx.arc(headX, headY, 12.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = cssColor([240, 200, 90].map((c) => Math.round(c * dim)));
  ctx.fillRect(headX - 10, headY + 9, 21, 7); // scarf
  ctx.fillStyle = cssColor([120, 92, 52].map((c) => Math.round(c * dim)));
  ctx.beginPath();
  ctx.ellipse(headX, headY - 8, 21, 5.5, -0.06, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.ellipse(headX, headY - 13, 12, 8, 0, Math.PI, 0);
  ctx.fill();
  // Eye, looking out over the water.
  ctx.fillStyle = "#2a2118";
  ctx.beginPath();
  ctx.arc(headX + 7, headY - 1, 1.9, 0, Math.PI * 2);
  ctx.fill();

  // Arms to the rod handle, then the rod itself.
  const rod = rodGeometry(pose);
  ctx.strokeStyle = coat;
  ctx.lineWidth = 9;
  ctx.beginPath();
  ctx.moveTo(x + 8 + lean * 16, shoulderY + 8);
  ctx.quadraticCurveTo(x + 24, shoulderY + 22, rod.handX, rod.handY);
  ctx.stroke();
  ctx.strokeStyle = skin;
  ctx.lineWidth = 7;
  ctx.beginPath();
  ctx.moveTo(rod.handX - 4, rod.handY + 3);
  ctx.lineTo(rod.handX + 3, rod.handY - 2);
  ctx.stroke();

  ctx.strokeStyle = cssColor([96, 64, 38].map((c) => Math.round(c * dim)));
  ctx.lineWidth = 4.5;
  ctx.beginPath();
  ctx.moveTo(rod.handX - 16, rod.handY + 9);
  ctx.quadraticCurveTo(rod.ctrlX, rod.ctrlY, rod.tipX, rod.tipY);
  ctx.stroke();
  ctx.strokeStyle = "rgba(255,255,255,0.35)";
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.moveTo(rod.handX - 16, rod.handY + 7.5);
  ctx.quadraticCurveTo(rod.ctrlX, rod.ctrlY - 1.5, rod.tipX, rod.tipY - 1.5);
  ctx.stroke();
  return rod;
}

// The fishing line: a sagging curve from rod tip to wherever the hook is.
// Tension pulls it straight and colours it from pale to warning red.
export function drawLine(ctx, rod, hookX, hookY, tension = 0) {
  const sag = lerp(64, 4, clamp(tension, 0, 1));
  const midX = (rod.tipX + hookX) / 2;
  const midY = Math.max(rod.tipY, hookY) + sag * 0.4 + Math.abs(hookX - rod.tipX) * 0.04;
  const danger = clamp((tension - 0.62) / 0.38, 0, 1);
  ctx.strokeStyle = danger > 0
    ? `rgba(255,${Math.round(220 - danger * 150)},${Math.round(200 - danger * 160)},0.95)`
    : "rgba(245,248,255,0.8)";
  ctx.lineWidth = 1.8;
  ctx.beginPath();
  ctx.moveTo(rod.tipX, rod.tipY);
  ctx.quadraticCurveTo(midX, midY, hookX, hookY);
  ctx.stroke();
}

export function drawBobber(ctx, x, y, dip = 0) {
  const by = y + dip;
  ctx.fillStyle = "#e8eef7";
  ctx.beginPath();
  ctx.arc(x, by, 7, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#d64541";
  ctx.beginPath();
  ctx.arc(x, by, 7, Math.PI, Math.PI * 2);
  ctx.fill();
  ctx.fillRect(x - 1.2, by - 13, 2.4, 7);
  ctx.fillStyle = "#ffd166";
  ctx.beginPath();
  ctx.arc(x, by - 14, 2.6, 0, Math.PI * 2);
  ctx.fill();
}

// One fish, painted from its species data: body proportions, fin colour,
// spots, whiskers, or a glowing lantern on a stalk. `dir` is +1 facing
// right, -1 facing left; `phase` drives the tail beat.
export function drawFish(ctx, species, x, y, sizePx, dir, phase, opts = {}) {
  const alpha = opts.alpha ?? 1;
  const silhouette = opts.silhouette ?? false;
  const sh = species.shape;
  const len = sizePx * sh.length;
  const height = sizePx * sh.height;
  const beat = Math.sin(phase) * (opts.struggle ? 0.5 : 0.28);
  const body = silhouette ? [30, 44, 66] : species.body;
  const belly = silhouette ? [40, 56, 82] : species.belly;
  const fin = silhouette ? [26, 38, 58] : species.fin;

  ctx.save();
  ctx.translate(x, y);
  ctx.scale(dir, 1);
  ctx.rotate(opts.tilt ?? 0);
  ctx.globalAlpha = alpha;

  if (species.glow && !silhouette) {
    const glow = ctx.createRadialGradient(0, 0, 2, 0, 0, len * 0.85);
    glow.addColorStop(0, cssColor(species.glow, 0.4));
    glow.addColorStop(1, cssColor(species.glow, 0));
    ctx.fillStyle = glow;
    ctx.fillRect(-len, -len * 0.7, len * 2, len * 1.4);
  }

  // Tail fin, beating.
  const tailX = -len * 0.5;
  const tailLen = len * sh.tail;
  ctx.fillStyle = cssColor(fin, 0.9);
  ctx.beginPath();
  ctx.moveTo(tailX + 4, 0);
  ctx.quadraticCurveTo(tailX - tailLen * 0.6, -height * 0.75 + beat * height, tailX - tailLen, -height * 0.95 + beat * height * 1.3);
  ctx.quadraticCurveTo(tailX - tailLen * 0.45, beat * height * 0.8, tailX - tailLen, height * 0.95 + beat * height * 1.3);
  ctx.quadraticCurveTo(tailX - tailLen * 0.6, height * 0.75 + beat * height, tailX + 4, 0);
  ctx.fill();

  // Dorsal fin.
  ctx.beginPath();
  ctx.moveTo(-len * 0.18, -height * 0.82);
  ctx.quadraticCurveTo(len * 0.02, -height * 1.5, len * 0.24, -height * 0.78);
  ctx.quadraticCurveTo(0, -height * 0.62, -len * 0.18, -height * 0.82);
  ctx.fill();

  // Body: a tapered oval, deeper toward the head.
  const grad = ctx.createLinearGradient(0, -height, 0, height);
  grad.addColorStop(0, cssColor(body));
  grad.addColorStop(0.55, cssColor(body));
  grad.addColorStop(1, cssColor(belly));
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.moveTo(-len * 0.5, 0);
  ctx.quadraticCurveTo(-len * 0.1, -height, len * (0.5 - sh.snout * 0.4), -height * 0.62);
  ctx.quadraticCurveTo(len * 0.5, -height * 0.18, len * 0.5, 0);
  ctx.quadraticCurveTo(len * 0.5, height * 0.3, len * (0.5 - sh.snout * 0.4), height * 0.6);
  ctx.quadraticCurveTo(-len * 0.1, height, -len * 0.5, 0);
  ctx.fill();

  // Scale arcs catching the light.
  if (!silhouette) {
    ctx.strokeStyle = "rgba(255,255,255,0.20)";
    ctx.lineWidth = 1.4;
    for (let row = 0; row < 3; row++) {
      for (let col = 0; col < 5; col++) {
        const sx = -len * 0.32 + col * len * 0.15 + (row % 2) * len * 0.07;
        const sy = -height * 0.42 + row * height * 0.4;
        ctx.beginPath();
        ctx.arc(sx, sy, len * 0.075, 0.15 * Math.PI, 0.85 * Math.PI);
        ctx.stroke();
      }
    }
  }

  if (species.spots && !silhouette) {
    ctx.fillStyle = cssColor(species.spots, 0.65);
    for (let i = 0; i < 9; i++) {
      const sx = -len * 0.38 + hash(i * 3 + species.id.length) * len * 0.72;
      const sy = (hash(i * 5 + 2) - 0.5) * height * 1.1;
      ctx.beginPath();
      ctx.arc(sx, sy, 1.5 + hash(i) * 1.7, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // Pectoral fin, fanning.
  ctx.fillStyle = cssColor(fin, 0.85);
  ctx.beginPath();
  const fan = Math.sin(phase * 1.4) * 0.25;
  ctx.moveTo(len * 0.16, height * 0.28);
  ctx.quadraticCurveTo(len * 0.02, height * (0.95 + fan), -len * 0.12, height * 0.72);
  ctx.quadraticCurveTo(len * 0.02, height * 0.4, len * 0.16, height * 0.28);
  ctx.fill();

  // Gill curve and eye.
  ctx.strokeStyle = "rgba(20,30,40,0.35)";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(len * 0.3, 0, height * 0.66, -0.9, 0.9);
  ctx.stroke();
  ctx.fillStyle = silhouette ? cssColor(belly) : "#ffffff";
  ctx.beginPath();
  ctx.arc(len * 0.36, -height * 0.24, Math.max(2.6, height * 0.17), 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = silhouette ? cssColor(body) : "#16202c";
  ctx.beginPath();
  ctx.arc(len * 0.38, -height * 0.24, Math.max(1.5, height * 0.1), 0, Math.PI * 2);
  ctx.fill();

  // Mouth, opening when it bites.
  const gape = opts.gape ?? 0;
  ctx.strokeStyle = "rgba(20,30,40,0.55)";
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.moveTo(len * 0.5, -gape * height * 0.3);
  ctx.quadraticCurveTo(len * 0.42, gape * height * 0.2, len * 0.5, gape * height * 0.42);
  ctx.stroke();

  if (species.whiskers && !silhouette) {
    ctx.strokeStyle = cssColor(belly, 0.9);
    ctx.lineWidth = 1.8;
    for (const s of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(len * 0.46, s * height * 0.18);
      ctx.quadraticCurveTo(len * 0.68, s * height * 0.5, len * 0.8, s * height * (0.3 + Math.sin(phase + s) * 0.12));
      ctx.stroke();
    }
  }

  if (species.lantern && !silhouette) {
    // The gilded lanternfish carries its light on a stalk.
    const lx = len * 0.62;
    const ly = -height * 1.25 + Math.sin(phase * 0.7) * 3;
    ctx.strokeStyle = cssColor(fin);
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(len * 0.3, -height * 0.7);
    ctx.quadraticCurveTo(len * 0.55, -height * 1.35, lx, ly);
    ctx.stroke();
    const glow = ctx.createRadialGradient(lx, ly, 1, lx, ly, 34);
    glow.addColorStop(0, "rgba(255,220,130,0.95)");
    glow.addColorStop(1, "rgba(255,220,130,0)");
    ctx.fillStyle = glow;
    ctx.fillRect(lx - 36, ly - 36, 72, 72);
    ctx.fillStyle = "#ffe9a8";
    ctx.beginPath();
    ctx.arc(lx, ly, 5.5, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.restore();
}

// Splash droplets and rising bubbles, one small particle pool.
export function makeParticles() {
  return [];
}

export function spawnSplash(pool, x, y, count, power = 1) {
  for (let i = 0; i < count; i++) {
    pool.push({
      x: x + (Math.random() - 0.5) * 14,
      y,
      vx: (Math.random() - 0.5) * 130 * power,
      vy: -(60 + Math.random() * 190) * power,
      life: 0,
      ttl: 0.45 + Math.random() * 0.4,
      r: 1.4 + Math.random() * 2.6,
      bubble: false,
    });
  }
}

export function spawnBubbles(pool, x, y, count) {
  for (let i = 0; i < count; i++) {
    pool.push({
      x: x + (Math.random() - 0.5) * 30,
      y: y + (Math.random() - 0.5) * 16,
      vx: (Math.random() - 0.5) * 14,
      vy: -(22 + Math.random() * 34),
      life: 0,
      ttl: 1.2 + Math.random(),
      r: 1.2 + Math.random() * 2.4,
      bubble: true,
    });
  }
}

export function stepParticles(ctx, pool, dt) {
  for (let i = pool.length - 1; i >= 0; i--) {
    const p = pool[i];
    p.life += dt;
    if (p.life >= p.ttl) {
      pool.splice(i, 1);
      continue;
    }
    if (!p.bubble) p.vy += 620 * dt;
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    const fade = 1 - p.life / p.ttl;
    if (p.bubble) {
      ctx.strokeStyle = `rgba(220,240,255,${0.55 * fade})`;
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
      ctx.stroke();
    } else {
      ctx.fillStyle = `rgba(235,248,255,${0.85 * fade})`;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}
