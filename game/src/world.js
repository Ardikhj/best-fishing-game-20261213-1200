// The state of a fishing day in Lantern Shoal: the clock, the purse,
// the tackle box, the collection log, and the colours of the sky.

import { SPECIES, BAITS, UPGRADES, SPOTS } from "./species.js";
import { clamp, mixColor } from "./rng.js";

export const VIEW = { w: 1280, h: 720, waterY: 300, bedY: 692 };
export const DAY_START = 6; // 06:00, first light
export const DAY_END = 22; // 22:00, lanterns out
export const CAST_MINUTES = 34; // each cast moves the day along

export function newGame(rng) {
  return {
    rng,
    day: 1,
    hour: DAY_START,
    coins: 40,
    goal: 260,
    earnedToday: 0,
    castsToday: 0,
    caughtToday: [],
    bestToday: null,
    spotIndex: 1, // start on the Old Pier
    baitIndex: 0,
    baitStock: { crumb: Infinity, glowgrub: 3, "royal-moth": 0 },
    gear: { rod: 0, reel: 0, line: 0, lantern: 0 },
    log: Object.fromEntries(SPECIES.map((s) => [s.id, { count: 0, bestCm: 0 }])),
    totalCaught: 0,
    phase: "title", // title | idle | charging | flying | waiting | bite | reeling | caught | dayEnd
    panel: null, // null | shop | log
    message: "",
    messageUntil: 0,
    time: 0,
  };
}

export function spot(game) {
  return SPOTS[game.spotIndex];
}

export function bait(game) {
  return BAITS[game.baitIndex];
}

// Gear effects, one place so the fishing logic and the shop agree.
export function gearStats(game) {
  const g = game.gear;
  return {
    castRange: 560 + g.rod * 90, // px of reach at full power
    aimSteady: 1 - g.rod * 0.22, // aim wobble multiplier
    reelSpeed: 0.062 + g.reel * 0.017, // progress per second held
    tensionCap: 1 + g.line * 0.28, // how much strain the line forgives
    biteWindow: 0.85 + g.lantern * 0.22, // seconds to strike
  };
}

export function clockLabel(hour) {
  const h = Math.floor(hour);
  const m = Math.floor((hour - h) * 60);
  return `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}`;
}

export function dayPartName(hour) {
  if (hour < 8) return "Dawn";
  if (hour < 11) return "Morning";
  if (hour < 15) return "Midday";
  if (hour < 18) return "Afternoon";
  if (hour < 20) return "Dusk";
  return "Night";
}

// Advance the clock after a cast; returns true when the day is over.
export function advanceClock(game) {
  game.hour += CAST_MINUTES / 60;
  game.castsToday += 1;
  return game.hour >= DAY_END;
}

export function startNextDay(game) {
  game.day += 1;
  game.hour = DAY_START;
  game.goal = Math.round(game.goal * 1.35);
  game.earnedToday = 0;
  game.castsToday = 0;
  game.caughtToday = [];
  game.bestToday = null;
  game.phase = "idle";
  game.panel = null;
}

export function recordCatch(game, species, sizeCm, coins) {
  const entry = game.log[species.id];
  entry.count += 1;
  entry.bestCm = Math.max(entry.bestCm, sizeCm);
  game.totalCaught += 1;
  game.coins += coins;
  game.earnedToday += coins;
  const record = { speciesId: species.id, sizeCm, coins };
  game.caughtToday.push(record);
  if (!game.bestToday || coins > game.bestToday.coins) game.bestToday = record;
  return record;
}

export function buyUpgrade(game, upgradeId) {
  const up = UPGRADES.find((u) => u.id === upgradeId);
  const level = game.gear[upgradeId];
  if (level >= up.prices.length) return "maxed";
  const price = up.prices[level];
  if (game.coins < price) return "poor";
  game.coins -= price;
  game.gear[upgradeId] += 1;
  return "bought";
}

export function buyBait(game, baitId) {
  const b = BAITS.find((x) => x.id === baitId);
  if (!b || b.price === 0) return "free";
  if (game.coins < b.price) return "poor";
  game.coins -= b.price;
  game.baitStock[baitId] += 1;
  return "bought";
}

// Sky and water palettes keyed by hour; the painter blends between stops
// so dawn melts into noon, noon into dusk, dusk into lantern-lit night.
const PALETTE_STOPS = [
  { hour: 6, skyTop: [70, 92, 140], skyLow: [246, 178, 128], sun: [255, 196, 120], waterTop: [64, 116, 140], waterDeep: [22, 52, 78], hill: [58, 84, 96] },
  { hour: 9, skyTop: [86, 156, 214], skyLow: [196, 232, 240], sun: [255, 240, 190], waterTop: [52, 140, 164], waterDeep: [18, 74, 104], hill: [74, 122, 110] },
  { hour: 14, skyTop: [70, 150, 220], skyLow: [210, 240, 244], sun: [255, 248, 210], waterTop: [44, 138, 168], waterDeep: [16, 70, 102], hill: [70, 120, 104] },
  { hour: 17.5, skyTop: [96, 110, 178], skyLow: [252, 190, 120], sun: [255, 180, 96], waterTop: [58, 110, 140], waterDeep: [20, 52, 84], hill: [62, 84, 96] },
  { hour: 19.5, skyTop: [52, 56, 110], skyLow: [240, 130, 96], sun: [255, 140, 80], waterTop: [44, 78, 112], waterDeep: [14, 36, 64], hill: [40, 56, 76] },
  { hour: 21, skyTop: [16, 24, 58], skyLow: [70, 80, 130], sun: [230, 238, 255], waterTop: [26, 52, 88], waterDeep: [8, 22, 44], hill: [24, 36, 56] },
  { hour: 22, skyTop: [12, 18, 48], skyLow: [54, 64, 108], sun: [230, 238, 255], waterTop: [22, 44, 78], waterDeep: [6, 18, 38], hill: [20, 30, 48] },
];

export function paletteAt(hour) {
  const h = clamp(hour, PALETTE_STOPS[0].hour, PALETTE_STOPS[PALETTE_STOPS.length - 1].hour);
  let i = 0;
  while (i < PALETTE_STOPS.length - 2 && PALETTE_STOPS[i + 1].hour < h) i++;
  const a = PALETTE_STOPS[i];
  const b = PALETTE_STOPS[i + 1];
  const t = clamp((h - a.hour) / (b.hour - a.hour), 0, 1);
  const out = {};
  for (const key of ["skyTop", "skyLow", "sun", "waterTop", "waterDeep", "hill"]) {
    out[key] = mixColor(a[key], b[key], t);
  }
  out.night = clamp((hour - 19) / 2, 0, 1); // 0 by day, 1 after dark
  out.sunX = 180 + ((hour - DAY_START) / (DAY_END - DAY_START)) * 920;
  out.sunY = 250 - Math.sin(((hour - DAY_START) / (DAY_END - DAY_START)) * Math.PI) * 180;
  return out;
}

// Depth (0..1) of the water at horizontal position x for this spot:
// shallow near the dock, dropping past the shelf into the deep.
export function depthAtX(game, x) {
  const reach = clamp((x - 300) / 900, 0, 1);
  const shelf = spot(game).shelf;
  const drop = clamp((reach - shelf) / 0.25, 0, 1);
  return clamp(0.18 + reach * 0.3 + drop * 0.55, 0, 1);
}

export function say(game, text, seconds = 2.6) {
  game.message = text;
  game.messageUntil = game.time + seconds;
}
