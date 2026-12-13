// Lantern Shoal: a day of fishing on one lake.
// Aim, charge, cast into the right depth at the right hour, strike on the
// plunge (never the nibble), and read the fish's surges on the reel.

import { makeRng, clamp, lerp } from "./rng.js";
import { newGame, startNextDay, buyUpgrade, buyBait, say, VIEW } from "./world.js";
import { BAITS } from "./species.js";
import {
  drawSky, drawWater, drawShore, drawAngler, drawLine, drawBobber, drawFish,
  drawRipple, makeParticles, stepParticles, spawnSplash,
} from "./art.js";
import {
  newCast, updateCast, pressAction, releaseAction, landingX,
  makeSchool, updateSchool, fishDrawSize,
} from "./fishing.js";
import { drawHud, drawCatchCard, drawShop, drawLog, drawTitle, drawDayEnd } from "./ui.js";
import { ensureAudio, toggleMute, sfx } from "./audio.js";
import { applyShot } from "./shots.js";

const canvas = document.getElementById("lake");
const ctx = canvas.getContext("2d");

const params = new URLSearchParams(location.search);
const shotName = params.get("shot");
const seed = Number(params.get("seed")) || (shotName ? 20261213 : (Date.now() % 2147483647));

let game = newGame(makeRng(seed));
let cast = newCast();
let school = makeSchool(game);
let particles = makeParticles();
let holding = false;
let buttons = [];
let prevPhase = game.phase;

if (shotName) {
  applyShot(game, cast, shotName);
  school = makeSchool(game);
  // Settle the ambient fish into the scene for the screenshot.
  for (let i = 0; i < 240; i++) updateSchool(game, school, 1 / 30);
  prevPhase = game.phase;
}

function resetGame() {
  game = newGame(makeRng(Date.now() % 2147483647));
  cast = newCast();
  school = makeSchool(game);
  particles = makeParticles();
  holding = false;
  prevPhase = game.phase;
}

function dismissCard() {
  cast.caughtCard = null;
  if (cast.dayOverAfterCard) {
    cast.dayOverAfterCard = false;
    game.phase = "dayEnd";
  } else {
    game.phase = "idle";
  }
}

function primaryPress() {
  ensureAudio();
  if (game.phase === "title") {
    game.phase = "idle";
    say(game, "Dawn. The lake is yours until 22:00 — earn 260 coins today.");
    return;
  }
  if (game.phase === "dayEnd") return;
  if (game.phase === "caught") {
    dismissCard();
    return;
  }
  if (game.panel) return;
  holding = true;
  pressAction(game, cast, particles);
}

function primaryRelease() {
  holding = false;
  releaseAction(game, cast, particles);
}

function handleButton(id) {
  ensureAudio();
  if (id === "start") {
    game.phase = "idle";
    say(game, "Dawn. The lake is yours until 22:00 — earn 260 coins today.");
  } else if (id === "next-day") {
    startNextDay(game);
    cast = newCast();
    school = makeSchool(game);
    say(game, `Day ${game.day}. Goal: ${game.goal} coins by 22:00.`);
  } else if (id === "dismiss-card") {
    dismissCard();
  } else if (id === "panel:shop") {
    game.panel = game.panel === "shop" ? null : "shop";
  } else if (id === "panel:log") {
    game.panel = game.panel === "log" ? null : "log";
  } else if (id === "panel:close") {
    game.panel = null;
  } else if (id.startsWith("spot:")) {
    if (game.phase === "idle") {
      game.spotIndex = Number(id.slice(5));
      school = makeSchool(game);
    } else say(game, "Finish this cast before moving spots.");
  } else if (id.startsWith("bait:")) {
    const i = Number(id.slice(5));
    if (game.baitStock[BAITS[i].id] > 0) game.baitIndex = i;
  } else if (id.startsWith("buy:")) {
    const result = buyUpgrade(game, id.slice(4));
    if (result === "bought") sfx.buy();
    else sfx.denied();
  } else if (id.startsWith("bait-buy:")) {
    const result = buyBait(game, id.slice(9));
    if (result === "bought") sfx.coin();
    else sfx.denied();
  }
}

function canvasPos(event) {
  const rect = canvas.getBoundingClientRect();
  return {
    x: ((event.clientX - rect.left) / rect.width) * VIEW.w,
    y: ((event.clientY - rect.top) / rect.height) * VIEW.h,
  };
}

canvas.addEventListener("pointermove", (event) => {
  const p = canvasPos(event);
  if (game.phase === "idle" || game.phase === "charging") {
    // Mouse height steers the cast angle; the rod follows.
    cast.angle = clamp(1.15 - (p.y / VIEW.h) * 0.85, 0.34, 1.12);
  }
});

canvas.addEventListener("pointerdown", (event) => {
  const p = canvasPos(event);
  const hit = [...buttons].reverse().find((b) => p.x >= b.x && p.x <= b.x + b.w && p.y >= b.y && p.y <= b.y + b.h);
  if (hit) {
    handleButton(hit.id);
    return;
  }
  primaryPress();
});

window.addEventListener("pointerup", () => {
  if (holding) primaryRelease();
});

window.addEventListener("keydown", (event) => {
  if (event.repeat) return;
  const key = event.key.toLowerCase();
  if (key === " " || key === "spacebar") {
    event.preventDefault();
    primaryPress();
  } else if (key === "arrowup") {
    cast.angle = clamp(cast.angle + 0.05, 0.34, 1.12);
  } else if (key === "arrowdown") {
    cast.angle = clamp(cast.angle - 0.05, 0.34, 1.12);
  } else if (key === "a" || key === "arrowleft") {
    if (game.phase === "idle") {
      game.spotIndex = (game.spotIndex + 2) % 3;
      school = makeSchool(game);
    }
  } else if (key === "d" || key === "arrowright") {
    if (game.phase === "idle") {
      game.spotIndex = (game.spotIndex + 1) % 3;
      school = makeSchool(game);
    }
  } else if (key === "1" || key === "2" || key === "3") {
    const i = Number(key) - 1;
    if (game.baitStock[BAITS[i].id] > 0) game.baitIndex = i;
    else say(game, `No ${BAITS[i].name} left — buy more in the shop (B).`);
  } else if (key === "b") {
    game.panel = game.panel === "shop" ? null : "shop";
  } else if (key === "l" || key === "tab") {
    event.preventDefault();
    game.panel = game.panel === "log" ? null : "log";
  } else if (key === "m") {
    ensureAudio();
    say(game, toggleMute() ? "Sound off." : "Sound on.");
  } else if (key === "escape") {
    game.panel = null;
  } else if (key === "enter") {
    if (game.phase === "title") handleButton("start");
    else if (game.phase === "dayEnd") handleButton("next-day");
    else if (game.phase === "caught") dismissCard();
  } else if (key === "r" && (game.phase === "dayEnd" || game.phase === "title")) {
    resetGame();
    game.phase = "idle";
    say(game, "A fresh morning. Goal: 260 coins by 22:00.");
  }
});

window.addEventListener("keyup", (event) => {
  if (event.key === " " && holding) primaryRelease();
});

// Depth zone labels along the water while aiming, so a cast is a choice.
function drawDepthZones() {
  if (game.phase !== "idle" && game.phase !== "charging") return;
  const zones = [
    [470, "shallows"],
    [760, "mid-water"],
    [1080, "the deep"],
  ];
  ctx.font = "600 15px Georgia, serif";
  ctx.textAlign = "center";
  for (const [x, label] of zones) {
    ctx.fillStyle = "rgba(244,236,217,0.55)";
    ctx.fillText(label, x, VIEW.waterY + 26);
    ctx.strokeStyle = "rgba(244,236,217,0.18)";
    ctx.setLineDash([4, 7]);
    ctx.beginPath();
    ctx.moveTo(x + 130, VIEW.waterY + 8);
    ctx.lineTo(x + 130, VIEW.bedY - 30);
    ctx.stroke();
    ctx.setLineDash([]);
  }
}

// The dotted arc of the cast being charged, and where it will land.
function drawAimArc(rod) {
  if (game.phase !== "charging") return;
  const landX = landingX(game, cast);
  const peakY = Math.min(rod.tipY, VIEW.waterY) - 90 - cast.power * 130;
  for (let i = 1; i < 22; i++) {
    const t = i / 22;
    const x = lerp(rod.tipX, landX, t);
    const y = lerp(lerp(rod.tipY, peakY, t), lerp(peakY, VIEW.waterY, t), t);
    ctx.fillStyle = "rgba(255,209,102,0.95)";
    ctx.strokeStyle = "rgba(90,60,10,0.55)";
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.arc(x, y, 4.4 - t * 1.6, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }
  ctx.strokeStyle = "rgba(255,209,102,0.95)";
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.ellipse(landX, VIEW.waterY + 3, 26 + Math.sin(game.time * 6) * 4, 7, 0, 0, Math.PI * 2);
  ctx.stroke();
}

function hookPoint(rod) {
  const t = cast.target;
  switch (game.phase) {
    case "flying":
      return { x: cast.bobber.x, y: cast.bobber.y, bobber: true };
    case "waiting":
    case "bite":
      return { x: cast.landX, y: VIEW.waterY + cast.nibbleDip, bobber: true };
    case "reeling":
      return t ? { x: t.x - t.dir * 30, y: t.y - 8, bobber: false } : { x: cast.landX, y: VIEW.waterY, bobber: true };
    case "caught":
      return { x: 336, y: VIEW.waterY - 66 - Math.abs(Math.sin(game.time * 3.2)) * 42, bobber: false };
    default:
      // The bobber dangles from the rod tip while you decide.
      return { x: rod.tipX + 6, y: rod.tipY + 58 + Math.sin(game.time * 2.1) * 4, bobber: true };
  }
}

function render() {
  drawSky(ctx, game);
  drawWater(ctx, game);

  for (const f of school) {
    const y = f.y + Math.sin(f.wobble * 1.7) * 7;
    drawFish(ctx, f.species, f.x, y, f.size, f.dir, f.phase, { alpha: 0.82 });
  }

  const t = cast.target;
  if (t && (game.phase === "waiting" || game.phase === "bite" || game.phase === "reeling")) {
    const size = fishDrawSize(t.species, t.sizeCm);
    drawFish(ctx, t.species, t.x, t.y, size, t.dir, t.phase, {
      alpha: game.phase === "reeling" ? 1 : 0.92,
      struggle: game.phase === "reeling",
      gape: game.phase === "bite" ? 0.9 : game.phase === "reeling" ? 0.55 : 0.15,
      tilt: game.phase === "reeling" ? Math.sin(game.time * 9) * 0.14 : 0,
    });
    if (game.phase === "bite") {
      ctx.fillStyle = "#ffd166";
      ctx.font = "800 44px Georgia, serif";
      ctx.textAlign = "center";
      ctx.fillText("!", cast.landX, VIEW.waterY - 44 + Math.sin(game.time * 16) * 4);
    }
  }

  for (const r of cast.ripples) drawRipple(ctx, r.x, r.age, r.strength);
  drawDepthZones();
  drawShore(ctx, game);
  const rod = drawAngler(ctx, game, cast.pose);
  drawAimArc(rod);

  if (game.phase !== "title" && game.phase !== "dayEnd") {
    const hook = hookPoint(rod);
    const tension = game.phase === "reeling" && cast.reel ? cast.reel.tension : game.phase === "charging" ? cast.power * 0.4 : 0.06;
    drawLine(ctx, rod, hook.x, hook.y, tension);
    if (hook.bobber) drawBobber(ctx, hook.x, hook.y, 0);
    if (game.phase === "caught" && cast.caughtCard) {
      const s = cast.caughtCard.species;
      drawFish(ctx, s, hook.x, hook.y, fishDrawSize(s, cast.caughtCard.sizeCm) * 0.68, -1, game.time * 11, {
        struggle: true,
        tilt: -0.5 + Math.sin(game.time * 3.2) * 0.3,
      });
      if (Math.random() < 0.35) spawnSplash(particles, hook.x, VIEW.waterY, 2, 0.7);
    }
  }

  stepParticles(ctx, particles, lastDt);

  buttons = drawHud(ctx, game, cast);
  if (game.phase === "caught") buttons = buttons.concat(drawCatchCard(ctx, game, cast));
  if (game.panel) {
    // While a panel is open only its own buttons (and the toggles) answer.
    buttons = buttons.filter((b) => b.id.startsWith("panel:"));
    buttons = buttons.concat(game.panel === "shop" ? drawShop(ctx, game) : drawLog(ctx, game));
  }
  if (game.phase === "title") buttons = buttons.concat(drawTitle(ctx, game));
  if (game.phase === "dayEnd") buttons = buttons.concat(drawDayEnd(ctx, game));
}

let lastTime = performance.now();
let lastDt = 1 / 60;

function frame(now) {
  const dt = clamp((now - lastTime) / 1000, 0, 0.05);
  lastTime = now;
  lastDt = dt;
  game.time += dt;

  // Screenshot scenes hold their pose: the world breathes (water, fish,
  // particles) but the staged moment does not play itself out.
  if (!shotName) {
    updateCast(game, cast, dt, holding, particles);
    if (game.phase !== prevPhase) {
      if (game.phase === "dayEnd") sfx.dayEnd(game.earnedToday >= game.goal);
      prevPhase = game.phase;
    }
  } else if (cast.target) {
    cast.target.phase += dt * 9;
    if (game.phase === "reeling" && Math.random() < dt * 6) {
      spawnSplash(particles, cast.target.x, VIEW.waterY, 3, 0.8);
    }
  }
  updateSchool(game, school, dt);
  render();
  requestAnimationFrame(frame);
}

requestAnimationFrame(frame);
