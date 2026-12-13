// The fish of Lantern Shoal, the baits that tempt them, the gear that
// lands them, and the three spots along the shore. All names are ours.
//
// depth: 0 = just under the surface, 1 = the lake bed.
// hours: [from, to] in 24h clock time when the species feeds best.
// strength: how hard it fights on the line (0..1).
// shape: body proportions the painter uses, so each species reads as itself.

export const RARITIES = [
  { name: "Common", stars: 1, color: "#b9c7d8" },
  { name: "Uncommon", stars: 2, color: "#8fd694" },
  { name: "Rare", stars: 3, color: "#6fc3ff" },
  { name: "Epic", stars: 4, color: "#c792ff" },
  { name: "Legendary", stars: 5, color: "#ffd166" },
];

export const SPECIES = [
  {
    id: "silt-sprat",
    name: "Silt Sprat",
    rarity: 0,
    depth: [0.05, 0.35],
    hours: [6, 20],
    sizeCm: [9, 18],
    coins: 6,
    strength: 0.12,
    weight: 30,
    body: [168, 178, 160],
    belly: [226, 230, 210],
    fin: [120, 140, 110],
    shape: { length: 1.0, height: 0.34, tail: 0.32, snout: 0.2 },
    blurb: "A thumb-sized sprat that schools in the warm shallows.",
  },
  {
    id: "copper-dace",
    name: "Copper Dace",
    rarity: 0,
    depth: [0.15, 0.5],
    hours: [6, 19],
    sizeCm: [16, 30],
    coins: 11,
    strength: 0.22,
    weight: 24,
    body: [196, 120, 66],
    belly: [245, 214, 170],
    fin: [150, 84, 44],
    shape: { length: 1.15, height: 0.38, tail: 0.36, snout: 0.22 },
    blurb: "Flashes like a dropped coin when it turns in the sun.",
  },
  {
    id: "reed-pikelet",
    name: "Reed Pikelet",
    rarity: 1,
    depth: [0.2, 0.55],
    hours: [6, 21],
    sizeCm: [28, 52],
    coins: 24,
    strength: 0.42,
    weight: 14,
    body: [92, 138, 92],
    belly: [214, 228, 196],
    fin: [60, 102, 66],
    shape: { length: 1.55, height: 0.3, tail: 0.34, snout: 0.42 },
    blurb: "A green ambush hunter that waits inside the reed beds.",
  },
  {
    id: "velvet-catfish",
    name: "Velvet Catfish",
    rarity: 1,
    depth: [0.6, 0.95],
    hours: [15, 22],
    sizeCm: [35, 68],
    coins: 34,
    strength: 0.55,
    weight: 11,
    body: [86, 76, 110],
    belly: [196, 188, 214],
    fin: [58, 50, 84],
    shape: { length: 1.35, height: 0.42, tail: 0.3, snout: 0.3 },
    whiskers: true,
    blurb: "Tastes the lake bed with its whiskers as the light fails.",
  },
  {
    id: "glasswing-trout",
    name: "Glasswing Trout",
    rarity: 2,
    depth: [0.1, 0.45],
    hours: [6, 10],
    sizeCm: [30, 55],
    coins: 58,
    strength: 0.62,
    weight: 7,
    body: [110, 190, 205],
    belly: [232, 248, 250],
    fin: [190, 235, 240],
    shape: { length: 1.3, height: 0.36, tail: 0.4, snout: 0.26 },
    spots: [240, 130, 130],
    blurb: "Only rises at dawn, fins clear as window glass.",
  },
  {
    id: "embermouth-bass",
    name: "Embermouth Bass",
    rarity: 2,
    depth: [0.4, 0.8],
    hours: [10, 20],
    sizeCm: [38, 72],
    coins: 74,
    strength: 0.74,
    weight: 6,
    body: [74, 104, 84],
    belly: [238, 196, 150],
    fin: [230, 110, 60],
    shape: { length: 1.25, height: 0.5, tail: 0.38, snout: 0.34 },
    blurb: "Its mouth glows ember-orange when it strikes.",
  },
  {
    id: "moonwake-eel",
    name: "Moonwake Eel",
    rarity: 3,
    depth: [0.55, 0.98],
    hours: [19, 22],
    sizeCm: [60, 110],
    coins: 140,
    strength: 0.86,
    weight: 2.2,
    body: [52, 64, 110],
    belly: [170, 196, 240],
    fin: [120, 160, 230],
    shape: { length: 2.1, height: 0.22, tail: 0.2, snout: 0.3 },
    glow: [150, 200, 255],
    blurb: "Follows the moon's reflection down into the deep.",
  },
  {
    id: "gilded-lanternfish",
    name: "The Gilded Lanternfish",
    rarity: 4,
    depth: [0.65, 1.0],
    hours: [20, 22],
    sizeCm: [45, 80],
    coins: 320,
    strength: 0.97,
    weight: 0.45,
    body: [232, 176, 64],
    belly: [255, 240, 190],
    fin: [255, 210, 110],
    shape: { length: 1.2, height: 0.52, tail: 0.44, snout: 0.24 },
    glow: [255, 205, 90],
    lantern: true,
    blurb: "One per lake, they say. It carries its own light.",
  },
];

// Baits shift which fish notice the hook. `pull` multiplies the weight of
// each rarity tier; `deep` rewards casts that land far out over deep water.
export const BAITS = [
  {
    id: "crumb",
    name: "Dock Crumb",
    price: 0,
    pull: [1.6, 1.0, 0.7, 0.4, 0.2],
    deep: 0.6,
    note: "Free forever. Sprats love it.",
  },
  {
    id: "glowgrub",
    name: "Glowgrub",
    price: 8,
    pull: [0.7, 1.2, 1.5, 1.8, 1.0],
    deep: 1.6,
    note: "Shines in deep, dark water.",
  },
  {
    id: "royal-moth",
    name: "Royal Moth",
    price: 22,
    pull: [0.35, 0.8, 1.9, 2.6, 3.2],
    deep: 1.1,
    note: "A dusk delicacy for proud fish.",
  },
];

// Gear upgrades, three levels each. Prices are per next level.
export const UPGRADES = [
  {
    id: "rod",
    name: "Willow Rod",
    prices: [60, 140, 280],
    note: "Casts farther, aim arc steadier.",
  },
  {
    id: "reel",
    name: "Brass Reel",
    prices: [55, 130, 260],
    note: "Winds line in faster.",
  },
  {
    id: "line",
    name: "Silk Line",
    prices: [50, 120, 240],
    note: "Holds more tension before it sings.",
  },
  {
    id: "lantern",
    name: "Pier Lantern",
    prices: [45, 110, 220],
    note: "Bites are easier to read at dusk.",
  },
];

// Three places to stand. `shelf` is where the bottom drops away (0..1 of
// the cast range); `favour` multiplies species weight by id.
export const SPOTS = [
  {
    id: "reeds",
    name: "Reed Shallows",
    shelf: 0.85,
    favour: { "silt-sprat": 1.8, "copper-dace": 1.4, "reed-pikelet": 2.0, "glasswing-trout": 1.3 },
    note: "Warm, shallow, busy at dawn.",
  },
  {
    id: "pier",
    name: "Old Pier",
    shelf: 0.55,
    favour: { "copper-dace": 1.3, "embermouth-bass": 1.6, "velvet-catfish": 1.3 },
    note: "Posts and shade. Balanced water.",
  },
  {
    id: "hole",
    name: "Lantern Hole",
    shelf: 0.25,
    favour: { "velvet-catfish": 1.7, "moonwake-eel": 2.2, "gilded-lanternfish": 2.6, "embermouth-bass": 1.2 },
    note: "The bottom falls away into dark.",
  },
];

export function speciesById(id) {
  return SPECIES.find((s) => s.id === id);
}

// How strongly a species wants a bait dropped at `depth` (0..1) at `hour`,
// from this spot, on this bait. Zero means it will not come at all.
export function appetite(species, spot, bait, depth, hour) {
  const mid = (species.depth[0] + species.depth[1]) / 2;
  const spread = Math.max(0.12, (species.depth[1] - species.depth[0]) / 2);
  const depthFit = Math.max(0, 1 - Math.abs(depth - mid) / (spread * 2.2));
  if (depthFit <= 0) return 0;
  const [from, to] = species.hours;
  let hourFit;
  if (hour >= from && hour <= to) hourFit = 1;
  else {
    const off = hour < from ? from - hour : hour - to;
    hourFit = Math.max(0, 1 - off / 2.5);
  }
  if (hourFit <= 0) return 0;
  const spotFit = spot.favour[species.id] ?? 0.55;
  const baitFit = bait.pull[species.rarity] * (depth > 0.55 ? bait.deep : 1);
  return species.weight * depthFit * hourFit * spotFit * baitFit;
}
