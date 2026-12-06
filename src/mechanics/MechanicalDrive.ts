import {
  DEFAULT_MECHANICAL_CONFIG,
  MechanicalSystemConfig,
} from './MechanicalConfiguration';

/**
 * Simplified hand-crank mechanical power source.
 * Generates 60 RPM (CW) and 12 simulated torque units by default when running.
 */
export class MechanicalDrive {
  private readonly config: MechanicalSystemConfig;
  private driveRunning = false;
  private transmissionEngaged = false;
  private crankAngleRad = 0;
  private outputShaftAngleRad = 0;
  private operatingSeconds = 0;

  constructor(config: MechanicalSystemConfig = DEFAULT_MECHANICAL_CONFIG) {
    this.config = config;
  }

  public isDriveRunning(): boolean {
    return this.driveRunning;
  }

  public isTransmissionEngaged(): boolean {
    return this.transmissionEngaged;
  }

  public getCrankAngleRad(): number {
    return this.crankAngleRad;
  }

  public getOutputShaftAngleRad(): number {
    return this.outputShaftAngleRad;
  }

  public getOperatingSeconds(): number {
    return this.operatingSeconds;
  }

  public startDrive(): { changed: boolean } {
    if (this.driveRunning) return { changed: false };
    this.driveRunning = true;
    return { changed: true };
  }

  public stopDrive(): { changed: boolean } {
    if (!this.driveRunning) return { changed: false };
    this.driveRunning = false;
    return { changed: true };
  }

  public engageTransmission(): { changed: boolean } {
    if (this.transmissionEngaged) return { changed: false };
    this.transmissionEngaged = true;
    return { changed: true };
  }

  public disengageTransmission(): { changed: boolean } {
    if (!this.transmissionEngaged) return { changed: false };
    this.transmissionEngaged = false;
    return { changed: true };
  }

  public step(
    dt: number,
    effectiveInputRpm: number,
    effectiveOutputRpm: number,
  ): { crankCompletedTurn: boolean; outputCompletedTurn: boolean } {
    const safeDt = Math.max(0, dt);
    if (!this.driveRunning || safeDt <= 0) {
      return { crankCompletedTurn: false, outputCompletedTurn: false };
    }

    this.operatingSeconds += safeDt;

    const twoPi = Math.PI * 2;
    let crankCompletedTurn = false;
    let outputCompletedTurn = false;

    if (Math.abs(effectiveInputRpm) > 0.001) {
      const prevCrank = this.crankAngleRad;
      const deltaCrank = (effectiveInputRpm / 60) * twoPi * safeDt;
      const nextCrank = prevCrank + deltaCrank;
      if (Math.floor(Math.abs(nextCrank) / twoPi) > Math.floor(Math.abs(prevCrank) / twoPi)) {
        crankCompletedTurn = true;
      }
      this.crankAngleRad = ((nextCrank % twoPi) + twoPi) % twoPi;
    }

    if (Math.abs(effectiveOutputRpm) > 0.001) {
      const prevOut = this.outputShaftAngleRad;
      const deltaOut = (effectiveOutputRpm / 60) * twoPi * safeDt;
      const nextOut = prevOut + deltaOut;
      if (Math.floor(Math.abs(nextOut) / twoPi) > Math.floor(Math.abs(prevOut) / twoPi)) {
        outputCompletedTurn = true;
      }
      this.outputShaftAngleRad = ((nextOut % twoPi) + twoPi) % twoPi;
    }

    return { crankCompletedTurn, outputCompletedTurn };
  }

  public reset(): void {
    this.driveRunning = false;
    this.transmissionEngaged = false;
    this.crankAngleRad = 0;
    this.outputShaftAngleRad = 0;
    this.operatingSeconds = 0;
  }

  public restore(params: {
    driveRunning: boolean;
    transmissionEngaged: boolean;
    crankAngleRad?: number;
    outputShaftAngleRad?: number;
  }): void {
    this.driveRunning = Boolean(params.driveRunning);
    this.transmissionEngaged = Boolean(params.transmissionEngaged);
    this.crankAngleRad =
      typeof params.crankAngleRad === 'number' && Number.isFinite(params.crankAngleRad)
        ? ((params.crankAngleRad % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2)
        : 0;
    this.outputShaftAngleRad =
      typeof params.outputShaftAngleRad === 'number' && Number.isFinite(params.outputShaftAngleRad)
        ? ((params.outputShaftAngleRad % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2)
        : 0;
    this.operatingSeconds = 0;
  }
}
