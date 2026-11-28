// GeminIsland Survival — Complete HUD, Main Menu, Mobile Touch Controls & Modal Suite
import { ITEMS, BUILDABLES, RECIPES, ITEM_CATEGORIES, getItemSvg } from "./items_and_recipes.js";
import { BIOMES, POIS, LORE_ENTRIES } from "./world_data.js";
import { OBJECTIVE_CHAPTERS } from "./survival_state.js";
import { DEFAULT_SETTINGS, getSaveSummary, writeSavedGame } from "./save_system.js";
import { getIslandInlandMargin } from "../voxel/meadow_engine.js";

const HUD_ICONS = {
  heart: `<svg viewBox="0 0 24 24" fill="currentColor"><path d="M12 21s-7.5-4.6-9.6-9.1C.8 8.3 3 4.5 6.8 4.5c2.1 0 3.9 1.1 5.2 2.8 1.3-1.7 3.1-2.8 5.2-2.8 3.8 0 6 3.8 4.4 7.4C19.5 16.4 12 21 12 21Z"/></svg>`,
  food: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M18 4c-3.5 0-6 2.5-6 6v10M6 4v5c0 2 1.5 3.5 3 3.5V20"/></svg>`,
  water: `<svg viewBox="0 0 24 24" fill="currentColor"><path d="M12 2.5C12 2.5 5 10.6 5 15.2A7 7 0 0 0 19 15.2C19 10.6 12 2.5 12 2.5Z"/></svg>`,
  stamina: `<svg viewBox="0 0 24 24" fill="currentColor"><polygon points="13,2 4,14 11,14 10,22 20,10 13,10"/></svg>`,
  bag: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="4" y="7" width="16" height="14" rx="3"/><path d="M9 7V5a3 3 0 0 1 6 0v2"/></svg>`,
  craft: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.7-3.7a6 6 0 0 1-7.9 7.9l-6.9 6.9a2.1 2.1 0 0 1-3-3l6.9-6.9a6 6 0 0 1 7.9-7.9l-3.7 3.7Z"/></svg>`,
  build: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M3 10.5L12 3l9 7.5V20a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1v-9.5Z"/><path d="M9 21v-7h6v7"/></svg>`,
  map: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polygon points="3,6 9,3 15,6 21,3 21,18 15,21 9,18 3,21"/><line x1="9" y1="3" x2="9" y2="18"/><line x1="15" y1="6" x2="15" y2="21"/></svg>`,
  journal: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20"/><path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2Z"/></svg>`,
  pause: `<svg viewBox="0 0 24 24" fill="currentColor"><rect x="6" y="4" width="4" height="16" rx="1"/><rect x="14" y="4" width="4" height="16" rx="1"/></svg>`,
  strike: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><path d="M14.5 4.5l5 5-9.5 9.5H5v-5L14.5 4.5Z"/></svg>`,
};

function escapeHtml(s) {
  return String(s ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

export class SurvivalUI {
  constructor({ onOpenAvatarCustomizer, getEngine }) {
    this.onOpenAvatarCustomizer = onOpenAvatarCustomizer;
    this.getEngine = getEngine;
    this.ctrl = null;

    this.selectedInvIdx = 0;
    this.craftCategory = "all";
    this.invCategory = "all";
    this.confirmNewGameOpen = false;
    this.touchSprintLocked = false;
    this.toastTimeout = null;
    this.lastHudSync = 0;

    this._buildDom();
  }

  attachController(ctrl) {
    this.ctrl = ctrl;
    this.syncScreens(ctrl);
  }

  _buildDom() {
    this.root = document.createElement("div");
    this.root.className = "surv-root";
    document.body.appendChild(this.root);

    this.root.innerHTML = `
      <!-- Main Menu -->
      <section id="surv-menu" class="surv-menu-overlay" aria-label="Main menu">
        <div class="surv-menu-card">
          <div class="surv-menu-kicker">Offline Survival Adventure</div>
          <h1 class="surv-menu-title">GeminIsland</h1>
          <p class="surv-menu-sub">Stranded on a wild voxel island. Forage food, purify water, craft tools, build shelter, hunt wildlife, and uncover the ruins.</p>
          <div id="surv-save-summary" class="surv-save-summary surv-hidden"></div>
          <div class="surv-btn-stack">
            <button type="button" id="menu-continue-btn" class="surv-btn surv-btn-primary surv-hidden">Continue Survival</button>
            <button type="button" id="menu-newgame-btn" class="surv-btn surv-btn-primary">Start New Survival</button>
            <button type="button" id="menu-avatar-btn" class="surv-btn">Customize Survivor</button>
            <button type="button" id="menu-settings-btn" class="surv-btn">Settings &amp; Controls</button>
            <button type="button" id="menu-guide-btn" class="surv-btn">Survival Guide</button>
          </div>
          <div id="menu-confirm-new" class="surv-detail-box surv-hidden">
            <div style="font-size:0.84rem;">Start a fresh survival game? Your existing local save will be replaced.</div>
            <div style="display:flex;gap:8px;">
              <button type="button" id="confirm-new-yes" class="surv-btn surv-btn-danger surv-btn-sm" style="flex:1;">Overwrite &amp; Start</button>
              <button type="button" id="confirm-new-no" class="surv-btn surv-btn-sm" style="flex:1;">Cancel</button>
            </div>
          </div>
        </div>
      </section>

      <!-- Hurt flash -->
      <div id="surv-hurt-flash" class="surv-hurt-flash surv-hidden"></div>

      <!-- In-Game HUD -->
      <div id="surv-hud" class="surv-hud surv-hidden">
        <!-- Vitals Top-Left -->
        <div class="surv-vitals-panel" aria-label="Player vitals">
          <div class="surv-bar-row">
            <span class="surv-bar-ico" style="color:#eb6358;">${HUD_ICONS.heart}</span>
            <div class="surv-bar-track"><div id="bar-hp" class="surv-bar-fill" style="width:100%;background:#e0574d;"></div></div>
            <span id="val-hp" class="surv-bar-val">100</span>
          </div>
          <div class="surv-bar-row">
            <span class="surv-bar-ico" style="color:#e6a842;">${HUD_ICONS.food}</span>
            <div class="surv-bar-track"><div id="bar-hunger" class="surv-bar-fill" style="width:90%;background:#e6a842;"></div></div>
            <span id="val-hunger" class="surv-bar-val">90</span>
          </div>
          <div class="surv-bar-row">
            <span class="surv-bar-ico" style="color:#48a7e0;">${HUD_ICONS.water}</span>
            <div class="surv-bar-track"><div id="bar-thirst" class="surv-bar-fill" style="width:86%;background:#48a7e0;"></div></div>
            <span id="val-thirst" class="surv-bar-val">86</span>
          </div>
          <div class="surv-bar-row">
            <span class="surv-bar-ico" style="color:#e6c24c;">${HUD_ICONS.stamina}</span>
            <div class="surv-bar-track"><div id="bar-stamina" class="surv-bar-fill" style="width:100%;background:#e6c24c;"></div></div>
            <span id="val-stamina" class="surv-bar-val">100</span>
          </div>
          <div class="surv-meta-row">
            <span id="hud-temp" class="surv-temp-badge surv-num">22°C</span>
            <span id="hud-rest" class="surv-num">Rest 95%</span>
          </div>
          <div id="hud-status-strip" class="surv-status-strip"></div>
        </div>

        <!-- Objective Top-Center -->
        <div id="hud-objective" class="surv-objective-box" title="Open Journal [J]">
          <div id="hud-obj-title" class="surv-obj-title">Chapter I</div>
          <div id="hud-obj-step" class="surv-obj-step">Collect wood &amp; stone</div>
        </div>

        <!-- World & Quick Buttons Top-Right -->
        <div class="surv-world-panel">
          <div class="surv-clock-card">
            <div>
              <div id="hud-clock" class="surv-clock-main surv-num">Day 1 · 08:24</div>
              <div id="hud-biome" class="surv-biome-sub">Landing Beach · Clear</div>
            </div>
          </div>
          <div class="surv-quick-bar">
            <button type="button" id="qbtn-inv" class="surv-qbtn" title="Inventory [Tab]">${HUD_ICONS.bag}<span>Bag</span><kbd>Tab</kbd></button>
            <button type="button" id="qbtn-craft" class="surv-qbtn" title="Crafting [C]">${HUD_ICONS.craft}<span>Craft</span><kbd>C</kbd></button>
            <button type="button" id="qbtn-build" class="surv-qbtn" title="Build Base [B]">${HUD_ICONS.build}<span>Build</span><kbd>B</kbd></button>
            <button type="button" id="qbtn-map" class="surv-qbtn" title="Island Map [M]">${HUD_ICONS.map}<span>Map</span><kbd>M</kbd></button>
            <button type="button" id="qbtn-journal" class="surv-qbtn" title="Journal &amp; Objectives [J]">${HUD_ICONS.journal}<kbd>J</kbd></button>
            <button type="button" id="qbtn-pause" class="surv-qbtn" title="Pause [P]">${HUD_ICONS.pause}</button>
          </div>
        </div>

        <!-- Center Crosshair & Prompts -->
        <div class="surv-crosshair"></div>
        <div id="hud-target-box" class="surv-target-box surv-hidden">
          <div id="hud-target-name" class="surv-target-name"></div>
          <div id="hud-target-sub" style="font-size:0.7rem;color:var(--surv-muted);"></div>
          <div class="surv-target-hp"><div id="hud-target-hp-fill" style="width:100%;"></div></div>
        </div>
        <button type="button" id="hud-context-prompt" class="surv-context-prompt surv-hidden">
          <kbd id="hud-ctx-key">E</kbd><span id="hud-ctx-label">Interact</span>
        </button>

        <!-- Build Mode Banner -->
        <div id="hud-build-banner" class="surv-build-banner surv-hidden">
          <span id="hud-build-name" style="font-weight:700;">Placing</span>
          <button type="button" id="build-place-btn" class="surv-btn surv-btn-primary surv-btn-sm">Place</button>
          <button type="button" id="build-rotate-btn" class="surv-btn surv-btn-sm">Rotate [R]</button>
          <button type="button" id="build-cancel-btn" class="surv-btn surv-btn-sm">Cancel</button>
        </div>

        <!-- Toast -->
        <div id="surv-toast" class="surv-toast surv-hidden" role="status" aria-live="polite"></div>

        <!-- Hotbar -->
        <div id="surv-hotbar" class="surv-hotbar" role="toolbar" aria-label="Hotbar"></div>
      </div>

      <!-- Mobile Touch Controls -->
      <div id="surv-touch-layer" class="surv-touch-layer surv-hidden">
        <div id="touch-joy" class="surv-touch-joy"><div id="touch-knob" class="surv-touch-knob"></div></div>
        <button type="button" id="touch-sprint" class="surv-touch-sprint">RUN</button>
        <div class="surv-touch-actions">
          <button type="button" id="touch-crouch" class="surv-tbtn">Sneak</button>
          <button type="button" id="touch-jump" class="surv-tbtn">Jump</button>
          <button type="button" id="touch-interact" class="surv-tbtn">Use</button>
          <button type="button" id="touch-attack" class="surv-tbtn primary">${HUD_ICONS.strike}<span>Act</span></button>
        </div>
      </div>

      <!-- Modal Container -->
      <div id="surv-modal-backdrop" class="surv-modal-backdrop surv-hidden">
        <div id="surv-modal" class="surv-modal" role="dialog" aria-modal="true">
          <div class="surv-modal-head">
            <h2 id="surv-modal-title" class="surv-modal-title">Panel</h2>
            <button type="button" id="surv-modal-close" class="surv-modal-close" aria-label="Close">&times;</button>
          </div>
          <div id="surv-modal-body" class="surv-modal-body"></div>
        </div>
      </div>
    `;

    this._bindEvents();
  }

  _bindEvents() {
    const q = (id) => this.root.querySelector(`#${id}`);

    // Menu buttons
    q("menu-continue-btn").addEventListener("click", () => this.ctrl?.continueSavedGame());
    q("menu-newgame-btn").addEventListener("click", () => {
      if (getSaveSummary()) {
        q("menu-confirm-new").classList.remove("surv-hidden");
      } else {
        this.ctrl?.startNewGame();
      }
    });
    q("confirm-new-yes").addEventListener("click", () => {
      q("menu-confirm-new").classList.add("surv-hidden");
      this.ctrl?.startNewGame();
    });
    q("confirm-new-no").addEventListener("click", () => {
      q("menu-confirm-new").classList.add("surv-hidden");
    });
    q("menu-avatar-btn").addEventListener("click", () => this.onOpenAvatarCustomizer?.());
    q("menu-settings-btn").addEventListener("click", () => {
      this.ctrl.activeModal = "settings";
      this.renderModal(this.ctrl);
    });
    q("menu-guide-btn").addEventListener("click", () => {
      this.ctrl.activeModal = "guide";
      this.renderModal(this.ctrl);
    });

    // Quick HUD buttons
    q("qbtn-inv").addEventListener("click", () => this.ctrl?.openModal("inventory"));
    q("qbtn-craft").addEventListener("click", () => this.ctrl?.openModal("crafting"));
    q("qbtn-build").addEventListener("click", () => this.ctrl?.openModal("build"));
    q("qbtn-map").addEventListener("click", () => this.ctrl?.openModal("map"));
    q("qbtn-journal").addEventListener("click", () => this.ctrl?.openModal("journal"));
    q("qbtn-pause").addEventListener("click", () => this.ctrl?.openModal("pause"));
    q("hud-objective").addEventListener("click", () => this.ctrl?.openModal("journal"));
    q("hud-context-prompt").addEventListener("click", () => this.ctrl?.performInteractAction());

    // Build banner buttons
    q("build-place-btn").addEventListener("click", () => this.ctrl?.tryConfirmBuild());
    q("build-rotate-btn").addEventListener("click", () => this.ctrl?.building.rotatePreview());
    q("build-cancel-btn").addEventListener("click", () => {
      this.ctrl?.building.setBuildPreview(null);
      this.ctrl?.building.setDemolishMode(false);
    });

    // Modal close
    q("surv-modal-close").addEventListener("click", () => this._closeModal());
    q("surv-modal-backdrop").addEventListener("click", (e) => {
      if (e.target === q("surv-modal-backdrop") && this.ctrl?.mode !== "dead") {
        this._closeModal();
      }
    });

    // Mobile Virtual Joystick
    const joy = q("touch-joy");
    const knob = q("touch-knob");
    let joyPtrId = null;
    const updateJoy = (clientX, clientY) => {
      const rect = joy.getBoundingClientRect();
      const cx = rect.left + rect.width * 0.5;
      const cy = rect.top + rect.height * 0.5;
      const maxR = rect.width * 0.36;
      const dx = clientX - cx;
      const dy = clientY - cy;
      const dist = Math.hypot(dx, dy);
      const clamped = Math.min(maxR, dist);
      const ang = Math.atan2(dy, dx);
      const nx = dist > 2 ? (Math.cos(ang) * clamped) / maxR : 0;
      const ny = dist > 2 ? (Math.sin(ang) * clamped) / maxR : 0;
      knob.style.transform = `translate(${nx * maxR}px, ${ny * maxR}px)`;
      this.getEngine()?.setJoystickInput(nx, -ny, this.touchSprintLocked);
    };
    joy.addEventListener("pointerdown", (e) => {
      e.preventDefault();
      e.stopPropagation();
      joyPtrId = e.pointerId;
      try { joy.setPointerCapture(e.pointerId); } catch {}
      this.ctrl?.audio.unlock();
      updateJoy(e.clientX, e.clientY);
    });
    joy.addEventListener("pointermove", (e) => {
      if (e.pointerId !== joyPtrId) return;
      updateJoy(e.clientX, e.clientY);
    });
    const resetJoy = (e) => {
      if (e.pointerId !== joyPtrId) return;
      joyPtrId = null;
      knob.style.transform = "translate(0px, 0px)";
      this.getEngine()?.setJoystickInput(0, 0, false);
    };
    joy.addEventListener("pointerup", resetJoy);
    joy.addEventListener("pointercancel", resetJoy);

    // Touch action buttons
    q("touch-sprint").addEventListener("click", (e) => {
      e.stopPropagation();
      this.touchSprintLocked = !this.touchSprintLocked;
      q("touch-sprint").classList.toggle("is-on", this.touchSprintLocked);
    });
    q("touch-jump").addEventListener("pointerdown", (e) => {
      e.preventDefault();
      e.stopPropagation();
      this.ctrl?.audio.unlock();
      this.getEngine()?.triggerJump?.();
    });
    q("touch-crouch").addEventListener("click", (e) => {
      e.stopPropagation();
      this.ctrl?.toggleCrouch();
    });
    q("touch-interact").addEventListener("click", (e) => {
      e.stopPropagation();
      this.ctrl?.performInteractAction();
    });
    q("touch-attack").addEventListener("pointerdown", (e) => {
      e.preventDefault();
      e.stopPropagation();
      this.ctrl?.performPrimaryAction();
    });
  }

  _closeModal() {
    if (!this.ctrl) return;
    if (this.ctrl.mode === "menu") {
      this.ctrl.activeModal = null;
      this.root.querySelector("#surv-modal-backdrop").classList.add("surv-hidden");
      return;
    }
    this.ctrl.resumeGame();
  }

  syncTouchCrouch(isOn) {
    this.root.querySelector("#touch-crouch")?.classList.toggle("is-on", Boolean(isOn));
  }

  applySettingsToDom(settings) {
    const hud = this.root.querySelector("#surv-hud");
    if (hud) {
      hud.style.zoom = String(settings.uiScale || 1.0);
    }
    this._syncTouchVisibility(settings);
  }

  _syncTouchVisibility(settings) {
    const layer = this.root.querySelector("#surv-touch-layer");
    if (!layer) return;
    const isPlaying = this.ctrl?.mode === "playing";
    const coarse = Boolean(window.matchMedia?.("(pointer: coarse)")?.matches) || navigator.maxTouchPoints > 0;
    const show =
      isPlaying &&
      (settings.touchControls === "always" || (settings.touchControls === "auto" && coarse));
    layer.classList.toggle("surv-hidden", !show);
  }

  showToast(message) {
    const el = this.root.querySelector("#surv-toast");
    if (!el) return;
    el.textContent = message;
    el.classList.remove("surv-hidden");
    clearTimeout(this.toastTimeout);
    this.toastTimeout = setTimeout(() => {
      el.classList.add("surv-hidden");
    }, 3400);
  }

  setContextPrompt(prompt, targetInfo = null) {
    const btn = this.root.querySelector("#hud-context-prompt");
    if (btn) {
      if (prompt) {
        btn.classList.remove("surv-hidden");
        this.root.querySelector("#hud-ctx-key").textContent = prompt.key || "E";
        this.root.querySelector("#hud-ctx-label").textContent = prompt.label || "Interact";
      } else {
        btn.classList.add("surv-hidden");
      }
    }
    const tBox = this.root.querySelector("#hud-target-box");
    if (tBox) {
      if (targetInfo) {
        tBox.classList.remove("surv-hidden");
        this.root.querySelector("#hud-target-name").textContent = targetInfo.name;
        this.root.querySelector("#hud-target-sub").textContent = targetInfo.sub || "";
        const pct = Math.max(0, Math.min(100, (targetInfo.hp / Math.max(1, targetInfo.maxHp)) * 100));
        this.root.querySelector("#hud-target-hp-fill").style.width = `${pct}%`;
      } else {
        tBox.classList.add("surv-hidden");
      }
    }
  }

  syncScreens(ctrl) {
    const menu = this.root.querySelector("#surv-menu");
    const hud = this.root.querySelector("#surv-hud");
    const modalBack = this.root.querySelector("#surv-modal-backdrop");

    if (ctrl.mode === "menu") {
      menu.classList.remove("surv-hidden");
      hud.classList.add("surv-hidden");
      const summary = getSaveSummary();
      const sumBox = this.root.querySelector("#surv-save-summary");
      const contBtn = this.root.querySelector("#menu-continue-btn");
      const newBtn = this.root.querySelector("#menu-newgame-btn");
      if (summary) {
        contBtn.classList.remove("surv-hidden");
        newBtn.classList.remove("surv-btn-primary");
        sumBox.classList.remove("surv-hidden");
        const hh = Math.floor(summary.timeHours) % 24;
        const mm = Math.floor((summary.timeHours - Math.floor(summary.timeHours)) * 60);
        const clk = `${String(hh).padStart(2, "0")}:${String(mm).padStart(2, "0")}`;
        sumBox.innerHTML = `<strong>Saved Survivor · Day ${summary.day} (${clk})</strong><span>${escapeHtml(summary.biomeName)} · HP ${summary.health}% · ${summary.structuresCount} structures</span>`;
      } else {
        contBtn.classList.add("surv-hidden");
        newBtn.classList.add("surv-btn-primary");
        sumBox.classList.add("surv-hidden");
      }
      if (ctrl.activeModal) {
        this.renderModal(ctrl);
      } else {
        modalBack.classList.add("surv-hidden");
      }
    } else {
      menu.classList.add("surv-hidden");
      hud.classList.remove("surv-hidden");
      if (ctrl.mode === "dead") {
        ctrl.activeModal = "dead";
        this.renderModal(ctrl);
      } else if (ctrl.mode === "paused" && ctrl.activeModal) {
        this.renderModal(ctrl);
      } else {
        modalBack.classList.add("surv-hidden");
      }
    }

    this._syncTouchVisibility(ctrl.settings);
    this.renderHotbar(ctrl);
    this.updateHud(ctrl, 1);
  }

  renderHotbar(ctrl) {
    const bar = this.root.querySelector("#surv-hotbar");
    if (!bar) return;
    let html = "";
    for (let i = 0; i < 8; i++) {
      const id = ctrl.hotbar[i];
      const slot = id ? ctrl.inventory.find((s) => s.id === id) : null;
      const def = slot ? ITEMS[slot.id] : null;
      const totalQty = slot ? ctrl.countItem(slot.id) : 0;
      const sel = i === ctrl.selectedHotbarIdx ? "is-selected" : "";
      const durPct =
        slot && typeof slot.durability === "number" && slot.maxDurability
          ? Math.max(0, Math.min(100, (slot.durability / slot.maxDurability) * 100))
          : null;
      const badgeText =
        slot?.id === "water_container"
          ? `${slot.charges || 0}/4`
          : totalQty > 1
            ? String(totalQty)
            : "";

      html += `<button type="button" class="surv-hot-slot ${sel}" data-hot-idx="${i}" title="${def ? escapeHtml(def.name) : `Empty Slot ${i + 1}`}">
        <span class="surv-hot-num">${i + 1}</span>
        ${def ? getItemSvg(def.id) : ""}
        ${badgeText ? `<span class="surv-hot-qty">${badgeText}</span>` : ""}
        ${durPct !== null ? `<div class="surv-hot-dur"><div style="width:${durPct}%;"></div></div>` : ""}
      </button>`;
    }
    bar.innerHTML = html;
    bar.querySelectorAll("[data-hot-idx]").forEach((btn) => {
      btn.addEventListener("click", (e) => {
        e.stopPropagation();
        const idx = Number(btn.dataset.hotIdx);
        this.ctrl?.selectHotbarSlot(idx);
      });
    });
  }

  updateHud(ctrl, dt) {
    const now = performance.now();
    this.root.querySelector("#surv-hurt-flash").classList.toggle("surv-hidden", ctrl.hurtBannerTimer <= 0);

    // Build banner
    const buildBanner = this.root.querySelector("#surv-build-banner");
    if (ctrl.building.activeBuildKind) {
      buildBanner.classList.remove("surv-hidden");
      const def = BUILDABLES[ctrl.building.activeBuildKind];
      this.root.querySelector("#hud-build-name").textContent = `Placing: ${def?.name || ""}`;
    } else if (ctrl.building.demolishMode) {
      buildBanner.classList.remove("surv-hidden");
      this.root.querySelector("#hud-build-name").textContent = "Demolish Mode — Click structure to remove";
    } else {
      buildBanner.classList.add("surv-hidden");
    }

    if (now - this.lastHudSync < 140 && dt < 0.5) return;
    this.lastHudSync = now;

    const setBar = (id, val) => {
      const pct = Math.max(0, Math.min(100, Math.round(val)));
      this.root.querySelector(`#bar-${id}`).style.width = `${pct}%`;
      this.root.querySelector(`#val-${id}`).textContent = String(pct);
    };
    setBar("hp", ctrl.health);
    setBar("hunger", ctrl.hunger);
    setBar("thirst", ctrl.thirst);
    setBar("stamina", ctrl.stamina);

    const tempEl = this.root.querySelector("#hud-temp");
    const tRounded = Math.round(ctrl.temperature);
    tempEl.textContent = `${tRounded}°C`;
    tempEl.className = "surv-temp-badge surv-num";
    if (tRounded < 12) tempEl.classList.add("surv-temp-cold");
    else if (tRounded > 34) tempEl.classList.add("surv-temp-hot");

    this.root.querySelector("#hud-rest").textContent = `Rest ${Math.round(ctrl.rest)}%`;

    const tags = [];
    if (ctrl.isSheltered) tags.push({ txt: "Sheltered", warn: false });
    if (ctrl.building.isNearLitCampfire(this.getEngine()?.getPlayerPose?.()?.x || 0, this.getEngine()?.getPlayerPose?.()?.z || 0, 6.2)) {
      tags.push({ txt: "Warm Fire", warn: false });
    }
    if (ctrl.isCrouching) tags.push({ txt: "Stealth", warn: false });
    if (ctrl.isWet) tags.push({ txt: "Wet", warn: true });
    if (ctrl.hunger < 20) tags.push({ txt: "Hungry", warn: true });
    if (ctrl.thirst < 20) tags.push({ txt: "Thirsty", warn: true });
    if (tRounded < 11) tags.push({ txt: "Freezing", warn: true });

    this.root.querySelector("#hud-status-strip").innerHTML = tags
      .map((tg) => `<span class="surv-status-tag ${tg.warn ? "warn" : ""}">${tg.txt}</span>`)
      .join("");

    this.root.querySelector("#hud-clock").textContent = `Day ${ctrl.dayWeather.day} · ${ctrl.dayWeather.getClockString()} (${ctrl.dayWeather.getPhaseLabel()})`;
    this.root.querySelector("#hud-biome").textContent = `${ctrl.lastBiomeName} · ${ctrl.dayWeather.getWeatherLabel()}`;

    const prog = ctrl.getActiveChapter();
    const pendingStep = prog.chapter.steps.find((s) => !s.check(ctrl)) || prog.chapter.steps[prog.chapter.steps.length - 1];
    this.root.querySelector("#hud-obj-title").textContent = `${prog.chapter.title} (${prog.doneCount}/${prog.total})`;
    this.root.querySelector("#hud-obj-step").textContent = prog.allComplete
      ? "All survival chapters mastered! Continue building & exploring."
      : pendingStep.text;
  }

  // ---------------- Modals ----------------

  renderModal(ctrl) {
    const backdrop = this.root.querySelector("#surv-modal-backdrop");
    const modal = this.root.querySelector("#surv-modal");
    const titleEl = this.root.querySelector("#surv-modal-title");
    const bodyEl = this.root.querySelector("#surv-modal-body");
    const closeBtn = this.root.querySelector("#surv-modal-close");

    backdrop.classList.remove("surv-hidden");
    modal.classList.remove("narrow");
    closeBtn.classList.remove("surv-hidden");

    const m = ctrl.activeModal;
    if (m === "inventory") {
      titleEl.textContent = `Backpack & Equipment (${ctrl.inventory.length}/${ctrl.getMaxSlots()} slots)`;
      this._renderInventoryModal(ctrl, bodyEl);
    } else if (m === "crafting") {
      titleEl.textContent = "Crafting & Recipes";
      this._renderCraftingModal(ctrl, bodyEl);
    } else if (m === "build" || m === "building") {
      titleEl.textContent = "Base Building & Stations";
      this._renderBuildModal(ctrl, bodyEl);
    } else if (m === "map") {
      titleEl.textContent = "Island Map & Discoveries";
      this._renderMapModal(ctrl, bodyEl);
    } else if (m === "journal") {
      titleEl.textContent = "Survival Journal & Lore";
      this._renderJournalModal(ctrl, bodyEl);
    } else if (m === "campfire" || m === "furnace" || m === "purifier") {
      titleEl.textContent = ctrl.activeStation?.def?.name || "Station";
      modal.classList.add("narrow");
      this._renderStationModal(ctrl, bodyEl, m);
    } else if (m === "storage") {
      titleEl.textContent = "Storage Crate";
      this._renderStorageModal(ctrl, bodyEl);
    } else if (m === "sleep") {
      titleEl.textContent = "Rest & Sleep";
      modal.classList.add("narrow");
      this._renderSleepModal(ctrl, bodyEl);
    } else if (m === "settings") {
      titleEl.textContent = "Settings & Save Management";
      modal.classList.add("narrow");
      this._renderSettingsModal(ctrl, bodyEl);
    } else if (m === "guide") {
      titleEl.textContent = "Island Survival Guide & Controls";
      this._renderGuideModal(bodyEl);
    } else if (m === "pause") {
      titleEl.textContent = "Game Paused";
      modal.classList.add("narrow");
      this._renderPauseModal(ctrl, bodyEl);
    } else if (m === "dead") {
      titleEl.textContent = "You Collapsed";
      modal.classList.add("narrow");
      closeBtn.classList.add("surv-hidden");
      this._renderDeathModal(ctrl, bodyEl);
    }
  }

  _renderInventoryModal(ctrl, bodyEl) {
    const cats = [["all", "All"], ["resource", "Materials"], ["food", "Food"], ["water", "Water & Meds"], ["tool", "Tools"], ["weapon", "Weapons"], ["gear", "Gear"]];
    const filtered = ctrl.inventory
      .map((slot, idx) => ({ slot, idx, def: ITEMS[slot.id] }))
      .filter((x) => x.def && (this.invCategory === "all" || x.def.category === this.invCategory));

    if (this.selectedInvIdx >= ctrl.inventory.length) {
      this.selectedInvIdx = Math.max(0, ctrl.inventory.length - 1);
    }
    const selSlot = ctrl.inventory[this.selectedInvIdx];
    const selDef = selSlot ? ITEMS[selSlot.id] : null;

    bodyEl.innerHTML = `
      <div class="surv-tabs">
        ${cats.map(([cid, lbl]) => `<button type="button" class="surv-tab ${this.invCategory === cid ? "is-active" : ""}" data-inv-cat="${cid}">${lbl}</button>`).join("")}
      </div>
      <div class="surv-split">
        <div>
          <div class="surv-inv-grid">
            ${
              filtered.length
                ? filtered
                    .map(({ slot, idx, def }) => {
                      const badge =
                        slot.id === "water_container"
                          ? `${slot.charges || 0}/4`
                          : slot.qty > 1
                            ? slot.qty
                            : "";
                      return `<button type="button" class="surv-inv-cell ${idx === this.selectedInvIdx ? "is-active" : ""}" data-inv-idx="${idx}" title="${escapeHtml(def.name)}">
                        ${getItemSvg(def.id)}
                        ${badge ? `<span class="surv-hot-qty">${badge}</span>` : ""}
                      </button>`;
                    })
                    .join("")
                : `<div style="grid-column:1/-1;color:var(--surv-muted);padding:16px;">No items in this category yet.</div>`
            }
          </div>
          <div style="margin-top:12px;display:flex;gap:10px;flex-wrap:wrap;font-size:0.8rem;color:var(--surv-muted);">
            <span>Armor: <strong style="color:var(--surv-ink);">${ctrl.equipped.armor ? escapeHtml(ITEMS[ctrl.equipped.armor.id]?.name) : "None"}</strong></span>
            <span>Pack: <strong style="color:var(--surv-ink);">${ctrl.equipped.pack ? escapeHtml(ITEMS[ctrl.equipped.pack.id]?.name) : "Standard"}</strong></span>
          </div>
        </div>
        <div class="surv-detail-box">
          ${
            selDef
              ? `
                <div style="display:flex;align-items:center;gap:10px;">
                  <div style="width:42px;height:42px;">${getItemSvg(selDef.id)}</div>
                  <div>
                    <div style="font-weight:750;">${escapeHtml(selDef.name)}</div>
                    <div style="font-size:0.76rem;color:var(--surv-muted);">${escapeHtml(ITEM_CATEGORIES[selDef.category] || selDef.category)} · Qty ${selSlot.qty}</div>
                  </div>
                </div>
                <div style="font-size:0.83rem;line-height:1.45;color:var(--surv-muted);">${escapeHtml(selDef.desc)}</div>
                ${
                  typeof selSlot.durability === "number"
                    ? `<div style="font-size:0.78rem;" class="surv-num">Durability: ${selSlot.durability} / ${selSlot.maxDurability}</div>`
                    : ""
                }
                ${
                  selDef.id === "water_container"
                    ? `<div style="font-size:0.78rem;" class="surv-num">Water Charges: ${selSlot.charges || 0} / 4 (${selSlot.clean === false ? "Untreated" : "Purified"})</div>`
                    : ""
                }
                <div style="display:flex;flex-direction:column;gap:7px;margin-top:4px;">
                  ${
                    selDef.useLabel || selDef.category === "tool" || selDef.category === "weapon"
                      ? `<button type="button" id="inv-use-btn" class="surv-btn surv-btn-primary surv-btn-sm">${escapeHtml(selDef.useLabel || "Equip to Hotbar")}</button>`
                      : ""
                  }
                  <button type="button" id="inv-pin-btn" class="surv-btn surv-btn-sm">Pin to Active Hotbar Slot #${ctrl.selectedHotbarIdx + 1}</button>
                  <button type="button" id="inv-drop-btn" class="surv-btn surv-btn-danger surv-btn-sm">Drop 1</button>
                </div>
              `
              : `<div style="color:var(--surv-muted);font-size:0.86rem;">Select an item to inspect, use, equip, or assign to your hotbar.</div>`
          }
        </div>
      </div>
    `;

    bodyEl.querySelectorAll("[data-inv-cat]").forEach((b) =>
      b.addEventListener("click", () => {
        this.invCategory = b.dataset.invCat;
        this.renderModal(ctrl);
      }),
    );
    bodyEl.querySelectorAll("[data-inv-idx]").forEach((b) =>
      b.addEventListener("click", () => {
        this.selectedInvIdx = Number(b.dataset.invIdx);
        this.renderModal(ctrl);
      }),
    );
    bodyEl.querySelector("#inv-use-btn")?.addEventListener("click", () => {
      ctrl.useItem(this.selectedInvIdx);
      this.renderHotbar(ctrl);
      this.renderModal(ctrl);
    });
    bodyEl.querySelector("#inv-pin-btn")?.addEventListener("click", () => {
      if (selDef) {
        ctrl.pinItemToHotbar(selDef.id, ctrl.selectedHotbarIdx);
        this.showToast(`Assigned ${selDef.name} to Hotbar #${ctrl.selectedHotbarIdx + 1}`);
      }
    });
    bodyEl.querySelector("#inv-drop-btn")?.addEventListener("click", () => {
      ctrl.removeInventoryIndex(this.selectedInvIdx, 1);
      this.renderHotbar(ctrl);
      this.renderModal(ctrl);
    });
  }

  _renderCraftingModal(ctrl, bodyEl) {
    const pose = this.getEngine()?.getPlayerPose?.() || { x: 0, z: 0 };
    const nearby = ctrl.building.getNearbyStations(pose.x, pose.z, 5.2);
    const cats = [["all", "All"], ["tool", "Tools"], ["weapon", "Weapons"], ["water", "Water & Meds"], ["gear", "Armor & Pack"], ["resource", "Materials"], ["ammo", "Ammo"]];
    const list = RECIPES.filter((r) => this.craftCategory === "all" || r.category === this.craftCategory);

    bodyEl.innerHTML = `
      <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px;">
        <div class="surv-tabs">
          ${cats.map(([cid, lbl]) => `<button type="button" class="surv-tab ${this.craftCategory === cid ? "is-active" : ""}" data-craft-cat="${cid}">${lbl}</button>`).join("")}
        </div>
        <div style="font-size:0.78rem;color:var(--surv-muted);">
          Nearby Stations: ${nearby.size ? Array.from(nearby).map((s) => BUILDABLES[s]?.name || s).join(", ") : "Hand Crafting Only"}
        </div>
      </div>
      <div class="surv-recipe-list">
        ${list
          .map((r) => {
            const out = ITEMS[r.outputId];
            if (!out) return "";
            const unlocked = ctrl.unlockedRecipes.has(r.id);
            const hasStation = !r.station || nearby.has(r.station);
            const affordable = ctrl.canAfford(r.ingredients);
            const canCraft = unlocked && hasStation && affordable;
            const ings = Object.entries(r.ingredients)
              .map(([id, need]) => {
                const have = ctrl.countItem(id);
                return `<span class="surv-ing-item ${have >= need ? "ok" : "miss"}">${escapeHtml(ITEMS[id]?.name || id)} ${have}/${need}</span>`;
              })
              .join("");
            const stName = r.station ? BUILDABLES[r.station]?.name || r.station : "Hand";
            return `
              <div class="surv-recipe-card">
                <div class="surv-recipe-head">
                  ${getItemSvg(out.id)}
                  <div>
                    <div style="font-weight:720;font-size:0.92rem;">${escapeHtml(out.name)} ${r.outputQty > 1 ? `×${r.outputQty}` : ""}</div>
                    <div style="font-size:0.73rem;color:${hasStation ? "var(--surv-muted)" : "#ffaaa3"};">Station: ${escapeHtml(stName)}</div>
                  </div>
                </div>
                <div style="font-size:0.76rem;color:var(--surv-muted);line-height:1.35;">${escapeHtml(unlocked ? out.desc : r.unlockHint || "Locked blueprint")}</div>
                <div class="surv-ing-row">${ings}</div>
                <button type="button" class="surv-btn ${canCraft ? "surv-btn-primary" : ""} surv-btn-sm" data-craft-id="${r.id}" ${canCraft ? "" : "disabled"}>
                  ${!unlocked ? "Blueprint Locked" : !hasStation ? `Needs ${escapeHtml(stName)}` : affordable ? "Craft" : "Missing Materials"}
                </button>
              </div>
            `;
          })
          .join("")}
      </div>
    `;

    bodyEl.querySelectorAll("[data-craft-cat]").forEach((b) =>
      b.addEventListener("click", () => {
        this.craftCategory = b.dataset.craftCat;
        this.renderModal(ctrl);
      }),
    );
    bodyEl.querySelectorAll("[data-craft-id]").forEach((b) =>
      b.addEventListener("click", () => {
        const res = ctrl.craftRecipe(b.dataset.craftId);
        this.showToast(res.msg);
        this.renderHotbar(ctrl);
        this.renderModal(ctrl);
      }),
    );
  }

  _renderBuildModal(ctrl, bodyEl) {
    const hasWb = ctrl.hasStructure("workbench");
    const list = Object.values(BUILDABLES);

    bodyEl.innerHTML = `
      <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px;">
        <div style="font-size:0.82rem;color:var(--surv-muted);">Select a structure to preview and place in the world. ${hasWb ? "Workbench unlocked advanced stations!" : "Build a Crafter's Workbench to unlock advanced stations."}</div>
        <button type="button" id="build-demolish-btn" class="surv-btn surv-btn-danger surv-btn-sm">Demolish Structure</button>
      </div>
      <div class="surv-recipe-list">
        ${list
          .map((def) => {
            const unlocked = !def.requiresWorkbench || hasWb;
            const affordable = ctrl.canAfford(def.cost);
            const ings = Object.entries(def.cost)
              .map(([id, need]) => {
                const have = ctrl.countItem(id);
                return `<span class="surv-ing-item ${have >= need ? "ok" : "miss"}">${escapeHtml(ITEMS[id]?.name || id)} ${have}/${need}</span>`;
              })
              .join("");
            return `
              <div class="surv-recipe-card">
                <div class="surv-recipe-head">
                  ${getItemSvg(def.id)}
                  <div>
                    <div style="font-weight:720;font-size:0.92rem;">${escapeHtml(def.name)}</div>
                    <div style="font-size:0.73rem;color:var(--surv-muted);text-transform:capitalize;">${def.category}</div>
                  </div>
                </div>
                <div style="font-size:0.76rem;color:var(--surv-muted);line-height:1.35;">${escapeHtml(def.desc)}</div>
                <div class="surv-ing-row">${ings}</div>
                <button type="button" class="surv-btn ${unlocked && affordable ? "surv-btn-primary" : ""} surv-btn-sm" data-build-id="${def.id}" ${unlocked ? "" : "disabled"}>
                  ${!unlocked ? "Requires Workbench" : affordable ? "Place Preview" : "Preview (Need Materials)"}
                </button>
              </div>
            `;
          })
          .join("")}
      </div>
    `;

    bodyEl.querySelector("#build-demolish-btn").addEventListener("click", () => {
      ctrl.building.setDemolishMode(true);
      ctrl.resumeGame();
      this.showToast("Demolish Mode active — look at a structure and Click/Act to dismantle.");
    });
    bodyEl.querySelectorAll("[data-build-id]").forEach((b) =>
      b.addEventListener("click", () => ctrl.startBuildingPiece(b.dataset.buildId)),
    );
  }

  _renderMapModal(ctrl, bodyEl) {
    const discoveredCount = ctrl.discoveredPois.size;
    bodyEl.innerHTML = `
      <div class="surv-map-wrap">
        <canvas id="surv-map-canvas" class="surv-map-canvas" width="520" height="520"></canvas>
        <div class="surv-detail-box">
          <div style="font-weight:740;">Island Chart (${discoveredCount}/${POIS.length} POIs)</div>
          <div style="font-size:0.78rem;color:var(--surv-muted);">Current Region: <strong style="color:var(--surv-ink);">${escapeHtml(ctrl.lastBiomeName)}</strong></div>
          <div style="font-size:0.77rem;color:var(--surv-muted);display:flex;flex-direction:column;gap:5px;">
            <div><span style="display:inline-block;width:10px;height:10px;border-radius:50%;background:#ffe45e;margin-right:6px;"></span>You (Facing Direction)</div>
            <div><span style="display:inline-block;width:10px;height:10px;border-radius:50%;background:#56d983;margin-right:6px;"></span>Discovered Landmark</div>
            <div><span style="display:inline-block;width:10px;height:10px;border-radius:2px;background:#ff8c38;margin-right:6px;"></span>Built Camp / Base</div>
            <div><span style="display:inline-block;width:10px;height:10px;border-radius:50%;background:#3da1db;margin-right:6px;"></span>Freshwater Pool</div>
          </div>
          <div style="font-size:0.78rem;color:var(--surv-muted);margin-top:6px;">
            ${POIS.filter((p) => ctrl.discoveredPois.has(p.id))
              .map((p) => `• ${escapeHtml(p.name)}`)
              .join("<br/>")}
          </div>
        </div>
      </div>
    `;

    const canvas = bodyEl.querySelector("#surv-map-canvas");
    const ctx = canvas.getContext("2d");
    const W = canvas.width;
    const H = canvas.height;
    const SPAN = 340;
    const toPx = (wx, wz) => [((wx + SPAN * 0.5) / SPAN) * W, ((wz + SPAN * 0.5) / SPAN) * H];

    // Draw ocean & island land contour
    ctx.fillStyle = "#103245";
    ctx.fillRect(0, 0, W, H);
    const step = 4;
    for (let py = 0; py < H; py += step) {
      const wz = (py / H) * SPAN - SPAN * 0.5;
      for (let px = 0; px < W; px += step) {
        const wx = (px / W) * SPAN - SPAN * 0.5;
        const m = getIslandInlandMargin(wx, wz);
        if (m > -5) {
          ctx.fillStyle = m < 2 ? "#d8c594" : wz < -75 ? "#575d66" : wx < -45 ? "#386b42" : "#56914c";
          ctx.fillRect(px, py, step, step);
        }
      }
    }

    // Freshwater ponds
    for (const [fx, fz, fr] of [[58, 15, 11], [-74, -32, 6.5]]) {
      const [px, py] = toPx(fx, fz);
      ctx.fillStyle = "#3aa6e0";
      ctx.beginPath();
      ctx.arc(px, py, (fr / SPAN) * W, 0, Math.PI * 2);
      ctx.fill();
    }

    // Fog-of-war shroud
    const N = 40;
    const cellW = W / N;
    ctx.fillStyle = "rgba(10, 18, 22, 0.78)";
    for (let r = 0; r < N; r++) {
      for (let c = 0; c < N; c++) {
        if (!ctrl.fogGrid[r * N + c]) {
          ctx.fillRect(c * cellW, r * cellW, cellW + 0.6, cellW + 0.6);
        }
      }
    }

    // Discovered POIs
    ctx.font = "600 11px sans-serif";
    ctx.textAlign = "center";
    for (const poi of POIS) {
      if (!ctrl.discoveredPois.has(poi.id)) continue;
      const [px, py] = toPx(poi.x, poi.z);
      ctx.fillStyle = "#56d983";
      ctx.beginPath();
      ctx.arc(px, py, 5, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#f3f7f4";
      ctx.fillText(poi.name, px, py - 9);
    }

    // Built structures
    for (const st of ctrl.building.structures) {
      const [px, py] = toPx(st.x, st.z);
      ctx.fillStyle = st.kind === "bed" || st.kind === "basic_shelter" ? "#f26b82" : "#ff9b3d";
      ctx.fillRect(px - 3, py - 3, 6, 6);
    }

    // Player chevron
    const pose = this.getEngine()?.getPlayerPose?.() || { x: 0, z: 0, yaw: 0 };
    const [plx, ply] = toPx(pose.x, pose.z);
    ctx.save();
    ctx.translate(plx, ply);
    ctx.rotate(-pose.yaw);
    ctx.fillStyle = "#ffe45e";
    ctx.strokeStyle = "#101713";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(0, -9);
    ctx.lineTo(6, 7);
    ctx.lineTo(0, 4);
    ctx.lineTo(-6, 7);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }

  _renderJournalModal(ctrl, bodyEl) {
    const loreList = Array.from(ctrl.unlockedLore).map((id) => LORE_ENTRIES[id]).filter(Boolean);
    bodyEl.innerHTML = `
      <div class="surv-split">
        <div class="surv-detail-box">
          <div style="font-weight:750;color:var(--surv-amber);">Island Survival Progression</div>
          ${OBJECTIVE_CHAPTERS.map((ch) => {
            const done = ch.steps.filter((s) => s.check(ctrl)).length;
            return `
              <div style="border-top:1px solid rgba(255,255,255,0.08);padding-top:8px;">
                <div style="font-weight:700;font-size:0.86rem;">${escapeHtml(ch.title)} (${done}/${ch.steps.length})</div>
                <div style="display:flex;flex-direction:column;gap:4px;margin-top:4px;font-size:0.8rem;">
                  ${ch.steps
                    .map((s) => {
                      const ok = s.check(ctrl);
                      return `<div style="color:${ok ? "#8ee6ad" : "var(--surv-muted)"};">${ok ? "[Done]" : "[ ]"} ${escapeHtml(s.text)}</div>`;
                    })
                    .join("")}
                </div>
              </div>
            `;
          }).join("")}
        </div>
        <div class="surv-detail-box">
          <div style="font-weight:750;">Discovered Lore Notes (${loreList.length}/4)</div>
          ${
            loreList.length
              ? loreList
                  .map(
                    (l) => `<div style="border-top:1px solid rgba(255,255,255,0.08);padding-top:8px;">
                      <div style="font-weight:700;font-size:0.85rem;">${escapeHtml(l.title)}</div>
                      <p style="margin:4px 0 0;font-size:0.8rem;line-height:1.45;color:var(--surv-muted);">${escapeHtml(l.body)}</p>
                    </div>`,
                  )
                  .join("")
              : `<div style="font-size:0.82rem;color:var(--surv-muted);">Explore the Abandoned Camp, Shipwreck, Hidden Cave, and Ancient Ruins to uncover journals and blueprints.</div>`
          }
          <div style="border-top:1px solid rgba(255,255,255,0.08);padding-top:8px;font-size:0.78rem;color:var(--surv-muted);" class="surv-num">
            Crafted: ${ctrl.stats.itemsCrafted} · Built: ${ctrl.stats.structuresBuilt} · Harvested: ${ctrl.stats.resourcesHarvested} · Hunted: ${ctrl.stats.creaturesDefeated}
          </div>
        </div>
      </div>
    `;
  }

  _renderStationModal(ctrl, bodyEl, kind) {
    const st = ctrl.activeStation;
    if (!st) return;

    if (kind === "purifier") {
      const hasDirty = ctrl.hasItem("dirty_water", 1);
      const dirtyFlask = ctrl.inventory.some((s) => s.id === "water_container" && s.charges > 0 && s.clean === false);
      bodyEl.innerHTML = `
        <div style="font-size:0.86rem;color:var(--surv-muted);">Charcoal layers cleanly filter river or spring water without fuel.</div>
        <button type="button" id="st-purify-btn" class="surv-btn surv-btn-primary" ${hasDirty || dirtyFlask ? "" : "disabled"}>
          Purify Untreated Water (${ctrl.countItem("dirty_water")} in bag)
        </button>
      `;
      bodyEl.querySelector("#st-purify-btn").addEventListener("click", () => {
        const flask = ctrl.inventory.find((s) => s.id === "water_container" && s.charges > 0 && s.clean === false);
        if (flask) {
          flask.clean = true;
          ctrl.audio.playCraft();
          this.showToast("Waterskin filtered into clean drinking water!");
        } else if (ctrl.hasItem("dirty_water", 1)) {
          ctrl.removeItem("dirty_water", 1);
          ctrl.addItem("clean_water", 1);
          ctrl.audio.playCraft();
          this.showToast("Filtered Purified Water!");
        }
        this.renderHotbar(ctrl);
        this.renderModal(ctrl);
      });
      return;
    }

    const fuelLabel = st.lit ? `Burning (${Math.ceil(st.fuelSec)}s fuel)` : "Unlit — Add wood or branches";
    bodyEl.innerHTML = `
      <div class="surv-detail-box">
        <div style="font-weight:720;">Status: <span style="color:${st.lit ? "#8ee6ad" : "#ffaaa3"};">${fuelLabel}</span></div>
        <div style="display:flex;gap:8px;flex-wrap:wrap;">
          <button type="button" id="st-fuel-branch" class="surv-btn surv-btn-sm" ${ctrl.hasItem("branch") ? "" : "disabled"}>Add Branch (${ctrl.countItem("branch")})</button>
          <button type="button" id="st-fuel-wood" class="surv-btn surv-btn-sm" ${ctrl.hasItem("wood") ? "" : "disabled"}>Add Hardwood Log (${ctrl.countItem("wood")})</button>
        </div>
      </div>
      <div class="surv-btn-stack">
        ${
          kind === "campfire"
            ? `
              <button type="button" class="surv-btn surv-btn-primary" data-fire-act="cook_meat" ${st.lit && ctrl.hasItem("raw_meat") ? "" : "disabled"}>Roast Raw Meat (${ctrl.countItem("raw_meat")})</button>
              <button type="button" class="surv-btn surv-btn-primary" data-fire-act="cook_fish" ${st.lit && ctrl.hasItem("raw_fish") ? "" : "disabled"}>Grill Raw Fish (${ctrl.countItem("raw_fish")})</button>
              <button type="button" class="surv-btn" data-fire-act="boil_water" ${st.lit ? "" : "disabled"}>Boil Untreated Water (${ctrl.countItem("dirty_water")})</button>
              <button type="button" class="surv-btn" data-fire-act="make_charcoal" ${st.lit && ctrl.hasItem("wood", 2) ? "" : "disabled"}>Burn 2 Logs -> 2 Charcoal (${ctrl.countItem("wood")})</button>
            `
            : `
              <button type="button" class="surv-btn surv-btn-primary" data-fire-act="smelt_ore" ${st.lit && ctrl.hasItem("ore", 2) && ctrl.hasItem("charcoal", 1) ? "" : "disabled"}>Smelt 2 Iron Ore + 1 Charcoal -> Iron Ingot</button>
              <button type="button" class="surv-btn" data-fire-act="smelt_scrap" ${st.lit && ctrl.hasItem("scrap_metal", 2) && ctrl.hasItem("wood", 1) ? "" : "disabled"}>Melt 2 Scrap + 1 Log -> Iron Ingot</button>
            `
        }
      </div>
    `;

    bodyEl.querySelector("#st-fuel-branch").addEventListener("click", () => {
      ctrl.refuelStation(st, "branch");
      this.renderHotbar(ctrl);
      this.renderModal(ctrl);
    });
    bodyEl.querySelector("#st-fuel-wood").addEventListener("click", () => {
      ctrl.refuelStation(st, "wood");
      this.renderHotbar(ctrl);
      this.renderModal(ctrl);
    });
    bodyEl.querySelectorAll("[data-fire-act]").forEach((b) =>
      b.addEventListener("click", () => {
        const res = ctrl.cookOrBoilAtFire(st, b.dataset.fireAct);
        this.showToast(res.msg);
        this.renderHotbar(ctrl);
        this.renderModal(ctrl);
      }),
    );
  }

  _renderStorageModal(ctrl, bodyEl) {
    const st = ctrl.activeStation;
    if (!st) return;
    if (!Array.isArray(st.storage)) st.storage = [];

    bodyEl.innerHTML = `
      <div class="surv-split">
        <div class="surv-detail-box">
          <div style="font-weight:720;">Your Backpack (Click to Store)</div>
          <div class="surv-inv-grid">
            ${ctrl.inventory
              .map(
                (slot, i) => `<button type="button" class="surv-inv-cell" data-store-idx="${i}" title="Store ${escapeHtml(ITEMS[slot.id]?.name || slot.id)}">
                  ${getItemSvg(slot.id)}<span class="surv-hot-qty">${slot.qty}</span>
                </button>`,
              )
              .join("") || `<div style="color:var(--surv-muted);font-size:0.8rem;">Backpack empty</div>`}
          </div>
        </div>
        <div class="surv-detail-box">
          <div style="font-weight:720;">Crate (${st.storage.length}/16) (Click to Take)</div>
          <div class="surv-inv-grid">
            ${st.storage
              .map(
                (slot, i) => `<button type="button" class="surv-inv-cell" data-take-idx="${i}" title="Take ${escapeHtml(ITEMS[slot.id]?.name || slot.id)}">
                  ${getItemSvg(slot.id)}<span class="surv-hot-qty">${slot.qty}</span>
                </button>`,
              )
              .join("") || `<div style="color:var(--surv-muted);font-size:0.8rem;">Crate empty</div>`}
          </div>
        </div>
      </div>
    `;

    bodyEl.querySelectorAll("[data-store-idx]").forEach((b) =>
      b.addEventListener("click", () => {
        const idx = Number(b.dataset.storeIdx);
        const slot = ctrl.inventory[idx];
        if (!slot || st.storage.length >= 16) return;
        st.storage.push({ ...slot });
        ctrl.inventory.splice(idx, 1);
        ctrl.syncEquippedViewmodel();
        this.renderHotbar(ctrl);
        this.renderModal(ctrl);
      }),
    );
    bodyEl.querySelectorAll("[data-take-idx]").forEach((b) =>
      b.addEventListener("click", () => {
        const idx = Number(b.dataset.takeIdx);
        const slot = st.storage[idx];
        if (!slot) return;
        if (ctrl.addItem(slot.id, slot.qty, slot)) {
          st.storage.splice(idx, 1);
          this.renderHotbar(ctrl);
          this.renderModal(ctrl);
        } else {
          this.showToast("Backpack is full!");
        }
      }),
    );
  }

  _renderSleepModal(ctrl, bodyEl) {
    const st = ctrl.activeStation;
    if (st) {
      ctrl.respawnPoint = { x: st.x, z: st.z + 1.5 };
    }
    bodyEl.innerHTML = `
      <div style="font-size:0.86rem;color:var(--surv-muted);">
        Respawn point set here. Sleeping restores Rest &amp; Stamina and heals you while advancing time.
      </div>
      <div class="surv-btn-stack">
        <button type="button" class="surv-btn" data-sleep-hrs="3">Nap 3 Hours</button>
        <button type="button" class="surv-btn surv-btn-primary" data-sleep-hrs="6">Sleep 6 Hours</button>
        <button type="button" class="surv-btn surv-btn-primary" data-sleep-hrs="9">Sleep 9 Hours (Deep Rest)</button>
      </div>
    `;
    bodyEl.querySelectorAll("[data-sleep-hrs]").forEach((b) =>
      b.addEventListener("click", () => ctrl.sleepForHours(Number(b.dataset.sleepHrs))),
    );
  }

  _renderSettingsModal(ctrl, bodyEl) {
    const s = ctrl.settings;
    bodyEl.innerHTML = `
      <div class="surv-setting-row">
        <span>Graphics Quality</span>
        <select id="set-quality">
          <option value="low" ${s.quality === "low" ? "selected" : ""}>Low (Best Battery / Android)</option>
          <option value="medium" ${s.quality === "medium" ? "selected" : ""}>Medium (Balanced)</option>
          <option value="high" ${s.quality === "high" ? "selected" : ""}>High (Post-FX &amp; Sharp Shadows)</option>
        </select>
      </div>
      <div class="surv-setting-row">
        <span>Resolution Scale</span>
        <select id="set-res">
          <option value="auto" ${s.resolutionScale === "auto" ? "selected" : ""}>Auto</option>
          <option value="0.75" ${s.resolutionScale === "0.75" ? "selected" : ""}>75% (Faster)</option>
          <option value="1.0" ${s.resolutionScale === "1.0" ? "selected" : ""}>100% Native</option>
        </select>
      </div>
      <div class="surv-setting-row">
        <span>Shadows</span>
        <input id="set-shadows" type="checkbox" ${s.shadows ? "checked" : ""} />
      </div>
      <div class="surv-setting-row">
        <span>Camera FOV (<span id="lbl-fov">${s.fov}</span>°)</span>
        <input id="set-fov" type="range" min="54" max="85" step="1" value="${s.fov}" />
      </div>
      <div class="surv-setting-row">
        <span>Look Sensitivity (<span id="lbl-sens">${s.lookSensitivity.toFixed(1)}</span>x)</span>
        <input id="set-sens" type="range" min="0.4" max="2.4" step="0.1" value="${s.lookSensitivity}" />
      </div>
      <div class="surv-setting-row">
        <span>Invert Look Y-Axis</span>
        <input id="set-inverty" type="checkbox" ${s.invertY ? "checked" : ""} />
      </div>
      <div class="surv-setting-row">
        <span>Master Volume (<span id="lbl-mvol">${Math.round(s.masterVol * 100)}</span>%)</span>
        <input id="set-mvol" type="range" min="0" max="1" step="0.05" value="${s.masterVol}" />
      </div>
      <div class="surv-setting-row">
        <span>SFX Volume (<span id="lbl-svol">${Math.round(s.sfxVol * 100)}</span>%)</span>
        <input id="set-svol" type="range" min="0" max="1" step="0.05" value="${s.sfxVol}" />
      </div>
      <div class="surv-setting-row">
        <span>Ambience Volume (<span id="lbl-avol">${Math.round(s.ambienceVol * 100)}</span>%)</span>
        <input id="set-avol" type="range" min="0" max="1" step="0.05" value="${s.ambienceVol}" />
      </div>
      <div class="surv-setting-row">
        <span>Touch Controls</span>
        <select id="set-touch">
          <option value="auto" ${s.touchControls === "auto" ? "selected" : ""}>Auto (Touchscreens)</option>
          <option value="always" ${s.touchControls === "always" ? "selected" : ""}>Always Visible</option>
          <option value="off" ${s.touchControls === "off" ? "selected" : ""}>Hidden</option>
        </select>
      </div>
      <div class="surv-setting-row">
        <span>HUD Scale (<span id="lbl-uiscale">${s.uiScale.toFixed(2)}</span>x)</span>
        <input id="set-uiscale" type="range" min="0.85" max="1.2" step="0.05" value="${s.uiScale}" />
      </div>
      <div style="display:flex;gap:8px;flex-wrap:wrap;padding-top:8px;">
        <button type="button" id="set-fullscreen-btn" class="surv-btn surv-btn-sm">Toggle Fullscreen</button>
        <button type="button" id="set-export-btn" class="surv-btn surv-btn-sm">Export Save JSON</button>
        <label class="surv-btn surv-btn-sm" style="cursor:pointer;">
          Import Save <input id="set-import-input" type="file" accept="application/json" hidden />
        </label>
        <button type="button" id="set-reset-btn" class="surv-btn surv-btn-danger surv-btn-sm">Reset Settings</button>
      </div>
    `;

    const commit = () => {
      const next = {
        ...ctrl.settings,
        quality: bodyEl.querySelector("#set-quality").value,
        resolutionScale: bodyEl.querySelector("#set-res").value,
        shadows: bodyEl.querySelector("#set-shadows").checked,
        fov: Number(bodyEl.querySelector("#set-fov").value),
        lookSensitivity: Number(bodyEl.querySelector("#set-sens").value),
        invertY: bodyEl.querySelector("#set-inverty").checked,
        masterVol: Number(bodyEl.querySelector("#set-mvol").value),
        sfxVol: Number(bodyEl.querySelector("#set-svol").value),
        ambienceVol: Number(bodyEl.querySelector("#set-avol").value),
        touchControls: bodyEl.querySelector("#set-touch").value,
        uiScale: Number(bodyEl.querySelector("#set-uiscale").value),
      };
      bodyEl.querySelector("#lbl-fov").textContent = String(next.fov);
      bodyEl.querySelector("#lbl-sens").textContent = next.lookSensitivity.toFixed(1);
      bodyEl.querySelector("#lbl-mvol").textContent = String(Math.round(next.masterVol * 100));
      bodyEl.querySelector("#lbl-svol").textContent = String(Math.round(next.sfxVol * 100));
      bodyEl.querySelector("#lbl-avol").textContent = String(Math.round(next.ambienceVol * 100));
      bodyEl.querySelector("#lbl-uiscale").textContent = next.uiScale.toFixed(2);
      ctrl.applySettings(next);
    };

    bodyEl.querySelectorAll("select, input[type='checkbox'], input[type='range']").forEach((el) =>
      el.addEventListener("input", commit),
    );

    bodyEl.querySelector("#set-fullscreen-btn").addEventListener("click", () => {
      try {
        if (!document.fullscreenElement) {
          document.documentElement.requestFullscreen?.().catch(() => {});
        } else {
          document.exitFullscreen?.().catch(() => {});
        }
      } catch {}
    });

    bodyEl.querySelector("#set-export-btn").addEventListener("click", () => {
      ctrl.saveNow();
      const raw = localStorage.getItem("geminisland_survival_save_v1");
      if (!raw) {
        this.showToast("No saved game to export yet.");
        return;
      }
      const blob = new Blob([raw], { type: "application/json" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = "geminisland-survival-save.json";
      a.click();
      URL.revokeObjectURL(url);
      this.showToast("Exported save backup.");
    });

    bodyEl.querySelector("#set-import-input").addEventListener("change", (e) => {
      const f = e.target.files?.[0];
      if (!f) return;
      const reader = new FileReader();
      reader.onload = () => {
        try {
          const parsed = JSON.parse(String(reader.result || "{}"));
          if (writeSavedGame(parsed)) {
            this.showToast("Save imported! Loading island...");
            ctrl.continueSavedGame();
          } else {
            this.showToast("Invalid save file.");
          }
        } catch {
          this.showToast("Could not parse save JSON.");
        }
      };
      reader.readAsText(f);
    });

    bodyEl.querySelector("#set-reset-btn").addEventListener("click", () => {
      ctrl.applySettings({ ...DEFAULT_SETTINGS });
      this.renderModal(ctrl);
    });
  }

  _renderGuideModal(bodyEl) {
    bodyEl.innerHTML = `
      <div class="surv-detail-box">
        <div style="font-weight:750;">Controls (Desktop &amp; Mobile)</div>
        <div style="font-size:0.83rem;line-height:1.55;color:var(--surv-muted);">
          <strong>Move:</strong> WASD / Arrow Keys or Left Virtual Joystick<br/>
          <strong>Look:</strong> Mouse Look or Drag Right Half of Screen<br/>
          <strong>Gather / Attack / Shoot:</strong> Left Click or Green Act Button<br/>
          <strong>Interact / Pick Up / Drink / Cook:</strong> E Key or Use Button<br/>
          <strong>Jump / Sprint / Sneak:</strong> Space / Shift / C Key (or Mobile Buttons)<br/>
          <strong>Hotbar:</strong> Keys 1–8 or Tap Slot · <strong>Menus:</strong> Tab (Bag), C (Craft), B (Build), M (Map), J (Journal), P (Pause)
        </div>
      </div>
      <div class="surv-detail-box">
        <div style="font-weight:750;">Island Survival Tips</div>
        <div style="font-size:0.83rem;line-height:1.55;color:var(--surv-muted);">
          • Gather driftwood, stones, and fiber on the beach to craft your first <strong>Stone Axe</strong> &amp; <strong>Pickaxe</strong>.<br/>
          • Shake palm trees for coconuts, or follow the path northeast to the <strong>Emerald Waterfall</strong> for pure freshwater.<br/>
          • Build a <strong>Campfire</strong> and <strong>Shelter</strong> before nightfall—temperatures drop and predators stalk the dark ridges.<br/>
          • Sneak (C / Sneak button) near deer to avoid spooking them, or carry a lit Torch to ward off predators.<br/>
          • Explore the Abandoned Camp, Shipwreck Cove, Hidden Basalt Cave, and Sun Monolith Ruins for blueprints and lore!
        </div>
      </div>
    `;
  }

  _renderPauseModal(ctrl, bodyEl) {
    bodyEl.innerHTML = `
      <div class="surv-btn-stack">
        <button type="button" id="pause-resume-btn" class="surv-btn surv-btn-primary">Resume Survival</button>
        <button type="button" id="pause-save-btn" class="surv-btn">Save Progress Now</button>
        <button type="button" id="pause-settings-btn" class="surv-btn">Settings &amp; Graphics</button>
        <button type="button" id="pause-avatar-btn" class="surv-btn">Customize Survivor</button>
        <button type="button" id="pause-guide-btn" class="surv-btn">Controls &amp; Survival Guide</button>
        <button type="button" id="pause-menu-btn" class="surv-btn surv-btn-danger">Save &amp; Return to Title Menu</button>
      </div>
    `;
    bodyEl.querySelector("#pause-resume-btn").addEventListener("click", () => ctrl.resumeGame());
    bodyEl.querySelector("#pause-save-btn").addEventListener("click", () => {
      ctrl.saveNow();
      this.showToast("Game saved locally!");
    });
    bodyEl.querySelector("#pause-settings-btn").addEventListener("click", () => {
      ctrl.activeModal = "settings";
      this.renderModal(ctrl);
    });
    bodyEl.querySelector("#pause-avatar-btn").addEventListener("click", () => this.onOpenAvatarCustomizer?.());
    bodyEl.querySelector("#pause-guide-btn").addEventListener("click", () => {
      ctrl.activeModal = "guide";
      this.renderModal(ctrl);
    });
    bodyEl.querySelector("#pause-menu-btn").addEventListener("click", () => ctrl.returnToMainMenu());
  }

  _renderDeathModal(ctrl, bodyEl) {
    bodyEl.innerHTML = `
      <div style="font-size:0.9rem;line-height:1.5;color:var(--surv-muted);">
        You succumbed to the island on Day ${ctrl.dayWeather.day}. Your base structures, discoveries, and crafted gear remain intact.
      </div>
      <div class="surv-btn-stack">
        <button type="button" id="death-respawn-btn" class="surv-btn surv-btn-primary">Wake Up at Camp</button>
        <button type="button" id="death-menu-btn" class="surv-btn">Return to Title Menu</button>
      </div>
    `;
    bodyEl.querySelector("#death-respawn-btn").addEventListener("click", () => ctrl.respawnAfterDeath());
    bodyEl.querySelector("#death-menu-btn").addEventListener("click", () => ctrl.returnToMainMenu());
  }
}
