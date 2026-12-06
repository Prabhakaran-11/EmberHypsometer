import { clamp } from '../utils/math';
import { DEFAULT_SETTINGS, GameSettings } from '../utils/storage';

export class AudioManager {
  private context: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private ambientGain: GainNode | null = null;
  private ambientSource: AudioBufferSourceNode | null = null;
  private settings: GameSettings = { ...DEFAULT_SETTINGS };
  private isAmbientRunning = false;

  public applySettings(nextSettings: GameSettings): void {
    this.settings = { ...nextSettings };
    this.syncVolumes();
  }

  public unlock(): void {
    if (typeof window === 'undefined') return;
    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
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
    osc.frequency.exponentialRampToValueAtTime(175, now + 0.055);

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
    osc.frequency.setValueAtTime(190, now);
    osc.frequency.exponentialRampToValueAtTime(95, now + 0.14);

    const peak = clamp(this.settings.sfxVolume * 0.08, 0, 0.2);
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

      // Warm brown-noise hearth draft floor with subtle crackle impulses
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
    const ambient = clamp(this.settings.ambientVolume * 0.14, 0, 0.3);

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
