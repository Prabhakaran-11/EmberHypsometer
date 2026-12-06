import { clamp } from '../utils/math';

/**
 * Simulates normalized workshop duct air pressure (0.0 to 1.0 gauge units)
 * driven by bellows compression pulses and airflow buildup. Explicitly distinct
 * from real-world barometric/pascal scientific measurements.
 */
export class AirPressureSimulation {
  private normalizedPressure = 0.2;
  private pulseTransient = 0;

  public getNormalizedPressure(): number {
    return this.normalizedPressure;
  }

  public getPulseTransient(): number {
    return this.pulseTransient;
  }

  public injectPumpPulse(strength = 0.34): void {
    this.pulseTransient = clamp(this.pulseTransient + Math.max(0, strength), 0, 0.55);
  }

  public step(
    dt: number,
    generatedAirflowPct: number,
    draftOpeningPct: number,
  ): number {
    const safeDt = Math.max(0, dt);
    const genNorm = clamp(generatedAirflowPct / 100, 0, 1);
    const draftNorm = clamp(draftOpeningPct / 100, 0, 1);

    // Partially closing the draft creates slight backpressure while reducing duct flow
    const backPressureFactor = 1 + (1 - draftNorm) * 0.16;
    const steadyTarget = clamp(genNorm * 0.78 * backPressureFactor, 0, 1);

    if (safeDt > 0) {
      const responseRate = 1 - Math.exp(-safeDt * 4.8);
      this.normalizedPressure += (steadyTarget + this.pulseTransient - this.normalizedPressure) * responseRate;
      this.normalizedPressure = clamp(this.normalizedPressure, 0, 1);
      this.pulseTransient = Math.max(0, this.pulseTransient - safeDt * 1.45);
    }

    return this.normalizedPressure;
  }

  public reset(initialGeneratedAirflowPct = 40, initialDraftPct = 100): void {
    this.pulseTransient = 0;
    const genNorm = clamp(initialGeneratedAirflowPct / 100, 0, 1);
    const draftNorm = clamp(initialDraftPct / 100, 0, 1);
    this.normalizedPressure = clamp(genNorm * 0.78 * (1 + (1 - draftNorm) * 0.16), 0, 1);
  }

  public restore(normalizedPressure: number): void {
    this.pulseTransient = 0;
    this.normalizedPressure = Number.isFinite(normalizedPressure)
      ? clamp(normalizedPressure, 0, 1)
      : 0.2;
  }
}
