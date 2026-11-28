// GeminIsland Survival — 100% Offline Procedural Web Audio Engine
// Generates tactile SFX and dynamic island ambience locally with zero audio file fetches.

export class SurvivalAudio {
  constructor() {
    this.ctx = null;
    this.masterGain = null;
    this.sfxGain = null;
    this.ambienceGain = null;
    this.noiseBuffer = null;

    this.masterVol = 0.75;
    this.sfxVol = 0.85;
    this.ambienceVol = 0.55;
    this.muted = false;

    this.ambienceNodes = null;
    this.lastChirpAt = 0;
    this.lastCrackleAt = 0;
    this.lastFootstepAt = 0;
  }

  unlock() {
    if (typeof window === "undefined") return false;
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return false;
    if (!this.ctx) {
      try {
        this.ctx = new AudioCtx();
        this.masterGain = this.ctx.createGain();
        this.sfxGain = this.ctx.createGain();
        this.ambienceGain = this.ctx.createGain();
        this.sfxGain.connect(this.masterGain);
        this.ambienceGain.connect(this.masterGain);
        this.masterGain.connect(this.ctx.destination);
        this.noiseBuffer = this._createNoiseBuffer(2.0);
        this._syncGains();
        this._startAmbienceBed();
      } catch {
        this.ctx = null;
        return false;
      }
    }
    if (this.ctx.state === "suspended") {
      this.ctx.resume().catch(() => {});
    }
    return true;
  }

  setVolumes({ master, sfx, ambience, muted } = {}) {
    if (typeof master === "number") this.masterVol = Math.max(0, Math.min(1, master));
    if (typeof sfx === "number") this.sfxVol = Math.max(0, Math.min(1, sfx));
    if (typeof ambience === "number") this.ambienceVol = Math.max(0, Math.min(1, ambience));
    if (typeof muted === "boolean") this.muted = muted;
    this._syncGains();
  }

  _syncGains() {
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    const m = this.muted ? 0 : this.masterVol;
    this.masterGain.gain.setTargetAtTime(m, now, 0.04);
    this.sfxGain.gain.setTargetAtTime(this.sfxVol, now, 0.04);
    this.ambienceGain.gain.setTargetAtTime(this.ambienceVol, now, 0.06);
  }

  _createNoiseBuffer(seconds = 2) {
    const sr = this.ctx.sampleRate;
    const len = Math.floor(sr * seconds);
    const buf = this.ctx.createBuffer(1, len, sr);
    const data = buf.getChannelData(0);
    let last = 0;
    for (let i = 0; i < len; i++) {
      const white = Math.random() * 2 - 1;
      last = (last + 0.05 * white) / 1.05;
      data[i] = last * 3.0;
    }
    return buf;
  }

  _startAmbienceBed() {
    if (!this.ctx || !this.noiseBuffer || this.ambienceNodes) return;
    const now = this.ctx.currentTime;

    // 1. Ocean surf filtered noise
    const surfSrc = this.ctx.createBufferSource();
    surfSrc.buffer = this.noiseBuffer;
    surfSrc.loop = true;
    const surfFilter = this.ctx.createBiquadFilter();
    surfFilter.type = "lowpass";
    surfFilter.frequency.setValueAtTime(340, now);
    const surfGain = this.ctx.createGain();
    surfGain.gain.setValueAtTime(0.08, now);
    surfSrc.connect(surfFilter).connect(surfGain).connect(this.ambienceGain);
    surfSrc.start();

    // 2. Wind & Rain bed
    const rainSrc = this.ctx.createBufferSource();
    rainSrc.buffer = this.noiseBuffer;
    rainSrc.loop = true;
    const rainFilter = this.ctx.createBiquadFilter();
    rainFilter.type = "bandpass";
    rainFilter.frequency.setValueAtTime(1200, now);
    rainFilter.Q.setValueAtTime(0.7, now);
    const rainGain = this.ctx.createGain();
    rainGain.gain.setValueAtTime(0.0, now);
    rainSrc.connect(rainFilter).connect(rainGain).connect(this.ambienceGain);
    rainSrc.start();

    this.ambienceNodes = { surfFilter, surfGain, rainFilter, rainGain };
  }

  updateAmbience({ dt = 0.016, t = 0, coastDist = 40, rainLevel = 0, isNight = false, nearCampfire = false } = {}) {
    if (!this.ctx || this.ctx.state !== "running" || !this.ambienceNodes) return;
    const now = this.ctx.currentTime;
    const wavePulse = 0.72 + 0.28 * Math.sin(t * 0.42);
    const shoreFactor = Math.max(0.18, Math.min(1.0, 1.0 - coastDist / 85));
    this.ambienceNodes.surfGain.gain.setTargetAtTime(0.15 * shoreFactor * wavePulse, now, 0.15);
    this.ambienceNodes.surfFilter.frequency.setTargetAtTime(240 + shoreFactor * 360 * wavePulse, now, 0.15);

    const rainAmt = Math.max(0, Math.min(1, rainLevel));
    this.ambienceNodes.rainGain.gain.setTargetAtTime(rainAmt * 0.22 + 0.015, now, 0.2);
    this.ambienceNodes.rainFilter.frequency.setTargetAtTime(rainAmt > 0.1 ? 1550 : 620, now, 0.2);

    // Occasional bird chirp during clear daytime
    if (!isNight && rainAmt < 0.25 && t - this.lastChirpAt > 4.5 + Math.random() * 6) {
      this.lastChirpAt = t;
      this._playBirdChirp();
    }

    // Subtle fire crackle when standing by a lit campfire
    if (nearCampfire && t - this.lastCrackleAt > 0.35 + Math.random() * 0.5) {
      this.lastCrackleAt = t;
      this._playCrackle();
    }
  }

  _playBirdChirp() {
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    const base = 1800 + Math.random() * 1100;
    osc.type = "sine";
    osc.frequency.setValueAtTime(base, now);
    osc.frequency.exponentialRampToValueAtTime(base * 1.35, now + 0.07);
    osc.frequency.exponentialRampToValueAtTime(base * 0.92, now + 0.15);
    g.gain.setValueAtTime(0.001, now);
    g.gain.linearRampToValueAtTime(0.045, now + 0.02);
    g.gain.exponentialRampToValueAtTime(0.0005, now + 0.17);
    osc.connect(g).connect(this.ambienceGain);
    osc.start(now);
    osc.stop(now + 0.18);
  }

  _playCrackle() {
    if (!this.ctx || !this.noiseBuffer) return;
    const now = this.ctx.currentTime;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const filt = this.ctx.createBiquadFilter();
    filt.type = "highpass";
    filt.frequency.setValueAtTime(2400, now);
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.06, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.045);
    src.connect(filt).connect(g).connect(this.ambienceGain);
    src.start(now, Math.random() * 1.5, 0.05);
  }

  playFootstep(surface = "grass", sprinting = false) {
    if (!this.ctx || this.ctx.state !== "running") return;
    const nowMs = performance.now();
    const interval = sprinting ? 260 : 390;
    if (nowMs - this.lastFootstepAt < interval) return;
    this.lastFootstepAt = nowMs;

    const now = this.ctx.currentTime;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const filt = this.ctx.createBiquadFilter();
    filt.type = "bandpass";
    const freq =
      surface === "water" ? 700 : surface === "rock" ? 1300 : surface === "sand" ? 950 : 520;
    filt.frequency.setValueAtTime(freq + (Math.random() - 0.5) * 140, now);
    filt.Q.setValueAtTime(surface === "water" ? 1.2 : 2.0, now);
    const g = this.ctx.createGain();
    const amp = surface === "water" ? 0.14 : 0.075;
    g.gain.setValueAtTime(amp, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + (surface === "water" ? 0.16 : 0.07));
    src.connect(filt).connect(g).connect(this.sfxGain);
    src.start(now, Math.random() * 1.4, 0.18);
  }

  playSwing() {
    if (!this.ctx || this.ctx.state !== "running" || !this.noiseBuffer) return;
    const now = this.ctx.currentTime;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const filt = this.ctx.createBiquadFilter();
    filt.type = "bandpass";
    filt.frequency.setValueAtTime(550, now);
    filt.frequency.exponentialRampToValueAtTime(240, now + 0.14);
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.16, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.16);
    src.connect(filt).connect(g).connect(this.sfxGain);
    src.start(now, Math.random(), 0.17);
  }

  playChop() {
    if (!this.ctx || this.ctx.state !== "running") return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = "triangle";
    osc.frequency.setValueAtTime(175 + Math.random() * 35, now);
    osc.frequency.exponentialRampToValueAtTime(52, now + 0.11);
    g.gain.setValueAtTime(0.32, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.12);
    osc.connect(g).connect(this.sfxGain);
    osc.start(now);
    osc.stop(now + 0.13);
  }

  playMine() {
    if (!this.ctx || this.ctx.state !== "running") return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = "square";
    osc.frequency.setValueAtTime(980 + Math.random() * 240, now);
    osc.frequency.exponentialRampToValueAtTime(340, now + 0.09);
    g.gain.setValueAtTime(0.16, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.1);
    osc.connect(g).connect(this.sfxGain);
    osc.start(now);
    osc.stop(now + 0.11);
  }

  playGather() {
    if (!this.ctx || this.ctx.state !== "running") return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = "sine";
    osc.frequency.setValueAtTime(420, now);
    osc.frequency.exponentialRampToValueAtTime(640, now + 0.08);
    g.gain.setValueAtTime(0.14, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.1);
    osc.connect(g).connect(this.sfxGain);
    osc.start(now);
    osc.stop(now + 0.11);
  }

  playHit(isEnemy = true) {
    if (!this.ctx || this.ctx.state !== "running") return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = "sawtooth";
    osc.frequency.setValueAtTime(isEnemy ? 220 : 120, now);
    osc.frequency.exponentialRampToValueAtTime(55, now + 0.14);
    g.gain.setValueAtTime(0.24, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.15);
    osc.connect(g).connect(this.sfxGain);
    osc.start(now);
    osc.stop(now + 0.16);
  }

  playBow() {
    if (!this.ctx || this.ctx.state !== "running") return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = "triangle";
    osc.frequency.setValueAtTime(310, now);
    osc.frequency.exponentialRampToValueAtTime(110, now + 0.18);
    g.gain.setValueAtTime(0.22, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.19);
    osc.connect(g).connect(this.sfxGain);
    osc.start(now);
    osc.stop(now + 0.2);
  }

  playCraft() {
    if (!this.ctx || this.ctx.state !== "running") return;
    const now = this.ctx.currentTime;
    [523.25, 659.25, 783.99].forEach((freq, idx) => {
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = "triangle";
      osc.frequency.setValueAtTime(freq, now + idx * 0.06);
      g.gain.setValueAtTime(0.14, now + idx * 0.06);
      g.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.06 + 0.22);
      osc.connect(g).connect(this.sfxGain);
      osc.start(now + idx * 0.06);
      osc.stop(now + idx * 0.06 + 0.24);
    });
  }

  playBuild() {
    if (!this.ctx || this.ctx.state !== "running") return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = "triangle";
    osc.frequency.setValueAtTime(135, now);
    osc.frequency.exponentialRampToValueAtTime(75, now + 0.14);
    g.gain.setValueAtTime(0.28, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.15);
    osc.connect(g).connect(this.sfxGain);
    osc.start(now);
    osc.stop(now + 0.16);
  }

  playEatOrDrink(isDrink = false) {
    if (!this.ctx || this.ctx.state !== "running") return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = "sine";
    osc.frequency.setValueAtTime(isDrink ? 360 : 220, now);
    osc.frequency.exponentialRampToValueAtTime(isDrink ? 680 : 150, now + 0.12);
    g.gain.setValueAtTime(0.16, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.14);
    osc.connect(g).connect(this.sfxGain);
    osc.start(now);
    osc.stop(now + 0.15);
  }

  playThunder() {
    if (!this.ctx || this.ctx.state !== "running" || !this.noiseBuffer) return;
    const now = this.ctx.currentTime;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const filt = this.ctx.createBiquadFilter();
    filt.type = "lowpass";
    filt.frequency.setValueAtTime(170, now);
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.01, now);
    g.gain.linearRampToValueAtTime(0.32, now + 0.12);
    g.gain.exponentialRampToValueAtTime(0.001, now + 1.5);
    src.connect(filt).connect(g).connect(this.sfxGain);
    src.start(now, 0, 1.55);
  }

  playUiClick() {
    if (!this.ctx || this.ctx.state !== "running") return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = "sine";
    osc.frequency.setValueAtTime(620, now);
    osc.frequency.exponentialRampToValueAtTime(420, now + 0.04);
    g.gain.setValueAtTime(0.07, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.05);
    osc.connect(g).connect(this.sfxGain);
    osc.start(now);
    osc.stop(now + 0.06);
  }
}
