// GeminIsland Survival — 100% Offline Survival Island World Data, Landmarks, Biomes & Resource Nodes
import * as THREE from "three";
import { Vox, buildVoxelMesh } from "../voxel/vox.js";

export const SURVIVAL_SPAWN = Object.freeze({ x: 8, z: 122, yaw: 0.12 });

export const BIOMES = Object.freeze([
  { id: "landing_beach", name: "Landing Beach", x: 8, z: 132, radius: 34, shaderBiome: "sandy_shore", baseTemp: 24 },
  { id: "shipwreck_cove", name: "Shipwreck Cove", x: -94, z: 94, radius: 38, shaderBiome: "sandy_shore", baseTemp: 23 },
  { id: "abandoned_camp", name: "Abandoned Camp", x: -40, z: 42, radius: 28, shaderBiome: "meadow_clover", baseTemp: 22 },
  { id: "emerald_river", name: "Emerald Pool & Stream", x: 58, z: 14, radius: 34, shaderBiome: "misty_moss", baseTemp: 20 },
  { id: "whispering_meadow", name: "Whispering Meadow", x: 0, z: 6, radius: 38, shaderBiome: "meadow_clover", baseTemp: 22 },
  { id: "autumn_clearing", name: "Sunlit Clearing", x: 24, z: -48, radius: 32, shaderBiome: "autumn_grove", baseTemp: 21 },
  { id: "dense_jungle", name: "Dense Jungle", x: -82, z: -22, radius: 46, shaderBiome: "misty_moss", baseTemp: 23 },
  { id: "deep_forest", name: "Deep Timber Forest", x: -58, z: -78, radius: 36, shaderBiome: "misty_moss", baseTemp: 19 },
  { id: "rocky_cliffs", name: "Basalt Ridge & Cave", x: -10, z: -108, radius: 40, shaderBiome: "volcanic_basalt", baseTemp: 16 },
  { id: "mountain_lookout", name: "Highland Crag", x: 38, z: -104, radius: 30, shaderBiome: "desert_mesa", baseTemp: 15 },
  { id: "ancient_ruins", name: "Ancient Stone Ruins", x: 86, z: -56, radius: 34, shaderBiome: "stone_plaza", baseTemp: 20 },
  { id: "east_shore", name: "Palm Dunes", x: 112, z: 42, radius: 34, shaderBiome: "sandy_shore", baseTemp: 25 },
]);

export const POIS = Object.freeze([
  { id: "poi_landing", name: "Wash-Ashore Beach", x: 8, z: 122, radius: 18, loreId: null, kind: "spawn" },
  { id: "poi_camp", name: "Abandoned Camp", x: -40, z: 42, radius: 16, loreId: "lore_camp", kind: "camp", unlockRecipe: "r_explorer_pack" },
  { id: "poi_waterfall", name: "Emerald Waterfall", x: 58, z: 14, radius: 20, loreId: null, kind: "water" },
  { id: "poi_shipwreck", name: "Stranded Shipwreck", x: -94, z: 96, radius: 22, loreId: "lore_wreck", kind: "wreck", unlockRecipe: "r_scrap_armor" },
  { id: "poi_jungle", name: "Heart of the Jungle", x: -82, z: -22, radius: 22, loreId: null, kind: "jungle" },
  { id: "poi_cave", name: "Hidden Basalt Cave", x: -10, z: -108, radius: 18, loreId: "lore_cave", kind: "cave" },
  { id: "poi_ruins", name: "Sun Monolith Ruins", x: 86, z: -56, radius: 20, loreId: "lore_ruins", kind: "ruins", unlockRecipe: "r_compass_spyglass" },
  { id: "poi_lookout", name: "Highland Crag", x: 38, z: -104, radius: 18, loreId: null, kind: "peak" },
]);

export const LORE_ENTRIES = Object.freeze({
  lore_camp: {
    id: "lore_camp",
    title: "Survivor's Field Note #1 — First Night",
    body: "The tide threw me onto the southern sand with nothing. Upstream to the east lies fresh water by the emerald cliff. Build a fire before dark—something moves through the northern pines after sunset.",
  },
  lore_wreck: {
    id: "lore_wreck",
    title: "Captain's Log — The Brigantine Venture",
    body: "Hull split on the southwest reef during the squall. Salvageable iron plating and canvas remain in the hold. I sketched a riveted vest design in the margins if we need protection against the wild boars.",
  },
  lore_cave: {
    id: "lore_cave",
    title: "Miner's Chalk Tally — North Ridge",
    body: "Rich iron veins thread through the basalt cavern mouth. With charcoal from hardwood and a stone smelting kiln, we forged proper iron blades. Beware the ridge predator stalking near dusk.",
  },
  lore_ruins: {
    id: "lore_ruins",
    title: "Ancient Sun Monolith Inscription",
    body: "Long before our ship broke here, islanders charted the stars and reefs with brass lenses from these stone arches. Whoever masters hearth, forge, and trail becomes steward of the island.",
  },
});

export function getBiomeAt(x, z) {
  let best = BIOMES[4];
  let bestScore = Infinity;
  for (const b of BIOMES) {
    const d = Math.hypot(x - b.x, z - b.z) / Math.max(10, b.radius);
    if (d < bestScore) {
      bestScore = d;
      best = b;
    }
  }
  return best;
}

// ---------------- Sculpted Landmark Blueprints (for meadow_engine worldSnapshot) ----------------

function makeShipwreckCreation() {
  const ops = [
    // Tilted splintered ship hull
    { op: "box", x0: -9, y0: 0, z0: -4, x1: 9, y1: 3, z1: 4, color: "woodDark" },
    { op: "box", x0: -8, y0: 2, z0: -3, x1: 8, y1: 4, z1: 3, color: "oak" },
    { op: "clear", x0: -6, y0: 3, z0: -2, x1: 5, y1: 6, z1: 2 },
    // Bow prow
    { op: "box", x0: 8, y0: 1, z0: -3, x1: 12, y1: 5, z1: 3, color: "woodDark" },
    { op: "box", x0: 11, y0: 3, z0: -1, x1: 15, y1: 5, z1: 1, color: "woodLight" },
    // Broken mast & tattered sail
    { op: "box", x0: -1, y0: 2, z0: -1, x1: 1, y1: 16, z1: 1, color: "oak" },
    { op: "box", x0: 0, y0: 10, z0: -5, x1: 2, y1: 15, z1: 5, color: "cream" },
    // Cabin stern & crate stack
    { op: "box", x0: -9, y0: 4, z0: -4, x1: -4, y1: 8, z1: 4, color: "woodDark" },
    { op: "box", x0: -3, y0: 2, z0: -2, x1: -1, y1: 4, z1: 0, color: "woodLight" },
    { op: "box", x0: 2, y0: 2, z0: 0, x1: 4, y1: 4, z1: 2, color: "iron" },
  ];
  return {
    id: "landmark-shipwreck",
    name: "Stranded Shipwreck",
    description: "The splintered hull of the Brigantine Venture resting on the southwest shoals.",
    category: "landmark",
    scaleClass: "large",
    x: -94,
    z: 96,
    yaw: 0.42,
    blueprint: {
      scaleClass: "large",
      palette: {},
      stats: { footprintX: 28, footprintZ: 14 },
      ops,
    },
    behavior: { type: "landmark", statusLine: "Salvage crates & scrap metal" },
  };
}

function makeAbandonedCampCreation() {
  const ops = [
    // Weathered canvas A-frame tent
    { op: "box", x0: -4, y0: 0, z0: -4, x1: 4, y1: 1, z1: 4, color: "path2" },
    { op: "box", x0: -4, y0: 1, z0: -4, x1: -3, y1: 5, z1: 4, color: "cream" },
    { op: "box", x0: 3, y0: 1, z0: -4, x1: 4, y1: 5, z1: 4, color: "cream" },
    { op: "box", x0: -3, y0: 4, z0: -4, x1: 3, y1: 7, z1: 4, color: "terracotta" },
    { op: "clear", x0: -2, y0: 1, z0: -3, x1: 2, y1: 5, z1: 5 },
    // Ridge pole
    { op: "box", x0: 0, y0: 6, z0: -5, x1: 1, y1: 7, z1: 5, color: "woodDark" },
    // Unlit stone fire ring in front
    { op: "box", x0: -1, y0: 0, z0: 6, x1: 2, y1: 1, z1: 9, color: "stone" },
    { op: "put", x: 0, y: 1, z: 7, color: "ash" },
  ];
  return {
    id: "landmark-abandoned-camp",
    name: "Abandoned Survivor Camp",
    description: "A weathered explorer's tent and cold fire ring.",
    category: "landmark",
    scaleClass: "medium",
    x: -40,
    z: 42,
    yaw: -0.5,
    blueprint: {
      scaleClass: "medium",
      palette: {},
      stats: { footprintX: 12, footprintZ: 14 },
      ops,
    },
    behavior: { type: "landmark", statusLine: "Search for supplies & journal" },
  };
}

function makeWaterfallCliffCreation() {
  const ops = [
    // Mossy limestone waterfall bluff behind Emerald Pool
    { op: "box", x0: -8, y0: 0, z0: -6, x1: 8, y1: 13, z1: 1, color: "stone" },
    { op: "box", x0: -7, y0: 10, z0: -5, x1: 7, y1: 14, z1: 2, color: "moss" },
    { op: "box", x0: -9, y0: 0, z0: -2, x1: -5, y1: 8, z1: 4, color: "concrete" },
    { op: "box", x0: 5, y0: 0, z0: -2, x1: 9, y1: 9, z1: 4, color: "concrete" },
    // Cascading water chute
    { op: "box", x0: -2, y0: 1, z0: 0, x1: 2, y1: 13, z1: 3, color: "water" },
    { op: "box", x0: -3, y0: 0, z0: 2, x1: 3, y1: 2, z1: 5, color: "snow", glow: 0.4 },
    { op: "sphere", cx: -6, cy: 14, cz: -1, rx: 3, ry: 2, rz: 3, color: "leaf" },
    { op: "sphere", cx: 6, cy: 14, cz: -1, rx: 3, ry: 2, rz: 3, color: "leafLight" },
  ];
  return {
    id: "landmark-waterfall",
    name: "Emerald Waterfall",
    description: "Crystal freshwater cascades down a mossy bluff into a drinkable pool.",
    category: "landmark",
    scaleClass: "large",
    x: 61,
    z: 2,
    yaw: 0.15,
    blueprint: {
      scaleClass: "large",
      palette: {},
      stats: { footprintX: 18, footprintZ: 12 },
      ops,
    },
    behavior: { type: "landmark", statusLine: "Freshwater pool nearby" },
  };
}

function makeAncientRuinsCreation() {
  const ops = [
    // Stepped stone plaza & weathered columns
    { op: "box", x0: -8, y0: 0, z0: -8, x1: 8, y1: 1, z1: 8, color: "limestone" },
    { op: "box", x0: -6, y0: 1, z0: -6, x1: 6, y1: 2, z1: 6, color: "stone" },
    // Four pillars
    { op: "box", x0: -6, y0: 2, z0: -6, x1: -4, y1: 12, z1: -4, color: "limestone" },
    { op: "box", x0: 4, y0: 2, z0: -6, x1: 6, y1: 10, z1: -4, color: "limestone" },
    { op: "box", x0: -6, y0: 2, z0: 4, x1: -4, y1: 8, z1: 6, color: "moss" },
    { op: "box", x0: 4, y0: 2, z0: 4, x1: 6, y1: 12, z1: 6, color: "limestone" },
    // Broken stone lintel
    { op: "box", x0: -6, y0: 12, z0: -6, x1: 0, y1: 14, z1: -4, color: "stone" },
    // Glowing Sun Monolith in center
    { op: "box", x0: -1, y0: 2, z0: -1, x1: 2, y1: 11, z1: 2, color: "basalt" },
    { op: "box", x0: 0, y0: 5, z0: -1, x1: 1, y1: 9, z1: 2, color: "gold", glow: 0.9 },
  ];
  return {
    id: "landmark-ancient-ruins",
    name: "Sun Monolith Ruins",
    description: "Ancient weathered arches surrounding a sunlit stone obelisk.",
    category: "landmark",
    scaleClass: "large",
    x: 86,
    z: -56,
    yaw: -0.4,
    blueprint: {
      scaleClass: "large",
      palette: {},
      stats: { footprintX: 16, footprintZ: 16 },
      ops,
    },
    behavior: { type: "landmark", statusLine: "Ancient relics & blueprint" },
  };
}

function makeHiddenCaveCreation() {
  const ops = [
    // Basalt mountain cavern arch
    { op: "box", x0: -10, y0: 0, z0: -8, x1: 10, y1: 13, z1: 4, color: "basalt" },
    { op: "box", x0: -8, y0: 12, z0: -7, x1: 8, y1: 16, z1: 2, color: "stone" },
    { op: "box", x0: -11, y0: 0, z0: -4, x1: -6, y1: 9, z1: 6, color: "basalt" },
    { op: "box", x0: 6, y0: 0, z0: -4, x1: 11, y1: 9, z1: 6, color: "basalt" },
    // Carve dark cavern interior
    { op: "clear", x0: -4, y0: 0, z0: -5, x1: 4, y1: 7, z1: 7 },
    // Glowing cave mushrooms / crystal veins inside
    { op: "put", x: -4, y: 2, z: -2, color: "screenCyan", glow: 1.1 },
    { op: "put", x: 3, y: 3, z: -3, color: "screenCyan", glow: 1.1 },
    { op: "put", x: 0, y: 1, z: -4, color: "warmGlow", glow: 0.8 },
  ];
  return {
    id: "landmark-hidden-cave",
    name: "Hidden Basalt Cave",
    description: "A deep basalt cavern mouth rich in iron ore and glowing cave fungi.",
    category: "landmark",
    scaleClass: "large",
    x: -10,
    z: -112,
    yaw: 0.08,
    blueprint: {
      scaleClass: "large",
      palette: {},
      stats: { footprintX: 22, footprintZ: 14 },
      ops,
    },
    behavior: { type: "landmark", statusLine: "Iron ore & cave mushrooms" },
  };
}

function makeHighlandCragCreation() {
  const ops = [
    { op: "box", x0: -7, y0: 0, z0: -7, x1: 7, y1: 5, z1: 7, color: "stone" },
    { op: "box", x0: -5, y0: 5, z0: -5, x1: 5, y1: 11, z1: 5, color: "limestone" },
    { op: "box", x0: -3, y0: 11, z0: -3, x1: 3, y1: 15, z1: 3, color: "basalt" },
  ];
  return {
    id: "landmark-highland-crag",
    name: "Highland Crag",
    description: "Stepped stone peak overlooking the northern coast.",
    category: "landmark",
    scaleClass: "large",
    x: 42,
    z: -108,
    yaw: 0.3,
    blueprint: {
      scaleClass: "large",
      palette: {},
      stats: { footprintX: 16, footprintZ: 16 },
      ops,
    },
    behavior: { type: "landmark", statusLine: "Highland vantage point" },
  };
}

export function generateSurvivalWorldSnapshot() {
  const zones = BIOMES.slice(0, 26).map((b) => ({
    id: `zone-${b.id}`,
    x: b.x,
    z: b.z,
    radius: b.radius,
    biome: b.shaderBiome,
  }));

  const paths = [
    {
      id: "path-beach-to-camp",
      kind: "dirt_trail",
      closed: false,
      points: [
        [8, 124],
        [-8, 102],
        [-24, 72],
        [-38, 46],
      ],
    },
    {
      id: "path-camp-to-meadow",
      kind: "dirt_trail",
      closed: false,
      points: [
        [-38, 42],
        [-18, 24],
        [0, 8],
        [24, -18],
        [24, -46],
      ],
    },
    {
      id: "path-meadow-to-waterfall",
      kind: "cottage_road",
      closed: false,
      points: [
        [2, 8],
        [26, 12],
        [46, 14],
      ],
    },
    {
      id: "path-ruins-trail",
      kind: "cobblestone",
      closed: false,
      points: [
        [24, -46],
        [54, -52],
        [82, -56],
      ],
    },
    {
      id: "path-cave-ridge",
      kind: "volcanic_trail",
      closed: false,
      points: [
        [20, -52],
        [4, -80],
        [-10, -104],
      ],
    },
    {
      id: "path-shipwreck-shore",
      kind: "dirt_trail",
      closed: false,
      points: [
        [-16, 114],
        [-52, 108],
        [-84, 98],
      ],
    },
  ];

  // Freshwater Emerald Pool (drinkable pond!)
  const props = [
    {
      id: "pond-emerald-pool",
      kind: "pond",
      x: 58,
      z: 15,
      radius: 10.5,
      variant: 0,
    },
    {
      id: "pond-jungle-spring",
      kind: "pond",
      x: -74,
      z: -32,
      radius: 6.2,
      variant: 1,
    },
  ];

  const creations = [
    makeShipwreckCreation(),
    makeAbandonedCampCreation(),
    makeWaterfallCliffCreation(),
    makeAncientRuinsCreation(),
    makeHiddenCaveCreation(),
    makeHighlandCragCreation(),
  ];

  return {
    creations,
    paths,
    props,
    zones,
    terrainZones: zones,
    villagers: [],
    worldVersion: 1,
    contributionCount: 0,
  };
}

// ---------------- Interactive Harvestable Resource Nodes ----------------

export const RESOURCE_NODE_DEFS = Object.freeze({
  palm_tree: {
    name: "Coconut Palm",
    hp: 40,
    preferredTool: "axe",
    respawnSec: 210,
    radius: 0.72,
    interactAction: "Shake for Coconuts",
    drops: [
      { id: "wood", min: 2, max: 3 },
      { id: "coconut", min: 1, max: 2 },
      { id: "leaf", min: 2, max: 3 },
    ],
  },
  pine_tree: {
    name: "Island Pine",
    hp: 55,
    preferredTool: "axe",
    respawnSec: 220,
    radius: 0.8,
    drops: [
      { id: "wood", min: 3, max: 5 },
      { id: "branch", min: 2, max: 4 },
      { id: "leaf", min: 1, max: 2 },
    ],
  },
  jungle_tree: {
    name: "Broadleaf Jungle Tree",
    hp: 65,
    preferredTool: "axe",
    respawnSec: 240,
    radius: 0.9,
    drops: [
      { id: "wood", min: 3, max: 5 },
      { id: "vine", min: 1, max: 3 },
      { id: "leaf", min: 2, max: 4 },
    ],
  },
  driftwood: {
    name: "Washed Driftwood",
    hp: 16,
    preferredTool: "axe",
    respawnSec: 120,
    radius: 0.6,
    instantPick: true,
    drops: [
      { id: "branch", min: 2, max: 3 },
      { id: "wood", min: 1, max: 2 },
    ],
  },
  berry_bush: {
    name: "Wild Berry Bush",
    hp: 15,
    preferredTool: "knife",
    respawnSec: 150,
    radius: 0.55,
    instantPick: true,
    drops: [
      { id: "berries", min: 2, max: 4 },
      { id: "fiber", min: 1, max: 2 },
    ],
  },
  fiber_reed: {
    name: "Tall Fiber Reeds",
    hp: 12,
    preferredTool: "knife",
    respawnSec: 110,
    radius: 0.45,
    instantPick: true,
    drops: [
      { id: "fiber", min: 2, max: 4 },
      { id: "leaf", min: 1, max: 2 },
    ],
  },
  mushroom_patch: {
    name: "Mushroom Cluster",
    hp: 10,
    preferredTool: "knife",
    respawnSec: 160,
    radius: 0.4,
    instantPick: true,
    drops: [{ id: "mushroom", min: 2, max: 3 }],
  },
  rock_stone: {
    name: "Stone Boulder",
    hp: 48,
    preferredTool: "pickaxe",
    respawnSec: 210,
    radius: 0.85,
    drops: [
      { id: "stone", min: 3, max: 5 },
      { id: "flint", min: 0, max: 1 },
    ],
  },
  flint_node: {
    name: "Flint Outcrop",
    hp: 36,
    preferredTool: "pickaxe",
    respawnSec: 190,
    radius: 0.65,
    drops: [
      { id: "flint", min: 2, max: 3 },
      { id: "stone", min: 1, max: 2 },
    ],
  },
  ore_vein: {
    name: "Iron Ore Vein",
    hp: 75,
    preferredTool: "pickaxe",
    respawnSec: 260,
    radius: 0.9,
    drops: [
      { id: "ore", min: 2, max: 4 },
      { id: "stone", min: 1, max: 2 },
    ],
  },
  wreck_crate: {
    name: "Salvage Crate",
    hp: 25,
    preferredTool: "axe",
    respawnSec: 420,
    radius: 0.72,
    instantPick: true,
    drops: [
      { id: "scrap_metal", min: 2, max: 3 },
      { id: "cloth", min: 1, max: 2 },
      { id: "canned_food", min: 1, max: 1 },
      { id: "rope", min: 1, max: 1 },
    ],
  },
  ancient_urn: {
    name: "Ancient Relic Urn",
    hp: 22,
    preferredTool: "pickaxe",
    respawnSec: 450,
    radius: 0.55,
    instantPick: true,
    drops: [
      { id: "flint", min: 1, max: 2 },
      { id: "bone", min: 1, max: 2 },
      { id: "ore", min: 1, max: 2 },
      { id: "herbal_salve", min: 0, max: 1 },
    ],
  },
});

function buildResourceProtoMesh(kind) {
  const v = new Vox(700 + kind.length * 13);
  let scale = 0.24;
  if (kind === "palm_tree") {
    scale = 0.26;
    for (let y = 0; y < 14; y++) {
      const lean = Math.floor(y * 0.2);
      v.box(lean, y, 0, lean + 1, y + 1, 1, y % 2 === 0 ? "oak" : "woodDark");
    }
    const cx = 3;
    v.box(cx - 1, 14, -1, cx + 2, 15, 2, "leaf");
    v.box(cx - 5, 14, 0, cx + 6, 15, 1, "leafLight");
    v.box(cx, 14, -5, cx + 1, 15, 6, "leaf");
    v.put(cx - 1, 13, 1, "woodDark");
    v.put(cx + 1, 13, 0, "woodDark");
  } else if (kind === "pine_tree") {
    scale = 0.25;
    v.box(-1, 0, -1, 1, 6, 1, "woodDark");
    v.sphere(0, 8, 0, 4.2, 2.5, 4.2, "leafDark");
    v.sphere(0, 12, 0, 3.2, 2.4, 3.2, "leaf");
    v.sphere(0, 15, 0, 2.0, 2.2, 2.0, "leafLight");
  } else if (kind === "jungle_tree") {
    scale = 0.28;
    v.box(-1, 0, -1, 1, 9, 1, "woodDark");
    v.box(1, 3, -1, 2, 8, 0, "leaf");
    v.sphere(0, 11, 0, 5.2, 3.0, 5.2, "moss");
    v.sphere(0, 13, 0, 3.8, 2.2, 3.8, "leafLight");
  } else if (kind === "driftwood") {
    scale = 0.22;
    v.box(-4, 0, -1, 4, 1, 1, "oak");
    v.box(1, 1, 0, 3, 2, 1, "woodLight");
  } else if (kind === "berry_bush") {
    scale = 0.21;
    v.sphere(0, 2, 0, 2.8, 2.2, 2.8, "leaf");
    v.put(-2, 3, 2, "#d93b58");
    v.put(2, 2, 2, "#d93b58");
    v.put(0, 4, -1, "#d93b58");
    v.put(1, 3, -2, "#d93b58");
  } else if (kind === "fiber_reed") {
    scale = 0.2;
    for (const [rx, rz] of [[-1, -1], [1, 0], [0, 1], [-1, 1]]) {
      v.box(rx, 0, rz, rx, 5, rz, "leafLight");
    }
  } else if (kind === "mushroom_patch") {
    scale = 0.18;
    v.box(-2, 0, 0, -2, 2, 0, "cream");
    v.box(-3, 2, -1, -1, 3, 1, "terracotta");
    v.box(1, 0, 1, 1, 1, 1, "cream");
    v.box(0, 2, 0, 2, 3, 2, "terracotta");
  } else if (kind === "rock_stone") {
    scale = 0.24;
    v.sphere(0, 1.5, 0, 3.2, 2.4, 3.0, "stone");
    v.box(-1, 3, -1, 1, 4, 1, "concrete");
  } else if (kind === "flint_node") {
    scale = 0.22;
    v.sphere(0, 1.2, 0, 2.6, 2.0, 2.4, "basalt");
    v.put(1, 3, 0, "iron");
    v.put(-1, 2, 1, "ash");
  } else if (kind === "ore_vein") {
    scale = 0.25;
    v.sphere(0, 1.6, 0, 3.4, 2.6, 3.2, "basalt");
    v.box(-2, 2, 1, -1, 3, 2, "#c97442");
    v.box(1, 1, -2, 2, 3, -1, "#d88952");
    v.put(0, 3, 0, "#d88952");
  } else if (kind === "wreck_crate") {
    scale = 0.23;
    v.box(-2, 0, -2, 2, 4, 2, "oak");
    v.box(-2, 0, -2, 2, 1, 2, "woodDark");
    v.box(-2, 3, -2, 2, 4, 2, "woodDark");
    v.put(0, 2, 2, "brass");
  } else {
    // ancient_urn
    scale = 0.21;
    v.box(-1, 0, -1, 1, 3, 1, "terracotta");
    v.box(-2, 1, -2, 2, 2, 2, "terracotta");
    v.box(-1, 3, -1, 1, 4, 1, "gold");
  }
  return buildVoxelMesh(v, { scale, castShadow: kind.includes("tree") || kind === "rock_stone" || kind === "ore_vein", depthLayer: 2 });
}

function seededRand(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

export function createResourceNodeSpecs(getInlandMargin) {
  const rng = seededRand(20261128);
  const nodes = [];
  let seq = 1;

  const tryPush = (kind, x, z, minMargin = 2.0) => {
    if (getInlandMargin(x, z) < minMargin) return;
    // Keep away from pond water
    if (Math.hypot(x - 58, z - 15) < 12.2) return;
    if (Math.hypot(x - -74, z - -32) < 7.8) return;
    // Keep clear of spawn spot
    if (Math.hypot(x - SURVIVAL_SPAWN.x, z - SURVIVAL_SPAWN.z) < 4.5) return;
    nodes.push({
      id: `res_${seq++}`,
      kind,
      x: Number(x.toFixed(2)),
      z: Number(z.toFixed(2)),
      rotY: Number((rng() * Math.PI * 2).toFixed(2)),
    });
  };

  // Starter beach resources right around Landing Beach so player can craft quickly
  const starterNodes = [
    ["driftwood", 14, 118],
    ["driftwood", 1, 117],
    ["driftwood", 17, 127],
    ["palm_tree", 19, 119],
    ["palm_tree", -4, 124],
    ["palm_tree", 24, 112],
    ["rock_stone", 13, 110],
    ["rock_stone", -1, 112],
    ["flint_node", 10, 108],
    ["flint_node", -6, 116],
    ["berry_bush", 4, 106],
    ["berry_bush", 18, 105],
    ["fiber_reed", 12, 114],
    ["fiber_reed", 3, 115],
    ["fiber_reed", 21, 116],
  ];
  for (const [k, sx, sz] of starterNodes) {
    tryPush(k, sx, sz, -1.5);
  }

  // Shipwreck cove salvage crates & palms
  for (const [cx, cz] of [[-84, 102], [-90, 86], [-102, 92], [-79, 95], [-98, 104]]) {
    tryPush("wreck_crate", cx, cz, -1.5);
  }
  for (const [cx, cz] of [[-43, 46], [-35, 39], [-36, 48]]) {
    tryPush("wreck_crate", cx, cz, 2);
  }

  // Ancient ruins urns & stones
  for (const [ux, uz] of [[81, -51], [91, -52], [82, -62], [90, -61]]) {
    tryPush("ancient_urn", ux, uz, 2);
  }

  // Cave ridge iron ore veins & flint
  for (const [ox, oz] of [[-22, -104], [-2, -102], [-17, -118], [4, -112], [-26, -96], [12, -102], [35, -102], [48, -98]]) {
    tryPush("ore_vein", ox, oz, 2);
  }
  for (const [mx, mz] of [[-14, -103], [-6, -105], [-19, -109]]) {
    tryPush("mushroom_patch", mx, mz, 2);
  }

  // Emerald Pool freshwater reeds & fiber
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    tryPush(i % 3 === 0 ? "berry_bush" : "fiber_reed", 58 + Math.cos(a) * 13.5, 15 + Math.sin(a) * 13.5, 2);
  }

  // Procedural island distribution across biomes
  for (let i = 0; i < 175; i++) {
    const r = 18 + rng() * 124;
    const ang = rng() * Math.PI * 2;
    const x = Math.cos(ang) * r;
    const z = Math.sin(ang) * r;
    if (getInlandMargin(x, z) < 2.2) continue;

    const biome = getBiomeAt(x, z).id;
    let kind = "pine_tree";
    const roll = rng();
    if (biome === "landing_beach" || biome === "shipwreck_cove" || biome === "east_shore") {
      kind = roll < 0.48 ? "palm_tree" : roll < 0.72 ? "driftwood" : roll < 0.88 ? "rock_stone" : "fiber_reed";
    } else if (biome === "dense_jungle" || biome === "deep_forest") {
      kind = roll < 0.42 ? "jungle_tree" : roll < 0.62 ? "berry_bush" : roll < 0.8 ? "mushroom_patch" : roll < 0.92 ? "fiber_reed" : "rock_stone";
    } else if (biome === "rocky_cliffs" || biome === "mountain_lookout") {
      kind = roll < 0.42 ? "rock_stone" : roll < 0.68 ? "ore_vein" : roll < 0.88 ? "flint_node" : "mushroom_patch";
    } else if (biome === "ancient_ruins") {
      kind = roll < 0.4 ? "rock_stone" : roll < 0.65 ? "pine_tree" : roll < 0.85 ? "flint_node" : "ancient_urn";
    } else {
      kind = roll < 0.36 ? "pine_tree" : roll < 0.56 ? "berry_bush" : roll < 0.72 ? "fiber_reed" : roll < 0.86 ? "rock_stone" : "flint_node";
    }
    tryPush(kind, x, z, 2.0);
  }

  return nodes;
}

export class ResourceNodeManager {
  constructor(scene, getGroundHeight = () => 0, getInlandMargin = () => 10) {
    this.scene = scene;
    this.getGroundHeight = getGroundHeight;
    this.group = new THREE.Group();
    this.group.name = "survival-resource-nodes";
    scene.add(this.group);

    this.protoMeshes = {};
    for (const kind of Object.keys(RESOURCE_NODE_DEFS)) {
      this.protoMeshes[kind] = buildResourceProtoMesh(kind);
    }

    this.nodes = [];
    this.nodeMap = new Map();
    const specs = createResourceNodeSpecs(getInlandMargin);
    for (const sp of specs) {
      const def = RESOURCE_NODE_DEFS[sp.kind];
      const proto = this.protoMeshes[sp.kind];
      const mesh = proto.clone();
      const gy = this.getGroundHeight(sp.x, sp.z);
      mesh.position.set(sp.x, gy, sp.z);
      mesh.rotation.y = sp.rotY;
      mesh.userData.resourceNodeId = sp.id;
      this.group.add(mesh);

      const node = {
        ...sp,
        def,
        y: gy,
        hp: def.hp,
        maxHp: def.hp,
        depleted: false,
        respawnRemaining: 0,
        shakeTimer: 0,
        mesh,
      };
      this.nodes.push(node);
      this.nodeMap.set(sp.id, node);
    }
  }

  restoreDepletedState(depletedList = []) {
    const map = new Map();
    for (const item of depletedList || []) {
      if (item && item.id) map.set(item.id, Number(item.respawnRemaining) || 60);
    }
    for (const n of this.nodes) {
      if (map.has(n.id)) {
        n.depleted = true;
        n.hp = 0;
        n.respawnRemaining = map.get(n.id);
        n.mesh.visible = false;
      } else {
        n.depleted = false;
        n.hp = n.maxHp;
        n.respawnRemaining = 0;
        n.mesh.visible = true;
      }
    }
  }

  getDepletedSnapshot() {
    return this.nodes
      .filter((n) => n.depleted)
      .map((n) => ({ id: n.id, respawnRemaining: Math.round(n.respawnRemaining) }));
  }

  step(dt, playerX, playerZ) {
    for (let i = 0; i < this.nodes.length; i++) {
      const n = this.nodes[i];
      if (n.depleted) {
        n.respawnRemaining -= dt;
        if (n.respawnRemaining <= 0) {
          n.depleted = false;
          n.hp = n.maxHp;
          n.respawnRemaining = 0;
          n.mesh.visible = true;
          n.mesh.scale.setScalar(1);
        }
        continue;
      }
      if (n.shakeTimer > 0) {
        n.shakeTimer = Math.max(0, n.shakeTimer - dt);
        const wobble = Math.sin(n.shakeTimer * 44) * 0.09 * (n.shakeTimer / 0.24);
        n.mesh.rotation.z = wobble;
      } else if (n.mesh.rotation.z !== 0) {
        n.mesh.rotation.z = 0;
      }
      // Subtle visibility distance culling (>155m) for Android GPU savings
      const dx = n.x - playerX;
      const dz = n.z - playerZ;
      n.mesh.visible = dx * dx + dz * dz < 160 * 160;
    }
  }

  findTargetInFront(px, py, pz, fwdX, fwdY, fwdZ, maxDist = 3.8) {
    let best = null;
    let bestScore = Infinity;
    for (let i = 0; i < this.nodes.length; i++) {
      const n = this.nodes[i];
      if (n.depleted) continue;
      const dx = n.x - px;
      const dz = n.z - pz;
      const horizD = Math.hypot(dx, dz);
      if (horizD > maxDist + n.def.radius) continue;
      const dot = (dx * fwdX + dz * fwdZ) / Math.max(0.1, horizD);
      if (horizD > 1.0 && dot < 0.42) continue;
      const score = horizD - dot * 1.1;
      if (score < bestScore) {
        bestScore = score;
        best = n;
      }
    }
    return best;
  }

  hitNode(node, toolTag = null, damage = 12) {
    if (!node || node.depleted) return { hit: false };
    const isPreferred = toolTag && node.def.preferredTool === toolTag;
    const effDmg = isPreferred ? damage : Math.max(6, Math.round(damage * 0.65));
    node.hp = Math.max(0, node.hp - effDmg);
    node.shakeTimer = 0.24;

    if (node.hp <= 0) {
      node.depleted = true;
      node.respawnRemaining = node.def.respawnSec;
      node.mesh.visible = false;
      const loot = [];
      for (const d of node.def.drops) {
        const qty = d.min + Math.floor(Math.random() * (d.max - d.min + 1));
        if (qty > 0) loot.push({ id: d.id, qty });
      }
      return { hit: true, depleted: true, loot, preferredTool: node.def.preferredTool, isPreferred };
    }

    return { hit: true, depleted: false, hp: node.hp, maxHp: node.maxHp, preferredTool: node.def.preferredTool, isPreferred };
  }

  instantHarvest(node) {
    if (!node || node.depleted || !node.def.instantPick) return null;
    node.hp = 0;
    node.depleted = true;
    node.respawnRemaining = node.def.respawnSec;
    node.mesh.visible = false;
    const loot = [];
    for (const d of node.def.drops) {
      const qty = d.min + Math.floor(Math.random() * (d.max - d.min + 1));
      if (qty > 0) loot.push({ id: d.id, qty });
    }
    return loot;
  }

  resolvePlayerCollision(x, z) {
    let rx = x;
    let rz = z;
    for (let i = 0; i < this.nodes.length; i++) {
      const n = this.nodes[i];
      if (n.depleted || n.def.instantPick) continue;
      const minR = n.def.radius + 0.34;
      const dx = rx - n.x;
      const dz = rz - n.z;
      const d = Math.hypot(dx, dz);
      if (d < minR && d > 0.001) {
        rx = n.x + (dx / d) * minR;
        rz = n.z + (dz / d) * minR;
      }
    }
    return [rx, rz];
  }

  dispose() {
    for (const proto of Object.values(this.protoMeshes)) {
      proto.geometry?.dispose();
    }
    this.group.parent?.remove(this.group);
  }
}
