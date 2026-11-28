import assert from "node:assert/strict";
import * as THREE from "three";

// Minimal localStorage polyfill for headless Node simulation verification
const store = new Map();
globalThis.localStorage = {
  getItem: (k) => (store.has(k) ? store.get(k) : null),
  setItem: (k, v) => store.set(String(k), String(v)),
  removeItem: (k) => store.delete(String(k)),
  clear: () => store.clear(),
};

import { ITEMS, RECIPES, BUILDABLES, getItemSvg } from "../client/survival/items_and_recipes.js";
import { generateSurvivalWorldSnapshot, ResourceNodeManager, POIS } from "../client/survival/world_data.js";
import { BuildingSystem } from "../client/survival/building.js";
import { WildlifeManager } from "../client/survival/wildlife.js";
import { DayNightWeatherSystem } from "../client/survival/day_night_weather.js";
import { SurvivalGameController } from "../client/survival/survival_state.js";
import { buildCreationGroup } from "../client/voxel/vox.js";

function makeStubAudio() {
  return {
    unlock() {},
    setVolumes() {},
    playUiClick() {},
    playChop() {},
    playMine() {},
    playGather() {},
    playSwing() {},
    playHit() {},
    playBow() {},
    playCraft() {},
    playBuild() {},
    playEatOrDrink() {},
    playThunder() {},
    playFootstep() {},
    updateAmbience() {},
  };
}

function makeStubEngine(scene) {
  let pose = { x: 12, y: 1.65, z: 72, feetY: 0, yaw: 0, pitch: 0, horizSpeed: 0, sprinting: false, jumping: false, jumpY: 0 };
  return {
    getEnvironmentHandles: () => ({
      scene,
      sun: new THREE.DirectionalLight(),
      hemi: new THREE.HemisphereLight(),
      rim: new THREE.DirectionalLight(),
      skyDome: null,
      oceanMesh: null,
      setSunDirection() {},
      setDaylightFactor() {},
    }),
    getInlandMarginAt: (x, z) => (Math.hypot(x, z) > 155 ? -10 : 40),
    getGroundHeightAt: () => 0,
    setQualitySettings() {},
    setDragMode() {},
    setFirstPersonInputEnabled() {},
    releaseWalkPointerLock() {},
    setHeldToolVisual() {},
    triggerToolSwingAnimation() {},
    setTorchLightActive() {},
    setSurvivalMovementState() {},
    getPlayerPose: () => pose,
    setPlayerPose: (next) => {
      pose = { ...pose, ...next };
    },
    getForwardRay: () => ({ origin: new THREE.Vector3(pose.x, 1.65, pose.z), direction: new THREE.Vector3(0, 0, -1) }),
  };
}

function run() {
  const warnings = [];
  const origWarn = console.warn;
  console.warn = (...args) => {
    const msg = args.map(String).join(" ");
    warnings.push(msg);
    origWarn.apply(console, args);
  };

  try {
    // 1. Catalog & Icons
    assert.ok(Object.keys(ITEMS).length >= 25, "Expected full survival items catalog");
    assert.ok(RECIPES.length >= 18, "Expected rich crafting recipes");
    assert.ok(Object.keys(BUILDABLES).length >= 16, "Expected buildable pieces");
    assert.ok(getItemSvg("stone_axe").includes("<svg"), "SVG icon generator works");

    // 2. Deterministic offline island snapshot & landmark voxel compilation
    const world = generateSurvivalWorldSnapshot();
    assert.ok(world.creations.length >= 6, "World includes landmark creations");
    assert.ok(world.terrainZones.length >= 8, "World includes multi-biome zones");
    assert.ok(POIS.length >= 6, "World includes discoverable POIs");
    for (const c of world.creations) {
      const built = buildCreationGroup(c.blueprint);
      assert.ok(built.children.length > 0, `Landmark ${c.id} compiled mesh`);
    }

    const scene = new THREE.Scene();
    const engine = makeStubEngine(scene);
    const dayWeather = new DayNightWeatherSystem(engine.getEnvironmentHandles());
    const resourceNodes = new ResourceNodeManager(scene, engine.getGroundHeightAt, engine.getInlandMarginAt);
    const wildlife = new WildlifeManager(scene, engine.getGroundHeightAt, engine.getInlandMarginAt);
    const building = new BuildingSystem(scene, engine.getGroundHeightAt, engine.getInlandMarginAt);
    const ctrl = new SurvivalGameController({
      engine,
      audio: makeStubAudio(),
      dayWeather,
      resourceNodes,
      wildlife,
      building,
      ui: null,
    });

    // 3. New game, stealth & gathering
    ctrl.startNewGame();
    assert.ok(resourceNodes.nodes.length >= 120, `Expected 120+ resource nodes, got ${resourceNodes.nodes.length}`);
    assert.ok(wildlife.animals.length >= 15, `Expected 15+ wildlife spawned, got ${wildlife.animals.length}`);

    ctrl.toggleCrouch();
    assert.equal(ctrl.isCrouching, true, "Crouch toggle enables stealth");
    ctrl.toggleCrouch();
    assert.equal(ctrl.isCrouching, false, "Crouch toggle stands back up");

    const tree = resourceNodes.nodes.find((n) => n.kind === "pine_tree" && !n.depleted);
    assert.ok(tree, "Pine tree node exists");
    let depleted = false;
    for (let i = 0; i < 10 && !depleted; i++) {
      const res = resourceNodes.hitNode(tree, "axe", 20);
      if (res.depleted) {
        depleted = true;
        for (const l of res.loot) ctrl.addItem(l.id, l.qty);
      }
    }
    assert.ok(depleted, "Resource node depletes cleanly");
    assert.ok(ctrl.countItem("wood") > 0, "Wood awarded from tree");

    // 4. Crafting & Building
    ctrl.addItem("branch", 6);
    ctrl.addItem("stone", 8);
    ctrl.addItem("fiber", 6);
    const axeCraft = ctrl.craftRecipe("r_stone_axe");
    assert.equal(axeCraft.ok, true, "Craft stone axe succeeds");
    assert.ok(ctrl.hasItem("stone_axe"), "Crafted Stone Axe added to inventory");

    ctrl.startBuildingPiece("campfire");
    building.rotatePreview();
    const builtFire = ctrl.tryConfirmBuild();
    assert.equal(builtFire, true, "Campfire builds cleanly");
    assert.equal(ctrl.building.structures.length, 1, "Structure registered");

    ctrl.addItem("wood", 4);
    ctrl.addItem("branch", 6);
    ctrl.addItem("leaf", 8);
    ctrl.startBuildingPiece("basic_shelter");
    engine.setPlayerPose({ x: 18, z: 72, yaw: 0, pitch: 0 });
    const builtShelter = ctrl.tryConfirmBuild();
    assert.equal(builtShelter, true, "Basic shelter builds cleanly");
    assert.equal(ctrl.building.isPositionSheltered(18, 69), true, "Shelter covers player nearby");

    // Verify all 18 buildable types can be previewed cleanly without unknown color warnings
    for (const bKey of Object.keys(BUILDABLES)) {
      building.setBuildPreview(bKey);
    }
    building.setBuildPreview(null);

    // 5. Cooking & Water Boiling
    ctrl.addItem("raw_meat", 1);
    ctrl.addItem("dirty_water", 1);
    const fire = ctrl.building.structures.find((s) => s.kind === "campfire");
    assert.equal(ctrl.cookOrBoilAtFire(fire, "cook_meat").ok, true, "Cooking meat at lit campfire works");
    assert.equal(ctrl.cookOrBoilAtFire(fire, "boil_water").ok, true, "Boiling water at lit campfire works");
    assert.ok(ctrl.hasItem("cooked_meat") && ctrl.hasItem("clean_water"), "Cooked meat & purified water produced");

    // 6. Combat, Frame Step & Wildlife hit
    ctrl.step(0.05, 1.0);
    const boar = wildlife.animals.find((a) => a.species === "boar");
    assert.ok(boar, "Boar wildlife spawned");
    const dmgRes = wildlife.damageAnimal(boar, 25, 0, -1);
    assert.equal(dmgRes.hit, true, "Wildlife takes melee damage");

    // 7. Day/Night & Sleep progression
    dayWeather.restoreState({ day: 1, timeHours: 22.5, weather: "storm" });
    assert.equal(dayWeather.isNight(), true, "Night phase detected");
    ctrl.sleepForHours(8);
    assert.equal(dayWeather.day, 2, "Sleeping 8h from 22:30 advances to Day 2");
    assert.equal(dayWeather.isNight(), false, "Morning after 8h sleep");

    // 8. Save & Reload persistence round-trip
    ctrl.saveNow();
    const scene2 = new THREE.Scene();
    const engine2 = makeStubEngine(scene2);
    const ctrl2 = new SurvivalGameController({
      engine: engine2,
      audio: makeStubAudio(),
      dayWeather: new DayNightWeatherSystem(engine2.getEnvironmentHandles()),
      resourceNodes: new ResourceNodeManager(scene2, engine2.getGroundHeightAt, engine2.getInlandMarginAt),
      wildlife: new WildlifeManager(scene2, engine2.getGroundHeightAt, engine2.getInlandMarginAt),
      building: new BuildingSystem(scene2, engine2.getGroundHeightAt, engine2.getInlandMarginAt),
      ui: null,
    });
    ctrl2.continueSavedGame();
    assert.equal(ctrl2.dayWeather.day, 2, "Loaded save preserves Day 2");
    assert.equal(ctrl2.building.structures.length, 2, "Loaded save restores all built structures");
    assert.ok(ctrl2.hasItem("stone_axe"), "Loaded save preserves crafted tools");

    const badWarns = warnings.filter((w) => /Unknown color/i.test(w));
    assert.equal(badWarns.length, 0, `Unexpected voxel color warnings: ${badWarns.join("; ")}`);

    console.log(
      `Offline survival simulation verified: ${resourceNodes.nodes.length} nodes, ${wildlife.animals.length} wildlife, ${RECIPES.length} recipes, ${Object.keys(BUILDABLES).length} buildables, zero color warnings, full save/load roundtrip passed.`,
    );
  } finally {
    console.warn = origWarn;
  }
}

run();
