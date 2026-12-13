// Deterministic scenes for the entry screenshots (?shot=cover and so on).
// Each one puts the real game into a real state — a reel fight at dusk, a
// charged cast at dawn, a catch card, the collection log — with a fixed
// seed, so the screenshots are honest renders of the game's own code.

import { speciesById } from "./species.js";
import { say } from "./world.js";

function seedProgress(game) {
  // A day well spent: coins in the purse, a log with history in it.
  game.coins = 186;
  game.earnedToday = 214;
  game.castsToday = 9;
  const history = [
    ["silt-sprat", 15, 8],
    ["copper-dace", 24, 14],
    ["copper-dace", 19, 11],
    ["reed-pikelet", 44, 31],
    ["velvet-catfish", 52, 44],
    ["glasswing-trout", 41, 72],
    ["embermouth-bass", 58, 96],
  ];
  for (const [id, cm, coins] of history) {
    const s = speciesById(id);
    game.log[id].count += 1;
    game.log[id].bestCm = Math.max(game.log[id].bestCm, cm);
    game.totalCaught += 1;
    game.caughtToday.push({ speciesId: id, sizeCm: cm, coins });
  }
  game.bestToday = { speciesId: "embermouth-bass", sizeCm: 58, coins: 96 };
  game.gear = { rod: 1, reel: 1, line: 1, lantern: 0 };
  game.baitStock = { crumb: Infinity, glowgrub: 4, "royal-moth": 2 };
}

export function applyShot(game, cast, name) {
  seedProgress(game);
  game.panel = null;

  if (name === "cover") {
    // Dusk over the Lantern Hole, mid-fight with the legendary fish.
    game.hour = 19.6;
    game.spotIndex = 2;
    game.baitIndex = 2;
    game.phase = "reeling";
    cast.landX = 980;
    cast.depth = 0.92;
    const s = speciesById("gilded-lanternfish");
    cast.target = {
      species: s, sizeCm: 71, coins: 402, trophy: true, frac: 0.74,
      x: 690, y: 392, homeY: 392, dir: -1, phase: 2.2,
    };
    cast.reel = {
      progress: 0.52, tension: 0.8, strainT: 0,
      mode: "surge", modeT: 99, dartDir: 1, clickT: 0, strainSfxT: 0,
    };
    cast.pose = { angle: 0.86, bend: 0.82, lean: 0.43 };
    say(game, "Hooked! The Gilded Lanternfish — hold to reel, ease off when it surges!", 999);
  } else if (name === "cast") {
    // Dawn in the Reed Shallows, rod loaded, aim arc over the water.
    game.hour = 6.7;
    game.spotIndex = 0;
    game.baitIndex = 0;
    game.phase = "charging";
    cast.angle = 0.78;
    cast.power = 0.74;
    cast.pose = { angle: 1.03, bend: 0.49, lean: -0.37 };
    say(game, "Dawn at the Reed Shallows — Glasswing Trout rise early.", 999);
  } else if (name === "catch") {
    // Mid-morning at the Old Pier, the catch card up.
    game.hour = 10.4;
    game.spotIndex = 1;
    game.baitIndex = 1;
    game.phase = "caught";
    const s = speciesById("embermouth-bass");
    cast.caughtCard = { species: s, speciesId: s.id, sizeCm: 64, coins: 118, trophy: false, age: 1 };
    cast.pose = { angle: 1.05, bend: 0.22, lean: 0.1 };
    say(game, "A fine Embermouth Bass for the creel!", 999);
  } else if (name === "log") {
    // The collection log in the afternoon, two silhouettes still missing.
    game.hour = 15.2;
    game.spotIndex = 1;
    game.phase = "idle";
    game.panel = "log";
    cast.pose = { angle: 0.72, bend: 0.04, lean: 0 };
  } else {
    game.phase = "idle";
  }
  return game;
}

// The four scenes the entry screenshots are taken from, in cover order.
export const SHOT_NAMES = ["cover", "cast", "catch", "log"];
