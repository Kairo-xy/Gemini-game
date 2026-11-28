import "./survival/ui.css";
import { createMeadowWorldEngine } from "./voxel/meadow_engine.js";
import { createCharacterBuilderController } from "./character_builder.js";
import { SurvivalAudio } from "./survival/audio.js";
import { DayNightWeatherSystem } from "./survival/day_night_weather.js";
import { generateSurvivalWorldSnapshot } from "./survival/world_data.js";
import { ResourceNodeManager } from "./survival/world_data.js";
import { WildlifeManager } from "./survival/wildlife.js";
import { BuildingSystem } from "./survival/building.js";
import { SurvivalGameController } from "./survival/survival_state.js";
import { SurvivalUI } from "./survival/ui.js";

const worldCanvas = document.getElementById("world-canvas");
const avatarDialog = document.getElementById("avatar-dialog");

// Register offline-first Service Worker cleanly when served over HTTP(S)
if (
  typeof navigator !== "undefined" &&
  "serviceWorker" in navigator &&
  (location.protocol === "https:" || location.protocol === "http:")
) {
  window.addEventListener("load", () => {
    navigator.serviceWorker.register("./sw.js").catch(() => {
      // Non-fatal in unsupported embedded WebViews
    });
  });
}

let survivalCtrl = null;
let characterBuilder = null;

const engine = createMeadowWorldEngine(
  worldCanvas,
  {
    onPointerUnlock() {
      // Keep survival walk active or pause cleanly only if player explicitly presses Escape while playing without modal
    },
    onSurvivalPrimaryAction() {
      survivalCtrl?.performPrimaryAction();
    },
  },
  { survivalMode: true },
);

// Build deterministic offline survival island
const snapshot = generateSurvivalWorldSnapshot();
engine.applyWorldSnapshot(snapshot);
engine.setCameraPose({
  tx: 0,
  tz: -4,
  zoom: 0.78,
  az: 0.65,
  el: 0.56,
  instant: true,
});

const envHandles = engine.getEnvironmentHandles();
const audio = new SurvivalAudio();
const dayWeather = new DayNightWeatherSystem(envHandles);
const resourceNodes = new ResourceNodeManager(envHandles.scene, engine.getGroundHeightAt, engine.getInlandMarginAt);
const wildlife = new WildlifeManager(envHandles.scene, engine.getGroundHeightAt, engine.getInlandMarginAt);
const building = new BuildingSystem(envHandles.scene, engine.getGroundHeightAt, engine.getInlandMarginAt);

const ui = new SurvivalUI({
  onOpenAvatarCustomizer: () => {
    engine.releaseWalkPointerLock?.();
    engine.setFirstPersonInputEnabled?.(false);
    characterBuilder?.open(engine.getLocalAppearance?.());
  },
  getEngine: () => engine,
});

survivalCtrl = new SurvivalGameController({
  engine,
  audio,
  dayWeather,
  resourceNodes,
  wildlife,
  building,
  ui,
});

ui.attachController(survivalCtrl);
survivalCtrl.applySettings(survivalCtrl.settings);
ui.syncScreens(survivalCtrl);

// Combine resource node and player-built structure colliders into walk physics
engine.setSurvivalColliderProvider((x, z) => {
  let [nx, nz] = resourceNodes.resolvePlayerCollision(x, z);
  [nx, nz] = building.resolvePlayerCollision(nx, nz);
  return [nx, nz];
});

// Drive complete survival simulation from the engine's frame loop
engine.setSurvivalTickCallback((dt, t) => {
  survivalCtrl.step(dt, t);
});

// Local-only Survivor Appearance Customizer (persisted in localStorage)
characterBuilder = createCharacterBuilderController({
  dialogEl: avatarDialog,
  onChange(app) {
    engine.setLocalAppearance?.(app);
  },
  onSave(app) {
    engine.setLocalAppearance?.(app);
    ui.showToast("Survivor look saved.");
  },
});

avatarDialog?.addEventListener("close", () => {
  if (survivalCtrl.mode === "playing") {
    engine.setFirstPersonInputEnabled?.(true);
  }
});

// Desktop & hardware keyboard shortcuts
window.addEventListener("keydown", (e) => {
  const tag = document.activeElement?.tagName;
  if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") return;
  if (document.querySelector("dialog[open]")) return;

  const code = e.code;

  // Digit 1..8 selects hotbar slots when playing
  if (!e.repeat && code >= "Digit1" && code <= "Digit8") {
    if (survivalCtrl.mode === "playing") {
      survivalCtrl.selectHotbarSlot(Number(code.slice(-1)) - 1);
    }
    return;
  }

  if (code === "Escape") {
    if (survivalCtrl.mode === "paused" && survivalCtrl.activeModal) {
      e.preventDefault();
      survivalCtrl.resumeGame();
    } else if (survivalCtrl.mode === "playing") {
      if (building.activeBuildKind || building.demolishMode) {
        e.preventDefault();
        building.setBuildPreview(null);
        building.setDemolishMode(false);
        ui.renderHotbar(survivalCtrl);
      } else {
        e.preventDefault();
        survivalCtrl.pauseGame("pause");
      }
    }
    return;
  }

  if (e.repeat) return;

  if (code === "Tab" || code === "KeyI") {
    if (survivalCtrl.mode === "playing" || survivalCtrl.activeModal === "inventory") {
      e.preventDefault();
      survivalCtrl.openModal("inventory");
    }
    return;
  }
  if (code === "KeyC") {
    if (survivalCtrl.mode === "playing" || survivalCtrl.activeModal === "crafting") {
      e.preventDefault();
      survivalCtrl.openModal("crafting");
    }
    return;
  }
  if (code === "KeyB") {
    if (survivalCtrl.mode === "playing" || survivalCtrl.activeModal === "build") {
      e.preventDefault();
      survivalCtrl.openModal("build");
    }
    return;
  }
  if (code === "KeyM") {
    if (survivalCtrl.mode === "playing" || survivalCtrl.activeModal === "map") {
      e.preventDefault();
      survivalCtrl.openModal("map");
    }
    return;
  }
  if (code === "KeyJ") {
    if (survivalCtrl.mode === "playing" || survivalCtrl.activeModal === "journal") {
      e.preventDefault();
      survivalCtrl.openModal("journal");
    }
    return;
  }
  if (code === "KeyP") {
    if (survivalCtrl.mode === "playing") {
      e.preventDefault();
      survivalCtrl.pauseGame("pause");
    } else if (survivalCtrl.mode === "paused") {
      e.preventDefault();
      survivalCtrl.resumeGame();
    }
    return;
  }

  if (survivalCtrl.mode !== "playing") return;

  if (code === "KeyE") {
    e.preventDefault();
    survivalCtrl.performInteractAction();
  } else if (code === "KeyF") {
    e.preventDefault();
    survivalCtrl.performPrimaryAction();
  } else if (code === "KeyR") {
    if (building.activeBuildKind) {
      e.preventDefault();
      building.rotatePreview();
      audio.playUiClick();
    }
  } else if (code === "KeyX" || code === "ControlLeft" || code === "ControlRight") {
    e.preventDefault();
    survivalCtrl.toggleCrouch();
  }
});

// Autosave reliably when switching apps on Android or closing browser tab
document.addEventListener("visibilitychange", () => {
  if (document.visibilityState === "hidden") {
    survivalCtrl.saveNow();
  }
});
window.addEventListener("pagehide", () => {
  survivalCtrl.saveNow();
});
window.addEventListener("beforeunload", () => {
  survivalCtrl.saveNow();
});

window.__geminIslandEngine = engine;
window.__geminIslandSurvival = survivalCtrl;
window.__geminIslandCam = () => engine.getCameraState();
