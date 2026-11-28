// GeminIsland Survival — Core Gameplay State Controller
// Coordinates survival stats, inventory, crafting, combat, gathering, fishing,
// map discovery, progression objectives, and offline autosaving.

import * as THREE from "three";
import { ITEMS, BUILDABLES, RECIPES, getItemDef } from "./items_and_recipes.js";
import {
  BIOMES,
  POIS,
  LORE_ENTRIES,
  SURVIVAL_SPAWN,
  getBiomeAt,
} from "./world_data.js";
import {
  DEFAULT_SETTINGS,
  loadSavedGame,
  loadSettings,
  saveSettings,
  writeSavedGame,
  deleteSavedGame,
} from "./save_system.js";

export const OBJECTIVE_CHAPTERS = [
  {
    id: "ch1_stranded",
    title: "Chapter I · Washed Ashore",
    steps: [
      { id: "gather_wood_stone", text: "Collect branches/wood and stone along the beach", check: (s) => s.countItem("branch") + s.countItem("wood") >= 3 && s.countItem("stone") >= 2 },
      { id: "craft_axe", text: "Craft a Stone Axe from the Crafting menu [C]", check: (s) => s.hasItem("stone_axe") || s.hasItem("iron_axe") },
      { id: "hydrate", text: "Eat a Coconut or drink freshwater", check: (s) => s.flags.hydratedOnce },
    ],
  },
  {
    id: "ch2_spark",
    title: "Chapter II · First Spark & Shelter",
    steps: [
      { id: "build_campfire", text: "Build a Campfire [B] before night falls", check: (s) => s.hasStructure("campfire") || s.hasStructure("cooking_station") },
      { id: "cook_food", text: "Cook meat or fish over a fire", check: (s) => s.flags.cookedOnce },
      { id: "build_shelter", text: "Build a Leaf Shelter, Bed, or Cabin Roof", check: (s) => s.hasStructure("basic_shelter") || s.hasStructure("bed") || s.hasStructure("roof") },
    ],
  },
  {
    id: "ch3_workshop",
    title: "Chapter III · Tools of Survival",
    steps: [
      { id: "build_workbench", text: "Build a Crafter's Workbench", check: (s) => s.hasStructure("workbench") },
      { id: "craft_weapon", text: "Craft a Spear or Recurve Bow", check: (s) => s.hasItem("spear") || s.hasItem("iron_spear") || s.hasItem("bow") },
      { id: "build_storage", text: "Build a Storage Crate or Rain Catcher", check: (s) => s.hasStructure("storage_box") || s.hasStructure("rain_collector") },
    ],
  },
  {
    id: "ch4_explorer",
    title: "Chapter IV · Secrets of the Shore",
    steps: [
      { id: "find_camp", text: "Investigate the Abandoned Camp (West-Central)", check: (s) => s.discoveredPois.has("poi_camp") },
      { id: "find_pool", text: "Locate the Emerald Waterfall (East)", check: (s) => s.discoveredPois.has("poi_waterfall") },
      { id: "find_wreck", text: "Salvage the Stranded Shipwreck (Southwest)", check: (s) => s.discoveredPois.has("poi_shipwreck") },
    ],
  },
  {
    id: "ch5_ridge",
    title: "Chapter V · Iron & Stone",
    steps: [
      { id: "find_cave", text: "Explore the Hidden Basalt Cave (North Ridge)", check: (s) => s.discoveredPois.has("poi_cave") },
      { id: "mine_ore", text: "Mine Iron Ore from ridge veins", check: (s) => s.flags.minedOreOnce || s.hasItem("ore") || s.hasItem("iron_ingot") },
      { id: "smelt_iron", text: "Build a Furnace & smelt an Iron Ingot", check: (s) => s.flags.smeltedIronOnce || s.hasItem("iron_ingot") },
    ],
  },
  {
    id: "ch6_master",
    title: "Chapter VI · Steward of the Island",
    steps: [
      { id: "find_ruins", text: "Uncover the Sun Monolith Ruins (Northeast)", check: (s) => s.discoveredPois.has("poi_ruins") },
      { id: "craft_iron_tool", text: "Forge an Iron Axe, Pickaxe, or Spear", check: (s) => s.hasItem("iron_axe") || s.hasItem("iron_pickaxe") || s.hasItem("iron_spear") },
      { id: "read_lore", text: "Discover at least 3 Island Lore Notes", check: (s) => s.unlockedLore.size >= 3 },
    ],
  },
];

const FOG_GRID_N = 40;
const FOG_WORLD_SPAN = 340;

export class SurvivalGameController {
  constructor({ engine, audio, dayWeather, resourceNodes, wildlife, building, ui }) {
    this.engine = engine;
    this.audio = audio;
    this.dayWeather = dayWeather;
    this.resourceNodes = resourceNodes;
    this.wildlife = wildlife;
    this.building = building;
    this.ui = ui;

    this.settings = loadSettings();
    this.mode = "menu"; // "menu" | "playing" | "paused" | "dead"
    this.activeModal = null;

    // Survival Stats
    this.health = 100;
    this.maxHealth = 100;
    this.hunger = 88;
    this.thirst = 85;
    this.stamina = 100;
    this.maxStamina = 100;
    this.rest = 92;
    this.temperature = 22.0;
    this.isSheltered = false;
    this.isWet = false;
    this.isSwimming = false;
    this.isCrouching = false;

    this.respawnPoint = { x: SURVIVAL_SPAWN.x, z: SURVIVAL_SPAWN.z };

    // Inventory & Hotbar
    this.inventory = [];
    this.hotbar = new Array(8).fill(null); // stores item IDs pinned to hotbar slots 1..8
    this.selectedHotbarIdx = 0;
    this.equipped = { armor: null, pack: null };

    // Progression & Discovery
    this.unlockedRecipes = new Set(RECIPES.filter((r) => r.unlockDefault).map((r) => r.id));
    this.discoveredPois = new Set(["poi_landing"]);
    this.unlockedLore = new Set();
    this.fogGrid = new Uint8Array(FOG_GRID_N * FOG_GRID_N);
    this.flags = {
      hydratedOnce: false,
      cookedOnce: false,
      minedOreOnce: false,
      smeltedIronOnce: false,
    };
    this.stats = {
      itemsCrafted: 0,
      structuresBuilt: 0,
      creaturesDefeated: 0,
      resourcesHarvested: 0,
    };

    // Action & Combat timers
    this.attackCooldown = 0;
    this.fishingState = null; // { timer, duration }
    this.hurtBannerTimer = 0;
    this.autosaveTimer = 0;
    this.toastTimer = 0;
    this.lastBiomeId = "landing_beach";
    this.lastBiomeName = "Landing Beach";
    this.lastContextTarget = null;
    this.activeStation = null;

    this.tmpRayOrigin = new THREE.Vector3();
    this.tmpRayDir = new THREE.Vector3();

    this.applySettings(this.settings);
  }

  getMaxSlots() {
    const bonus = this.equipped.pack ? ITEMS[this.equipped.pack.id]?.extraSlots || 0 : 0;
    return 20 + bonus;
  }

  applySettings(next) {
    this.settings = saveSettings(next);
    this.audio.setVolumes({
      master: this.settings.masterVol,
      sfx: this.settings.sfxVol,
      ambience: this.settings.ambienceVol,
      muted: this.settings.muted,
    });
    this.dayWeather.setRainQuality(this.settings.quality);
    this.engine.setQualitySettings?.({
      quality: this.settings.quality,
      resolutionScale: this.settings.resolutionScale,
      shadows: this.settings.shadows,
      targetFps: this.settings.targetFps,
      fov: this.settings.fov,
      lookSensitivity: this.settings.lookSensitivity,
      invertY: this.settings.invertY,
    });
    this.ui?.applySettingsToDom?.(this.settings);
  }

  resetForNewGame() {
    this.health = 100;
    this.hunger = 90;
    this.thirst = 86;
    this.stamina = 100;
    this.rest = 95;
    this.temperature = 22;
    this.isCrouching = false;
    this.respawnPoint = { x: SURVIVAL_SPAWN.x, z: SURVIVAL_SPAWN.z };

    this.inventory = [];
    this.hotbar = ["stone_axe", "torch", "coconut", "canned_food", null, null, null, null];
    this.selectedHotbarIdx = 0;
    this.equipped = { armor: null, pack: null };

    // Give minimal washed-ashore starter items (coconut + 1 canned ration + 1 branch)
    this.addItem("coconut", 1);
    this.addItem("canned_food", 1);
    this.addItem("branch", 2);

    this.unlockedRecipes = new Set(RECIPES.filter((r) => r.unlockDefault).map((r) => r.id));
    this.discoveredPois = new Set(["poi_landing"]);
    this.unlockedLore = new Set();
    this.fogGrid.fill(0);
    this.flags = {
      hydratedOnce: false,
      cookedOnce: false,
      minedOreOnce: false,
      smeltedIronOnce: false,
    };
    this.stats = {
      itemsCrafted: 0,
      structuresBuilt: 0,
      creaturesDefeated: 0,
      resourcesHarvested: 0,
    };

    this.dayWeather.restoreState({ day: 1, timeHours: 8.4, weather: "clear", weatherTimer: 160 });
    this.resourceNodes.restoreDepletedState([]);
    this.building.restoreAll([]);
    this.building.setBuildPreview(null);

    this.engine.setPlayerPose({
      x: SURVIVAL_SPAWN.x,
      z: SURVIVAL_SPAWN.z,
      yaw: SURVIVAL_SPAWN.yaw,
      pitch: -0.02,
    });
    this.revealFogAround(SURVIVAL_SPAWN.x, SURVIVAL_SPAWN.z, 24);
    this.syncEquippedViewmodel();
    this.saveNow();
  }

  startNewGame() {
    deleteSavedGame();
    this.resetForNewGame();
    this.enterPlayingMode();
    this.ui?.showToast("You wash ashore on an uncharted island. Find water, gather wood, and survive.");
  }

  continueSavedGame() {
    const save = loadSavedGame();
    if (!save) {
      this.startNewGame();
      return;
    }

    const p = save.player || {};
    this.health = Math.max(10, Math.min(100, Number(p.health) || 100));
    this.hunger = Math.max(0, Math.min(100, Number(p.hunger) || 80));
    this.thirst = Math.max(0, Math.min(100, Number(p.thirst) || 80));
    this.stamina = Math.max(0, Math.min(100, Number(p.stamina) || 100));
    this.rest = Math.max(0, Math.min(100, Number(p.rest) || 85));
    this.respawnPoint = save.respawnPoint || { x: SURVIVAL_SPAWN.x, z: SURVIVAL_SPAWN.z };

    this.inventory = Array.isArray(save.inventory) ? save.inventory.map((it) => ({ ...it })) : [];
    this.hotbar = Array.isArray(save.hotbar) && save.hotbar.length === 8
      ? [...save.hotbar]
      : new Array(8).fill(null);
    this.selectedHotbarIdx = Math.max(0, Math.min(7, Number(save.selectedHotbarIdx) || 0));
    this.equipped = save.equipped && typeof save.equipped === "object"
      ? { armor: save.equipped.armor || null, pack: save.equipped.pack || null }
      : { armor: null, pack: null };

    this.unlockedRecipes = new Set(
      Array.isArray(save.unlockedRecipes)
        ? save.unlockedRecipes
        : RECIPES.filter((r) => r.unlockDefault).map((r) => r.id),
    );
    for (const r of RECIPES) {
      if (r.unlockDefault) this.unlockedRecipes.add(r.id);
    }
    this.discoveredPois = new Set(Array.isArray(save.discoveredPois) ? save.discoveredPois : ["poi_landing"]);
    this.unlockedLore = new Set(Array.isArray(save.unlockedLore) ? save.unlockedLore : []);
    this.flags = { ...this.flags, ...(save.flags || {}) };
    this.stats = { ...this.stats, ...(save.stats || {}) };

    this.fogGrid.fill(0);
    if (Array.isArray(save.fogCells)) {
      for (const idx of save.fogCells) {
        if (idx >= 0 && idx < this.fogGrid.length) this.fogGrid[idx] = 1;
      }
    }

    this.dayWeather.restoreState(save.world || {});
    this.resourceNodes.restoreDepletedState(save.depletedNodes || []);
    this.building.restoreAll(save.structures || []);
    this.building.setBuildPreview(null);

    this.engine.setPlayerPose({
      x: Number(p.x) || SURVIVAL_SPAWN.x,
      z: Number(p.z) || SURVIVAL_SPAWN.z,
      yaw: Number(p.yaw) || SURVIVAL_SPAWN.yaw,
      pitch: Number(p.pitch) || -0.02,
    });
    this.syncEquippedViewmodel();
    this.enterPlayingMode();
    this.ui?.showToast(`Resumed Day ${this.dayWeather.day} at ${this.dayWeather.getClockString()}`);
  }

  enterPlayingMode() {
    this.mode = "playing";
    this.activeModal = null;
    this.audio.unlock();
    this.engine.setDragMode("walk");
    this.engine.setFirstPersonInputEnabled?.(true);
    this.ui?.syncScreens(this);
  }

  pauseGame(modalName = "pause") {
    if (this.mode !== "playing") return;
    this.mode = "paused";
    this.activeModal = modalName;
    this.building.setBuildPreview(null);
    this.engine.setFirstPersonInputEnabled?.(false);
    this.engine.releaseWalkPointerLock?.();
    this.ui?.syncScreens(this);
  }

  resumeGame() {
    if (this.mode === "dead") return;
    this.mode = "playing";
    this.activeModal = null;
    this.activeStation = null;
    this.engine.setFirstPersonInputEnabled?.(true);
    this.ui?.syncScreens(this);
  }

  openModal(modalName, station = null) {
    if (this.mode === "dead") return;
    if (this.activeModal === modalName && this.mode === "paused") {
      this.resumeGame();
      return;
    }
    this.activeStation = station;
    this.pauseGame(modalName);
  }

  returnToMainMenu() {
    this.saveNow();
    this.mode = "menu";
    this.activeModal = null;
    this.building.setBuildPreview(null);
    this.engine.setFirstPersonInputEnabled?.(false);
    this.engine.releaseWalkPointerLock?.();
    this.engine.setDragMode("orbit");
    this.ui?.syncScreens(this);
  }

  saveNow() {
    if (this.mode === "menu") return false;
    const pose = this.engine.getPlayerPose?.() || { x: SURVIVAL_SPAWN.x, z: SURVIVAL_SPAWN.z, yaw: 0, pitch: 0 };
    const fogCells = [];
    for (let i = 0; i < this.fogGrid.length; i++) {
      if (this.fogGrid[i]) fogCells.push(i);
    }
    return writeSavedGame({
      player: {
        x: Number(pose.x.toFixed(2)),
        z: Number(pose.z.toFixed(2)),
        yaw: Number(pose.yaw.toFixed(3)),
        pitch: Number(pose.pitch.toFixed(3)),
        health: Number(this.health.toFixed(1)),
        hunger: Number(this.hunger.toFixed(1)),
        thirst: Number(this.thirst.toFixed(1)),
        stamina: Number(this.stamina.toFixed(1)),
        rest: Number(this.rest.toFixed(1)),
        lastBiomeName: this.lastBiomeName,
      },
      respawnPoint: this.respawnPoint,
      inventory: this.inventory,
      hotbar: this.hotbar,
      selectedHotbarIdx: this.selectedHotbarIdx,
      equipped: this.equipped,
      unlockedRecipes: Array.from(this.unlockedRecipes),
      discoveredPois: Array.from(this.discoveredPois),
      unlockedLore: Array.from(this.unlockedLore),
      fogCells,
      flags: this.flags,
      stats: this.stats,
      world: this.dayWeather.getStateSnapshot(),
      depletedNodes: this.resourceNodes.getDepletedSnapshot(),
      structures: this.building.exportAll(),
    });
  }

  // ---------------- Inventory Helpers ----------------

  countItem(id) {
    let total = 0;
    for (const slot of this.inventory) {
      if (slot.id === id) total += slot.qty;
    }
    return total;
  }

  hasItem(id, qty = 1) {
    return this.countItem(id) >= qty;
  }

  hasStructure(kind) {
    return this.building.structures.some((s) => s.kind === kind);
  }

  canAfford(costMap) {
    for (const [id, need] of Object.entries(costMap || {})) {
      if (this.countItem(id) < need) return false;
    }
    return true;
  }

  consumeCost(costMap) {
    if (!this.canAfford(costMap)) return false;
    for (const [id, need] of Object.entries(costMap || {})) {
      this.removeItem(id, need);
    }
    return true;
  }

  addItem(id, qty = 1, extraProps = null) {
    const def = ITEMS[id];
    if (!def || qty <= 0) return false;
    let remaining = qty;

    if (def.stackSize > 1) {
      for (const slot of this.inventory) {
        if (slot.id === id && slot.qty < def.stackSize) {
          const take = Math.min(remaining, def.stackSize - slot.qty);
          slot.qty += take;
          remaining -= take;
          if (remaining <= 0) break;
        }
      }
    }

    const maxSlots = this.getMaxSlots();
    while (remaining > 0 && this.inventory.length < maxSlots) {
      const take = Math.min(remaining, def.stackSize || 1);
      const entry = { id, qty: take };
      if (def.durability) {
        entry.durability = extraProps?.durability ?? def.durability;
        entry.maxDurability = def.durability;
      }
      if (def.maxCharges) {
        entry.charges = extraProps?.charges ?? 0;
        entry.clean = extraProps?.clean ?? true;
      }
      this.inventory.push(entry);
      remaining -= take;
    }

    // Auto-pin newly acquired tools, weapons, or food onto empty hotbar slot
    if (
      (def.category === "tool" || def.category === "weapon" || def.category === "food" || def.category === "water") &&
      !this.hotbar.includes(id)
    ) {
      const emptyIdx = this.hotbar.indexOf(null);
      if (emptyIdx >= 0) this.hotbar[emptyIdx] = id;
    }

    this.syncEquippedViewmodel();
    return remaining < qty;
  }

  removeItem(id, qty = 1) {
    let rem = qty;
    for (let i = this.inventory.length - 1; i >= 0 && rem > 0; i--) {
      const slot = this.inventory[i];
      if (slot.id !== id) continue;
      const take = Math.min(rem, slot.qty);
      slot.qty -= take;
      rem -= take;
      if (slot.qty <= 0) {
        this.inventory.splice(i, 1);
      }
    }
    this.syncEquippedViewmodel();
    return rem === 0;
  }

  removeInventoryIndex(idx, qty = 1) {
    const slot = this.inventory[idx];
    if (!slot) return;
    slot.qty -= qty;
    if (slot.qty <= 0) {
      this.inventory.splice(idx, 1);
    }
    this.syncEquippedViewmodel();
  }

  getSelectedHotbarSlotObj() {
    const itemId = this.hotbar[this.selectedHotbarIdx];
    if (!itemId) return null;
    return this.inventory.find((s) => s.id === itemId) || null;
  }

  selectHotbarSlot(idx) {
    this.selectedHotbarIdx = Math.max(0, Math.min(7, idx));
    this.building.setBuildPreview(null);
    this.syncEquippedViewmodel();
    this.audio.playUiClick();
    this.ui?.renderHotbar(this);
  }

  pinItemToHotbar(itemId, slotIdx = null) {
    const idx = slotIdx !== null ? slotIdx : this.selectedHotbarIdx;
    const prevIdx = this.hotbar.indexOf(itemId);
    if (prevIdx >= 0) this.hotbar[prevIdx] = null;
    this.hotbar[idx] = itemId;
    this.selectedHotbarIdx = idx;
    this.syncEquippedViewmodel();
    this.ui?.renderHotbar(this);
  }

  syncEquippedViewmodel() {
    const slot = this.getSelectedHotbarSlotObj();
    this.engine.setHeldToolVisual?.(slot ? slot.id : null);
  }

  useItem(invIdx) {
    const slot = this.inventory[invIdx];
    if (!slot) return false;
    const def = ITEMS[slot.id];
    if (!def) return false;

    if (def.category === "tool" || def.category === "weapon") {
      this.pinItemToHotbar(slot.id, this.selectedHotbarIdx);
      this.ui?.showToast(`Equipped ${def.name} on Hotbar #${this.selectedHotbarIdx + 1}`);
      return true;
    }

    if (def.category === "gear") {
      const equipSlot = def.slot; // "armor" or "pack"
      const prev = this.equipped[equipSlot];
      this.equipped[equipSlot] = { id: slot.id };
      this.removeInventoryIndex(invIdx, 1);
      if (prev) this.addItem(prev.id, 1);
      this.audio.playGather();
      this.ui?.showToast(`Equipped ${def.name}`);
      return true;
    }

    if (slot.id === "water_container") {
      if ((slot.charges || 0) <= 0) {
        this.ui?.showToast("Waterskin is empty. Refill it at the Emerald Pool or a Rain Catcher!");
        return false;
      }
      slot.charges -= 1;
      const gain = slot.clean !== false ? 36 : 20;
      this.thirst = Math.min(100, this.thirst + gain);
      if (slot.clean === false) {
        this.health = Math.max(1, this.health - 4);
      } else {
        this.health = Math.min(100, this.health + 3);
      }
      this.flags.hydratedOnce = true;
      this.audio.playEatOrDrink(true);
      this.ui?.showToast(`Drank from Waterskin (${slot.charges}/${def.maxCharges} left)`);
      return true;
    }

    if (def.category === "food" || def.category === "water") {
      if (def.hunger) this.hunger = Math.min(100, this.hunger + def.hunger);
      if (def.thirst) {
        this.thirst = Math.min(100, this.thirst + def.thirst);
        this.flags.hydratedOnce = true;
      }
      if (def.health) this.health = Math.max(1, Math.min(100, this.health + def.health));
      if (def.tempDelta) this.temperature += def.tempDelta;
      this.removeInventoryIndex(invIdx, 1);
      this.audio.playEatOrDrink(def.category === "water");
      this.ui?.showToast(`Used ${def.name}`);
      return true;
    }

    return false;
  }

  // ---------------- Crafting & Building ----------------

  craftRecipe(recipeId) {
    const rec = RECIPES.find((r) => r.id === recipeId);
    if (!rec || !this.unlockedRecipes.has(rec.id)) return { ok: false, msg: "Recipe locked." };
    const pose = this.engine.getPlayerPose?.() || { x: 0, z: 0 };
    const nearby = this.building.getNearbyStations(pose.x, pose.z, 5.2);
    if (rec.station && !nearby.has(rec.station)) {
      return { ok: false, msg: `Requires nearby ${BUILDABLES[rec.station]?.name || rec.station}.` };
    }
    if (!this.canAfford(rec.ingredients)) {
      return { ok: false, msg: "Not enough materials." };
    }
    if (this.inventory.length >= this.getMaxSlots()) {
      const outDef = ITEMS[rec.outputId];
      if (!outDef || outDef.stackSize <= 1 || !this.hasItem(rec.outputId)) {
        return { ok: false, msg: "Inventory is full!" };
      }
    }

    this.consumeCost(rec.ingredients);
    this.addItem(rec.outputId, rec.outputQty);
    this.stats.itemsCrafted += 1;
    this.audio.playCraft();
    this.saveNow();
    return { ok: true, msg: `Crafted ${rec.outputQty}x ${ITEMS[rec.outputId]?.name || rec.outputId}` };
  }

  startBuildingPiece(kind) {
    const def = BUILDABLES[kind];
    if (!def) return;
    if (def.requiresWorkbench && !this.hasStructure("workbench")) {
      this.ui?.showToast("Build a Crafter's Workbench first to unlock advanced stations.");
      return;
    }
    this.building.setBuildPreview(kind);
    this.resumeGame();
    this.ui?.showToast(`Placing ${def.name} — Click/Tap Place to build, [R] to rotate.`);
  }

  tryConfirmBuild() {
    if (!this.building.activeBuildKind) return false;
    const def = BUILDABLES[this.building.activeBuildKind];
    const pose = this.engine.getPlayerPose?.();
    if (!pose) return false;
    const check = this.building.updateGhostPreview(pose.x, pose.z, pose.yaw, (c) => this.canAfford(c));
    if (!check.valid) {
      if (!check.affordable) this.ui?.showToast("Missing required resources to build!");
      else if (!check.inland) this.ui?.showToast("Cannot build in deep water.");
      else this.ui?.showToast("Spot obstructed — move slightly or rotate.");
      return false;
    }
    this.consumeCost(def.cost);
    const st = this.building.placeStructure(def.id, check.x, check.y, check.z, this.building.ghostRotY);
    if (def.id === "bed" || def.id === "basic_shelter") {
      this.respawnPoint = { x: check.x, z: check.z + 1.5 };
    }
    this.stats.structuresBuilt += 1;
    this.audio.playBuild();
    this.ui?.showToast(`Built ${def.name}!`);
    if (!this.canAfford(def.cost)) {
      this.building.setBuildPreview(null);
    }
    this.saveNow();
    return Boolean(st);
  }

  // ---------------- Combat, Gathering & Interaction ----------------

  performPrimaryAction() {
    if (this.mode !== "playing") return;
    this.audio.unlock();

    if (this.building.activeBuildKind) {
      this.tryConfirmBuild();
      return;
    }
    if (this.building.demolishMode) {
      const pose = this.engine.getPlayerPose?.();
      if (!pose) return;
      const fwdX = -Math.sin(pose.yaw);
      const fwdZ = -Math.cos(pose.yaw);
      const st = this.building.findInteractableStructure(pose.x, pose.z, fwdX, fwdZ, 4.5);
      if (st) {
        for (const [id, qty] of Object.entries(st.def.cost || {})) {
          const ref = Math.max(1, Math.floor(qty * 0.5));
          this.addItem(id, ref);
        }
        this.building.removeStructure(st);
        this.audio.playChop();
        this.ui?.showToast(`Dismantled ${st.def.name} (50% materials refunded).`);
        this.saveNow();
      }
      return;
    }

    if (this.attackCooldown > 0) return;

    const heldSlot = this.getSelectedHotbarSlotObj();
    const heldDef = heldSlot ? ITEMS[heldSlot.id] : null;

    // Consumable quick-use if player holds food/water and clicks? Only swing tools/weapons/hands;
    // clicking with food eats it cleanly!
    if (heldDef && (heldDef.category === "food" || heldDef.category === "water")) {
      const invIdx = this.inventory.indexOf(heldSlot);
      if (invIdx >= 0) {
        this.useItem(invIdx);
        this.attackCooldown = 0.4;
        this.ui?.renderHotbar(this);
      }
      return;
    }

    const cooldown = heldDef?.cooldown || 0.38;
    const range = heldDef?.range || 2.6;
    const dmg = heldDef?.damage || 8;
    const toolTag = heldDef?.toolTag || null;

    // Ranged Bow
    if (toolTag === "bow") {
      if (!this.hasItem("arrow", 1)) {
        this.ui?.showToast("Out of arrows! Craft arrows from branches, flint/bone, and feathers.");
        this.attackCooldown = 0.35;
        return;
      }
      if (this.stamina < 6) {
        this.ui?.showToast("Too exhausted to draw bow.");
        return;
      }
      this.stamina = Math.max(0, this.stamina - 6);
      this.removeItem("arrow", 1);
      this.engine.triggerToolSwingAnimation?.();
      this.audio.playBow();
      const ray = this.engine.getForwardRay?.();
      if (ray) {
        this.wildlife.shootArrow(ray.origin, ray.direction, dmg);
      }
      this._degradeHeldTool(heldSlot);
      this.attackCooldown = cooldown;
      return;
    }

    if (this.stamina < 4) {
      this.ui?.showToast("Low stamina — catch your breath.");
      return;
    }

    this.stamina = Math.max(0, this.stamina - 4);
    this.attackCooldown = cooldown;
    this.engine.triggerToolSwingAnimation?.();
    this.audio.playSwing();

    const pose = this.engine.getPlayerPose?.();
    if (!pose) return;
    const fwdX = -Math.sin(pose.yaw);
    const fwdZ = -Math.cos(pose.yaw);

    // 1. Check wildlife hit first
    const animal = this.wildlife.findTargetInFront(pose.x, pose.y, pose.z, fwdX, fwdZ, range);
    if (animal) {
      const res = this.wildlife.damageAnimal(animal, dmg, fwdX, fwdZ);
      this.audio.playHit(true);
      this._degradeHeldTool(heldSlot);
      if (res.killed) {
        this.stats.creaturesDefeated += 1;
        this._awardLoot(res.loot, `Hunted ${res.name}`);
      } else {
        this.ui?.showToast(`${res.name}: ${res.hp}/${res.maxHp} HP`);
      }
      return;
    }

    // 2. Check resource node hit
    const node = this.resourceNodes.findTargetInFront(pose.x, pose.y, pose.z, fwdX, fwdZ, range);
    if (node) {
      const power = heldDef?.harvestBonus && node.def.preferredTool === toolTag
        ? Math.round(dmg * heldDef.harvestBonus * 0.65)
        : dmg;
      const res = this.resourceNodes.hitNode(node, toolTag, power);
      if (res.hit) {
        if (node.def.preferredTool === "pickaxe") this.audio.playMine();
        else if (node.def.preferredTool === "axe") this.audio.playChop();
        else this.audio.playGather();

        this._degradeHeldTool(heldSlot);
        if (res.depleted) {
          this.stats.resourcesHarvested += 1;
          if (node.kind === "ore_vein") this.flags.minedOreOnce = true;
          this._awardLoot(res.loot, `Harvested ${node.def.name}`);
        }
      }
    }
  }

  _degradeHeldTool(slot) {
    if (!slot || typeof slot.durability !== "number") return;
    slot.durability -= 1;
    if (slot.durability <= 0) {
      const idx = this.inventory.indexOf(slot);
      if (idx >= 0) {
        const name = ITEMS[slot.id]?.name || "Tool";
        this.inventory.splice(idx, 1);
        this.syncEquippedViewmodel();
        this.ui?.showToast(`${name} broke!`);
      }
    }
  }

  _awardLoot(loot, prefix) {
    if (!loot || !loot.length) return;
    const parts = [];
    for (const item of loot) {
      this.addItem(item.id, item.qty);
      parts.push(`+${item.qty} ${ITEMS[item.id]?.name || item.id}`);
    }
    this.ui?.showToast(`${prefix}: ${parts.join(", ")}`);
  }

  performInteractAction() {
    if (this.mode !== "playing") return;
    this.audio.unlock();

    if (this.building.activeBuildKind) {
      this.tryConfirmBuild();
      return;
    }

    const ctx = this.lastContextTarget;
    if (!ctx) return;

    if (ctx.kind === "structure") {
      const st = ctx.structure;
      if (st.kind === "campfire" || st.kind === "cooking_station") {
        this.openModal("campfire", st);
      } else if (st.kind === "furnace") {
        this.openModal("furnace", st);
      } else if (st.kind === "water_purifier") {
        this.openModal("purifier", st);
      } else if (st.kind === "workbench") {
        this.openModal("crafting", st);
      } else if (st.kind === "storage_box") {
        this.openModal("storage", st);
      } else if (st.kind === "bed" || st.kind === "basic_shelter") {
        this.openModal("sleep", st);
      } else if (st.kind === "rain_collector") {
        const charges = Math.floor(st.waterCharges);
        if (charges <= 0) {
          this.ui?.showToast("Rain Catcher is still collecting dew/rainwater.");
          return;
        }
        const flask = this.inventory.find((s) => s.id === "water_container");
        if (flask && (flask.charges || 0) < ITEMS.water_container.maxCharges) {
          const take = Math.min(charges, ITEMS.water_container.maxCharges - (flask.charges || 0));
          st.waterCharges -= take;
          flask.charges = (flask.charges || 0) + take;
          flask.clean = true;
          this.audio.playEatOrDrink(true);
          this.ui?.showToast(`Refilled Waterskin (${flask.charges}/${ITEMS.water_container.maxCharges})`);
        } else {
          st.waterCharges -= 1;
          this.thirst = Math.min(100, this.thirst + 36);
          this.flags.hydratedOnce = true;
          this.audio.playEatOrDrink(true);
          this.ui?.showToast("Drank clean rainwater from Rain Catcher.");
        }
      } else if (st.kind === "garden_plot") {
        if (st.growthProgress < 1) {
          this.ui?.showToast(`Crops growing (${Math.round(st.growthProgress * 100)}%)`);
          return;
        }
        st.growthProgress = 0;
        this._awardLoot(
          [
            { id: "berries", qty: 3 },
            { id: "fiber", qty: 2 },
            { id: "leaf", qty: 1 },
          ],
          "Harvested Garden",
        );
        this.audio.playGather();
      } else if (st.kind === "snare_trap") {
        if (!st.trapReady) {
          this.ui?.showToast("Snare Trap empty—check back later.");
          return;
        }
        st.trapReady = false;
        this._awardLoot(
          [
            { id: "raw_meat", qty: 1 },
            { id: "hide", qty: 1 },
          ],
          "Snare Catch",
        );
        this.audio.playGather();
      }
      return;
    }

    if (ctx.kind === "pickup_node") {
      const loot = this.resourceNodes.instantHarvest(ctx.node);
      if (loot) {
        this.stats.resourcesHarvested += 1;
        this.audio.playGather();
        this._awardLoot(loot, `Collected ${ctx.node.def.name}`);
      }
      return;
    }

    if (ctx.kind === "palm_shake") {
      const node = ctx.node;
      if (node.shakenOnce) {
        this.ui?.showToast("No ripe coconuts left on this palm. Chop for wood & fronds.");
        return;
      }
      node.shakenOnce = true;
      node.shakeTimer = 0.25;
      this.audio.playGather();
      this._awardLoot([{ id: "coconut", qty: 2 }], "Shook Coconut Palm");
      return;
    }

    if (ctx.kind === "poi_lore") {
      const poi = ctx.poi;
      this.inspectPoi(poi);
      return;
    }

    if (ctx.kind === "fishing") {
      if (this.fishingState) return;
      this.fishingState = { timer: 0, duration: 2.2 };
      this.engine.triggerToolSwingAnimation?.();
      this.audio.playEatOrDrink(true);
      this.ui?.showToast("Casting fishing line...");
      return;
    }

    if (ctx.kind === "freshwater") {
      const isPure = ctx.isPure;
      const flask = this.inventory.find((s) => s.id === "water_container");
      if (flask && (flask.charges || 0) < ITEMS.water_container.maxCharges) {
        flask.charges = ITEMS.water_container.maxCharges;
        flask.clean = isPure;
        this.audio.playEatOrDrink(true);
        this.ui?.showToast(
          isPure
            ? "Filled Waterskin with crystal waterfall water (4/4)."
            : "Filled Waterskin with untreated spring water (boil before drinking!).",
        );
        return;
      }
      this.thirst = Math.min(100, this.thirst + (isPure ? 34 : 24));
      if (!isPure) this.health = Math.max(1, this.health - 3);
      else this.health = Math.min(100, this.health + 2);
      this.flags.hydratedOnce = true;
      this.audio.playEatOrDrink(true);
      this.ui?.showToast(isPure ? "Drank cool Emerald Waterfall water." : "Drank untreated spring water.");
    }
  }

  inspectPoi(poi) {
    if (!poi) return;
    if (poi.loreId && LORE_ENTRIES[poi.loreId]) {
      const firstTime = !this.unlockedLore.has(poi.loreId);
      this.unlockedLore.add(poi.loreId);
      if (poi.unlockRecipe) {
        this.unlockedRecipes.add(poi.unlockRecipe);
      }
      if (firstTime) {
        this.audio.playCraft();
        this.saveNow();
      }
      this.openModal("journal");
    }
  }

  sleepForHours(hours) {
    this.dayWeather.advanceHours(hours);
    this.rest = 100;
    this.stamina = 100;
    this.hunger = Math.max(0, this.hunger - hours * 2.2);
    this.thirst = Math.max(0, this.thirst - hours * 2.8);
    if (this.hunger > 25 && this.thirst > 25) {
      this.health = Math.min(100, this.health + hours * 4.5);
    }
    this.audio.playCraft();
    this.resumeGame();
    this.saveNow();
    this.ui?.showToast(
      `Slept ${hours}h — Day ${this.dayWeather.day}, ${this.dayWeather.getClockString()} (${this.dayWeather.getPhaseLabel()})`,
    );
  }

  cookOrBoilAtFire(station, actionType) {
    if (!station) return { ok: false, msg: "No fire selected." };
    if (!station.lit) return { ok: false, msg: "Light or refuel the fire first!" };

    if (actionType === "cook_meat") {
      if (!this.hasItem("raw_meat", 1)) return { ok: false, msg: "Need Raw Meat." };
      this.removeItem("raw_meat", 1);
      this.addItem("cooked_meat", 1);
      this.flags.cookedOnce = true;
      this.audio.playCraft();
      return { ok: true, msg: "Roasted Seared Meat (+40 Hunger)!" };
    }
    if (actionType === "cook_fish") {
      if (!this.hasItem("raw_fish", 1)) return { ok: false, msg: "Need Raw Fish." };
      this.removeItem("raw_fish", 1);
      this.addItem("cooked_fish", 1);
      this.flags.cookedOnce = true;
      this.audio.playCraft();
      return { ok: true, msg: "Grilled Island Fish (+32 Hunger)!" };
    }
    if (actionType === "boil_water") {
      const flask = this.inventory.find((s) => s.id === "water_container" && s.charges > 0 && s.clean === false);
      if (flask) {
        flask.clean = true;
        this.audio.playCraft();
        return { ok: true, msg: "Boiled Waterskin water safely purified!" };
      }
      if (!this.hasItem("dirty_water", 1)) return { ok: false, msg: "Need Untreated Water or unboiled Waterskin." };
      this.removeItem("dirty_water", 1);
      this.addItem("clean_water", 1);
      this.audio.playCraft();
      return { ok: true, msg: "Boiled Purified Water!" };
    }
    if (actionType === "make_charcoal") {
      if (!this.hasItem("wood", 2)) return { ok: false, msg: "Need 2 Hardwood Logs." };
      this.removeItem("wood", 2);
      this.addItem("charcoal", 2);
      this.audio.playCraft();
      return { ok: true, msg: "Produced 2 Charcoal." };
    }
    if (actionType === "smelt_ore") {
      if (!this.hasItem("ore", 2) || !this.hasItem("charcoal", 1)) {
        return { ok: false, msg: "Need 2 Iron Ore + 1 Charcoal." };
      }
      this.removeItem("ore", 2);
      this.removeItem("charcoal", 1);
      this.addItem("iron_ingot", 1);
      this.flags.smeltedIronOnce = true;
      this.audio.playCraft();
      return { ok: true, msg: "Smelted 1 Iron Ingot!" };
    }
    if (actionType === "smelt_scrap") {
      if (!this.hasItem("scrap_metal", 2) || !this.hasItem("wood", 1)) {
        return { ok: false, msg: "Need 2 Salvaged Scrap + 1 Hardwood Log." };
      }
      this.removeItem("scrap_metal", 2);
      this.removeItem("wood", 1);
      this.addItem("iron_ingot", 1);
      this.flags.smeltedIronOnce = true;
      this.audio.playCraft();
      return { ok: true, msg: "Forged 1 Iron Ingot from scrap!" };
    }
    return { ok: false, msg: "Unknown action." };
  }

  refuelStation(station, itemId = "branch") {
    if (!station) return false;
    if (!this.hasItem(itemId, 1)) return false;
    this.removeItem(itemId, 1);
    station.lit = true;
    station.fuelSec = Math.min(480, station.fuelSec + (itemId === "wood" ? 180 : 90));
    this.audio.playGather();
    return true;
  }

  // ---------------- Map Fog-of-War & Objectives ----------------

  revealFogAround(wx, wz, radiusMeters) {
    const cellSize = FOG_WORLD_SPAN / FOG_GRID_N;
    const half = FOG_WORLD_SPAN * 0.5;
    const minC = Math.max(0, Math.floor((wx - radiusMeters + half) / cellSize));
    const maxC = Math.min(FOG_GRID_N - 1, Math.floor((wx + radiusMeters + half) / cellSize));
    const minR = Math.max(0, Math.floor((wz - radiusMeters + half) / cellSize));
    const maxR = Math.min(FOG_GRID_N - 1, Math.floor((wz + radiusMeters + half) / cellSize));

    for (let r = minR; r <= maxR; r++) {
      const cz = -half + (r + 0.5) * cellSize;
      for (let c = minC; c <= maxC; c++) {
        const cx = -half + (c + 0.5) * cellSize;
        if (Math.hypot(cx - wx, cz - wz) <= radiusMeters) {
          this.fogGrid[r * FOG_GRID_N + c] = 1;
        }
      }
    }
  }

  getActiveChapter() {
    for (const ch of OBJECTIVE_CHAPTERS) {
      const doneCount = ch.steps.filter((st) => st.check(this)).length;
      if (doneCount < ch.steps.length) return { chapter: ch, doneCount, total: ch.steps.length };
    }
    const last = OBJECTIVE_CHAPTERS[OBJECTIVE_CHAPTERS.length - 1];
    return { chapter: last, doneCount: last.steps.length, total: last.steps.length, allComplete: true };
  }

  respawnAfterDeath() {
    this.health = 72;
    this.hunger = 65;
    this.thirst = 65;
    this.stamina = 100;
    this.rest = 75;
    this.mode = "playing";
    this.activeModal = null;
    this.engine.setPlayerPose({
      x: this.respawnPoint.x,
      z: this.respawnPoint.z,
      yaw: SURVIVAL_SPAWN.yaw,
      pitch: -0.02,
    });
    this.engine.setFirstPersonInputEnabled?.(true);
    this.ui?.syncScreens(this);
    this.ui?.showToast("You wake up back at camp, battered but alive.");
    this.saveNow();
  }

  toggleCrouch() {
    this.isCrouching = !this.isCrouching;
    this.ui?.syncTouchCrouch?.(this.isCrouching);
    this.ui?.showToast(this.isCrouching ? "Sneaking (Stealth)" : "Standing");
  }

  // ---------------- Frame Update ----------------

  step(dt, t) {
    if (this.mode !== "playing") {
      // Gently advance ambient day/weather visuals on Main Menu without hurting stats
      const pose = this.engine.getPlayerPose?.() || { x: 0, z: 0 };
      this.dayWeather.step(dt * 0.25, pose.x, pose.z, false, null);
      return;
    }

    if (this.attackCooldown > 0) this.attackCooldown = Math.max(0, this.attackCooldown - dt);
    if (this.hurtBannerTimer > 0) this.hurtBannerTimer = Math.max(0, this.hurtBannerTimer - dt);

    const pose = this.engine.getPlayerPose?.() || { x: 0, z: 0, feetY: 0, yaw: 0, horizSpeed: 0, sprinting: false, jumping: false };
    const { x: px, z: pz, feetY, yaw, horizSpeed, sprinting } = pose;
    const margin = this.engine.getInlandMarginAt?.(px, pz) ?? 10;
    const isSwimming = feetY < -0.58;
    this.isSwimming = isSwimming;
    this.engine.setSurvivalMovementState?.({
      isCrouching: this.isCrouching,
      isSwimming,
      staminaExhausted: this.stamina < 6,
    });

    // Step day/night + weather
    this.dayWeather.step(dt, px, pz, false, () => this.audio.playThunder());

    // Step resource nodes, building, wildlife
    this.resourceNodes.step(dt, px, pz);
    this.building.step(dt, t, { playerX: px, playerZ: pz, rainBlend: this.dayWeather.rainBlend });

    if (this.building.activeBuildKind) {
      this.building.updateGhostPreview(px, pz, yaw, (c) => this.canAfford(c));
    }

    const heldSlot = this.getSelectedHotbarSlotObj();
    const heldDef = heldSlot ? ITEMS[heldSlot.id] : null;
    const hasTorch = heldDef?.id === "torch";
    if (hasTorch) {
      this.engine.setTorchLightActive?.(true, px, pose.y, pz, t);
    } else {
      this.engine.setTorchLightActive?.(false);
    }

    const campfires = this.building.structures.filter(
      (s) => s.kind === "campfire" || s.kind === "cooking_station" || s.kind === "furnace",
    );
    this.wildlife.step(dt, t, {
      playerX: px,
      playerY: feetY,
      playerZ: pz,
      isCrouching: this.isCrouching,
      hasTorch,
      isNight: this.dayWeather.isNight(),
      campfires,
      onPlayerDamaged: (rawDmg, attacker) => {
        const armorRed = this.equipped.armor ? ITEMS[this.equipped.armor.id]?.armorReduction || 0 : 0;
        const dmg = Math.max(2, Math.round(rawDmg * (1 - armorRed)));
        this.health = Math.max(0, this.health - dmg);
        this.hurtBannerTimer = 0.45;
        this.audio.playHit(false);
        this.ui?.showToast(`${attacker.def.name} struck you (-${dmg} HP)!`);
        if (this.health <= 0) {
          this.mode = "dead";
          this.building.setBuildPreview(null);
          this.engine.setFirstPersonInputEnabled?.(false);
          this.engine.releaseWalkPointerLock?.();
          this.ui?.syncScreens(this);
        }
      },
      onEnemyHitByArrow: (animal, res) => {
        this.audio.playHit(true);
        if (res.killed) {
          this.stats.creaturesDefeated += 1;
          this._awardLoot(res.loot, `Shot ${res.name}`);
        } else {
          this.ui?.showToast(`Hit ${res.name} (${res.hp}/${res.maxHp} HP)`);
        }
      },
    });

    // Biome & POI discovery + Fog-of-war
    const biome = getBiomeAt(px, pz);
    if (biome.id !== this.lastBiomeId) {
      this.lastBiomeId = biome.id;
      this.lastBiomeName = biome.name;
    }

    const spyglassBonus = this.hasItem("compass_spyglass") ? 22 : 0;
    this.revealFogAround(px, pz, 18 + spyglassBonus);

    for (const poi of POIS) {
      if (!this.discoveredPois.has(poi.id) && Math.hypot(px - poi.x, pz - poi.z) <= poi.radius) {
        this.discoveredPois.add(poi.id);
        this.audio.playCraft();
        this.ui?.showToast(`Discovered ${poi.name}!`);
        if (poi.unlockRecipe) {
          this.unlockedRecipes.add(poi.unlockRecipe);
        }
        this.saveNow();
      }
    }

    // Shelter, temperature & survival stats
    this.isSheltered = this.building.isPositionSheltered(px, pz);
    const nearFire = this.building.isNearLitCampfire(px, pz, 6.2);
    this.isWet = isSwimming || (this.dayWeather.rainBlend > 0.3 && !this.isSheltered);

    const armorInsul = this.equipped.armor ? ITEMS[this.equipped.armor.id]?.insulation || 0 : 0;
    const targetTemp =
      biome.baseTemp +
      this.dayWeather.getAmbientTempOffset() +
      (nearFire ? 13.5 : 0) +
      (hasTorch ? 7.5 : 0) +
      (this.isSheltered ? 3.5 : 0) +
      (this.isWet ? -5.0 : 0) +
      armorInsul;
    this.temperature += (targetTemp - this.temperature) * Math.min(1, dt * 0.45);

    // Stamina drain & recovery
    if (isSwimming || (sprinting && horizSpeed > 5.0)) {
      this.stamina = Math.max(0, this.stamina - (isSwimming ? 7.5 : 10.5) * dt);
    } else {
      const recRate = horizSpeed < 0.4 ? 17.5 : 10.0;
      const penalty = this.hunger < 15 || this.thirst < 15 || this.rest < 15 ? 0.55 : 1.0;
      this.stamina = Math.min(this.maxStamina, this.stamina + recRate * penalty * dt);
    }

    // Hunger, Thirst, Rest decay (balanced so exploring is fun!)
    const exertion = sprinting || isSwimming ? 1.45 : 1.0;
    this.hunger = Math.max(0, this.hunger - 0.14 * exertion * dt);
    this.thirst = Math.max(0, this.thirst - 0.19 * exertion * dt);
    this.rest = Math.max(0, this.rest - 0.08 * dt);

    // Environmental or starvation/dehydration damage & passive well-fed healing
    let hpDelta = 0;
    if (this.hunger <= 0) hpDelta -= 1.4;
    if (this.thirst <= 0) hpDelta -= 1.9;
    if (this.temperature < 10.5) hpDelta -= 0.9;
    if (this.temperature > 37.5) hpDelta -= 0.7;
    if (hpDelta === 0 && this.hunger > 60 && this.thirst > 60 && this.health < 100) {
      hpDelta = 0.45;
    }
    if (hpDelta !== 0) {
      this.health = Math.max(0, Math.min(100, this.health + hpDelta * dt));
      if (this.health <= 0) {
        this.mode = "dead";
        this.building.setBuildPreview(null);
        this.engine.setFirstPersonInputEnabled?.(false);
        this.engine.releaseWalkPointerLock?.();
        this.ui?.syncScreens(this);
        return;
      }
    }

    // Step fishing timer
    if (this.fishingState) {
      this.fishingState.timer += dt;
      if (horizSpeed > 2.0) {
        this.fishingState = null;
        this.ui?.showToast("Fishing canceled — stand still near water.");
      } else if (this.fishingState.timer >= this.fishingState.duration) {
        this.fishingState = null;
        this.audio.playCraft();
        this._awardLoot([{ id: "raw_fish", qty: 1 }], "Caught Fish");
      }
    }

    // Footstep & ambient audio
    if (horizSpeed > 0.7 && (pose.jumpY || 0) <= 0.03) {
      const surf = isSwimming ? "water" : margin < 4 ? "sand" : biome.id === "rocky_cliffs" ? "rock" : "grass";
      this.audio.playFootstep(surf, sprinting);
    }
    this.audio.updateAmbience({
      dt,
      t,
      coastDist: Math.max(0, margin),
      rainLevel: this.dayWeather.rainBlend,
      isNight: this.dayWeather.isNight(),
      nearCampfire: nearFire,
    });

    // Context interact / target raycast prompt
    this._updateContextPrompt(pose, isSwimming, margin, heldDef);

    // Autosave every 30s
    this.autosaveTimer += dt;
    if (this.autosaveTimer >= 30) {
      this.autosaveTimer = 0;
      this.saveNow();
    }

    // Update HUD
    this.ui?.updateHud(this, dt);
  }

  _updateContextPrompt(pose, isSwimming, margin, heldDef) {
    const fwdX = -Math.sin(pose.yaw);
    const fwdZ = -Math.cos(pose.yaw);
    let prompt = null;
    let ctx = null;

    if (this.building.activeBuildKind) {
      const def = BUILDABLES[this.building.activeBuildKind];
      prompt = {
        key: "LMB",
        label: `Place ${def.name} (R to rotate)`,
        targetName: null,
      };
      this.lastContextTarget = null;
      this.ui?.setContextPrompt(prompt);
      return;
    }

    // 1. Structure in front
    const st = this.building.findInteractableStructure(pose.x, pose.z, fwdX, fwdZ, 3.8);
    if (st) {
      let label = `Use ${st.def.name}`;
      if (st.kind === "campfire" || st.kind === "cooking_station") label = `Cook / Fuel ${st.def.name}`;
      else if (st.kind === "bed" || st.kind === "basic_shelter") label = `Sleep / Rest in ${st.def.name}`;
      else if (st.kind === "rain_collector") label = `Collect Water (${Math.floor(st.waterCharges)}/6)`;
      else if (st.kind === "garden_plot") label = st.growthProgress >= 1 ? "Harvest Garden Crops" : `Garden Growing (${Math.round(st.growthProgress * 100)}%)`;
      else if (st.kind === "snare_trap") label = st.trapReady ? "Collect Snare Catch" : "Check Snare Trap";
      ctx = { kind: "structure", structure: st };
      prompt = { key: "E", label, targetName: st.def.name };
    }

    // 2. Wildlife target info (shows HP bar if looking at creature)
    const animal = this.wildlife.findTargetInFront(pose.x, pose.y, pose.z, fwdX, fwdZ, 4.4);
    let targetInfo = null;
    if (animal) {
      targetInfo = {
        name: animal.def.name,
        hp: animal.hp,
        maxHp: animal.maxHp,
        sub: animal.def.hostile ? "Hostile Wildlife" : "Passive Wildlife",
      };
    }

    // 3. Resource node in front
    if (!ctx) {
      const node = this.resourceNodes.findTargetInFront(pose.x, pose.y, pose.z, fwdX, fwdZ, 3.6);
      if (node) {
        targetInfo = targetInfo || {
          name: node.def.name,
          hp: node.hp,
          maxHp: node.maxHp,
          sub: node.def.preferredTool ? `Best tool: ${node.def.preferredTool}` : "Gatherable",
        };
        if (node.def.instantPick) {
          ctx = { kind: "pickup_node", node };
          prompt = { key: "E", label: `Gather ${node.def.name}` };
        } else if (node.kind === "palm_tree" && !node.shakenOnce) {
          ctx = { kind: "palm_shake", node };
          prompt = { key: "E", label: "Shake for Coconuts" };
        }
      }
    }

    // 4. Lore / POI nearby
    if (!ctx) {
      for (const poi of POIS) {
        if (poi.loreId && Math.hypot(pose.x - poi.x, pose.z - poi.z) < 7.5) {
          ctx = { kind: "poi_lore", poi };
          prompt = {
            key: "E",
            label: this.unlockedLore.has(poi.loreId) ? `Read ${poi.name} Lore` : `Inspect ${poi.name} (Lore & Blueprint)`,
          };
          break;
        }
      }
    }

    // 5. Freshwater pool / Spring / Fishing
    if (!ctx) {
      const distEmerald = Math.hypot(pose.x - 58, pose.z - 15);
      const distSpring = Math.hypot(pose.x - -74, pose.z - -32);
      const nearFresh = distEmerald < 13.5 || distSpring < 9.0;
      const nearAnyWater = nearFresh || isSwimming || margin < -1.0;

      if (heldDef?.toolTag === "rod" && nearAnyWater) {
        ctx = { kind: "fishing" };
        prompt = { key: "E", label: this.fishingState ? "Fishing..." : "Cast Fishing Rod" };
      } else if (nearFresh) {
        const isPure = distEmerald < 13.5;
        ctx = { kind: "freshwater", isPure };
        const hasFlask = this.inventory.some((s) => s.id === "water_container" && (s.charges || 0) < 4);
        prompt = {
          key: "E",
          label: hasFlask ? "Fill Waterskin / Drink" : isPure ? "Drink Emerald Freshwater" : "Drink Spring Water",
        };
      }
    }

    this.lastContextTarget = ctx;
    this.ui?.setContextPrompt(prompt, targetInfo);
  }
}
