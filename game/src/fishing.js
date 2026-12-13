// The fishing itself: aiming and casting, the wait, the nibble and the
// bite, and the reel fight where tension is read, not mashed.

import { SPECIES, appetite } from "./species.js";
import { VIEW, spot, bait, gearStats, depthAtX, recordCatch, advanceClock, say } from "./world.js";
import { rodGeometry, spawnSplash, spawnBubbles } from "./art.js";
import { sfx } from "./audio.js";
import { clamp, lerp, range, weightedPick } from "./rng.js";

export function newCast() {
  return {
    angle: 0.72, // radians above horizontal
    power: 0,
    chargeDir: 1,
    bobber: { x: 0, y: 0, vx: 0, vy: 0 },
    landX: 0,
    depth: 0,
    target: null, // { species, sizeCm, coins, x, y, dir, phase }
    waitT: 0,
    nibbles: [],
    nibbleDip: 0,
    biteT: 0,
    ripples: [], // { x, age, strength }
    reel: null,
    caughtCard: null,
    pose: { angle: 0.72, bend: 0, lean: 0 },
  };
}

// Where a cast at this angle and power would land, for the aim preview.
export function landingX(game, cast) {
  const stats = gearStats(game);
  const reach = 130 + cast.power * stats.castRange;
  return clamp(300 + reach * Math.cos(cast.angle - 0.72) * 1.12, 340, 1210);
}

export function beginCharge(game, cast) {
  game.phase = "charging";
  cast.power = 0;
  cast.chargeDir = 1;
}

export function releaseCast(game, cast, particles) {
  const rod = rodGeometry(cast.pose);
  cast.landX = landingX(game, cast);
  cast.depth = depthAtX(game, cast.landX);
  cast.bobber.x = rod.tipX;
  cast.bobber.y = rod.tipY;
  const flight = 0.85 + cast.power * 0.55;
  cast.bobber.vx = (cast.landX - rod.tipX) / flight;
  cast.bobber.vy = (VIEW.waterY - rod.tipY) / flight - 0.5 * 900 * flight;
  game.phase = "flying";
  sfx.castWhoosh();
  return particles;
}

// Pick which fish, if any, comes to inspect the bait. Richer water
// (right spot, right hour, right bait, right depth) bites sooner.
function chooseTarget(game, cast) {
  const entries = SPECIES.map((s) => [s, appetite(s, spot(game), bait(game), cast.depth, game.hour)]);
  const total = entries.reduce((sum, [, w]) => sum + w, 0);
  if (total <= 0.4) return null;
  const species = weightedPick(game.rng, entries);
  const frac = Math.pow(game.rng(), 1.55); // big ones are rare
  const sizeCm = Math.round(lerp(species.sizeCm[0], species.sizeCm[1], frac));
  const trophy = frac > 0.9;
  const coins = Math.max(2, Math.round(species.coins * (0.65 + frac * 1.05) * (trophy ? 1.6 : 1)));
  return { species, sizeCm, coins, trophy, frac, richness: total };
}

function startWaiting(game, cast, particles) {
  game.phase = "waiting";
  cast.bobber.y = VIEW.waterY;
  cast.ripples.push({ x: cast.landX, age: 0, strength: 1 });
  spawnSplash(particles, cast.landX, VIEW.waterY, 16, 0.8);
  sfx.plip();

  // Bait is spent when it lands, crumb excepted.
  const b = bait(game);
  if (b.price > 0) {
    game.baitStock[b.id] = Math.max(0, game.baitStock[b.id] - 1);
    if (game.baitStock[b.id] === 0) say(game, `That was your last ${b.name}. Back to Dock Crumb.`);
  }

  const picked = chooseTarget(game, cast);
  if (!picked) {
    cast.target = null;
    cast.waitT = range(game.rng, 3.2, 4.6);
    cast.nibbles = [];
    return;
  }
  const depthY = VIEW.waterY + 46 + cast.depth * (VIEW.bedY - VIEW.waterY - 90);
  cast.target = {
    ...picked,
    x: cast.landX + (game.rng() < 0.5 ? -1 : 1) * range(game.rng, 190, 300),
    y: depthY + range(game.rng, -24, 24),
    homeY: depthY,
    dir: 1,
    phase: range(game.rng, 0, 6),
  };
  cast.target.dir = cast.target.x < cast.landX ? 1 : -1;
  const eagerness = clamp(picked.richness / 26, 0.25, 1.6);
  cast.waitT = range(game.rng, 1.6, 3.4) / eagerness;
  // One to three fake nibbles before the real bite: patience is the game.
  const nibbleCount = 1 + Math.floor(game.rng() * 3);
  cast.nibbles = [];
  let t = cast.waitT * range(game.rng, 0.3, 0.5);
  for (let i = 0; i < nibbleCount; i++) {
    cast.nibbles.push(t);
    t += range(game.rng, 0.55, 1.05);
  }
  cast.waitT = t + range(game.rng, 0.4, 0.9);
}

// The player pressed cast/hook. Meaning depends on the phase; returns a
// short event name so the caller can react (day end, panels, and so on).
export function pressAction(game, cast, particles) {
  if (game.phase === "idle") {
    beginCharge(game, cast);
    return "charging";
  }
  if (game.phase === "waiting") {
    // Struck at a nibble, or at nothing: the fish spooks.
    if (cast.target) {
      say(game, "Too soon — you spooked it. Wait for the plunge!");
      sfx.escape();
      spawnSplash(particles, cast.landX, VIEW.waterY, 10, 0.7);
    } else {
      say(game, "Nothing there. Reel in and try another depth.");
    }
    return endCast(game, cast);
  }
  if (game.phase === "bite") {
    return hookFish(game, cast, particles);
  }
  if (game.phase === "caught") {
    game.phase = "idle";
    cast.caughtCard = null;
    return "idle";
  }
  return null;
}

export function releaseAction(game, cast, particles) {
  if (game.phase === "charging") {
    releaseCast(game, cast, particles);
    return "flying";
  }
  return null;
}

// A cast is over without a fish: the clock moves, the day may end.
export function endCast(game, cast) {
  cast.target = null;
  cast.reel = null;
  cast.power = 0;
  const dayOver = advanceClock(game);
  game.phase = dayOver ? "dayEnd" : "idle";
  return dayOver ? "dayEnd" : "idle";
}

function hookFish(game, cast, particles) {
  const t = cast.target;
  game.phase = "reeling";
  cast.reel = {
    progress: 0.18,
    tension: 0.18,
    strainT: 0,
    mode: "calm", // calm | telegraph | surge
    modeT: range(game.rng, 1.4, 2.4),
    dartDir: t.dir,
    clickT: 0,
    strainSfxT: 0,
  };
  sfx.hookSet();
  spawnSplash(particles, cast.landX, VIEW.waterY, 22, 1.15);
  say(game, `Hooked! A ${t.species.name} — hold to reel, ease off when it surges!`, 3.2);
  return "reeling";
}

function landFish(game, cast, particles) {
  const t = cast.target;
  const record = recordCatch(game, t.species, t.sizeCm, t.coins);
  cast.caughtCard = { ...record, species: t.species, trophy: t.trophy, age: 0 };
  game.phase = "caught";
  cast.reel = null;
  sfx.catch(t.species.rarity);
  spawnSplash(particles, 330, VIEW.waterY, 34, 1.5);
  cast.ripples.push({ x: 330, age: 0, strength: 1.4 });
  // The clock moves now; dismissing the card may reveal the day's end.
  cast.dayOverAfterCard = advanceClock(game);
  return "caught";
}

function loseFish(game, cast, particles, how) {
  const t = cast.target;
  if (how === "snap") {
    say(game, `The line snapped! The ${t.species.name} keeps your bait.`);
    sfx.snap();
  } else {
    say(game, `It slipped the hook — the ${t.species.name} is gone.`);
    sfx.escape();
  }
  spawnSplash(particles, t.x, VIEW.waterY, 18, 1);
  return endCast(game, cast);
}

// Advance the cast one frame. `holding` is the cast/reel button state.
export function updateCast(game, cast, dt, holding, particles) {
  for (const r of cast.ripples) r.age += dt;
  cast.ripples = cast.ripples.filter((r) => r.age < 1.2);
  cast.nibbleDip = Math.max(0, cast.nibbleDip - dt * 26);

  switch (game.phase) {
    case "idle": {
      cast.pose.angle += (cast.angle - cast.pose.angle) * Math.min(1, dt * 8);
      cast.pose.bend += (0.04 - cast.pose.bend) * Math.min(1, dt * 6);
      cast.pose.lean += (0 - cast.pose.lean) * Math.min(1, dt * 6);
      break;
    }
    case "charging": {
      // Power sweeps up and back; release at the top for the deep water.
      cast.power += cast.chargeDir * dt * 0.85;
      if (cast.power >= 1) { cast.power = 1; cast.chargeDir = -1; }
      if (cast.power <= 0) { cast.power = 0; cast.chargeDir = 1; }
      cast.pose.angle = cast.angle + cast.power * 0.34;
      cast.pose.bend = 0.12 + cast.power * 0.5;
      cast.pose.lean = -cast.power * 0.5;
      break;
    }
    case "flying": {
      cast.pose.angle += (cast.angle - 0.28 - cast.pose.angle) * Math.min(1, dt * 10);
      cast.pose.bend += (0.06 - cast.pose.bend) * Math.min(1, dt * 8);
      cast.pose.lean += (0.45 - cast.pose.lean) * Math.min(1, dt * 8);
      const b = cast.bobber;
      b.vy += 900 * dt;
      b.x += b.vx * dt;
      b.y += b.vy * dt;
      if (b.y >= VIEW.waterY && b.vy > 0) startWaiting(game, cast, particles);
      break;
    }
    case "waiting":
    case "bite": {
      cast.pose.angle += (cast.angle - 0.18 - cast.pose.angle) * Math.min(1, dt * 5);
      cast.pose.bend = 0.1;
      cast.pose.lean += (0.12 - cast.pose.lean) * Math.min(1, dt * 5);
      updateWaiting(game, cast, dt, particles);
      break;
    }
    case "reeling": {
      updateReel(game, cast, dt, holding, particles);
      break;
    }
    case "caught": {
      if (cast.caughtCard) cast.caughtCard.age += dt;
      cast.pose.angle += (1.05 - cast.pose.angle) * Math.min(1, dt * 5);
      cast.pose.bend = 0.22;
      break;
    }
    default:
      break;
  }
}

function updateWaiting(game, cast, dt, particles) {
  const t = cast.target;
  if (t) {
    // The fish circles in toward the bait, rising as it commits.
    const baitX = cast.landX;
    const baitY = VIEW.waterY + 34 + cast.depth * 120;
    const dx = baitX - t.x;
    t.dir = dx >= 0 ? 1 : -1;
    const speed = game.phase === "bite" ? 30 : 62;
    t.x += clamp(dx, -speed * dt, speed * dt);
    t.y += clamp(baitY - t.y, -34 * dt, 34 * dt);
    t.phase += dt * 7;
    if (Math.random() < dt * 1.6) spawnBubbles(particles, t.x + t.dir * 26, t.y - 6, 2);
  }

  if (game.phase === "waiting") {
    cast.waitT -= dt;
    while (cast.nibbles.length && cast.waitT <= cast.nibbles[0]) {
      cast.nibbles.shift();
      cast.nibbleDip = 7;
      cast.ripples.push({ x: cast.landX, age: 0, strength: 0.55 });
      sfx.nibble();
    }
    if (cast.waitT <= 0) {
      if (t) {
        game.phase = "bite";
        cast.biteT = gearStats(game).biteWindow;
        cast.nibbleDip = 16;
        cast.ripples.push({ x: cast.landX, age: 0, strength: 1.3 });
        spawnSplash(particles, cast.landX, VIEW.waterY, 14, 0.9);
        sfx.bite();
      } else {
        say(game, "Not a nibble. Try a different spot, bait, or depth.");
        endCast(game, cast);
      }
    }
  } else if (game.phase === "bite") {
    cast.biteT -= dt;
    cast.nibbleDip = 13 + Math.sin(game.time * 26) * 3;
    if (cast.biteT <= 0) {
      say(game, "It stole the bait and vanished. Strike on the plunge!");
      sfx.escape();
      endCast(game, cast);
    }
  }
}

// The reel fight. The fish cycles calm -> telegraph (it shakes, the line
// hums) -> surge. Holding through a surge is how lines snap; never
// holding is how fish reach the reeds. Read it, don't mash it.
function updateReel(game, cast, dt, holding, particles) {
  const t = cast.target;
  const reel = cast.reel;
  const stats = gearStats(game);
  const strength = t.species.strength * (0.75 + t.frac * 0.55);

  reel.modeT -= dt;
  if (reel.modeT <= 0) {
    if (reel.mode === "calm") {
      reel.mode = "telegraph";
      reel.modeT = 0.5;
      reel.dartDir = game.rng() < 0.5 ? -1 : 1;
    } else if (reel.mode === "telegraph") {
      reel.mode = "surge";
      reel.modeT = range(game.rng, 0.85, 1.5) * (0.7 + strength * 0.6);
      spawnSplash(particles, t.x, VIEW.waterY, 8, 0.8);
    } else {
      reel.mode = "calm";
      reel.modeT = range(game.rng, 1.7, 3.1) * (1.15 - strength * 0.45);
    }
  }
  const surging = reel.mode === "surge";
  const warning = reel.mode === "telegraph";

  if (holding) {
    const gain = stats.reelSpeed * (surging ? 0.32 : warning ? 0.7 : 1);
    reel.progress += gain * dt * 3.1;
    const load = (0.30 + strength * 0.42 + (surging ? 0.62 : warning ? 0.2 : 0)) / stats.tensionCap;
    reel.tension += load * dt;
    reel.clickT -= dt;
    if (reel.clickT <= 0) {
      reel.clickT = 0.09;
      sfx.reelClick();
    }
  } else {
    reel.tension -= 0.62 * dt;
    const slip = 0.007 + strength * 0.012 + (surging ? 0.033 + strength * 0.025 : 0);
    reel.progress -= slip * dt * 3.1;
  }
  reel.tension = clamp(reel.tension, 0, 1.15);
  reel.progress = clamp(reel.progress, 0, 1);

  // Strain: a red line held too long snaps. A short grace lets you ease off.
  if (reel.tension >= 1) {
    reel.strainT += dt;
    reel.strainSfxT -= dt;
    if (reel.strainSfxT <= 0) {
      reel.strainSfxT = 0.24;
      sfx.strain();
    }
    if (reel.strainT > 0.55) return loseFish(game, cast, particles, "snap");
  } else {
    reel.strainT = Math.max(0, reel.strainT - dt * 2);
  }
  if (reel.progress >= 1) return landFish(game, cast, particles);
  if (reel.progress <= 0) return loseFish(game, cast, particles, "escape");

  // The fish's place in the water follows the progress of the fight.
  const dockEdge = 356;
  t.x = lerp(cast.landX, dockEdge, Math.pow(reel.progress, 0.85));
  const fightDepth = lerp(0.32 + cast.depth * 0.4, 0.06, reel.progress);
  t.y = VIEW.waterY + 30 + fightDepth * (VIEW.bedY - VIEW.waterY - 80);
  if (surging) {
    t.x += reel.dartDir * 26 * dt * (1 + strength);
    t.y += Math.sin(game.time * 22) * 26 * dt;
    if (Math.random() < dt * 7) spawnSplash(particles, t.x, VIEW.waterY, 3, 0.7);
  }
  t.dir = surging && reel.dartDir > 0 ? 1 : -1;
  t.phase += dt * (surging ? 17 : 10);

  cast.pose.angle = 0.62 + reel.tension * 0.3;
  cast.pose.bend = 0.25 + reel.tension * 0.72;
  cast.pose.lean = 0.15 + reel.tension * 0.35;
  return null;
}

// Ambient fish that drift through the scene so the lake feels alive and
// hints at what lives at each depth. They are scenery, not targets.
export function makeSchool(game, count = 9) {
  const school = [];
  for (let i = 0; i < count; i++) school.push(spawnAmbient(game, true));
  return school;
}

function spawnAmbient(game, anywhere = false) {
  // Scenery fish are mostly the common ones; a legendary drifting past in
  // threes would cheapen the one on your line.
  const entries = SPECIES.map((s) => {
    const rarityDamp = [1, 0.8, 0.45, 0.14, 0.03][s.rarity];
    return [s, (appetite(s, spot(game), bait(game), (s.depth[0] + s.depth[1]) / 2, game.hour) + 0.4) * rarityDamp];
  });
  const species = weightedPick(game.rng, entries);
  const depth = range(game.rng, species.depth[0], species.depth[1]);
  const dir = game.rng() < 0.5 ? -1 : 1;
  return {
    species,
    x: anywhere ? range(game.rng, 360, 1240) : dir > 0 ? 330 : 1260,
    y: VIEW.waterY + 44 + depth * (VIEW.bedY - VIEW.waterY - 100),
    dir,
    speed: range(game.rng, 16, 38) * (1.1 - species.strength * 0.4),
    phase: range(game.rng, 0, 6),
    size: lerp(30, 74, (species.sizeCm[0] + species.sizeCm[1]) / 160),
    wobble: range(game.rng, 0, 6),
  };
}

export function updateSchool(game, school, dt) {
  for (let i = 0; i < school.length; i++) {
    const f = school[i];
    f.x += f.dir * f.speed * dt;
    f.phase += dt * 6.5;
    f.wobble += dt;
    if (f.x < 300 || f.x > 1290) school[i] = spawnAmbient(game);
  }
}

export function fishDrawSize(species, sizeCm) {
  const frac = clamp((sizeCm - species.sizeCm[0]) / Math.max(1, species.sizeCm[1] - species.sizeCm[0]), 0, 1);
  return lerp(46, 118, frac) * (0.8 + species.strength * 0.35);
}
