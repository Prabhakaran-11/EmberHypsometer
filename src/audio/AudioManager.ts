import { clamp } from '../utils/math';
import { createDefaultSettings, GameSettings } from '../utils/storage';

export class AudioManager {
  private context: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private ambientGain: GainNode | null = null;
  private ambientSource: AudioBufferSourceNode | null = null;
  private settings: GameSettings = createDefaultSettings();
  private isAmbientRunning = false;
  private lastHoverAtMs = 0;

  public applySettings(nextSettings: GameSettings): void {
    this.settings = { ...nextSettings };
    this.syncVolumes();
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
        this.ambientGain.connect(this.masterGain);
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
  }

  public playUiHover(): void {
    // Only play hover ticks once audio context has already been unlocked by a gesture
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

    const peak = clamp(this.settings.sfxVolume * 0.045, 0, 0.1);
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

  public playEmberStir(): void {
    this.unlock();
    if (!this.context || !this.masterGain || this.settings.muted || this.settings.sfxVolume <= 0) {
      return;
    }

    const now = this.context.currentTime;
    const osc = this.context.createOscillator();
    const gain = this.context.createGain();

    osc.type = 'sine';
    osc.frequency.setValueAtTime(195, now);
    osc.frequency.exponentialRampToValueAtTime(92, now + 0.14);

    const peak = clamp(this.settings.sfxVolume * 0.085, 0, 0.22);
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.exponentialRampToValueAtTime(peak, now + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.16);

    osc.connect(gain);
    gain.connect(this.masterGain);

    osc.start(now);
    osc.stop(now + 0.17);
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
        const crackle = Math.random() > 0.9987 ? (Math.random() * 2 - 1) * 0.35 : 0;
        data[i] = clamp(lastOut * 2.4 + crackle, -0.9, 0.9);
      }

      const source = this.context.createBufferSource();
      source.buffer = noiseBuffer;
      source.loop = true;

      const lowpass = this.context.createBiquadFilter();
      lowpass.type = 'lowpass';
      lowpass.frequency.setValueAtTime(240, this.context.currentTime);

      source.connect(lowpass);
      lowpass.connect(this.ambientGain);
      source.start();

      this.ambientSource = source;
      this.isAmbientRunning = true;
      this.syncVolumes();
    } catch {
      this.isAmbientRunning = false;
    }
  }

  private syncVolumes(): void {
    if (!this.context || !this.masterGain || !this.ambientGain) return;
    const now = this.context.currentTime;
    const master = this.settings.muted ? 0 : clamp(this.settings.masterVolume, 0, 1);
    // Scale forge ambience by SFX/effects slider since no background music track exists in Phase 2
    const ambient = clamp(this.settings.sfxVolume * 0.11, 0, 0.22);

    this.masterGain.gain.setTargetAtTime(master, now, 0.03);
    this.ambientGain.gain.setTargetAtTime(ambient, now, 0.05);
  }

  public destroy(): void {
    if (this.ambientSource) {
      try {
        this.ambientSource.stop();
        this.ambientSource.disconnect();
      } catch {
        // Ignore already-stopped source.
      }
      this.ambientSource = null;
    }

    this.isAmbientRunning = false;

    if (this.context) {
      void this.context.close().catch(() => undefined);
      this.context = null;
    }

    this.masterGain = null;
    this.ambientGain = null;
  }
}
