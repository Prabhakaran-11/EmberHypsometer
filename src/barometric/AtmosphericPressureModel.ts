import { clamp } from '../utils/math';
import { BarometricSystemConfig, DEFAULT_BAROMETRIC_CONFIG } from './BarometricConfiguration';

/**
 * Manages simulated ambient atmospheric pressure (kPa) for vented barometric tubes.
 * Distinct from pressurized bellows airflow; does not compute elevation in Phase 9.
 */
export class AtmosphericPressureModel {
  private readonly config: BarometricSystemConfig;
  private pressureKpa: number;

  constructor(config: BarometricSystemConfig = DEFAULT_BAROMETRIC_CONFIG) {
    this.config = config;
    this.pressureKpa = clamp(
      config.atmosphericPressureKpa,
      config.minPressureKpa,
      config.maxPressureKpa,
    );
  }

  public getPressureKpa(): number {
    return this.pressureKpa;
  }

  public setPressureKpa(nextKpa: number): number {
    if (!Number.isFinite(nextKpa)) {
      return this.pressureKpa;
    }
    this.pressureKpa = clamp(
      nextKpa,
      this.config.minPressureKpa,
      this.config.maxPressureKpa,
    );
    return this.pressureKpa;
  }

  public reset(): void {
    this.pressureKpa = clamp(
      this.config.atmosphericPressureKpa,
      this.config.minPressureKpa,
      this.config.maxPressureKpa,
    );
  }
}
