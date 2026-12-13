// Everything the player reads: the day HUD, bait and spot pickers, the
// power and tension meters, the catch card, the shop, the collection
// log, and the title and day-end screens. Draw functions return the
// clickable buttons they painted so input stays in one place.

import { SPECIES, BAITS, UPGRADES, SPOTS, RARITIES, speciesById } from "./species.js";
import { VIEW, spot, bait, clockLabel, dayPartName } from "./world.js";
import { drawFish } from "./art.js";
import { clamp } from "./rng.js";

const INK = "#f4ecd9";
const DIM = "#b9c4d6";
const GOLD = "#ffd166";
const PANEL = "rgba(15,23,39,0.94)";
const PANEL_EDGE = "rgba(255,209,102,0.45)";

function panel(ctx, x, y, w, h, r = 16) {
  ctx.fillStyle = PANEL;
  ctx.strokeStyle = PANEL_EDGE;
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
  ctx.fill();
  ctx.stroke();
}

function text(ctx, str, x, y, size, color = INK, align = "left", weight = 600) {
  ctx.fillStyle = color;
  ctx.font = `${weight} ${size}px Georgia, "Times New Roman", serif`;
  ctx.textAlign = align;
  ctx.textBaseline = "middle";
  ctx.fillText(str, x, y);
}

function coinIcon(ctx, x, y, r = 9) {
  ctx.fillStyle = GOLD;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = "#b8860b";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(x, y, r - 3, 0, Math.PI * 2);
  ctx.stroke();
  text(ctx, "c", x, y + 1, r + 3, "#8a5f00", "center", 700);
}

function button(ctx, buttons, id, x, y, w, h, label, opts = {}) {
  const active = opts.active ?? false;
  const disabled = opts.disabled ?? false;
  ctx.fillStyle = active ? "rgba(255,209,102,0.92)" : disabled ? "rgba(70,82,104,0.55)" : "rgba(38,54,80,0.9)";
  ctx.strokeStyle = active ? "#ffe9a8" : "rgba(255,255,255,0.28)";
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 10);
  ctx.fill();
  ctx.stroke();
  text(ctx, label, x + w / 2, y + h / 2 + 1, opts.size ?? 17, active ? "#3a2a08" : disabled ? "#8b98ad" : INK, "center", 700);
  if (!disabled) buttons.push({ id, x, y, w, h });
}

export function drawHud(ctx, game, cast) {
  const buttons = [];
  // Top bar: day, clock, goal progress, purse.
  panel(ctx, 14, 12, 560, 58, 14);
  text(ctx, `Day ${game.day} · ${dayPartName(game.hour)} ${clockLabel(game.hour)}`, 32, 33, 21, INK, "left", 700);
  const goalFrac = clamp(game.earnedToday / game.goal, 0, 1);
  ctx.fillStyle = "rgba(255,255,255,0.16)";
  ctx.beginPath();
  ctx.roundRect(32, 50, 300, 10, 5);
  ctx.fill();
  ctx.fillStyle = goalFrac >= 1 ? "#8fd694" : GOLD;
  ctx.beginPath();
  ctx.roundRect(32, 50, Math.max(10, 300 * goalFrac), 10, 5);
  ctx.fill();
  text(ctx, `Goal ${game.earnedToday} / ${game.goal} coins`, 344, 56, 16, DIM);
  coinIcon(ctx, 492, 34, 10);
  text(ctx, `${game.coins}`, 508, 35, 21, GOLD, "left", 700);

  // Spot tabs (A/D also switches).
  SPOTS.forEach((s, i) => {
    button(ctx, buttons, `spot:${i}`, 14 + i * 196, 78, 186, 34, `${i === game.spotIndex ? "● " : ""}${s.name}`, {
      active: i === game.spotIndex,
      size: 16,
    });
  });

  // Bait picker with stock (keys 1-3).
  BAITS.forEach((b, i) => {
    const stock = game.baitStock[b.id];
    const label = `${i + 1} ${b.name}${stock === Infinity ? "" : ` ×${stock}`}`;
    button(ctx, buttons, `bait:${i}`, 14 + i * 196, 118, 186, 32, label, {
      active: i === game.baitIndex,
      disabled: stock === 0,
      size: 15,
    });
  });

  // Shop and log toggles, top right.
  button(ctx, buttons, "panel:shop", 1052, 12, 100, 44, "Shop (B)", { active: game.panel === "shop" });
  button(ctx, buttons, "panel:log", 1162, 12, 104, 44, "Log (L)", { active: game.panel === "log" });
  const known = SPECIES.filter((s) => game.log[s.id].count > 0).length;
  text(ctx, `Species ${known}/${SPECIES.length} · Caught ${game.totalCaught}`, 1266, 74, 15, DIM, "right");

  // The day's message, centre top.
  if (game.message && game.time < game.messageUntil && game.phase !== "caught" && !game.panel) {
    const w = Math.min(860, 60 + game.message.length * 9.4);
    panel(ctx, (VIEW.w - w) / 2, 176, w, 44, 12);
    text(ctx, game.message, VIEW.w / 2, 199, 19, INK, "center", 600);
  }

  drawPhasePrompts(ctx, game, cast);
  return buttons;
}

// Context prompts and meters for the current phase of the cast.
function drawPhasePrompts(ctx, game, cast) {
  if (game.phase === "idle" && !game.panel) {
    text(ctx, "Hold SPACE or mouse to charge your cast — aim for the deep water", VIEW.w / 2, VIEW.h - 30, 20, "rgba(244,236,217,0.92)", "center", 600);
    text(ctx, spot(game).note, VIEW.w / 2, VIEW.h - 58, 16, "rgba(185,196,214,0.9)", "center", 500);
  }

  if (game.phase === "charging") {
    // Power meter with depth zones painted in.
    const x = 440, y = VIEW.h - 68, w = 400, h = 22;
    panel(ctx, x - 14, y - 36, w + 28, 88, 12);
    text(ctx, "CAST POWER", x, y - 18, 14, DIM, "left", 700);
    const grad = ctx.createLinearGradient(x, 0, x + w, 0);
    grad.addColorStop(0, "#8fd694");
    grad.addColorStop(0.55, "#ffd166");
    grad.addColorStop(1, "#ff8a5c");
    ctx.fillStyle = "rgba(255,255,255,0.14)";
    ctx.beginPath();
    ctx.roundRect(x, y, w, h, 8);
    ctx.fill();
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.roundRect(x, y, Math.max(12, w * cast.power), h, 8);
    ctx.fill();
    text(ctx, "shallows", x + 6, y + h + 14, 13, DIM);
    text(ctx, "deep water →", x + w - 6, y + h + 14, 13, DIM, "right");
  }

  if (game.phase === "waiting") {
    text(ctx, "Wait for it… strike only when the bobber plunges!", VIEW.w / 2, VIEW.h - 30, 20, "rgba(244,236,217,0.95)", "center", 600);
  }

  if (game.phase === "bite") {
    const pulse = 1 + Math.sin(game.time * 18) * 0.06;
    ctx.save();
    ctx.translate(VIEW.w / 2, 250);
    ctx.scale(pulse, pulse);
    text(ctx, "STRIKE!  (Space / click)", 0, 0, 44, GOLD, "center", 800);
    ctx.restore();
  }

  if (game.phase === "reeling" && cast.reel) drawReelMeters(ctx, game, cast);
}

function drawReelMeters(ctx, game, cast) {
  const reel = cast.reel;
  const t = cast.target;
  const x = 390, w = 500;
  panel(ctx, x - 18, VIEW.h - 118, w + 36, 104, 14);

  text(ctx, `${t.species.name} · ${t.sizeCm} cm`, x, VIEW.h - 98, 18, INK, "left", 700);
  const modeLabel = reel.mode === "surge" ? "IT SURGES — EASE OFF!" : reel.mode === "telegraph" ? "It gathers itself…" : "Reel it in!";
  text(ctx, modeLabel, x + w, VIEW.h - 98, 17, reel.mode === "surge" ? "#ff9a7a" : DIM, "right", 700);

  // Progress: how close the fish is to the dock.
  text(ctx, "LAND IT", x, VIEW.h - 72, 13, DIM, "left", 700);
  ctx.fillStyle = "rgba(255,255,255,0.14)";
  ctx.beginPath();
  ctx.roundRect(x + 86, VIEW.h - 80, w - 86, 16, 8);
  ctx.fill();
  ctx.fillStyle = "#8fd694";
  ctx.beginPath();
  ctx.roundRect(x + 86, VIEW.h - 80, Math.max(10, (w - 86) * reel.progress), 16, 8);
  ctx.fill();

  // Tension: green, amber, then the red where silk starts to sing.
  text(ctx, "TENSION", x, VIEW.h - 40, 13, DIM, "left", 700);
  const tx = x + 86, tw = w - 86;
  const grad = ctx.createLinearGradient(tx, 0, tx + tw, 0);
  grad.addColorStop(0, "#6fc3ff");
  grad.addColorStop(0.55, "#ffd166");
  grad.addColorStop(0.8, "#ff8a5c");
  grad.addColorStop(1, "#e8452c");
  ctx.fillStyle = "rgba(255,255,255,0.14)";
  ctx.beginPath();
  ctx.roundRect(tx, VIEW.h - 48, tw, 16, 8);
  ctx.fill();
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.roundRect(tx, VIEW.h - 48, Math.max(10, tw * clamp(reel.tension, 0, 1)), 16, 8);
  ctx.fill();
  // The snap line.
  ctx.fillStyle = "#ffffff";
  ctx.fillRect(tx + tw - 3, VIEW.h - 52, 3, 24);
  text(ctx, "snap →", tx + tw, VIEW.h - 22, 12, "#ffb3a0", "right", 600);
}

// The catch card: the fish, its size, its rarity, what the day gained.
export function drawCatchCard(ctx, game, cast) {
  const card = cast.caughtCard;
  if (!card) return [];
  const buttons = [];
  const s = card.species;
  const rarity = RARITIES[s.rarity];
  const rise = clamp(card.age / 0.45, 0, 1);
  const yOff = (1 - rise) * 46;
  const x = 790, y = 150 + yOff, w = 420, h = 330;
  panel(ctx, x, y, w, h, 18);
  text(ctx, card.trophy ? "TROPHY CATCH!" : "CAUGHT!", x + w / 2, y + 34, 26, GOLD, "center", 800);
  // A little tank of water for the portrait.
  const tank = ctx.createLinearGradient(0, y + 56, 0, y + 196);
  tank.addColorStop(0, "rgba(70,150,180,0.55)");
  tank.addColorStop(1, "rgba(18,60,96,0.75)");
  ctx.fillStyle = tank;
  ctx.beginPath();
  ctx.roundRect(x + 24, y + 56, w - 48, 140, 12);
  ctx.fill();
  drawFish(ctx, s, x + w / 2 + 14, y + 126, 96, 1, game.time * 8, { gape: 0.4 });
  text(ctx, s.name, x + w / 2, y + 222, 27, INK, "center", 800);
  text(ctx, `${"★".repeat(rarity.stars)}${"☆".repeat(5 - rarity.stars)}  ${rarity.name}`, x + w / 2, y + 250, 18, rarity.color, "center", 700);
  text(ctx, `${card.sizeCm} cm`, x + 110, y + 284, 21, INK, "center", 700);
  coinIcon(ctx, x + w - 138, y + 284, 11);
  text(ctx, `+${card.coins}`, x + w - 118, y + 285, 23, GOLD, "left", 800);
  button(ctx, buttons, "dismiss-card", x + w / 2 - 110, y + h - 8, 220, 42, "Keep fishing (Space)", { size: 16 });
  return buttons;
}

// The tackle shop: gear levels and bait, bought with the day's coins.
export function drawShop(ctx, game) {
  const buttons = [];
  const x = 640, y = 120, w = 600, h = 520;
  panel(ctx, x, y, w, h, 18);
  text(ctx, "Tackle Shop", x + 28, y + 36, 28, INK, "left", 800);
  coinIcon(ctx, x + w - 118, y + 36, 11);
  text(ctx, `${game.coins}`, x + w - 98, y + 37, 22, GOLD, "left", 800);
  button(ctx, buttons, "panel:close", x + w - 52, y + 16, 38, 38, "×", { size: 22 });

  let rowY = y + 76;
  for (const up of UPGRADES) {
    const level = game.gear[up.id];
    text(ctx, up.name, x + 28, rowY + 12, 20, INK, "left", 700);
    // Level pips.
    for (let i = 0; i < 3; i++) {
      ctx.fillStyle = i < level ? GOLD : "rgba(255,255,255,0.18)";
      ctx.beginPath();
      ctx.arc(x + 210 + i * 22, rowY + 12, 7, 0, Math.PI * 2);
      ctx.fill();
    }
    text(ctx, up.note, x + 28, rowY + 38, 15, DIM);
    if (level >= 3) {
      button(ctx, buttons, `buy:${up.id}`, x + w - 168, rowY, 140, 46, "MAX", { disabled: true });
    } else {
      const price = up.prices[level];
      button(ctx, buttons, `buy:${up.id}`, x + w - 168, rowY, 140, 46, `Upgrade · ${price}c`, {
        disabled: game.coins < price,
        size: 16,
      });
    }
    rowY += 66;
  }

  text(ctx, "Bait", x + 28, rowY + 14, 20, INK, "left", 700);
  rowY += 40;
  for (const b of BAITS) {
    if (b.price === 0) continue;
    text(ctx, `${b.name}  ×${game.baitStock[b.id]}`, x + 28, rowY + 12, 19, INK, "left", 600);
    text(ctx, b.note, x + 28, rowY + 36, 15, DIM);
    button(ctx, buttons, `bait-buy:${b.id}`, x + w - 168, rowY, 140, 46, `Buy · ${b.price}c`, {
      disabled: game.coins < b.price,
      size: 16,
    });
    rowY += 62;
  }
  text(ctx, "Gear and the log carry over to tomorrow. Coins do too.", x + w / 2, y + h - 24, 15, DIM, "center", 500);
  return buttons;
}

// The collection log: every species, caught or still a silhouette.
export function drawLog(ctx, game) {
  const buttons = [];
  const x = 150, y = 96, w = 980, h = 540;
  panel(ctx, x, y, w, h, 18);
  const known = SPECIES.filter((s) => game.log[s.id].count > 0).length;
  text(ctx, "Collection Log", x + 30, y + 38, 29, INK, "left", 800);
  text(ctx, `${known} of ${SPECIES.length} species · ${game.totalCaught} fish landed all-time`, x + 30, y + 70, 16, DIM);
  button(ctx, buttons, "panel:close", x + w - 52, y + 16, 38, 38, "×", { size: 22 });

  const colW = (w - 60) / 2;
  SPECIES.forEach((s, i) => {
    const cx = x + 30 + (i % 2) * colW;
    const cy = y + 96 + Math.floor(i / 2) * 106;
    const entry = game.log[s.id];
    const knownFish = entry.count > 0;
    ctx.fillStyle = "rgba(255,255,255,0.05)";
    ctx.beginPath();
    ctx.roundRect(cx, cy, colW - 16, 96, 12);
    ctx.fill();
    drawFish(ctx, s, cx + 92, cy + 48, 62, 1, game.time * 5 + i, { silhouette: !knownFish, alpha: knownFish ? 1 : 0.75 });
    const rarity = RARITIES[s.rarity];
    text(ctx, knownFish ? s.name : "???", cx + 178, cy + 24, 20, knownFish ? INK : DIM, "left", 800);
    text(ctx, `${"★".repeat(rarity.stars)} ${rarity.name}`, cx + 178, cy + 48, 15, rarity.color, "left", 700);
    if (knownFish) {
      text(ctx, `Caught ${entry.count} · best ${entry.bestCm} cm`, cx + 178, cy + 72, 15, DIM);
    } else {
      const [from, to] = s.hours;
      text(ctx, `Feeds ${from}:00–${to}:00 · ${s.depth[0] > 0.5 ? "deep water" : s.depth[1] < 0.5 ? "the shallows" : "mid-water"}`, cx + 178, cy + 72, 15, DIM);
    }
  });
  return buttons;
}

export function drawTitle(ctx, game) {
  const buttons = [];
  ctx.fillStyle = "rgba(10,16,30,0.45)";
  ctx.fillRect(0, 0, VIEW.w, VIEW.h);
  const x = 340, y = 128, w = 600, h = 440;
  panel(ctx, x, y, w, h, 22);
  text(ctx, "LANTERN SHOAL", VIEW.w / 2, y + 66, 54, GOLD, "center", 800);
  text(ctx, "One lake. One day. Eight fish worth knowing.", VIEW.w / 2, y + 112, 20, INK, "center", 600);
  const lines = [
    "Aim with the mouse or ↑ ↓, hold to charge, release to cast.",
    "Far casts reach deep water — that is where the proud fish live.",
    "Nibbles are lies. Strike only when the bobber plunges.",
    "Reeling: hold to gain line, ease off when the fish surges.",
    "Earn the day's goal before the lanterns go out at 22:00.",
  ];
  lines.forEach((line, i) => text(ctx, line, VIEW.w / 2, y + 162 + i * 34, 18, DIM, "center", 500));
  button(ctx, buttons, "start", VIEW.w / 2 - 150, y + h - 96, 300, 58, "Start fishing (Enter)", { size: 21 });
  text(ctx, "A / D spot · 1–3 bait · B shop · L log · M sound", VIEW.w / 2, y + h - 24, 15, DIM, "center", 500);
  return buttons;
}

// The day's reckoning: what was caught, what it was worth, goal met or not.
export function drawDayEnd(ctx, game) {
  const buttons = [];
  ctx.fillStyle = "rgba(8,12,26,0.55)";
  ctx.fillRect(0, 0, VIEW.w, VIEW.h);
  const won = game.earnedToday >= game.goal;
  const x = 330, y = 92, w = 620, h = 536;
  panel(ctx, x, y, w, h, 22);
  text(ctx, won ? "A FINE DAY'S FISHING" : "THE LANTERNS GO OUT", VIEW.w / 2, y + 48, 34, won ? GOLD : INK, "center", 800);
  text(ctx, `Day ${game.day} at Lantern Shoal`, VIEW.w / 2, y + 86, 18, DIM, "center", 500);

  const rows = [
    ["Casts made", `${game.castsToday}`],
    ["Fish landed", `${game.caughtToday.length}`],
    ["Coins earned", `${game.earnedToday}c`],
    ["Day's goal", `${game.goal}c  ${won ? "— met!" : "— missed"}`],
    ["Purse", `${game.coins}c`],
  ];
  rows.forEach(([label, value], i) => {
    text(ctx, label, x + 90, y + 132 + i * 36, 19, DIM);
    text(ctx, value, x + w - 90, y + 132 + i * 36, 19, INK, "right", 700);
  });

  if (game.bestToday) {
    const best = speciesById(game.bestToday.speciesId);
    text(ctx, "Best of the day", VIEW.w / 2, y + 330, 16, DIM, "center", 700);
    drawFish(ctx, best, VIEW.w / 2 - 120, y + 378, 84, 1, game.time * 6);
    text(ctx, `${best.name} · ${game.bestToday.sizeCm} cm · ${game.bestToday.coins}c`, VIEW.w / 2 + 30, y + 378, 20, GOLD, "left", 800);
  } else {
    text(ctx, "Not one fish. The lake keeps its secrets tonight.", VIEW.w / 2, y + 366, 18, DIM, "center", 500);
  }

  // The day's catch, listed like a creel tally in two columns.
  const tally = game.caughtToday.slice(-6);
  tally.forEach((c, i) => {
    const s = speciesById(c.speciesId);
    const colX = x + 90 + (i % 2) * 300;
    const rowY = y + 416 + Math.floor(i / 2) * 22;
    text(ctx, `${s.name} ${c.sizeCm}cm · ${c.coins}c`, colX, rowY, 15, DIM);
  });
  button(ctx, buttons, "next-day", VIEW.w / 2 - 170, y + h - 82, 340, 56, `Fish day ${game.day + 1} (Enter)`, { size: 20 });
  text(ctx, `Tomorrow's goal: ${Math.round(game.goal * 1.35)}c · gear and log carry over`, VIEW.w / 2, y + h - 16, 15, DIM, "center", 500);
  return buttons;
}
