// GeminIsland Survival — Offline Local-AI Wildlife, Predators & Arrow Ballistics
import * as THREE from "three";
import { Vox, buildVoxelMesh } from "../voxel/vox.js";

export const WILDLIFE_SPECIES = Object.freeze({
  crab: {
    name: "Shore Crab",
    hostile: false,
    hp: 18,
    speed: 2.1,
    fleeSpeed: 3.6,
    detectRadius: 5.0,
    radius: 0.42,
    respawnSec: 120,
    drops: [
      { id: "raw_meat", min: 1, max: 1 },
      { id: "bone", min: 0, max: 1 },
    ],
  },
  seagull: {
    name: "Island Gull",
    hostile: false,
    hp: 15,
    speed: 3.2,
    fleeSpeed: 6.5,
    detectRadius: 6.5,
    radius: 0.4,
    respawnSec: 120,
    drops: [
      { id: "feather", min: 2, max: 3 },
      { id: "raw_meat", min: 1, max: 1 },
    ],
  },
  deer: {
    name: "Island Stag",
    hostile: false,
    hp: 46,
    speed: 2.8,
    fleeSpeed: 7.4,
    detectRadius: 11.5,
    radius: 0.72,
    respawnSec: 180,
    drops: [
      { id: "raw_meat", min: 2, max: 3 },
      { id: "hide", min: 1, max: 2 },
      { id: "bone", min: 1, max: 2 },
    ],
  },
  boar: {
    name: "Wild Boar",
    hostile: true,
    hp: 65,
    speed: 2.5,
    chaseSpeed: 5.8,
    damage: 11,
    attackRange: 1.85,
    attackCooldown: 1.35,
    detectRadius: 10.5,
    leashRadius: 28,
    radius: 0.72,
    respawnSec: 210,
    drops: [
      { id: "raw_meat", min: 2, max: 3 },
      { id: "hide", min: 1, max: 2 },
      { id: "bone", min: 1, max: 2 },
    ],
  },
  panther: {
    name: "Shadow Lynx",
    hostile: true,
    hp: 92,
    speed: 3.1,
    chaseSpeed: 6.9,
    damage: 17,
    attackRange: 2.05,
    attackCooldown: 1.15,
    detectRadius: 13.5,
    leashRadius: 34,
    radius: 0.78,
    fearsFire: true,
    respawnSec: 260,
    drops: [
      { id: "raw_meat", min: 2, max: 4 },
      { id: "hide", min: 2, max: 3 },
      { id: "bone", min: 2, max: 3 },
    ],
  },
});

function buildAnimalGroup(species) {
  const group = new THREE.Group();
  const body = new Vox(810 + species.length * 17);
  let scale = 0.14;

  if (species === "crab") {
    scale = 0.11;
    body.box(-3, 1, -2, 3, 3, 2, "terracotta");
    body.box(-4, 0, -2, -3, 1, -1, "#b8432e");
    body.box(3, 0, -2, 4, 1, -1, "#b8432e");
    body.box(-4, 0, 1, -3, 1, 2, "#b8432e");
    body.box(3, 0, 1, 4, 1, 2, "#b8432e");
    body.box(-4, 2, 2, -2, 3, 4, "#df5246");
    body.box(2, 2, 2, 4, 3, 4, "#df5246");
    body.put(-1, 3, 2, "#12141c");
    body.put(1, 3, 2, "#12141c");
  } else if (species === "seagull") {
    scale = 0.11;
    body.box(-1, 2, -3, 1, 4, 2, "white");
    body.box(-1, 4, 1, 1, 6, 3, "white");
    body.box(0, 4, 3, 0, 5, 5, "#f5b82e");
    body.box(-5, 3, -1, -1, 4, 1, "cream");
    body.box(1, 3, -1, 5, 4, 1, "cream");
    body.box(-1, 0, 0, -1, 2, 0, "#f5b82e");
    body.box(1, 0, 0, 1, 2, 0, "#f5b82e");
  } else if (species === "deer") {
    scale = 0.14;
    body.box(-2, 4, -5, 2, 8, 4, "#a67042");
    body.box(-1, 5, 2, 1, 11, 5, "#b57d4d");
    body.box(-2, 10, 3, 2, 13, 6, "#b57d4d");
    body.put(-2, 12, 5, "#12141c");
    body.put(1, 12, 5, "#12141c");
    // Antlers
    body.box(-3, 13, 3, -2, 16, 4, "#dfd3be");
    body.box(2, 13, 3, 3, 16, 4, "#dfd3be");
    // Four legs
    for (const [lx, lz] of [[-2, -4], [1, -4], [-2, 3], [1, 3]]) {
      body.box(lx, 0, lz, lx, 4, lz, "#7a4e2c");
    }
    body.put(0, 7, -6, "white");
  } else if (species === "boar") {
    scale = 0.14;
    body.box(-3, 2, -4, 3, 7, 4, "#4f3a30");
    body.box(-2, 3, 4, 2, 6, 6, "#3b2a22");
    body.put(-2, 5, 5, "#d9534f");
    body.put(1, 5, 5, "#d9534f");
    // Tusks
    body.box(-2, 3, 6, -2, 5, 7, "#f7f2e6");
    body.box(2, 3, 6, 2, 5, 7, "#f7f2e6");
    for (const [lx, lz] of [[-2, -3], [1, -3], [-2, 2], [1, 2]]) {
      body.box(lx, 0, lz, lx + 1, 2, lz + 1, "#2d201a");
    }
  } else {
    // panther / lynx
    scale = 0.145;
    body.box(-2, 3, -5, 2, 7, 4, "#242730");
    body.box(-2, 5, 4, 2, 9, 7, "#242730");
    body.put(-2, 8, 7, "#f5b82e");
    body.put(1, 8, 7, "#f5b82e");
    body.box(-2, 9, 5, -1, 10, 6, "#3a3f4d");
    body.box(1, 9, 5, 2, 10, 6, "#3a3f4d");
    body.box(0, 5, -9, 0, 6, -5, "#242730");
    for (const [lx, lz] of [[-2, -4], [1, -4], [-2, 2], [1, 2]]) {
      body.box(lx, 0, lz, lx, 3, lz, "#1a1c22");
    }
  }

  const mesh = buildVoxelMesh(body, { scale, castShadow: true, depthLayer: 2 });
  group.add(mesh);
  return { group, mesh };
}

const SPAWN_LOCATIONS = [
  { species: "crab", x: 16, z: 132 },
  { species: "crab", x: -12, z: 130 },
  { species: "crab", x: -78, z: 108 },
  { species: "crab", x: 112, z: 54 },
  { species: "seagull", x: 4, z: 128 },
  { species: "seagull", x: -90, z: 102 },
  { species: "seagull", x: 104, z: 32 },
  { species: "deer", x: -8, z: 24 },
  { species: "deer", x: 14, z: -12 },
  { species: "deer", x: 34, z: -32 },
  { species: "deer", x: -24, z: -18 },
  { species: "deer", x: 48, z: 28 },
  { species: "boar", x: -64, z: -8 },
  { species: "boar", x: -88, z: -34 },
  { species: "boar", x: -58, z: -64 },
  { species: "boar", x: 64, z: -48 },
  { species: "panther", x: -24, z: -96 },
  { species: "panther", x: 14, z: -102 },
  { species: "panther", x: -74, z: -82 },
];

export class WildlifeManager {
  constructor(scene, getGroundHeight = () => 0, getInlandMargin = () => 10) {
    this.scene = scene;
    this.getGroundHeight = getGroundHeight;
    this.getInlandMargin = getInlandMargin;
    this.group = new THREE.Group();
    this.group.name = "survival-wildlife";
    scene.add(this.group);

    this.animals = [];
    SPAWN_LOCATIONS.forEach((sp, idx) => {
      const def = WILDLIFE_SPECIES[sp.species];
      const { group, mesh } = buildAnimalGroup(sp.species);
      const y = this.getGroundHeight(sp.x, sp.z);
      group.position.set(sp.x, y, sp.z);
      this.group.add(group);

      this.animals.push({
        id: `wild_${idx + 1}`,
        species: sp.species,
        def,
        homeX: sp.x,
        homeZ: sp.z,
        x: sp.x,
        y,
        z: sp.z,
        vx: 0,
        vz: 0,
        yaw: Math.random() * Math.PI * 2,
        hp: def.hp,
        maxHp: def.hp,
        dead: false,
        respawnRemaining: 0,
        state: "roam",
        targetX: sp.x,
        targetZ: sp.z,
        stateTimer: 1 + Math.random() * 4,
        attackTimer: 0,
        hurtFlash: 0,
        group,
        mesh,
      });
    });

    // Arrow projectiles fired by Bow
    this.arrows = [];
    this.arrowGeo = new THREE.CylinderGeometry(0.03, 0.03, 0.85, 6);
    this.arrowGeo.rotateX(Math.PI / 2);
    this.arrowMat = new THREE.MeshStandardMaterial({ color: 0xc9935b, roughness: 0.6 });
  }

  shootArrow(origin, dir, damage = 34) {
    const mesh = new THREE.Mesh(this.arrowGeo, this.arrowMat);
    mesh.position.copy(origin);
    const speed = 34;
    const vx = dir.x * speed;
    const vy = dir.y * speed + 1.8;
    const vz = dir.z * speed;
    mesh.lookAt(origin.x + vx, origin.y + vy, origin.z + vz);
    this.group.add(mesh);
    this.arrows.push({
      x: origin.x,
      y: origin.y,
      z: origin.z,
      vx,
      vy,
      vz,
      damage,
      life: 2.6,
      mesh,
    });
  }

  _pickRoamTarget(a) {
    for (let k = 0; k < 6; k++) {
      const ang = Math.random() * Math.PI * 2;
      const dist = 5 + Math.random() * 14;
      const tx = a.homeX + Math.cos(ang) * dist;
      const tz = a.homeZ + Math.sin(ang) * dist;
      const minMargin = a.species === "crab" || a.species === "seagull" ? -2.0 : 2.5;
      if (this.getInlandMargin(tx, tz) >= minMargin) {
        a.targetX = tx;
        a.targetZ = tz;
        return;
      }
    }
    a.targetX = a.homeX;
    a.targetZ = a.homeZ;
  }

  step(dt, t, ctx) {
    const {
      playerX,
      playerY,
      playerZ,
      isCrouching = false,
      hasTorch = false,
      isNight = false,
      campfires = [],
      onPlayerDamaged,
      onEnemyHitByArrow,
    } = ctx;

    // Step arrows first
    for (let i = this.arrows.length - 1; i >= 0; i--) {
      const ar = this.arrows[i];
      ar.life -= dt;
      ar.vy -= 14.5 * dt;
      ar.x += ar.vx * dt;
      ar.y += ar.vy * dt;
      ar.z += ar.vz * dt;
      ar.mesh.position.set(ar.x, ar.y, ar.z);
      ar.mesh.lookAt(ar.x + ar.vx, ar.y + ar.vy, ar.z + ar.vz);

      let remove = ar.life <= 0 || ar.y <= this.getGroundHeight(ar.x, ar.z);
      if (!remove) {
        for (let j = 0; j < this.animals.length; j++) {
          const a = this.animals[j];
          if (a.dead) continue;
          const d = Math.hypot(ar.x - a.x, ar.z - a.z);
          if (d < a.def.radius + 0.55 && Math.abs(ar.y - (a.y + 0.75)) < 1.1) {
            const res = this.damageAnimal(a, ar.damage, ar.vx, ar.vz);
            onEnemyHitByArrow?.(a, res);
            remove = true;
            break;
          }
        }
      }
      if (remove) {
        this.group.remove(ar.mesh);
        this.arrows.splice(i, 1);
      }
    }

    for (let i = 0; i < this.animals.length; i++) {
      const a = this.animals[i];
      if (a.dead) {
        a.respawnRemaining -= dt;
        if (a.respawnRemaining <= 0) {
          a.dead = false;
          a.hp = a.maxHp;
          a.x = a.homeX;
          a.z = a.homeZ;
          a.y = this.getGroundHeight(a.x, a.z);
          a.state = "roam";
          a.group.visible = true;
          a.group.rotation.z = 0;
        }
        continue;
      }

      if (a.hurtFlash > 0) {
        a.hurtFlash = Math.max(0, a.hurtFlash - dt);
        const s = 1 + Math.sin(a.hurtFlash * 28) * 0.08;
        a.group.scale.setScalar(s);
      } else {
        a.group.scale.setScalar(1);
      }

      if (a.attackTimer > 0) a.attackTimer = Math.max(0, a.attackTimer - dt);

      const dxP = playerX - a.x;
      const dzP = playerZ - a.z;
      const distPlayer = Math.hypot(dxP, dzP);
      const distHome = Math.hypot(a.x - a.homeX, a.z - a.homeZ);

      // Cull AI/visibility far away (>130m)
      if (distPlayer > 135) {
        a.group.visible = false;
        continue;
      }
      a.group.visible = true;

      const stealthMult = isCrouching ? 0.52 : 1.0;
      const effDetect = a.def.detectRadius * stealthMult;

      // Check campfire repulsion for predators
      let nearFire = false;
      if (a.def.fearsFire) {
        if (hasTorch && distPlayer < 6.5) nearFire = true;
        for (const cf of campfires) {
          if (cf.lit && Math.hypot(a.x - cf.x, a.z - cf.z) < 7.5) {
            nearFire = true;
            break;
          }
        }
      }

      // State transitions
      if (nearFire) {
        a.state = "flee";
      } else if (!a.def.hostile) {
        if (distPlayer < effDetect) {
          a.state = "flee";
        } else if (a.state === "flee" && distPlayer > effDetect * 1.9) {
          a.state = "roam";
          this._pickRoamTarget(a);
        }
      } else {
        // Hostile AI
        if (distHome > (a.def.leashRadius || 30)) {
          a.state = "return";
        } else if (distPlayer < effDetect && playerY > -0.4) {
          a.state = "chase";
        } else if (a.state === "chase" && distPlayer > effDetect * 1.95) {
          a.state = "roam";
          this._pickRoamTarget(a);
        }
      }

      let moveSpeed = 0;
      let goalVx = 0;
      let goalVz = 0;

      if (a.state === "flee") {
        const len = Math.max(0.1, distPlayer);
        goalVx = (-dxP / len) * (a.def.fleeSpeed || 5.0);
        goalVz = (-dzP / len) * (a.def.fleeSpeed || 5.0);
        moveSpeed = a.def.fleeSpeed || 5.0;
      } else if (a.state === "chase") {
        if (distPlayer <= a.def.attackRange) {
          moveSpeed = 0;
          if (a.attackTimer <= 0) {
            a.attackTimer = a.def.attackCooldown || 1.25;
            onPlayerDamaged?.(a.def.damage, a);
          }
          a.yaw = Math.atan2(dxP, dzP);
        } else {
          const len = Math.max(0.1, distPlayer);
          moveSpeed = a.def.chaseSpeed || 5.5;
          goalVx = (dxP / len) * moveSpeed;
          goalVz = (dzP / len) * moveSpeed;
        }
      } else if (a.state === "return") {
        const hx = a.homeX - a.x;
        const hz = a.homeZ - a.z;
        const hd = Math.hypot(hx, hz);
        if (hd < 3.0) {
          a.state = "roam";
          this._pickRoamTarget(a);
        } else {
          moveSpeed = a.def.speed;
          goalVx = (hx / hd) * moveSpeed;
          goalVz = (hz / hd) * moveSpeed;
        }
      } else if (a.state === "sleep") {
        a.stateTimer -= dt;
        if (!isNight || a.stateTimer <= 0 || distPlayer < effDetect * 1.1) {
          a.state = "idle";
          a.stateTimer = 1.5 + Math.random() * 2.5;
        }
      } else if (a.state === "idle") {
        a.stateTimer -= dt;
        if (a.stateTimer <= 0) {
          if (isNight && !a.def.hostile && Math.random() < 0.4) {
            a.state = "sleep";
            a.stateTimer = 12 + Math.random() * 14;
          } else {
            a.state = "roam";
            this._pickRoamTarget(a);
            a.stateTimer = 4 + Math.random() * 5;
          }
        }
      } else {
        // roam
        a.stateTimer -= dt;
        const tx = a.targetX - a.x;
        const tz = a.targetZ - a.z;
        const td = Math.hypot(tx, tz);
        if (td < 1.1 || a.stateTimer <= 0) {
          a.state = "idle";
          a.stateTimer = 1.6 + Math.random() * 3.2;
        } else {
          moveSpeed = a.def.speed;
          goalVx = (tx / td) * moveSpeed;
          goalVz = (tz / td) * moveSpeed;
        }
      }

      const damp = 1 - Math.exp(-dt * 8);
      a.vx += (goalVx - a.vx) * damp;
      a.vz += (goalVz - a.vz) * damp;
      const nx = a.x + a.vx * dt;
      const nz = a.z + a.vz * dt;
      const minMargin = a.species === "crab" || a.species === "seagull" ? -2.2 : 1.0;
      if (this.getInlandMargin(nx, nz) >= minMargin) {
        a.x = nx;
        a.z = nz;
      } else {
        a.vx *= -0.5;
        a.vz *= -0.5;
        this._pickRoamTarget(a);
      }

      const spd = Math.hypot(a.vx, a.vz);
      if (spd > 0.25) {
        const wantYaw = Math.atan2(a.vx, a.vz);
        let dy = wantYaw - a.yaw;
        while (dy > Math.PI) dy -= Math.PI * 2;
        while (dy < -Math.PI) dy += Math.PI * 2;
        a.yaw += dy * Math.min(1, dt * 8);
      }

      a.y = this.getGroundHeight(a.x, a.z);
      const bob =
        a.species === "seagull"
          ? 0.25 + Math.abs(Math.sin(t * 6 + i)) * 0.35
          : a.state === "sleep"
            ? -0.15
            : Math.abs(Math.sin(t * (4 + spd * 1.4) + i)) * Math.min(0.16, spd * 0.03);
      a.group.position.set(a.x, a.y + bob, a.z);
      a.group.rotation.y = a.yaw;
      a.group.rotation.z = a.state === "sleep" ? 0.32 : Math.sin(t * 7 + i) * Math.min(0.06, spd * 0.012);
    }
  }

  findTargetInFront(px, py, pz, fwdX, fwdZ, maxDist = 3.8) {
    let best = null;
    let bestScore = Infinity;
    for (let i = 0; i < this.animals.length; i++) {
      const a = this.animals[i];
      if (a.dead) continue;
      const dx = a.x - px;
      const dz = a.z - pz;
      const d = Math.hypot(dx, dz);
      if (d > maxDist + a.def.radius) continue;
      const dot = (dx * fwdX + dz * fwdZ) / Math.max(0.1, d);
      if (d > 1.1 && dot < 0.35) continue;
      const score = d - dot * 1.2;
      if (score < bestScore) {
        bestScore = score;
        best = a;
      }
    }
    return best;
  }

  damageAnimal(animal, damage, pushX = 0, pushZ = 0) {
    if (!animal || animal.dead) return { hit: false };
    animal.hp = Math.max(0, animal.hp - damage);
    animal.hurtFlash = 0.26;
    const pLen = Math.hypot(pushX, pushZ);
    if (pLen > 0.01) {
      animal.vx += (pushX / pLen) * 5.5;
      animal.vz += (pushZ / pLen) * 5.5;
    }
    if (animal.def.hostile) {
      animal.state = "chase";
    } else {
      animal.state = "flee";
    }

    if (animal.hp <= 0) {
      animal.dead = true;
      animal.respawnRemaining = animal.def.respawnSec;
      animal.group.visible = false;
      const loot = [];
      for (const d of animal.def.drops) {
        const qty = d.min + Math.floor(Math.random() * (d.max - d.min + 1));
        if (qty > 0) loot.push({ id: d.id, qty });
      }
      return { hit: true, killed: true, loot, name: animal.def.name };
    }
    return { hit: true, killed: false, hp: animal.hp, maxHp: animal.maxHp, name: animal.def.name };
  }

  dispose() {
    this.arrowGeo?.dispose();
    this.arrowMat?.dispose();
    this.group.traverse((o) => {
      if (o.isMesh && o.geometry && o.geometry !== this.arrowGeo) {
        o.geometry.dispose();
      }
    });
    this.group.parent?.remove(this.group);
  }
}
