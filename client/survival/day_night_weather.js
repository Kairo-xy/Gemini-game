// GeminIsland Survival — Dynamic Day/Night Cycle & Lightweight Weather System
import * as THREE from "three";

export const WEATHER_STATES = ["clear", "cloudy", "rain", "storm"];

const SKY_KEYFRAMES = [
  { h: 0.0, zenith: [8, 13, 28], mid: [13, 21, 44], horizon: [18, 28, 52], sun: [120, 145, 210], fog: [15, 23, 42], sunInt: 0.22, hemiInt: 0.32, star: 1.0 },
  { h: 4.5, zenith: [12, 18, 38], mid: [22, 31, 58], horizon: [36, 44, 72], sun: [145, 160, 210], fog: [26, 35, 58], sunInt: 0.26, hemiInt: 0.36, star: 0.85 },
  { h: 6.2, zenith: [54, 96, 168], mid: [134, 150, 198], horizon: [248, 178, 126], sun: [255, 188, 118], fog: [232, 178, 142], sunInt: 1.35, hemiInt: 0.78, star: 0.08 },
  { h: 8.5, zenith: [82, 152, 224], mid: [134, 194, 240], horizon: [204, 232, 248], sun: [255, 243, 215], fog: [195, 226, 245], sunInt: 2.15, hemiInt: 1.08, star: 0.0 },
  { h: 12.5, zenith: [70, 145, 225], mid: [125, 192, 242], horizon: [198, 230, 249], sun: [255, 250, 234], fog: [194, 226, 246], sunInt: 2.4, hemiInt: 1.18, star: 0.0 },
  { h: 16.5, zenith: [82, 148, 218], mid: [148, 195, 235], horizon: [224, 226, 216], sun: [255, 228, 182], fog: [212, 218, 214], sunInt: 2.0, hemiInt: 1.02, star: 0.0 },
  { h: 18.4, zenith: [42, 62, 124], mid: [128, 102, 148], horizon: [246, 138, 92], sun: [255, 142, 84], fog: [218, 134, 104], sunInt: 1.1, hemiInt: 0.65, star: 0.25 },
  { h: 20.0, zenith: [12, 19, 42], mid: [20, 30, 60], horizon: [28, 38, 66], sun: [125, 150, 215], fog: [20, 30, 52], sunInt: 0.25, hemiInt: 0.34, star: 0.92 },
  { h: 24.0, zenith: [8, 13, 28], mid: [13, 21, 44], horizon: [18, 28, 52], sun: [120, 145, 210], fog: [15, 23, 42], sunInt: 0.22, hemiInt: 0.32, star: 1.0 },
];

function lerpArr3(a, b, t, out) {
  out.setRGB(
    (a[0] + (b[0] - a[0]) * t) / 255,
    (a[1] + (b[1] - a[1]) * t) / 255,
    (a[2] + (b[2] - a[2]) * t) / 255,
  );
}

export class DayNightWeatherSystem {
  constructor(envHandles) {
    this.env = envHandles; // { scene, sun, hemi, rim, skyDome, oceanMesh, grassUniforms }
    this.day = 1;
    this.timeHours = 8.4; // Start crisp morning on beach
    this.dayDurationSec = 780; // ~13 real minutes per 24h game day

    this.weather = "clear";
    this.nextWeather = "clear";
    this.weatherTimer = 140;
    this.rainBlend = 0;
    this.cloudBlend = 0;
    this.stormBlend = 0;
    this.lightningFlash = 0;
    this.nextLightningSec = 8;

    this.tmpZenith = new THREE.Color();
    this.tmpMid = new THREE.Color();
    this.tmpHorizon = new THREE.Color();
    this.tmpSunCol = new THREE.Color();
    this.tmpFogCol = new THREE.Color();
    this.tmpCloudDark = new THREE.Color(0x46515c);
    this.tmpWhite = new THREE.Color(0xffffff);
    this.tmpSunDir = new THREE.Vector3();

    this.fog = new THREE.FogExp2(0xc4e2f5, 0.0022);
    if (this.env?.scene) {
      this.env.scene.fog = this.fog;
    }

    // Lightweight pooled rain particle streaks around player camera
    this.rainCount = 650;
    this.rainGroup = null;
    this.rainPoints = null;
    this.rainPositions = null;
    this.rainEnabled = true;
    this._initRainParticles();
  }

  _initRainParticles() {
    if (!this.env?.scene) return;
    const positions = new Float32Array(this.rainCount * 3);
    for (let i = 0; i < this.rainCount; i++) {
      positions[i * 3] = (Math.random() - 0.5) * 36;
      positions[i * 3 + 1] = Math.random() * 18;
      positions[i * 3 + 2] = (Math.random() - 0.5) * 36;
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.BufferAttribute(positions, 3));
    const mat = new THREE.PointsMaterial({
      color: 0xcbe4f5,
      size: 0.16,
      transparent: true,
      opacity: 0.0,
      depthWrite: false,
    });
    this.rainPositions = positions;
    this.rainPoints = new THREE.Points(geo, mat);
    this.rainPoints.frustumCulled = false;
    this.rainPoints.raycast = () => {};
    this.rainPoints.visible = false;
    this.env.scene.add(this.rainPoints);
  }

  setRainQuality(quality) {
    if (!this.rainPoints) return;
    this.rainEnabled = quality !== "low";
    if (quality === "low") {
      this.rainPoints.visible = false;
    }
  }

  restoreState({ day = 1, timeHours = 8.4, weather = "clear", weatherTimer = 140 } = {}) {
    this.day = Math.max(1, Number(day) || 1);
    this.timeHours = ((Number(timeHours) % 24) + 24) % 24;
    this.weather = WEATHER_STATES.includes(weather) ? weather : "clear";
    this.weatherTimer = Math.max(20, Number(weatherTimer) || 120);
    this.rainBlend = this.weather === "rain" || this.weather === "storm" ? 1 : 0;
    this.cloudBlend = this.weather !== "clear" ? 1 : 0;
    this.stormBlend = this.weather === "storm" ? 1 : 0;
  }

  getStateSnapshot() {
    return {
      day: this.day,
      timeHours: Number(this.timeHours.toFixed(3)),
      weather: this.weather,
      weatherTimer: Math.round(this.weatherTimer),
    };
  }

  advanceHours(hours) {
    const h = Math.max(0, Number(hours) || 0);
    const total = this.timeHours + h;
    this.day += Math.floor(total / 24);
    this.timeHours = total % 24;
    // Slight chance weather clears or shifts after sleeping
    if (h >= 3 && Math.random() < 0.65) {
      this._pickNextWeather();
    }
  }

  setWeather(kind) {
    if (WEATHER_STATES.includes(kind)) {
      this.weather = kind;
      this.weatherTimer = 120 + Math.random() * 140;
    }
  }

  _pickNextWeather() {
    const r = Math.random();
    if (this.weather === "storm") {
      this.weather = r < 0.6 ? "rain" : "cloudy";
    } else if (this.weather === "rain") {
      this.weather = r < 0.45 ? "cloudy" : r < 0.72 ? "storm" : "clear";
    } else if (this.weather === "cloudy") {
      this.weather = r < 0.5 ? "clear" : r < 0.85 ? "rain" : "storm";
    } else {
      this.weather = r < 0.58 ? "clear" : r < 0.85 ? "cloudy" : "rain";
    }
    this.weatherTimer = 100 + Math.random() * 150;
  }

  getPhaseLabel() {
    const h = this.timeHours;
    if (h >= 5.0 && h < 7.5) return "Sunrise";
    if (h >= 7.5 && h < 11.8) return "Morning";
    if (h >= 11.8 && h < 16.5) return "Afternoon";
    if (h >= 16.5 && h < 19.2) return "Sunset";
    return "Night";
  }

  isNight() {
    return this.timeHours < 5.4 || this.timeHours >= 19.1;
  }

  getClockString() {
    const hh = Math.floor(this.timeHours) % 24;
    const mm = Math.floor((this.timeHours - Math.floor(this.timeHours)) * 60);
    return `${String(hh).padStart(2, "0")}:${String(mm).padStart(2, "0")}`;
  }

  getWeatherLabel() {
    switch (this.weather) {
      case "cloudy":
        return "Overcast";
      case "rain":
        return "Rain";
      case "storm":
        return "Storm";
      default:
        return "Clear";
    }
  }

  getAmbientTempOffset() {
    const h = this.timeHours;
    // Coolest around 3-5 AM (-7°C), warmest mid-afternoon (+5°C)
    const diurnal = Math.sin(((h - 8.5) / 24) * Math.PI * 2) * 5.8;
    const weatherMod = -this.cloudBlend * 1.8 - this.rainBlend * 3.8 - this.stormBlend * 3.0;
    return diurnal + weatherMod;
  }

  step(dt, focusX, focusZ, isInsideBuilding = false, onThunder = null) {
    // Advance clock
    const deltaHours = (dt / this.dayDurationSec) * 24;
    this.timeHours += deltaHours;
    if (this.timeHours >= 24) {
      this.timeHours -= 24;
      this.day += 1;
    }

    // Advance weather
    this.weatherTimer -= dt;
    if (this.weatherTimer <= 0) {
      this._pickNextWeather();
    }

    const targetCloud = this.weather === "clear" ? 0 : 1;
    const targetRain = this.weather === "rain" || this.weather === "storm" ? 1 : 0;
    const targetStorm = this.weather === "storm" ? 1 : 0;
    const wBlend = Math.min(1, dt * 0.32);
    this.cloudBlend += (targetCloud - this.cloudBlend) * wBlend;
    this.rainBlend += (targetRain - this.rainBlend) * wBlend;
    this.stormBlend += (targetStorm - this.stormBlend) * wBlend;

    // Storm lightning flash
    if (this.stormBlend > 0.45) {
      this.nextLightningSec -= dt;
      if (this.nextLightningSec <= 0) {
        this.nextLightningSec = 9 + Math.random() * 14;
        this.lightningFlash = 1.0;
        onThunder?.();
      }
    }
    if (this.lightningFlash > 0) {
      this.lightningFlash = Math.max(0, this.lightningFlash - dt * 3.8);
    }

    // Interpolate sky/lighting keyframes
    let k0 = SKY_KEYFRAMES[0];
    let k1 = SKY_KEYFRAMES[1];
    for (let i = 0; i < SKY_KEYFRAMES.length - 1; i++) {
      if (this.timeHours >= SKY_KEYFRAMES[i].h && this.timeHours <= SKY_KEYFRAMES[i + 1].h) {
        k0 = SKY_KEYFRAMES[i];
        k1 = SKY_KEYFRAMES[i + 1];
        break;
      }
    }
    const span = Math.max(0.001, k1.h - k0.h);
    const u = Math.max(0, Math.min(1, (this.timeHours - k0.h) / span));
    const su = u * u * (3 - 2 * u);

    lerpArr3(k0.zenith, k1.zenith, su, this.tmpZenith);
    lerpArr3(k0.mid, k1.mid, su, this.tmpMid);
    lerpArr3(k0.horizon, k1.horizon, su, this.tmpHorizon);
    lerpArr3(k0.sun, k1.sun, su, this.tmpSunCol);
    lerpArr3(k0.fog, k1.fog, su, this.tmpFogCol);

    const stormDim = this.cloudBlend * 0.34 + this.stormBlend * 0.28;
    this.tmpZenith.lerp(this.tmpCloudDark, stormDim);
    this.tmpMid.lerp(this.tmpCloudDark, stormDim * 0.92);
    this.tmpHorizon.lerp(this.tmpCloudDark, stormDim * 0.78);
    this.tmpFogCol.lerp(this.tmpCloudDark, stormDim * 0.82);

    // Sun direction arc across sky
    const sunAngle = ((this.timeHours - 6.0) / 24) * Math.PI * 2;
    const sunElev = Math.sin(sunAngle);
    const sunHoriz = Math.cos(sunAngle);
    if (sunElev >= -0.05) {
      this.tmpSunDir.set(sunHoriz * 0.72, Math.max(0.12, sunElev), 0.42).normalize();
    } else {
      // Moon vector at night so shadows stay crisp & subtle
      this.tmpSunDir.set(-sunHoriz * 0.65, Math.max(0.24, -sunElev), -0.38).normalize();
    }

    const baseSunInt = k0.sunInt + (k1.sunInt - k0.sunInt) * su;
    const baseHemiInt = k0.hemiInt + (k1.hemiInt - k0.hemiInt) * su;
    const starInt = (k0.star + (k1.star - k0.star) * su) * (1 - this.cloudBlend * 0.88);
    const weatherLightMul = 1 - this.cloudBlend * 0.25 - this.rainBlend * 0.2 - this.stormBlend * 0.16;

    if (this.env) {
      const { scene, sun, hemi, rim, skyDome, setSunDirection, setDaylightFactor } = this.env;
      const flashAdd = this.lightningFlash * 2.2;
      if (sun) {
        sun.color.copy(this.tmpSunCol);
        sun.intensity = isInsideBuilding ? 0.28 : Math.max(0.18, baseSunInt * weatherLightMul + flashAdd);
      }
      setSunDirection?.(this.tmpSunDir);
      if (hemi) {
        hemi.intensity = isInsideBuilding ? 0.65 : Math.max(0.28, baseHemiInt * (1 - this.stormBlend * 0.22) + flashAdd * 0.35);
        hemi.color.copy(this.tmpMid).lerp(this.tmpWhite, 0.35);
      }
      if (rim) {
        rim.intensity = isInsideBuilding ? 0.12 : 0.25 * weatherLightMul;
      }
      if (skyDome?.material?.uniforms) {
        const uni = skyDome.material.uniforms;
        uni.uSunDir?.value?.copy(this.tmpSunDir);
        uni.uZenithColor?.value?.copy(this.tmpZenith);
        uni.uMidSkyColor?.value?.copy(this.tmpMid);
        uni.uHorizonColor?.value?.copy(this.tmpHorizon);
        uni.uSunGlowColor?.value?.copy(this.tmpSunCol);
        if (uni.uStarIntensity) uni.uStarIntensity.value = starInt;
        if (uni.uCloudShade) uni.uCloudShade.value = this.cloudBlend * 0.65 + this.stormBlend * 0.35;
      }
      if (scene) {
        this.fog.color.copy(this.tmpFogCol);
        this.fog.density = isInsideBuilding
          ? 0.004
          : 0.0018 + (this.isNight() ? 0.0022 : 0) + this.rainBlend * 0.0038 + this.stormBlend * 0.0032;
        if (scene.background?.isColor) {
          scene.background.copy(this.tmpHorizon);
        } else if (this.isNight() || this.rainBlend > 0.3) {
          scene.background = this.tmpHorizon.clone();
        }
      }
      setDaylightFactor?.(Math.max(0.22, Math.min(1.0, baseSunInt / 2.2) * weatherLightMul));
    }

    // Update rain particles around player
    if (this.rainPoints) {
      const showRain = this.rainEnabled && this.rainBlend > 0.08 && !isInsideBuilding;
      this.rainPoints.visible = showRain;
      if (showRain) {
        this.rainPoints.material.opacity = Math.min(0.72, this.rainBlend * 0.65);
        this.rainPoints.position.set(focusX, 0, focusZ);
        const pos = this.rainPositions;
        const fallSpeed = 19 + this.stormBlend * 7;
        const windX = (2.2 + this.stormBlend * 4.5) * dt;
        for (let i = 0; i < this.rainCount; i++) {
          const idx = i * 3;
          pos[idx] += windX;
          pos[idx + 1] -= fallSpeed * dt;
          if (pos[idx + 1] < 0) {
            pos[idx] = (Math.random() - 0.5) * 36;
            pos[idx + 1] = 15 + Math.random() * 5;
            pos[idx + 2] = (Math.random() - 0.5) * 36;
          }
        }
        this.rainPoints.geometry.attributes.position.needsUpdate = true;
      }
    }
  }

  dispose() {
    if (this.rainPoints) {
      this.rainPoints.geometry?.dispose();
      this.rainPoints.material?.dispose();
      this.rainPoints.parent?.remove(this.rainPoints);
      this.rainPoints = null;
    }
  }
}
