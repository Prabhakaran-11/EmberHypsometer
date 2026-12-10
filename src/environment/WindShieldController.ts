import { clamp } from '../utils/math';
import { EnvironmentalProfileConfig } from './EnvironmentConfiguration';

/**
 * Manages the protective Wind Shield / Furnace Shutter (0%–100%).
 * Raising the shield reduces destructive crosswind heat-loss exposure while preserving
 * a minimum combustion ventilation floor so bellows and chimney draft remain functional.
 */
export class WindShieldController {
  private readonly config: EnvironmentalProfileConfig;
  private positionPct: number;
  private adjusted = false;

  constructor(config: EnvironmentalProfileConfig) {
    this.config = config;
    this.positionPct = clamp(config.initialWindShieldPct, 0, 100);
  }

  public getPositionPct(): number {
    return this.positionPct;
  }

  public hasBeenAdjusted(): boolean {
    return this.adjusted;
  }

  public setPositionPct(nextPct: number): { changed: boolean; positionPct: number } {
    if (!Number.isFinite(nextPct)) {
      return { changed: false, positionPct: this.positionPct };
    }
    const quantized = Math.round(clamp(nextPct, 0, 100) / 5) * 5;
    const changed = quantized !== this.positionPct;
    if (changed) {
      this.positionPct = quantized;
      this.adjusted = true;
    }
    return { changed, positionPct: this.positionPct };
  }

  /**
   * Returns effective wind exposure ratio in [minVentilationExposureFloor, 1.0].
   * At 0% shield: 100% exposed (1.0).
   * At 100% shield: shielded down to minVentilationExposureFloor (15%) for safe draft.
   */
  public getEffectiveExposureRatio(): number {
    if (!this.config.isAlpineExposed) {
      return 0;
    }
    const shieldNorm = clamp(this.positionPct / 100, 0, 1);
    const rawResidual = 1 - shieldNorm * this.config.maxWindAttenuationRatio;
    return clamp(rawResidual, this.config.minVentilationExposureFloor, 1);
  }

  public reset(): void {
    this.positionPct = clamp(this.config.initialWindShieldPct, 0, 100);
    this.adjusted = false;
  }

  public restore(positionPct: number, adjusted = false): void {
    this.positionPct = Number.isFinite(positionPct)
      ? Math.round(clamp(positionPct, 0, 100) / 5) * 5
      : clamp(this.config.initialWindShieldPct, 0, 100);
    this.adjusted = Boolean(adjusted);
  }
}
