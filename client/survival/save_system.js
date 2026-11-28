// GeminIsland Survival — Offline Local Save & Settings Persistence
// Zero network/cloud dependency; safe for browser airplane mode & Android WebView lifecycle.

export const SAVE_STORAGE_KEY = "geminisland_survival_save_v1";
export const SETTINGS_STORAGE_KEY = "geminisland_settings_v1";
export const SAVE_SCHEMA_VERSION = 1;

export const DEFAULT_SETTINGS = Object.freeze({
  quality: "medium", // "low" | "medium" | "high"
  resolutionScale: "auto", // "auto" | "0.75" | "1.0"
  shadows: true,
  targetFps: 60, // 30 | 60
  fov: 68,
  lookSensitivity: 1.0,
  invertY: false,
  masterVol: 0.75,
  sfxVol: 0.85,
  ambienceVol: 0.55,
  muted: false,
  touchControls: "auto", // "auto" | "always" | "off"
  uiScale: 1.0,
});

export function sanitizeSettings(raw) {
  const src = raw && typeof raw === "object" ? raw : {};
  const quality = ["low", "medium", "high"].includes(src.quality) ? src.quality : DEFAULT_SETTINGS.quality;
  const resolutionScale = ["auto", "0.75", "1.0"].includes(String(src.resolutionScale))
    ? String(src.resolutionScale)
    : DEFAULT_SETTINGS.resolutionScale;
  const targetFps = Number(src.targetFps) === 30 ? 30 : 60;
  const fov = Math.max(52, Math.min(86, Number(src.fov) || DEFAULT_SETTINGS.fov));
  const lookSensitivity = Math.max(0.35, Math.min(2.5, Number(src.lookSensitivity) || 1.0));
  const touchControls = ["auto", "always", "off"].includes(src.touchControls)
    ? src.touchControls
    : "auto";
  const uiScale = Math.max(0.85, Math.min(1.2, Number(src.uiScale) || 1.0));
  return {
    quality,
    resolutionScale,
    shadows: typeof src.shadows === "boolean" ? src.shadows : true,
    targetFps,
    fov,
    lookSensitivity,
    invertY: Boolean(src.invertY),
    masterVol: clamp01(src.masterVol, DEFAULT_SETTINGS.masterVol),
    sfxVol: clamp01(src.sfxVol, DEFAULT_SETTINGS.sfxVol),
    ambienceVol: clamp01(src.ambienceVol, DEFAULT_SETTINGS.ambienceVol),
    muted: Boolean(src.muted),
    touchControls,
    uiScale,
  };
}

function clamp01(val, fallback) {
  const n = Number(val);
  if (!Number.isFinite(n)) return fallback;
  return Math.max(0, Math.min(1, n));
}

export function loadSettings() {
  try {
    if (typeof localStorage !== "undefined") {
      const raw = localStorage.getItem(SETTINGS_STORAGE_KEY);
      if (raw) {
        return sanitizeSettings(JSON.parse(raw));
      }
    }
  } catch {
    // Fall back cleanly
  }
  return { ...DEFAULT_SETTINGS };
}

export function saveSettings(settings) {
  const clean = sanitizeSettings(settings);
  try {
    if (typeof localStorage !== "undefined") {
      localStorage.setItem(SETTINGS_STORAGE_KEY, JSON.stringify(clean));
    }
  } catch {
    // Ignore storage quota errors
  }
  return clean;
}

export function loadSavedGame() {
  try {
    if (typeof localStorage === "undefined") return null;
    const raw = localStorage.getItem(SAVE_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== "object") return null;
    if (parsed.schemaVersion !== SAVE_SCHEMA_VERSION) return null;
    if (!parsed.player || !Array.isArray(parsed.inventory)) return null;
    return parsed;
  } catch {
    return null;
  }
}

export function writeSavedGame(snapshot) {
  if (!snapshot || typeof snapshot !== "object") return false;
  try {
    if (typeof localStorage === "undefined") return false;
    const payload = {
      ...snapshot,
      schemaVersion: SAVE_SCHEMA_VERSION,
      savedAt: Date.now(),
    };
    localStorage.setItem(SAVE_STORAGE_KEY, JSON.stringify(payload));
    return true;
  } catch {
    return false;
  }
}

export function deleteSavedGame() {
  try {
    if (typeof localStorage !== "undefined") {
      localStorage.removeItem(SAVE_STORAGE_KEY);
    }
    return true;
  } catch {
    return false;
  }
}

export function getSaveSummary() {
  const save = loadSavedGame();
  if (!save) return null;
  return {
    day: Math.max(1, Number(save.world?.day) || 1),
    timeHours: Number(save.world?.timeHours) || 8.5,
    weather: String(save.world?.weather || "clear"),
    biomeName: String(save.player?.lastBiomeName || "Landing Beach"),
    health: Math.round(Number(save.player?.health) || 100),
    structuresCount: Array.isArray(save.structures) ? save.structures.length : 0,
    savedAt: Number(save.savedAt) || Date.now(),
  };
}
