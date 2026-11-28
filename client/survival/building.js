// GeminIsland Survival — Base Building, Placement Preview, Functional Stations & Shelter Detection
import * as THREE from "three";
import { Vox, buildVoxelMesh } from "../voxel/vox.js";
import { BUILDABLES } from "./items_and_recipes.js";

function buildStructureMesh(kind, ghost = false) {
  const v = new Vox(950 + kind.length * 19);
  let scale = 0.22;

  switch (kind) {
    case "campfire": {
      scale = 0.2;
      // Stone ring + crossed logs + ember core
      v.box(-2, 0, -2, 2, 1, 2, "stone");
      v.clear(-1, 0, -1, 1, 1, 1);
      v.box(-2, 1, 0, 2, 2, 0, "woodDark");
      v.box(0, 1, -2, 0, 2, 2, "oak");
      v.box(0, 2, 0, 0, 3, 0, "warmGlow", 1.3);
      break;
    }
    case "cooking_station": {
      scale = 0.22;
      v.box(-3, 0, -2, 3, 1, 2, "stone");
      v.box(-2, 1, -1, -2, 5, -1, "woodDark");
      v.box(2, 1, -1, 2, 5, -1, "woodDark");
      v.box(-2, 5, -1, 2, 5, -1, "iron");
      v.box(-1, 1, 0, 1, 2, 1, "warmGlow", 1.1);
      v.box(-2, 3, -1, 2, 3, 1, "iron");
      break;
    }
    case "basic_shelter": {
      scale = 0.28;
      // Cozy leaf lean-to shelter
      v.box(-5, 0, -4, 5, 0, 4, "oak");
      v.box(-5, 1, -4, -4, 6, 4, "woodDark");
      v.box(4, 1, -4, 5, 6, 4, "woodDark");
      for (let step = 0; step < 5; step++) {
        v.box(-5, 3 + step, -4 + step, 5, 4 + step, -2 + step, step % 2 === 0 ? "leaf" : "leafLight");
      }
      v.box(-4, 1, -3, 3, 1, 2, "cream");
      break;
    }
    case "bed": {
      scale = 0.22;
      v.box(-3, 0, -5, 3, 1, 5, "woodDark");
      v.box(-2, 1, -4, 2, 2, 4, "leafLight");
      v.box(-2, 2, -4, 2, 2, 1, "terracotta");
      v.box(-2, 2, 2, 2, 3, 4, "cream");
      break;
    }
    case "storage_box": {
      scale = 0.22;
      v.box(-2, 0, -2, 2, 3, 2, "oak");
      v.box(-2, 3, -2, 2, 4, 2, "woodDark");
      v.put(0, 2, 2, "gold");
      break;
    }
    case "workbench": {
      scale = 0.23;
      v.box(-4, 0, -2, -3, 3, -1, "woodDark");
      v.box(3, 0, -2, 4, 3, -1, "woodDark");
      v.box(-4, 0, 1, -3, 3, 2, "woodDark");
      v.box(3, 0, 1, 4, 3, 2, "woodDark");
      v.box(-4, 3, -2, 4, 4, 2, "oak");
      v.box(-2, 4, -1, 0, 4, 0, "iron");
      v.put(2, 4, 0, "stone");
      break;
    }
    case "rain_collector": {
      scale = 0.22;
      v.box(-2, 0, -2, -2, 4, -2, "woodDark");
      v.box(2, 0, -2, 2, 4, -2, "woodDark");
      v.box(-2, 0, 2, -2, 4, 2, "woodDark");
      v.box(2, 0, 2, 2, 4, 2, "woodDark");
      v.box(-2, 1, -2, 2, 3, 2, "oak");
      v.box(-3, 4, -3, 3, 5, 3, "leaf");
      v.box(-1, 3, -1, 1, 4, 1, "water");
      break;
    }
    case "water_purifier": {
      scale = 0.22;
      v.box(-2, 0, -2, 2, 2, 2, "stone");
      v.box(-1, 2, -1, 1, 5, 1, "oak");
      v.box(-1, 5, -1, 1, 6, 1, "cream");
      v.put(0, 3, 2, "water");
      break;
    }
    case "furnace": {
      scale = 0.24;
      v.box(-3, 0, -3, 3, 5, 3, "stone");
      v.box(-2, 5, -2, 2, 8, 2, "basalt");
      v.clear(-1, 1, 1, 1, 3, 3);
      v.box(-1, 1, 0, 1, 2, 1, "warmGlow", 1.25);
      break;
    }
    case "garden_plot": {
      scale = 0.24;
      v.box(-4, 0, -4, 4, 1, 4, "woodDark");
      v.box(-3, 0, -3, 3, 1, 3, "path2");
      v.put(-2, 2, -1, "leafLight");
      v.put(1, 2, 1, "leaf");
      v.put(-1, 2, 2, "#d93b58");
      break;
    }
    case "snare_trap": {
      scale = 0.2;
      v.box(-2, 0, -2, -2, 4, -2, "woodDark");
      v.box(-2, 3, -2, 1, 4, 1, "oak");
      v.box(-1, 0, -1, 2, 0, 2, "cream");
      break;
    }
    case "foundation": {
      scale = 0.25;
      v.box(-7, 0, -7, 7, 2, 7, "oak");
      v.box(-7, 0, -7, -6, 2, -6, "woodDark");
      v.box(6, 0, -7, 7, 2, -6, "woodDark");
      v.box(-7, 0, 6, -6, 2, 7, "woodDark");
      v.box(6, 0, 6, 7, 2, 7, "woodDark");
      break;
    }
    case "wood_floor": {
      scale = 0.25;
      v.box(-7, 0, -7, 7, 1, 7, "woodLight");
      break;
    }
    case "wall": {
      scale = 0.25;
      v.box(-7, 0, -1, 7, 10, 1, "oak");
      v.box(-7, 0, -1, -6, 10, 1, "woodDark");
      v.box(6, 0, -1, 7, 10, 1, "woodDark");
      break;
    }
    case "doorway": {
      scale = 0.25;
      v.box(-7, 0, -1, 7, 10, 1, "oak");
      v.clear(-2, 0, -1, 2, 7, 1);
      v.box(-3, 0, -1, -3, 8, 1, "woodDark");
      v.box(3, 0, -1, 3, 8, 1, "woodDark");
      break;
    }
    case "window_wall": {
      scale = 0.25;
      v.box(-7, 0, -1, 7, 10, 1, "oak");
      v.clear(-3, 4, -1, 3, 7, 1);
      v.box(-3, 3, -1, 3, 3, 1, "woodDark");
      break;
    }
    case "pillar": {
      scale = 0.25;
      v.box(-1, 0, -1, 1, 10, 1, "woodDark");
      break;
    }
    case "roof": {
      scale = 0.26;
      v.box(-7, 10, -7, 7, 11, 7, "leaf");
      v.box(-6, 11, -6, 6, 12, 6, "woodDark");
      break;
    }
    default: {
      v.box(-2, 0, -2, 2, 3, 2, "oak");
    }
  }

  return buildVoxelMesh(v, {
    scale,
    ghost,
    castShadow: !ghost && kind !== "garden_plot" && kind !== "snare_trap",
    depthLayer: 2,
  });
}

export class BuildingSystem {
  constructor(scene, getGroundHeight = () => 0, getInlandMargin = () => 10) {
    this.scene = scene;
    this.getGroundHeight = getGroundHeight;
    this.getInlandMargin = getInlandMargin;

    this.group = new THREE.Group();
    this.group.name = "survival-structures";
    scene.add(this.group);

    this.structures = [];
    this.nextSeq = 1;

    // Ghost preview state
    this.activeBuildKind = null;
    this.demolishMode = false;
    this.ghostRotY = 0;
    this.ghostGroup = new THREE.Group();
    this.ghostGroup.visible = false;
    scene.add(this.ghostGroup);
    this.ghostMesh = null;
    this.ghostValid = false;
    this.ghostPos = new THREE.Vector3();

    // Shared flame & light pool (max 3 active lights near player for Android perf)
    this.fireLights = [];
    for (let i = 0; i < 3; i++) {
      const pt = new THREE.PointLight(0xff8c38, 0, 18, 1.6);
      pt.visible = false;
      scene.add(pt);
      this.fireLights.push(pt);
    }
  }

  setBuildPreview(kind) {
    this.demolishMode = false;
    if (this.activeBuildKind === kind) return;
    this.activeBuildKind = kind || null;
    if (this.ghostMesh) {
      this.ghostGroup.remove(this.ghostMesh);
      this.ghostMesh.geometry?.dispose();
      this.ghostMesh = null;
    }
    if (!this.activeBuildKind) {
      this.ghostGroup.visible = false;
      return;
    }
    this.ghostMesh = buildStructureMesh(this.activeBuildKind, true);
    this.ghostGroup.add(this.ghostMesh);
    this.ghostGroup.visible = true;
  }

  setDemolishMode(enabled) {
    this.setBuildPreview(null);
    this.demolishMode = Boolean(enabled);
  }

  rotatePreview(deltaRad = Math.PI / 4) {
    this.ghostRotY = (this.ghostRotY + deltaRad) % (Math.PI * 2);
  }

  rotateGhost(deltaRad = Math.PI / 4) {
    this.rotatePreview(deltaRad);
  }

  updateGhostPreview(px, pz, yaw, canAffordFn) {
    if (!this.activeBuildKind || !this.ghostMesh) {
      this.ghostGroup.visible = false;
      return { active: false };
    }
    const def = BUILDABLES[this.activeBuildKind];
    const dist = 3.2 + Math.min(2.2, def.footprintRadius * 0.7);
    let gx = px - Math.sin(yaw) * dist;
    let gz = pz - Math.cos(yaw) * dist;

    // Light snap to nearby foundation/floor/wall centers for tidy cabin building
    if (def.category === "structure") {
      for (const st of this.structures) {
        if (st.kind === "foundation" || st.kind === "wood_floor" || st.kind === "wall" || st.kind === "doorway") {
          const d = Math.hypot(gx - st.x, gz - st.z);
          if (d < 5.2 && d > 1.2) {
            const snapSize = 3.5;
            const dx = gx - st.x;
            const dz = gz - st.z;
            if (Math.abs(dx) > Math.abs(dz)) {
              gx = st.x + Math.sign(dx) * snapSize;
              gz = st.z;
            } else {
              gx = st.x;
              gz = st.z + Math.sign(dz) * snapSize;
            }
            break;
          } else if (def.id === "roof" && d <= 2.2) {
            gx = st.x;
            gz = st.z;
            break;
          }
        }
      }
    }

    const gy = this.getGroundHeight(gx, gz);
    this.ghostPos.set(gx, gy, gz);
    this.ghostGroup.visible = true;
    this.ghostGroup.position.copy(this.ghostPos);
    this.ghostGroup.rotation.y = this.ghostRotY;

    const inland = this.getInlandMargin(gx, gz) >= 0.4;
    const clearPond = Math.hypot(gx - 58, gz - 15) > 11.4 && Math.hypot(gx - -74, gz - -32) > 7.2;
    let overlap = false;
    if (def.id !== "roof" && def.id !== "wood_floor") {
      for (const st of this.structures) {
        if (st.kind === "foundation" || st.kind === "wood_floor" || st.kind === "roof") continue;
        if (Math.hypot(gx - st.x, gz - st.z) < Math.max(0.8, (def.footprintRadius + st.def.footprintRadius) * 0.55)) {
          overlap = true;
          break;
        }
      }
    }
    const affordable = canAffordFn ? canAffordFn(def.cost) : true;
    this.ghostValid = inland && clearPond && !overlap && affordable;

    if (this.ghostMesh.material) {
      this.ghostMesh.material.color.setHex(this.ghostValid ? 0x58e07c : 0xe8534a);
      this.ghostMesh.material.opacity = 0.56;
    }

    return {
      active: true,
      valid: this.ghostValid,
      affordable,
      inland,
      overlap,
      x: gx,
      y: gy,
      z: gz,
    };
  }

  placeStructure(kind, x, y, z, rotY, restoredState = null) {
    const def = BUILDABLES[kind];
    if (!def) return null;
    const mesh = buildStructureMesh(kind, false);
    mesh.position.set(x, y, z);
    mesh.rotation.y = rotY;
    this.group.add(mesh);

    const st = {
      id: restoredState?.id || `str_${this.nextSeq++}`,
      kind,
      def,
      x,
      y,
      z,
      rotY,
      mesh,
      // Station state
      lit: restoredState?.lit ?? (kind === "campfire" || kind === "cooking_station" ? true : false),
      fuelSec: restoredState?.fuelSec ?? (kind === "campfire" || kind === "cooking_station" ? 240 : 0),
      waterCharges: restoredState?.waterCharges ?? (kind === "rain_collector" ? 1 : 0),
      growthProgress: restoredState?.growthProgress ?? 0,
      trapReady: restoredState?.trapReady ?? false,
      trapTimer: restoredState?.trapTimer ?? 95,
      storage: Array.isArray(restoredState?.storage) ? restoredState.storage : [],
    };
    this.structures.push(st);
    return st;
  }

  removeStructure(st) {
    const idx = this.structures.indexOf(st);
    if (idx < 0) return false;
    this.group.remove(st.mesh);
    st.mesh.geometry?.dispose();
    this.structures.splice(idx, 1);
    return true;
  }

  restoreAll(savedList = []) {
    for (const st of this.structures) {
      this.group.remove(st.mesh);
      st.mesh.geometry?.dispose();
    }
    this.structures = [];
    this.nextSeq = 1;
    for (const raw of savedList || []) {
      if (!raw || !BUILDABLES[raw.kind]) continue;
      const st = this.placeStructure(raw.kind, raw.x, raw.y ?? this.getGroundHeight(raw.x, raw.z), raw.z, raw.rotY || 0, raw);
      const numId = parseInt(String(st.id).replace(/\D+/g, ""), 10);
      if (Number.isFinite(numId) && numId >= this.nextSeq) {
        this.nextSeq = numId + 1;
      }
    }
  }

  exportAll() {
    return this.structures.map((st) => ({
      id: st.id,
      kind: st.kind,
      x: Number(st.x.toFixed(2)),
      y: Number(st.y.toFixed(2)),
      z: Number(st.z.toFixed(2)),
      rotY: Number(st.rotY.toFixed(3)),
      lit: st.lit,
      fuelSec: Math.round(st.fuelSec),
      waterCharges: Number(st.waterCharges.toFixed(2)),
      growthProgress: Number(st.growthProgress.toFixed(2)),
      trapReady: st.trapReady,
      trapTimer: Math.round(st.trapTimer),
      storage: st.storage,
    }));
  }

  step(dt, t, { playerX, playerZ, rainBlend = 0 }) {
    const litCandidates = [];
    for (let i = 0; i < this.structures.length; i++) {
      const st = this.structures[i];
      if (st.kind === "campfire" || st.kind === "cooking_station" || st.kind === "furnace") {
        if (st.lit && st.fuelSec > 0) {
          st.fuelSec = Math.max(0, st.fuelSec - dt);
          if (st.fuelSec <= 0) st.lit = false;
        }
        if (st.lit) {
          const d2 = (st.x - playerX) ** 2 + (st.z - playerZ) ** 2;
          litCandidates.push({ st, d2 });
        }
      } else if (st.kind === "rain_collector") {
        const fillRate = rainBlend > 0.2 ? 0.045 * rainBlend : 0.004; // fills faster in rain, slowly via morning dew
        st.waterCharges = Math.min(6, st.waterCharges + fillRate * dt);
      } else if (st.kind === "garden_plot") {
        if (st.growthProgress < 1) {
          st.growthProgress = Math.min(1, st.growthProgress + dt * (rainBlend > 0.2 ? 0.015 : 0.008));
        }
      } else if (st.kind === "snare_trap") {
        if (!st.trapReady) {
          st.trapTimer -= dt;
          if (st.trapTimer <= 0) {
            st.trapReady = true;
            st.trapTimer = 110;
          }
        }
      }
    }

    litCandidates.sort((a, b) => a.d2 - b.d2);
    for (let i = 0; i < this.fireLights.length; i++) {
      const pt = this.fireLights[i];
      const cand = litCandidates[i];
      if (cand && cand.d2 < 45 * 45) {
        pt.visible = true;
        pt.position.set(cand.st.x, cand.st.y + 1.15, cand.st.z);
        pt.intensity = 3.2 + Math.sin(t * 14 + i * 2) * 0.45 + Math.cos(t * 23) * 0.25;
      } else {
        pt.visible = false;
        pt.intensity = 0;
      }
    }
  }

  getNearbyStations(px, pz, maxDist = 4.6) {
    const found = new Set();
    for (const st of this.structures) {
      if (Math.hypot(st.x - px, st.z - pz) <= maxDist) {
        found.add(st.kind);
        if (st.kind === "cooking_station") found.add("campfire");
      }
    }
    return found;
  }

  isNearLitCampfire(px, pz, maxDist = 6.0) {
    for (const st of this.structures) {
      if ((st.kind === "campfire" || st.kind === "cooking_station" || st.kind === "furnace") && st.lit) {
        if (Math.hypot(st.x - px, st.z - pz) <= maxDist) return true;
      }
    }
    return false;
  }

  isPositionSheltered(px, pz) {
    let wallCount = 0;
    for (const st of this.structures) {
      const d = Math.hypot(st.x - px, st.z - pz);
      if ((st.kind === "basic_shelter" || st.kind === "roof") && d < 3.4) {
        return true;
      }
      if ((st.kind === "wall" || st.kind === "window_wall" || st.kind === "doorway") && d < 4.2) {
        wallCount++;
      }
    }
    return wallCount >= 2;
  }

  findInteractableStructure(px, pz, fwdX, fwdZ, maxDist = 4.0) {
    let best = null;
    let bestScore = Infinity;
    for (const st of this.structures) {
      const dx = st.x - px;
      const dz = st.z - pz;
      const d = Math.hypot(dx, dz);
      if (d > maxDist + (st.def.footprintRadius || 1)) continue;
      const dot = (dx * fwdX + dz * fwdZ) / Math.max(0.1, d);
      if (d > 1.2 && dot < 0.35) continue;
      const score = d - dot * 1.1;
      if (score < bestScore) {
        bestScore = score;
        best = st;
      }
    }
    return best;
  }

  resolvePlayerCollision(x, z) {
    let rx = x;
    let rz = z;
    for (let i = 0; i < this.structures.length; i++) {
      const st = this.structures[i];
      if (!st.def.blocksWalk) continue;
      const minR = st.def.footprintRadius * 0.72 + 0.34;
      const dx = rx - st.x;
      const dz = rz - st.z;
      const d = Math.hypot(dx, dz);
      if (d < minR && d > 0.001) {
        rx = st.x + (dx / d) * minR;
        rz = st.z + (dz / d) * minR;
      }
    }
    return [rx, rz];
  }

  dispose() {
    for (const pt of this.fireLights) {
      pt.parent?.remove(pt);
    }
    if (this.ghostMesh) {
      this.ghostMesh.geometry?.dispose();
    }
    this.ghostGroup.parent?.remove(this.ghostGroup);
    for (const st of this.structures) {
      st.mesh.geometry?.dispose();
    }
    this.group.parent?.remove(this.group);
  }
}
