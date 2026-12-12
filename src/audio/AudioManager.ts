import { AirflowBand } from '../heat/AirflowConfiguration';
import { FurnaceOperatingState } from '../heat/FurnaceState';
import { clamp } from '../utils/math';
import { createDefaultSettings, GameSettings } from '../utils/storage';

export class AudioManager {
  private context: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private ambientGain: GainNode | null = null;
  private ambientFilter: BiquadFilterNode | null = null;
  private ambientSource: AudioBufferSourceNode | null = null;
  private gearIntervalId: number | null = null;
  private crackleIntervalId: number | null = null;
  private settings: GameSettings = createDefaultSettings();
  private isAmbientRunning = false;
  private simulationPaused = false;
  private inForgeScene = false;
  private furnaceState: FurnaceOperatingState = 'cold';
  private furnaceHeatNorm = 0;
  private effectiveAirflowPct = 40;
  private draftOpeningPct = 100;
  private airflowBand: AirflowBand = 'moderate';
  private mechRunning = false;
  private mechEngaged = false;
  private mechOutputRpm = 0;
  private mechJammed = false;
  private lastMechTickAtMs = 0;
  private lastHoverAtMs = 0;
  private lastOverheatWarnAtMs = 0;
  private lastExcessiveAirWarnAtMs = 0;
  private lastMechFaultAtMs = 0;
  private barometricBubbleIntensity = 0;
  private barometricSteamIntensity = 0;
  private lastBubbleAtMs = 0;
  private lastSteamCueAtMs = 0;
  private windGain: GainNode | null = null;
  private windFilter: BiquadFilterNode | null = null;
  private windSource: AudioBufferSourceNode | null = null;
  private isAlpineLevel = false;
  private windIntensityPct = 0;
  private windGustActive = false;

  public applySettings(nextSettings: GameSettings): void {
    this.settings = { ...nextSettings };
    this.syncVolumes();
  }

  public setSimulationState(inForge: boolean, paused: boolean): void {
    this.inForgeScene = inForge;
    this.simulationPaused = paused;
    this.syncVolumes();
  }

  public setFurnaceAudioState(state: FurnaceOperatingState, normalizedHeat: number): void {
    const nextHeat = clamp(normalizedHeat, 0, 1);
    const changed = this.furnaceState !== state || Math.abs(this.furnaceHeatNorm - nextHeat) > 0.04;
    this.furnaceState = state;
    this.furnaceHeatNorm = nextHeat;
    if (changed) {
      this.syncVolumes();
    }
  }

  public setAirflowAudioState(
    effectiveAirflowPct: number,
    draftOpeningPct: number,
    airflowBand: AirflowBand,
  ): void {
    const nextAir = clamp(effectiveAirflowPct, 0, 100);
    const nextDraft = clamp(draftOpeningPct, 0, 100);
    const changed =
      this.airflowBand !== airflowBand ||
      Math.abs(this.effectiveAirflowPct - nextAir) > 3 ||
      Math.abs(this.draftOpeningPct - nextDraft) > 4;
    this.effectiveAirflowPct = nextAir;
    this.draftOpeningPct = nextDraft;
    this.airflowBand = airflowBand;
    if (changed) {
      this.syncVolumes();
    }
  }

  public setMechanicalAudioState(
    running: boolean,
    engaged: boolean,
    outputRpm: number,
    jammed: boolean,
  ): void {
    this.mechRunning = running;
    this.mechEngaged = engaged;
    this.mechOutputRpm = Number.isFinite(outputRpm) ? Math.max(0, Math.abs(outputRpm)) : 0;
    this.mechJammed = jammed;
  }

  public setBarometricAudioState(bubbleIntensity: number, steamIntensity: number): void {
    this.barometricBubbleIntensity = clamp(Number.isFinite(bubbleIntensity) ? bubbleIntensity : 0, 0, 1);
    this.barometricSteamIntensity = clamp(Number.isFinite(steamIntensity) ? steamIntensity : 0, 0, 1);
  }

  public setEnvironmentAudioState(
    isAlpineLevel: boolean,
    windIntensityPct: number,
    gustActive: boolean,
  ): void {
    const nextWind = clamp(Number.isFinite(windIntensityPct) ? windIntensityPct : 0, 0, 100);
    const changed =
      this.isAlpineLevel !== isAlpineLevel ||
      this.windGustActive !== gustActive ||
      Math.abs(this.windIntensityPct - nextWind) > 3;
    this.isAlpineLevel = isAlpineLevel;
    this.windIntensityPct = nextWind;
    this.windGustActive = gustActive;
    if (changed) {
      this.syncVolumes();
    }
  }

  public unlock(): void {
    if (typeof window === 'undefined') return;
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;

    if (!this.context) {
      try {
        this.context = new AudioCtx();
        this.masterGain = this.context.createGain();
        this.ambientGain = this.context.createGain();
        this.windGain = this.context.createGain();
        this.ambientGain.connect(this.masterGain);
        this.windGain.connect(this.masterGain);
        this.masterGain.connect(this.context.destination);
        this.syncVolumes();
      } catch {
        this.context = null;
        return;
      }
    }

    if (this.context.state === 'suspended') {
      void this.context.resume().catch(() => undefined);
    }

    if (!this.isAmbientRunning) {
      this.startHearthAmbience();
    }

    if (this.gearIntervalId === null) {
      this.gearIntervalId = window.setInterval(() => {
        if (this.inForgeScene && !this.simulationPaused) {
          this.playMechanicalGearTick();
        }
      }, 220);
    }

    if (this.crackleIntervalId === null) {
      this.crackleIntervalId = window.setInterval(() => {
        if (this.inForgeScene && !this.simulationPaused) {
          this.maybePlayFireCrackle();
          this.maybePlayTubeBubbling();
        }
      }, 420);
    }
  }

  public playUiHover(): void {
    if (!this.context || !this.masterGain || this.settings.muted || this.settings.sfxVolume <= 0) {
      return;
    }

    const nowMs = typeof performance !== 'undefined' ? performance.now() : Date.now();
    if (nowMs - this.lastHoverAtMs < 45) {
      return;
    }
    this.lastHoverAtMs = nowMs;

    const now = this.context.currentTime;
    const osc = this.context.createOscillator();
    const gain = this.context.createGain();

    osc.type = 'sine';
    osc.frequency.setValueAtTime(520, now);
    osc.frequency.exponentialRampToValueAtTime(380, now + 0.028);

    const peak = clamp(this.settings.sfxVolume * 0.04, 0, 0.09);
    gain.gain.setValueAtTime(0.0005, now);
    gain.gain.exponentialRampToValueAtTime(peak, now + 0.004);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.032);

    osc.connect(gain);
    gain.connect(this.masterGain);

    osc.start(now);
    osc.stop(now + 0.036);
  }

  public playUiClick(): void {
    this.unlock();
    if (!this.context || !this.masterGain || this.settings.muted || this.settings.sfxVolume <= 0) {
      return;
    }

    const now = this.context.currentTime;
    const osc = this.context.createOscillator();
    const gain = this.context.createGain();

    osc.type = 'triangle';
    osc.frequency.setValueAtTime(340, now);
    osc.frequency.exponentialRampToValueAtTime(170, now + 0.055);

    const peak = clamp(this.settings.sfxVolume * 0.12, 0, 0.25);
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.exponentialRampToValueAtTime(peak, now + 0.008);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.065);

    osc.connect(gain);
    gain.connect(this.masterGain);

    osc.start(now);
    osc.stop(now + 0.07);
  }

  public playStationInteract(stationId: string): void {
    this.unlock();
    if (!this.context || !this.masterGain || this.settings.muted || this.settings.sfxVolume <= 0) {
      return;
    }

    if (stationId === 'cinder-hearth') {
      this.playEmberStir();
      return;
    }

    if (stationId === 'bellows-assembly') {
      this.playBellowsPuff();
      return;
    }

    if (stationId === 'charcoal-storage') {
      this.playCoalShift();
      return;
    }

    if (stationId === 'wind-shield-control') {
      this.playWindShieldAdjust();
      return;
    }

    // Metallic bronze/iron inspection chime for gears, pipes, gauge, workbench, weather station, and hypsometer
    const now = this.context.currentTime;
    const osc = this.context.createOscillator();
    const gain = this.context.createGain();
    const baseFreq =
      stationId === 'hypsometer-instrument'
        ? 620
        : stationId === 'pressure-gauge'
          ? 510
          : stationId === 'mountain-weather-station'
            ? 560
            : stationId === 'coupled-gear-mechanism'
              ? 280
              : 410;

    osc.type = 'triangle';
    osc.frequency.setValueAtTime(baseFreq, now);
    osc.frequency.exponentialRampToValueAtTime(baseFreq * 0.72, now + 0.12);

    const peak = clamp(this.settings.sfxVolume * 0.08, 0, 0.18);
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.exponentialRampToValueAtTime(peak, now + 0.006);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.13);

    osc.connect(gain);
    gain.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.14);
  }

  public playEmberStir(): void {
    this.unlock();
    if (!this.context || !this.masterGain || this.settings.muted || this.settings.sfxVolume <= 0) {
      return;
    }

    const now = this.context.currentTime;
    const osc = this.context.createOscillator();
    const gain = this.context.createGain();

    osc.type = 'sine';
    osc.frequency.setValueAtTime(205, now);
    osc.frequency.exponentialRampToValueAtTime(88, now + 0.16);

    const peak = clamp(this.settings.sfxVolume * 0.09, 0, 0.22);
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.exponentialRampToValueAtTime(peak, now + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.17);

    osc.connect(gain);
    gain.connect(this.masterGain);

    osc.start(now);
    osc.stop(now + 0.18);
  }

  public playFootstep(): void {
    if (
      !this.context ||
      !this.masterGain ||
      this.settings.muted ||
      this.simulationPaused ||
      this.settings.sfxVolume <= 0
    ) {
      return;
    }

    const now = this.context.currentTime;
    const osc = this.context.createOscillator();
    const gain = this.context.createGain();
    const pitchJitter = 92 + Math.random() * 24;

    osc.type = 'sine';
    osc.frequency.setValueAtTime(pitchJitter, now);
    osc.frequency.exponentialRampToValueAtTime(48, now + 0.045);

    const peak = clamp(this.settings.sfxVolume * 0.045, 0, 0.09);
    gain.gain.setValueAtTime(0.0005, now);
    gain.gain.exponentialRampToValueAtTime(peak, now + 0.005);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.05);

    osc.connect(gain);
    gain.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.055);
  }

  public playJump(): void {
    this.unlock();
    if (
      !this.context ||
      !this.masterGain ||
      this.settings.muted ||
      this.simulationPaused ||
      this.settings.sfxVolume <= 0
    ) {
      return;
    }

    const now = this.context.currentTime;
    const osc = this.context.createOscillator();
    const gain = this.context.createGain();

    osc.type = 'triangle';
    osc.frequency.setValueAtTime(140, now);
    osc.frequency.exponentialRampToValueAtTime(280, now + 0.09);

    const peak = clamp(this.settings.sfxVolume * 0.065, 0, 0.14);
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.exponentialRampToValueAtTime(peak, now + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.1);

    osc.connect(gain);
    gain.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.11);
  }

  public playLand(): void {
    if (
      !this.context ||
      !this.masterGain ||
      this.settings.muted ||
      this.simulationPaused ||
      this.settings.sfxVolume <= 0
    ) {
      return;
    }

    const now = this.context.currentTime;
    const osc = this.context.createOscillator();
    const gain = this.context.createGain();

    osc.type = 'sine';
    osc.frequency.setValueAtTime(125, now);
    osc.frequency.exponentialRampToValueAtTime(52, now + 0.085);

    const peak = clamp(this.settings.sfxVolume * 0.09, 0, 0.18);
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.exponentialRampToValueAtTime(peak, now + 0.006);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.095);

    osc.connect(gain);
    gain.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.1);
  }

  public playMechanismBlocked(): void {
    this.unlock();
    if (
      !this.context ||
      !this.masterGain ||
      this.settings.muted ||
      this.simulationPaused ||
      this.settings.sfxVolume <= 0
    ) {
      return;
    }

    const now = this.context.currentTime;
    const osc = this.context.createOscillator();
    const gain = this.context.createGain();

    osc.type = 'square';
    osc.frequency.setValueAtTime(220, now);
    osc.frequency.setValueAtTime(165, now + 0.045);

    const peak = clamp(this.settings.sfxVolume * 0.045, 0, 0.1);
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.exponentialRampToValueAtTime(peak, now + 0.008);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.11);

    osc.connect(gain);
    gain.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.12);
  }

  public playEquipmentSelect(): void {
    this.unlock();
    if (!this.context || !this.masterGain || this.settings.muted || this.settings.sfxVolume <= 0) {
      return;
    }

    const now = this.context.currentTime;
    const osc = this.context.createOscillator();
    const gain = this.context.createGain();

    osc.type = 'sine';
    osc.frequency.setValueAtTime(480, now);
    osc.frequency.exponentialRampToValueAtTime(620, now + 0.045);

    const peak = clamp(this.settings.sfxVolume * 0.055, 0, 0.12);
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.exponentialRampToValueAtTime(peak, now + 0.005);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.055);

    osc.connect(gain);
    gain.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.06);
  }

  public playLockedMechanism(): void {
    this.unlock();
    if (!this.context || !this.masterGain || this.settings.muted || this.settings.sfxVolume <= 0) {
      return;
    }

    const now = this.context.currentTime;
    for (let i = 0; i < 2; i++) {
      const start = now + i * 0.065;
      const osc = this.context.createOscillator();
      const gain = this.context.createGain();

      osc.type = 'triangle';
      osc.frequency.setValueAtTime(i === 0 ? 290 : 210, start);
      osc.frequency.exponentialRampToValueAtTime(115, start + 0.05);

      const peak = clamp(this.settings.sfxVolume * 0.075, 0, 0.16);
      gain.gain.setValueAtTime(0.001, start);
      gain.gain.exponentialRampToValueAtTime(peak, start + 0.006);
      gain.gain.exponentialRampToValueAtTime(0.0001, start + 0.055);

      osc.connect(gain);
      gain.connect(this.masterGain);
      osc.start(start);
      osc.stop(start + 0.06);
    }
  }

  public playPanelOpen(): void {
    this.unlock();
    if (!this.context || !this.masterGain || this.settings.muted || this.settings.sfxVolume <= 0) {
      return;
    }

    const now = this.context.currentTime;
    const osc = this.context.createOscillator();
    const gain = this.context.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(280, now);
    osc.frequency.exponentialRampToValueAtTime(420, now + 0.05);

    const peak = clamp(this.settings.sfxVolume * 0.06, 0, 0.12);
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.exponentialRampToValueAtTime(peak, now + 0.005);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.06);

    osc.connect(gain);
    gain.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.065);
  }

  public playPanelClose(): void {
    this.unlock();
    if (!this.context || !this.masterGain || this.settings.muted || this.settings.sfxVolume <= 0) {
      return;
    }

    const now = this.context.currentTime;
    const osc = this.context.createOscillator();
    const gain = this.context.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(340, now);
    osc.frequency.exponentialRampToValueAtTime(190, now + 0.05);

    const peak = clamp(this.settings.sfxVolume * 0.055, 0, 0.11);
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.exponentialRampToValueAtTime(peak, now + 0.005);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.06);

    osc.connect(gain);
    gain.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.065);
  }

  public playCharcoalCollect(): void {
    this.unlock();
    if (!this.context || !this.masterGain || this.settings.muted || this.settings.sfxVolume <= 0) {
      return;
    }
    this.playCoalShift();
    const now = this.context.currentTime;
    const osc = this.context.createOscillator();
    const gain = this.context.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(240, now + 0.03);
    osc.frequency.exponentialRampToValueAtTime(140, now + 0.09);

    const peak = clamp(this.settings.sfxVolume * 0.07, 0, 0.15);
    gain.gain.setValueAtTime(0.001, now + 0.03);
    gain.gain.exponentialRampToValueAtTime(peak, now + 0.04);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.095);

    osc.connect(gain);
    gain.connect(this.masterGain);
    osc.start(now + 0.03);
    osc.stop(now + 0.1);
  }

  public playCharcoalLoad(): void {
    this.unlock();
    if (!this.context || !this.masterGain || this.settings.muted || this.settings.sfxVolume <= 0) {
      return;
    }
    const now = this.context.currentTime;
    for (let i = 0; i < 3; i++) {
      const start = now + i * 0.045;
      const osc = this.context.createOscillator();
      const gain = this.context.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(165 - i * 22, start);
      osc.frequency.exponentialRampToValueAtTime(62, start + 0.075);

      const peak = clamp(this.settings.sfxVolume * 0.09, 0, 0.19);
      gain.gain.setValueAtTime(0.001, start);
      gain.gain.exponentialRampToValueAtTime(peak, start + 0.008);
      gain.gain.exponentialRampToValueAtTime(0.0001, start + 0.08);

      osc.connect(gain);
      gain.connect(this.masterGain);
      osc.start(start);
      osc.stop(start + 0.085);
    }
  }

  public playFurnaceIgnite(): void {
    this.unlock();
    if (!this.context || !this.masterGain || this.settings.muted || this.settings.sfxVolume <= 0) {
      return;
    }
    const now = this.context.currentTime;
    // Whoosh noise burst + rising ember chime
    const sampleRate = this.context.sampleRate;
    const len = Math.floor(sampleRate * 0.28);
    const buf = this.context.createBuffer(1, len, sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) {
      data[i] = (Math.random() * 2 - 1) * Math.sin((i / len) * Math.PI);
    }
    const src = this.context.createBufferSource();
    src.buffer = buf;
    const filter = this.context.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(220, now);
    filter.frequency.exponentialRampToValueAtTime(620, now + 0.24);
    const gain = this.context.createGain();
    const peak = clamp(this.settings.sfxVolume * 0.14, 0, 0.28);
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.exponentialRampToValueAtTime(peak, now + 0.05);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.28);
    src.connect(filter);
    filter.connect(gain);
    gain.connect(this.masterGain);
    src.start(now);
  }

  public playFurnaceExtinguish(): void {
    this.unlock();
    if (!this.context || !this.masterGain || this.settings.muted || this.settings.sfxVolume <= 0) {
      return;
    }
    const now = this.context.currentTime;
    const sampleRate = this.context.sampleRate;
    const len = Math.floor(sampleRate * 0.22);
    const buf = this.context.createBuffer(1, len, sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) {
      data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    }
    const src = this.context.createBufferSource();
    src.buffer = buf;
    const filter = this.context.createBiquadFilter();
    filter.type = 'highpass';
    filter.frequency.setValueAtTime(900, now);
    const gain = this.context.createGain();
    const peak = clamp(this.settings.sfxVolume * 0.09, 0, 0.18);
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.exponentialRampToValueAtTime(peak, now + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.22);
    src.connect(filter);
    filter.connect(gain);
    gain.connect(this.masterGain);
    src.start(now);
  }

  public playFuelDepleted(): void {
    this.unlock();
    if (!this.context || !this.masterGain || this.settings.muted || this.settings.sfxVolume <= 0) {
      return;
    }
    const now = this.context.currentTime;
    const osc = this.context.createOscillator();
    const gain = this.context.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(210, now);
    osc.frequency.exponentialRampToValueAtTime(76, now + 0.26);

    const peak = clamp(this.settings.sfxVolume * 0.1, 0, 0.2);
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.exponentialRampToValueAtTime(peak, now + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.27);
    osc.connect(gain);
    gain.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.28);
  }

  public playOverheatWarning(): void {
    this.unlock();
    if (!this.context || !this.masterGain || this.settings.muted || this.settings.sfxVolume <= 0) {
      return;
    }
    const nowMs = typeof performance !== 'undefined' ? performance.now() : Date.now();
    if (nowMs - this.lastOverheatWarnAtMs < 3500) {
      return;
    }
    this.lastOverheatWarnAtMs = nowMs;

    const now = this.context.currentTime;
    for (let i = 0; i < 2; i++) {
      const start = now + i * 0.13;
      const osc = this.context.createOscillator();
      const gain = this.context.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(520, start);
      osc.frequency.exponentialRampToValueAtTime(420, start + 0.09);

      const peak = clamp(this.settings.sfxVolume * 0.055, 0, 0.12);
      gain.gain.setValueAtTime(0.001, start);
      gain.gain.exponentialRampToValueAtTime(peak, start + 0.01);
      gain.gain.exponentialRampToValueAtTime(0.0001, start + 0.095);
      osc.connect(gain);
      gain.connect(this.masterGain);
      osc.start(start);
      osc.stop(start + 0.1);
    }
  }

  public playBellowsCompress(): void {
    this.unlock();
    if (
      !this.context ||
      !this.masterGain ||
      this.settings.muted ||
      this.simulationPaused ||
      this.settings.sfxVolume <= 0
    ) {
      return;
    }

    const now = this.context.currentTime;
    // Mechanical wooden handle clack + pressurized tuyere air rush
    const clack = this.context.createOscillator();
    const clackGain = this.context.createGain();
    clack.type = 'triangle';
    clack.frequency.setValueAtTime(165, now);
    clack.frequency.exponentialRampToValueAtTime(72, now + 0.06);
    const clackPeak = clamp(this.settings.sfxVolume * 0.09, 0, 0.18);
    clackGain.gain.setValueAtTime(0.001, now);
    clackGain.gain.exponentialRampToValueAtTime(clackPeak, now + 0.006);
    clackGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.065);
    clack.connect(clackGain);
    clackGain.connect(this.masterGain);
    clack.start(now);
    clack.stop(now + 0.07);

    const sampleRate = this.context.sampleRate;
    const len = Math.floor(sampleRate * 0.24);
    const buf = this.context.createBuffer(1, len, sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) {
      const env = Math.sin((i / len) * Math.PI);
      data[i] = (Math.random() * 2 - 1) * env;
    }
    const src = this.context.createBufferSource();
    src.buffer = buf;
    const filter = this.context.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(320 + this.effectiveAirflowPct * 3.5, now);
    filter.frequency.exponentialRampToValueAtTime(620 + this.effectiveAirflowPct * 4, now + 0.18);
    filter.Q.setValueAtTime(1.3, now);
    const airGain = this.context.createGain();
    const airPeak = clamp(this.settings.sfxVolume * 0.13, 0, 0.25);
    airGain.gain.setValueAtTime(0.001, now);
    airGain.gain.exponentialRampToValueAtTime(airPeak, now + 0.04);
    airGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.24);
    src.connect(filter);
    filter.connect(airGain);
    airGain.connect(this.masterGain);
    src.start(now);
  }

  public playBellowsExpand(): void {
    if (
      !this.context ||
      !this.masterGain ||
      this.settings.muted ||
      this.simulationPaused ||
      this.settings.sfxVolume <= 0
    ) {
      return;
    }

    const now = this.context.currentTime;
    const sampleRate = this.context.sampleRate;
    const len = Math.floor(sampleRate * 0.19);
    const buf = this.context.createBuffer(1, len, sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) {
      data[i] = (Math.random() * 2 - 1) * Math.sin((i / len) * Math.PI);
    }
    const src = this.context.createBufferSource();
    src.buffer = buf;
    const filter = this.context.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(420, now);
    filter.frequency.exponentialRampToValueAtTime(220, now + 0.18);
    const gain = this.context.createGain();
    const peak = clamp(this.settings.sfxVolume * 0.055, 0, 0.12);
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.exponentialRampToValueAtTime(peak, now + 0.05);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.19);
    src.connect(filter);
    filter.connect(gain);
    gain.connect(this.masterGain);
    src.start(now);
  }

  public playDraftVentMove(): void {
    this.unlock();
    if (
      !this.context ||
      !this.masterGain ||
      this.settings.muted ||
      this.simulationPaused ||
      this.settings.sfxVolume <= 0
    ) {
      return;
    }

    const now = this.context.currentTime;
    const osc = this.context.createOscillator();
    const gain = this.context.createGain();
    const baseFreq = 260 + (this.draftOpeningPct / 100) * 180;
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(baseFreq, now);
    osc.frequency.exponentialRampToValueAtTime(baseFreq * 0.78, now + 0.045);

    const peak = clamp(this.settings.sfxVolume * 0.075, 0, 0.15);
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.exponentialRampToValueAtTime(peak, now + 0.005);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.05);
    osc.connect(gain);
    gain.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.055);
  }

  public playWindShieldAdjust(): void {
    this.unlock();
    if (
      !this.context ||
      !this.masterGain ||
      this.settings.muted ||
      this.simulationPaused ||
      this.settings.sfxVolume <= 0
    ) {
      return;
    }
    const now = this.context.currentTime;
    const osc = this.context.createOscillator();
    const gain = this.context.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(190, now);
    osc.frequency.exponentialRampToValueAtTime(132, now + 0.08);
    const peak = clamp(this.settings.sfxVolume * 0.085, 0, 0.16);
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.exponentialRampToValueAtTime(peak, now + 0.008);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.085);
    osc.connect(gain);
    gain.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.09);
  }

  public playWindGust(): void {
    this.unlock();
    if (
      !this.context ||
      !this.masterGain ||
      this.settings.muted ||
      this.simulationPaused ||
      this.settings.sfxVolume <= 0
    ) {
      return;
    }
    const now = this.context.currentTime;
    const sampleRate = this.context.sampleRate;
    const len = Math.floor(sampleRate * 0.42);
    const buf = this.context.createBuffer(1, len, sampleRate);
    const data = buf.getChannelData(0);
    let smooth = 0;
    for (let i = 0; i < len; i++) {
      const white = Math.random() * 2 - 1;
      smooth = (smooth + 0.07 * white) / 1.07;
      data[i] = clamp(smooth * 2.4 * Math.sin((i / len) * Math.PI), -0.9, 0.9);
    }
    const src = this.context.createBufferSource();
    src.buffer = buf;
    const filter = this.context.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(280, now);
    filter.frequency.exponentialRampToValueAtTime(640, now + 0.22);
    filter.frequency.exponentialRampToValueAtTime(310, now + 0.42);
    filter.Q.setValueAtTime(1.5, now);

    const gain = this.context.createGain();
    const peak = clamp(this.settings.sfxVolume * 0.11, 0, 0.22);
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.exponentialRampToValueAtTime(peak, now + 0.08);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.42);

    src.connect(filter);
    filter.connect(gain);
    gain.connect(this.masterGain);
    src.start(now);
  }

  public playColdExposureWarning(): void {
    this.unlock();
    if (
      !this.context ||
      !this.masterGain ||
      this.settings.muted ||
      this.simulationPaused ||
      this.settings.sfxVolume <= 0
    ) {
      return;
    }
    const now = this.context.currentTime;
    const freqs = [587.33, 493.88];
    freqs.forEach((freq, idx) => {
      if (!this.context || !this.masterGain) return;
      const start = now + idx * 0.08;
      const osc = this.context.createOscillator();
      const gain = this.context.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, start);
      const peak = clamp(this.settings.sfxVolume * 0.065, 0, 0.14);
      gain.gain.setValueAtTime(0.001, start);
      gain.gain.exponentialRampToValueAtTime(peak, start + 0.01);
      gain.gain.exponentialRampToValueAtTime(0.0001, start + 0.11);
      osc.connect(gain);
      gain.connect(this.masterGain);
      osc.start(start);
      osc.stop(start + 0.12);
    });
  }

  public playExcessiveAirflowWarning(): void {
    this.unlock();
    if (
      !this.context ||
      !this.masterGain ||
      this.settings.muted ||
      this.simulationPaused ||
      this.settings.sfxVolume <= 0
    ) {
      return;
    }
    const nowMs = typeof performance !== 'undefined' ? performance.now() : Date.now();
    if (nowMs - this.lastExcessiveAirWarnAtMs < 3500) {
      return;
    }
    this.lastExcessiveAirWarnAtMs = nowMs;

    const now = this.context.currentTime;
    const osc = this.context.createOscillator();
    const gain = this.context.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(640, now);
    osc.frequency.exponentialRampToValueAtTime(480, now + 0.14);

    const peak = clamp(this.settings.sfxVolume * 0.065, 0, 0.14);
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.exponentialRampToValueAtTime(peak, now + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.15);
    osc.connect(gain);
    gain.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.16);
  }

  public playObjectiveComplete(): void {
    this.unlock();
    if (!this.context || !this.masterGain || this.settings.muted || this.settings.sfxVolume <= 0) {
      return;
    }
    const now = this.context.currentTime;
    const notes = [440, 554.37, 659.25];
    for (let i = 0; i < notes.length; i++) {
      const start = now + i * 0.07;
      const osc = this.context.createOscillator();
      const gain = this.context.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(notes[i], start);

      const peak = clamp(this.settings.sfxVolume * 0.075, 0, 0.15);
      gain.gain.setValueAtTime(0.001, start);
      gain.gain.exponentialRampToValueAtTime(peak, start + 0.008);
      gain.gain.exponentialRampToValueAtTime(0.0001, start + 0.18);
      osc.connect(gain);
      gain.connect(this.masterGain);
      osc.start(start);
      osc.stop(start + 0.19);
    }
  }

  public playGearPlace(): void {
    this.unlock();
    if (!this.context || !this.masterGain || this.settings.muted || this.settings.sfxVolume <= 0) {
      return;
    }
    const now = this.context.currentTime;
    const osc = this.context.createOscillator();
    const gain = this.context.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(320, now);
    osc.frequency.exponentialRampToValueAtTime(190, now + 0.07);
    const peak = clamp(this.settings.sfxVolume * 0.095, 0, 0.2);
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.exponentialRampToValueAtTime(peak, now + 0.005);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.075);
    osc.connect(gain);
    gain.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.08);
  }

  public playGearRemove(): void {
    this.unlock();
    if (!this.context || !this.masterGain || this.settings.muted || this.settings.sfxVolume <= 0) {
      return;
    }
    const now = this.context.currentTime;
    const osc = this.context.createOscillator();
    const gain = this.context.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(240, now);
    osc.frequency.exponentialRampToValueAtTime(135, now + 0.065);
    const peak = clamp(this.settings.sfxVolume * 0.075, 0, 0.16);
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.exponentialRampToValueAtTime(peak, now + 0.004);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.07);
    osc.connect(gain);
    gain.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.075);
  }

  public playMechanicalCrankStart(): void {
    this.unlock();
    if (!this.context || !this.masterGain || this.settings.muted || this.settings.sfxVolume <= 0) {
      return;
    }
    const now = this.context.currentTime;
    const freqs = [150, 210];
    for (let i = 0; i < freqs.length; i++) {
      const start = now + i * 0.055;
      const osc = this.context.createOscillator();
      const gain = this.context.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freqs[i], start);
      osc.frequency.exponentialRampToValueAtTime(freqs[i] * 1.18, start + 0.07);
      const peak = clamp(this.settings.sfxVolume * 0.085, 0, 0.17);
      gain.gain.setValueAtTime(0.001, start);
      gain.gain.exponentialRampToValueAtTime(peak, start + 0.006);
      gain.gain.exponentialRampToValueAtTime(0.0001, start + 0.08);
      osc.connect(gain);
      gain.connect(this.masterGain);
      osc.start(start);
      osc.stop(start + 0.085);
    }
  }

  public playGearEngage(): void {
    this.unlock();
    if (!this.context || !this.masterGain || this.settings.muted || this.settings.sfxVolume <= 0) {
      return;
    }
    const now = this.context.currentTime;
    const osc = this.context.createOscillator();
    const gain = this.context.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(220, now);
    osc.frequency.exponentialRampToValueAtTime(440, now + 0.11);
    const peak = clamp(this.settings.sfxVolume * 0.1, 0, 0.2);
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.exponentialRampToValueAtTime(peak, now + 0.008);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.12);
    osc.connect(gain);
    gain.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.13);
  }

  public playGearDisengage(): void {
    this.unlock();
    if (!this.context || !this.masterGain || this.settings.muted || this.settings.sfxVolume <= 0) {
      return;
    }
    const now = this.context.currentTime;
    const osc = this.context.createOscillator();
    const gain = this.context.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(340, now);
    osc.frequency.exponentialRampToValueAtTime(160, now + 0.09);
    const peak = clamp(this.settings.sfxVolume * 0.085, 0, 0.16);
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.exponentialRampToValueAtTime(peak, now + 0.006);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.095);
    osc.connect(gain);
    gain.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.1);
  }

  public playTransmissionSuccess(): void {
    this.unlock();
    if (!this.context || !this.masterGain || this.settings.muted || this.settings.sfxVolume <= 0) {
      return;
    }
    const now = this.context.currentTime;
    const notes = [392, 493.88, 587.33, 783.99];
    for (let i = 0; i < notes.length; i++) {
      const start = now + i * 0.065;
      const osc = this.context.createOscillator();
      const gain = this.context.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(notes[i], start);
      const peak = clamp(this.settings.sfxVolume * 0.085, 0, 0.18);
      gain.gain.setValueAtTime(0.001, start);
      gain.gain.exponentialRampToValueAtTime(peak, start + 0.008);
      gain.gain.exponentialRampToValueAtTime(0.0001, start + 0.2);
      osc.connect(gain);
      gain.connect(this.masterGain);
      osc.start(start);
      osc.stop(start + 0.21);
    }
  }

  public playGearJam(): void {
    this.unlock();
    if (!this.context || !this.masterGain || this.settings.muted || this.settings.sfxVolume <= 0) {
      return;
    }
    const nowMs = typeof performance !== 'undefined' ? performance.now() : Date.now();
    if (nowMs - this.lastMechFaultAtMs < 450) {
      return;
    }
    this.lastMechFaultAtMs = nowMs;

    const now = this.context.currentTime;
    const osc = this.context.createOscillator();
    const gain = this.context.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(145, now);
    osc.frequency.exponentialRampToValueAtTime(68, now + 0.16);
    const peak = clamp(this.settings.sfxVolume * 0.09, 0, 0.18);
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.exponentialRampToValueAtTime(peak, now + 0.008);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.17);
    osc.connect(gain);
    gain.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.18);
  }

  public playMechanicalOverload(): void {
    this.unlock();
    if (!this.context || !this.masterGain || this.settings.muted || this.settings.sfxVolume <= 0) {
      return;
    }
    const nowMs = typeof performance !== 'undefined' ? performance.now() : Date.now();
    if (nowMs - this.lastMechFaultAtMs < 650) {
      return;
    }
    this.lastMechFaultAtMs = nowMs;

    const now = this.context.currentTime;
    for (let i = 0; i < 2; i++) {
      const start = now + i * 0.11;
      const osc = this.context.createOscillator();
      const gain = this.context.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(240 - i * 40, start);
      osc.frequency.exponentialRampToValueAtTime(95, start + 0.09);
      const peak = clamp(this.settings.sfxVolume * 0.08, 0, 0.17);
      gain.gain.setValueAtTime(0.001, start);
      gain.gain.exponentialRampToValueAtTime(peak, start + 0.008);
      gain.gain.exponentialRampToValueAtTime(0.0001, start + 0.095);
      osc.connect(gain);
      gain.connect(this.masterGain);
      osc.start(start);
      osc.stop(start + 0.1);
    }
  }

  public playWaterFill(): void {
    this.unlock();
    if (!this.context || !this.masterGain || this.settings.muted || this.settings.sfxVolume <= 0) {
      return;
    }
    const now = this.context.currentTime;
    const notes = [340, 460, 590];
    for (let i = 0; i < notes.length; i++) {
      const start = now + i * 0.045;
      const osc = this.context.createOscillator();
      const gain = this.context.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(notes[i], start);
      osc.frequency.exponentialRampToValueAtTime(notes[i] * 1.28, start + 0.06);

      const peak = clamp(this.settings.sfxVolume * 0.075, 0, 0.16);
      gain.gain.setValueAtTime(0.001, start);
      gain.gain.exponentialRampToValueAtTime(peak, start + 0.008);
      gain.gain.exponentialRampToValueAtTime(0.0001, start + 0.07);

      osc.connect(gain);
      gain.connect(this.masterGain);
      osc.start(start);
      osc.stop(start + 0.075);
    }
  }

  public playValveAdjust(): void {
    this.unlock();
    if (!this.context || !this.masterGain || this.settings.muted || this.settings.sfxVolume <= 0) {
      return;
    }
    const now = this.context.currentTime;
    const osc = this.context.createOscillator();
    const gain = this.context.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(240, now);
    osc.frequency.exponentialRampToValueAtTime(340, now + 0.038);

    const peak = clamp(this.settings.sfxVolume * 0.055, 0, 0.12);
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.exponentialRampToValueAtTime(peak, now + 0.005);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.045);

    osc.connect(gain);
    gain.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.05);
  }

  public playSteamHiss(): void {
    this.unlock();
    if (!this.context || !this.masterGain || this.settings.muted || this.settings.sfxVolume <= 0) {
      return;
    }
    const nowMs = typeof performance !== 'undefined' ? performance.now() : Date.now();
    if (nowMs - this.lastSteamCueAtMs < 650) {
      return;
    }
    this.lastSteamCueAtMs = nowMs;

    const now = this.context.currentTime;
    const sampleRate = this.context.sampleRate;
    const len = Math.floor(sampleRate * 0.24);
    const buf = this.context.createBuffer(1, len, sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) {
      data[i] = (Math.random() * 2 - 1) * Math.sin((i / len) * Math.PI);
    }

    const src = this.context.createBufferSource();
    src.buffer = buf;
    const filter = this.context.createBiquadFilter();
    filter.type = 'highpass';
    filter.frequency.setValueAtTime(2100, now);

    const gain = this.context.createGain();
    const peak = clamp(this.settings.sfxVolume * 0.075, 0, 0.15);
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.exponentialRampToValueAtTime(peak, now + 0.04);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.23);

    src.connect(filter);
    filter.connect(gain);
    gain.connect(this.masterGain);
    src.start(now);
  }

  public playMeasurementRecord(): void {
    this.unlock();
    if (!this.context || !this.masterGain || this.settings.muted || this.settings.sfxVolume <= 0) {
      return;
    }
    const now = this.context.currentTime;
    const notes = [523.25, 659.25];
    for (let i = 0; i < notes.length; i++) {
      const start = now + i * 0.055;
      const osc = this.context.createOscillator();
      const gain = this.context.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(notes[i], start);
      const peak = clamp(this.settings.sfxVolume * 0.085, 0, 0.18);
      gain.gain.setValueAtTime(0.001, start);
      gain.gain.exponentialRampToValueAtTime(peak, start + 0.008);
      gain.gain.exponentialRampToValueAtTime(0.0001, start + 0.14);
      osc.connect(gain);
      gain.connect(this.masterGain);
      osc.start(start);
      osc.stop(start + 0.15);
    }
  }

  public playExperimentSuccess(): void {
    this.playTransmissionSuccess();
  }

  public playCalibrationScrewClick(): void {
    this.unlock();
    if (!this.context || !this.masterGain || this.settings.muted || this.settings.sfxVolume <= 0) {
      return;
    }
    const now = this.context.currentTime;
    const osc = this.context.createOscillator();
    const gain = this.context.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(760, now);
    osc.frequency.exponentialRampToValueAtTime(510, now + 0.025);
    const peak = clamp(this.settings.sfxVolume * 0.05, 0, 0.11);
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.exponentialRampToValueAtTime(peak, now + 0.003);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.03);
    osc.connect(gain);
    gain.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.035);
  }

  public playCalibrationStandardVerify(): void {
    this.unlock();
    if (!this.context || !this.masterGain || this.settings.muted || this.settings.sfxVolume <= 0) {
      return;
    }
    const now = this.context.currentTime;
    const notes = [587.33, 880];
    for (let i = 0; i < notes.length; i++) {
      const start = now + i * 0.055;
      const osc = this.context.createOscillator();
      const gain = this.context.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(notes[i], start);
      const peak = clamp(this.settings.sfxVolume * 0.08, 0, 0.16);
      gain.gain.setValueAtTime(0.001, start);
      gain.gain.exponentialRampToValueAtTime(peak, start + 0.006);
      gain.gain.exponentialRampToValueAtTime(0.0001, start + 0.14);
      osc.connect(gain);
      gain.connect(this.masterGain);
      osc.start(start);
      osc.stop(start + 0.15);
    }
  }

  public playCalibrationConfirmed(): void {
    this.unlock();
    if (!this.context || !this.masterGain || this.settings.muted || this.settings.sfxVolume <= 0) {
      return;
    }
    const now = this.context.currentTime;
    const notes = [440, 554.37, 659.25, 880];
    for (let i = 0; i < notes.length; i++) {
      const start = now + i * 0.055;
      const osc = this.context.createOscillator();
      const gain = this.context.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(notes[i], start);
      const peak = clamp(this.settings.sfxVolume * 0.08, 0, 0.16);
      gain.gain.setValueAtTime(0.001, start);
      gain.gain.exponentialRampToValueAtTime(peak, start + 0.007);
      gain.gain.exponentialRampToValueAtTime(0.0001, start + 0.16);
      osc.connect(gain);
      gain.connect(this.masterGain);
      osc.start(start);
      osc.stop(start + 0.17);
    }
  }

  public playCalibrationInvalidWarning(): void {
    this.unlock();
    if (!this.context || !this.masterGain || this.settings.muted || this.settings.sfxVolume <= 0) {
      return;
    }
    const now = this.context.currentTime;
    const osc = this.context.createOscillator();
    const gain = this.context.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(310, now);
    osc.frequency.exponentialRampToValueAtTime(195, now + 0.14);
    const peak = clamp(this.settings.sfxVolume * 0.065, 0, 0.13);
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.exponentialRampToValueAtTime(peak, now + 0.008);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.15);
    osc.connect(gain);
    gain.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.16);
  }

  public playHypsometerPuzzleSuccess(): void {
    this.playTransmissionSuccess();
  }

  public playCalculationStepClick(): void {
    this.unlock();
    if (!this.context || !this.masterGain || this.settings.muted || this.settings.sfxVolume <= 0) {
      return;
    }
    const now = this.context.currentTime;
    const osc = this.context.createOscillator();
    const gain = this.context.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(640, now);
    osc.frequency.exponentialRampToValueAtTime(860, now + 0.036);
    const peak = clamp(this.settings.sfxVolume * 0.065, 0, 0.14);
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.exponentialRampToValueAtTime(peak, now + 0.004);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.045);
    osc.connect(gain);
    gain.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.05);
  }

  public playParchmentRustle(): void {
    this.unlock();
    if (!this.context || !this.masterGain || this.settings.muted || this.settings.sfxVolume <= 0) {
      return;
    }
    const now = this.context.currentTime;
    const sampleRate = this.context.sampleRate;
    const len = Math.floor(sampleRate * 0.14);
    const buf = this.context.createBuffer(1, len, sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) {
      data[i] = (Math.random() * 2 - 1) * Math.sin((i / len) * Math.PI);
    }
    const src = this.context.createBufferSource();
    src.buffer = buf;
    const filter = this.context.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(1450, now);
    filter.Q.setValueAtTime(0.9, now);

    const gain = this.context.createGain();
    const peak = clamp(this.settings.sfxVolume * 0.065, 0, 0.14);
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.exponentialRampToValueAtTime(peak, now + 0.03);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.14);
    src.connect(filter);
    filter.connect(gain);
    gain.connect(this.masterGain);
    src.start(now);
  }

  public playJournalQuillWrite(): void {
    this.unlock();
    if (!this.context || !this.masterGain || this.settings.muted || this.settings.sfxVolume <= 0) {
      return;
    }
    const now = this.context.currentTime;
    const notes = [480, 620, 740];
    for (let i = 0; i < notes.length; i++) {
      const start = now + i * 0.06;
      const osc = this.context.createOscillator();
      const gain = this.context.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(notes[i], start);
      osc.frequency.exponentialRampToValueAtTime(notes[i] * 1.12, start + 0.045);
      const peak = clamp(this.settings.sfxVolume * 0.05, 0, 0.11);
      gain.gain.setValueAtTime(0.001, start);
      gain.gain.exponentialRampToValueAtTime(peak, start + 0.006);
      gain.gain.exponentialRampToValueAtTime(0.0001, start + 0.055);
      osc.connect(gain);
      gain.connect(this.masterGain);
      osc.start(start);
      osc.stop(start + 0.06);
    }
  }

  public playElevationPuzzleSuccess(): void {
    this.playTransmissionSuccess();
  }

  public playLevelCompleteVictory(): void {
    if (!this.context || !this.masterGain || this.settings.muted || this.settings.sfxVolume <= 0) {
      return;
    }
    const now = this.context.currentTime;
    const chord = [293.66, 369.99, 440, 587.33, 739.99];
    for (let i = 0; i < chord.length; i++) {
      const start = now + i * 0.085;
      const osc = this.context.createOscillator();
      const gain = this.context.createGain();
      osc.type = i >= 3 ? 'triangle' : 'sine';
      osc.frequency.setValueAtTime(chord[i], start);
      const peak = clamp(this.settings.sfxVolume * (i === chord.length - 1 ? 0.14 : 0.095), 0, 0.24);
      gain.gain.setValueAtTime(0.001, start);
      gain.gain.exponentialRampToValueAtTime(peak, start + 0.025);
      gain.gain.exponentialRampToValueAtTime(0.0001, start + (i === chord.length - 1 ? 0.72 : 0.42));
      osc.connect(gain);
      gain.connect(this.masterGain);
      osc.start(start);
      osc.stop(start + 0.76);
    }
  }

  public playStarReveal(starIndex: number): void {
    if (!this.context || !this.masterGain || this.settings.muted || this.settings.sfxVolume <= 0) {
      return;
    }
    const baseFreqs = [587.33, 739.99, 880];
    const idx = Math.max(0, Math.min(baseFreqs.length - 1, Math.floor(starIndex) - 1));
    const freq = baseFreqs[idx];
    const now = this.context.currentTime;

    const osc = this.context.createOscillator();
    const overtone = this.context.createOscillator();
    const gain = this.context.createGain();
    osc.type = 'triangle';
    overtone.type = 'sine';
    osc.frequency.setValueAtTime(freq, now);
    overtone.frequency.setValueAtTime(freq * 2, now);

    const peak = clamp(this.settings.sfxVolume * 0.11, 0, 0.2);
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.exponentialRampToValueAtTime(peak, now + 0.014);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.34);

    osc.connect(gain);
    overtone.connect(gain);
    gain.connect(this.masterGain);
    osc.start(now);
    overtone.start(now);
    osc.stop(now + 0.36);
    overtone.stop(now + 0.36);
  }

  public playAchievementUnlock(): void {
    if (!this.context || !this.masterGain || this.settings.muted || this.settings.sfxVolume <= 0) {
      return;
    }
    const now = this.context.currentTime;
    const notes = [659.25, 987.77];
    for (let i = 0; i < notes.length; i++) {
      const start = now + i * 0.095;
      const osc = this.context.createOscillator();
      const gain = this.context.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(notes[i], start);
      const peak = clamp(this.settings.sfxVolume * 0.085, 0, 0.17);
      gain.gain.setValueAtTime(0.001, start);
      gain.gain.exponentialRampToValueAtTime(peak, start + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.0001, start + 0.28);
      osc.connect(gain);
      gain.connect(this.masterGain);
      osc.start(start);
      osc.stop(start + 0.3);
    }
  }

  public playLevelUnlock(): void {
    if (!this.context || !this.masterGain || this.settings.muted || this.settings.sfxVolume <= 0) {
      return;
    }
    const now = this.context.currentTime;
    const notes = [293.66, 440, 587.33];
    for (let i = 0; i < notes.length; i++) {
      const start = now + i * 0.11;
      const osc = this.context.createOscillator();
      const gain = this.context.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(notes[i], start);
      const peak = clamp(this.settings.sfxVolume * 0.09, 0, 0.18);
      gain.gain.setValueAtTime(0.001, start);
      gain.gain.exponentialRampToValueAtTime(peak, start + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0001, start + 0.34);
      osc.connect(gain);
      gain.connect(this.masterGain);
      osc.start(start);
      osc.stop(start + 0.36);
    }
  }

  public playGearLubricate(): void {
    if (!this.context || !this.masterGain || this.settings.muted || this.settings.sfxVolume <= 0) {
      return;
    }

    const now = this.context.currentTime;
    const notes = [330, 440, 660];
    for (let i = 0; i < notes.length; i++) {
      const start = now + i * 0.055;
      const osc = this.context.createOscillator();
      const gain = this.context.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(notes[i], start);
      const peak = clamp(this.settings.sfxVolume * 0.08, 0, 0.15);
      gain.gain.setValueAtTime(0.001, start);
      gain.gain.exponentialRampToValueAtTime(peak, start + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.0001, start + 0.14);
      osc.connect(gain);
      gain.connect(this.masterGain);
      osc.start(start);
      osc.stop(start + 0.15);
    }
  }

  public playJamCleared(): void {
    if (!this.context || !this.masterGain || this.settings.muted || this.settings.sfxVolume <= 0) {
      return;
    }

    const now = this.context.currentTime;
    const freqs = [246.94, 329.63, 493.88];
    for (let i = 0; i < freqs.length; i++) {
      const start = now + i * 0.065;
      const osc = this.context.createOscillator();
      const gain = this.context.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freqs[i], start);
      const peak = clamp(this.settings.sfxVolume * 0.095, 0, 0.18);
      gain.gain.setValueAtTime(0.001, start);
      gain.gain.exponentialRampToValueAtTime(peak, start + 0.012);
      gain.gain.exponentialRampToValueAtTime(0.0001, start + 0.18);
      osc.connect(gain);
      gain.connect(this.masterGain);
      osc.start(start);
      osc.stop(start + 0.19);
    }
  }

  public playEquipmentStressWarning(): void {
    if (!this.context || !this.masterGain || this.settings.muted || this.settings.sfxVolume <= 0) {
      return;
    }

    const now = this.context.currentTime;
    for (let i = 0; i < 2; i++) {
      const start = now + i * 0.13;
      const osc = this.context.createOscillator();
      const gain = this.context.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(195 - i * 25, start);
      osc.frequency.exponentialRampToValueAtTime(118, start + 0.11);
      const peak = clamp(this.settings.sfxVolume * 0.09, 0, 0.16);
      gain.gain.setValueAtTime(0.001, start);
      gain.gain.exponentialRampToValueAtTime(peak, start + 0.01);
      gain.gain.exponentialRampToValueAtTime(0.0001, start + 0.12);
      osc.connect(gain);
      gain.connect(this.masterGain);
      osc.start(start);
      osc.stop(start + 0.13);
    }
  }

  public playMountainChallengeSuccess(): void {
    if (!this.context || !this.masterGain || this.settings.muted || this.settings.sfxVolume <= 0) {
      return;
    }

    const now = this.context.currentTime;
    const notes = [392.0, 493.88, 587.33, 783.99];
    for (let i = 0; i < notes.length; i++) {
      const start = now + i * 0.08;
      const osc = this.context.createOscillator();
      const gain = this.context.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(notes[i], start);
      const peak = clamp(this.settings.sfxVolume * 0.12, 0, 0.22);
      gain.gain.setValueAtTime(0.001, start);
      gain.gain.exponentialRampToValueAtTime(peak, start + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0001, start + 0.34);
      osc.connect(gain);
      gain.connect(this.masterGain);
      osc.start(start);
      osc.stop(start + 0.36);
    }
  }

  public playGameVictoryFinale(): void {
    this.unlock();
    if (!this.context || !this.masterGain || this.settings.muted || this.settings.sfxVolume <= 0) {
      return;
    }

    const now = this.context.currentTime;
    // Resonant alpine brass & chime progression (D major rising to bright octave resolve)
    const arpeggio = [293.66, 369.99, 440.0, 587.33, 739.99, 880.0, 1174.66];
    for (let i = 0; i < arpeggio.length; i++) {
      const start = now + i * 0.11;
      const isFinal = i === arpeggio.length - 1;
      const osc = this.context.createOscillator();
      const shimmer = this.context.createOscillator();
      const gain = this.context.createGain();

      osc.type = i < 3 ? 'triangle' : 'sine';
      shimmer.type = 'triangle';
      osc.frequency.setValueAtTime(arpeggio[i], start);
      shimmer.frequency.setValueAtTime(arpeggio[i] * 1.5, start);

      const peak = clamp(this.settings.sfxVolume * (isFinal ? 0.14 : 0.095), 0, 0.24);
      gain.gain.setValueAtTime(0.001, start);
      gain.gain.exponentialRampToValueAtTime(peak, start + 0.03);
      gain.gain.exponentialRampToValueAtTime(0.0001, start + (isFinal ? 1.15 : 0.48));

      osc.connect(gain);
      shimmer.connect(gain);
      gain.connect(this.masterGain);
      osc.start(start);
      shimmer.start(start);
      osc.stop(start + (isFinal ? 1.2 : 0.52));
      shimmer.stop(start + (isFinal ? 1.2 : 0.52));
    }
  }

  public playFinalReportConfirm(): void {
    this.unlock();
    if (!this.context || !this.masterGain || this.settings.muted || this.settings.sfxVolume <= 0) {
      return;
    }
    const now = this.context.currentTime;
    const notes = [523.25, 659.25, 783.99, 1046.5];
    for (let i = 0; i < notes.length; i++) {
      const start = now + i * 0.065;
      const osc = this.context.createOscillator();
      const gain = this.context.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(notes[i], start);
      const peak = clamp(this.settings.sfxVolume * 0.085, 0, 0.17);
      gain.gain.setValueAtTime(0.001, start);
      gain.gain.exponentialRampToValueAtTime(peak, start + 0.012);
      gain.gain.exponentialRampToValueAtTime(0.0001, start + 0.28);
      osc.connect(gain);
      gain.connect(this.masterGain);
      osc.start(start);
      osc.stop(start + 0.3);
    }
  }

  public playEndingSceneChord(sceneIndex: number): void {
    this.unlock();
    if (!this.context || !this.masterGain || this.settings.muted) {
      return;
    }
    const vol = Math.max(this.settings.musicVolume, this.settings.sfxVolume * 0.7);
    if (vol <= 0) {
      return;
    }
    const chords: readonly (readonly number[])[] = [
      [220.0, 277.18, 329.63],
      [246.94, 311.13, 369.99],
      [261.63, 329.63, 392.0],
      [293.66, 369.99, 440.0],
      [293.66, 440.0, 587.33, 739.99],
    ];
    const chord = chords[Math.max(0, Math.min(chords.length - 1, Math.floor(sceneIndex)))];
    const now = this.context.currentTime;
    for (let i = 0; i < chord.length; i++) {
      const osc = this.context.createOscillator();
      const gain = this.context.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(chord[i], now + i * 0.05);
      const peak = clamp(vol * 0.065, 0, 0.14);
      gain.gain.setValueAtTime(0.001, now + i * 0.05);
      gain.gain.exponentialRampToValueAtTime(peak, now + i * 0.05 + 0.12);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + i * 0.05 + 1.1);
      osc.connect(gain);
      gain.connect(this.masterGain);
      osc.start(now + i * 0.05);
      osc.stop(now + i * 0.05 + 1.15);
    }
  }

  private maybePlayTubeBubbling(): void {
    if (
      !this.context ||
      !this.masterGain ||
      this.settings.muted ||
      this.settings.sfxVolume <= 0 ||
      this.barometricBubbleIntensity < 0.15
    ) {
      return;
    }
    const nowMs = typeof performance !== 'undefined' ? performance.now() : Date.now();
    const minIntervalMs = clamp(720 - this.barometricBubbleIntensity * 420, 260, 720);
    if (nowMs - this.lastBubbleAtMs < minIntervalMs) {
      return;
    }
    if (Math.random() > 0.35 + this.barometricBubbleIntensity * 0.55) {
      return;
    }
    this.lastBubbleAtMs = nowMs;

    const now = this.context.currentTime;
    const osc = this.context.createOscillator();
    const gain = this.context.createGain();
    const baseFreq = 290 + Math.random() * 210;
    osc.type = 'sine';
    osc.frequency.setValueAtTime(baseFreq, now);
    osc.frequency.exponentialRampToValueAtTime(baseFreq * 1.48, now + 0.045);

    const peak = clamp(
      this.settings.sfxVolume * (0.015 + this.barometricBubbleIntensity * 0.025),
      0,
      0.06,
    );
    gain.gain.setValueAtTime(0.0005, now);
    gain.gain.exponentialRampToValueAtTime(peak, now + 0.008);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.055);

    osc.connect(gain);
    gain.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.06);

    if (this.barometricSteamIntensity > 0.48 && Math.random() < 0.22) {
      this.playSteamHiss();
    }
  }

  private maybePlayFireCrackle(): void {
    if (
      !this.context ||
      !this.masterGain ||
      this.settings.muted ||
      this.settings.sfxVolume <= 0 ||
      this.furnaceState === 'cold'
    ) {
      return;
    }
    const airScale = clamp(0.6 + (this.effectiveAirflowPct / 100) * 0.85, 0.55, 1.45);
    const baseProbability =
      this.furnaceState === 'overheating'
        ? 0.72
        : this.furnaceState === 'stable' || this.furnaceState === 'heating'
          ? 0.45
          : this.furnaceState === 'igniting'
            ? 0.6
            : this.furnaceHeatNorm > 0.15
              ? 0.2
              : 0;
    const probability = clamp(baseProbability * airScale, 0, 0.92);
    if (Math.random() > probability) return;

    const now = this.context.currentTime;
    const osc = this.context.createOscillator();
    const gain = this.context.createGain();
    osc.type = 'square';
    osc.frequency.setValueAtTime(1100 + Math.random() * 1400, now);
    osc.frequency.exponentialRampToValueAtTime(320, now + 0.018);

    const peak = clamp(this.settings.sfxVolume * (0.014 + this.furnaceHeatNorm * 0.025), 0, 0.055);
    gain.gain.setValueAtTime(0.0005, now);
    gain.gain.exponentialRampToValueAtTime(peak, now + 0.003);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.022);
    osc.connect(gain);
    gain.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.025);
  }

  private playBellowsPuff(): void {
    if (!this.context || !this.masterGain) return;
    const sampleRate = this.context.sampleRate;
    const length = Math.floor(sampleRate * 0.18);
    const buf = this.context.createBuffer(1, length, sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < length; i++) {
      data[i] = (Math.random() * 2 - 1) * (1 - i / length);
    }

    const src = this.context.createBufferSource();
    src.buffer = buf;
    const filter = this.context.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(360, this.context.currentTime);
    filter.Q.setValueAtTime(1.4, this.context.currentTime);

    const gain = this.context.createGain();
    const peak = clamp(this.settings.sfxVolume * 0.11, 0, 0.2);
    gain.gain.setValueAtTime(0.001, this.context.currentTime);
    gain.gain.exponentialRampToValueAtTime(peak, this.context.currentTime + 0.03);
    gain.gain.exponentialRampToValueAtTime(0.0001, this.context.currentTime + 0.18);

    src.connect(filter);
    filter.connect(gain);
    gain.connect(this.masterGain);
    src.start();
  }

  private playCoalShift(): void {
    if (!this.context || !this.masterGain) return;
    const now = this.context.currentTime;
    const osc = this.context.createOscillator();
    const gain = this.context.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(128, now);
    osc.frequency.exponentialRampToValueAtTime(64, now + 0.1);

    const peak = clamp(this.settings.sfxVolume * 0.1, 0, 0.2);
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.exponentialRampToValueAtTime(peak, now + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.11);

    osc.connect(gain);
    gain.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.12);
  }

  private playMechanicalGearTick(): void {
    if (
      !this.context ||
      !this.masterGain ||
      this.settings.muted ||
      this.simulationPaused ||
      this.settings.sfxVolume <= 0
    ) {
      return;
    }
    // Only tick when the drive is actively spinning and not jammed
    if (!this.mechRunning || this.mechJammed) {
      return;
    }
    const effectiveRpm = Math.max(12, this.mechOutputRpm);
    const intervalMs = clamp(18000 / effectiveRpm, 240, 1400);
    const nowMs = typeof performance !== 'undefined' ? performance.now() : Date.now();
    if (nowMs - this.lastMechTickAtMs < intervalMs) {
      return;
    }
    this.lastMechTickAtMs = nowMs;

    const now = this.context.currentTime;
    const osc = this.context.createOscillator();
    const gain = this.context.createGain();
    const baseFreq = clamp(135 + effectiveRpm * 2.1, 135, 310);
    osc.type = this.mechEngaged ? 'triangle' : 'square';
    osc.frequency.setValueAtTime(baseFreq, now);
    osc.frequency.exponentialRampToValueAtTime(baseFreq * 0.62, now + 0.032);

    const peak = clamp(
      this.settings.sfxVolume * (this.mechEngaged ? 0.038 : 0.022),
      0,
      0.075,
    );
    gain.gain.setValueAtTime(0.0005, now);
    gain.gain.exponentialRampToValueAtTime(peak, now + 0.005);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.036);

    osc.connect(gain);
    gain.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.04);
  }

  private startHearthAmbience(): void {
    if (!this.context || !this.ambientGain || this.isAmbientRunning) {
      return;
    }

    try {
      const sampleRate = this.context.sampleRate;
      const bufferLength = sampleRate * 2;
      const noiseBuffer = this.context.createBuffer(1, bufferLength, sampleRate);
      const data = noiseBuffer.getChannelData(0);

      let lastOut = 0;
      for (let i = 0; i < bufferLength; i++) {
        const white = Math.random() * 2 - 1;
        lastOut = (lastOut + 0.025 * white) / 1.025;
        const crackle = Math.random() > 0.9982 ? (Math.random() * 2 - 1) * 0.42 : 0;
        data[i] = clamp(lastOut * 2.4 + crackle, -0.9, 0.9);
      }

      const source = this.context.createBufferSource();
      source.buffer = noiseBuffer;
      source.loop = true;

      const lowpass = this.context.createBiquadFilter();
      lowpass.type = 'lowpass';
      lowpass.frequency.setValueAtTime(260, this.context.currentTime);

      source.connect(lowpass);
      lowpass.connect(this.ambientGain);
      source.start();

      this.ambientSource = source;
      this.ambientFilter = lowpass;

      if (this.windGain) {
        const windBufferLength = sampleRate * 2;
        const windBuf = this.context.createBuffer(1, windBufferLength, sampleRate);
        const windData = windBuf.getChannelData(0);
        let smoothWind = 0;
        for (let i = 0; i < windBufferLength; i++) {
          const white = Math.random() * 2 - 1;
          smoothWind = (smoothWind + 0.06 * white) / 1.06;
          windData[i] = clamp(smoothWind * 2.2, -0.85, 0.85);
        }
        const wSrc = this.context.createBufferSource();
        wSrc.buffer = windBuf;
        wSrc.loop = true;

        const wFilter = this.context.createBiquadFilter();
        wFilter.type = 'bandpass';
        wFilter.frequency.setValueAtTime(340, this.context.currentTime);
        wFilter.Q.setValueAtTime(1.1, this.context.currentTime);

        wSrc.connect(wFilter);
        wFilter.connect(this.windGain);
        wSrc.start();

        this.windSource = wSrc;
        this.windFilter = wFilter;
      }

      this.isAmbientRunning = true;
      this.syncVolumes();
    } catch {
      this.isAmbientRunning = false;
    }
  }

  private syncVolumes(): void {
    if (!this.context || !this.masterGain || !this.ambientGain) return;
    const now = this.context.currentTime;
    const master = this.settings.muted || this.simulationPaused ? 0 : clamp(this.settings.masterVolume, 0, 1);
    const airRatio = clamp(this.effectiveAirflowPct / 100, 0, 1);
    const airflowAmp = this.inForgeScene ? 0.72 + airRatio * 0.68 : 1.0;
    const stateScale =
      !this.inForgeScene
        ? 1.0
        : this.furnaceState === 'cold'
          ? 0.22 + airRatio * 0.18
          : this.furnaceState === 'cooling' || this.furnaceState === 'fuel_depleted'
            ? 0.35 + this.furnaceHeatNorm * 0.45
            : this.furnaceState === 'overheating'
              ? 1.45
              : 0.65 + this.furnaceHeatNorm * 0.75;
    const ambient = clamp(this.settings.sfxVolume * 0.12 * stateScale * airflowAmp, 0, 0.34);

    if (this.ambientFilter) {
      const targetCutoff = this.inForgeScene
        ? 180 + airRatio * 480 + (this.draftOpeningPct / 100) * 140
        : 260;
      this.ambientFilter.frequency.setTargetAtTime(targetCutoff, now, 0.08);
    }

    if (this.windGain && this.windFilter) {
      const windNorm = clamp(this.windIntensityPct / 100, 0, 1);
      const alpineActive = this.inForgeScene && this.isAlpineLevel && !this.simulationPaused && !this.settings.muted;
      const windLevel = alpineActive
        ? clamp(this.settings.sfxVolume * (0.04 + windNorm * 0.13 + (this.windGustActive ? 0.06 : 0)), 0, 0.26)
        : 0;
      const windCutoff = 240 + windNorm * 440 + (this.windGustActive ? 190 : 0);
      this.windGain.gain.setTargetAtTime(windLevel, now, 0.12);
      this.windFilter.frequency.setTargetAtTime(windCutoff, now, 0.12);
    }

    this.masterGain.gain.setTargetAtTime(master, now, 0.03);
    this.ambientGain.gain.setTargetAtTime(ambient, now, 0.08);
  }

  public destroy(): void {
    if (this.gearIntervalId !== null && typeof window !== 'undefined') {
      window.clearInterval(this.gearIntervalId);
      this.gearIntervalId = null;
    }

    if (this.crackleIntervalId !== null && typeof window !== 'undefined') {
      window.clearInterval(this.crackleIntervalId);
      this.crackleIntervalId = null;
    }

    if (this.ambientSource) {
      try {
        this.ambientSource.stop();
        this.ambientSource.disconnect();
      } catch {
        // Ignore already-stopped source.
      }
      this.ambientSource = null;
    }
    this.ambientFilter = null;

    if (this.windSource) {
      try {
        this.windSource.stop();
        this.windSource.disconnect();
      } catch {
        // Ignore already-stopped wind source.
      }
      this.windSource = null;
    }
    this.windFilter = null;
    this.windGain = null;

    this.isAmbientRunning = false;

    if (this.context) {
      void this.context.close().catch(() => undefined);
      this.context = null;
    }

    this.masterGain = null;
    this.ambientGain = null;
  }
}
