import { clamp } from '../utils/math';
import {
  BROKEN_TRANSMISSION_HINTS,
  DEFAULT_MECHANICAL_CONFIG,
  MechanicalSystemConfig,
} from './MechanicalConfiguration';
import { TransmissionSystem } from './TransmissionSystem';

export interface PuzzleRequirementsStatus {
  readonly pathConnected: boolean;
  readonly noOverlapsOrJams: boolean;
  readonly directionValid: boolean;
  readonly speedInRange: boolean;
  readonly torqueSufficient: boolean;
  readonly driveRunning: boolean;
  readonly holdSeconds: number;
  readonly holdDurationSeconds: number;
  readonly puzzleSolved: boolean;
}

/**
 * Manages Foothill Forge Puzzle 1: "The Broken Transmission".
 */
export class GearPuzzleController {
  public readonly puzzleId = 'broken-transmission';
  public readonly puzzleName = 'The Broken Transmission';
  public readonly objectiveDescription =
    'Restore the mechanical connection between the Input Drive and the Bellows Assembly.';

  private readonly config: MechanicalSystemConfig;
  private holdSeconds = 0;
  private puzzleSolved = false;
  private hintLevel = 0;

  constructor(config: MechanicalSystemConfig = DEFAULT_MECHANICAL_CONFIG) {
    this.config = config;
  }

  public getHoldSeconds(): number {
    return this.holdSeconds;
  }

  public isSolved(): boolean {
    return this.puzzleSolved;
  }

  public getHintLevel(): number {
    return this.hintLevel;
  }

  public getActiveHints(): string[] {
    return BROKEN_TRANSMISSION_HINTS.slice(0, this.hintLevel);
  }

  public requestNextHint(): { hint: string; hintLevel: number; maxHints: number } {
    if (this.hintLevel < BROKEN_TRANSMISSION_HINTS.length) {
      this.hintLevel += 1;
    }
    const idx = Math.max(0, this.hintLevel - 1);
    return {
      hint: BROKEN_TRANSMISSION_HINTS[idx],
      hintLevel: this.hintLevel,
      maxHints: BROKEN_TRANSMISSION_HINTS.length,
    };
  }

  public evaluateStatus(transmission: TransmissionSystem): PuzzleRequirementsStatus {
    const ev = transmission.getEvaluation();
    const failure = transmission.getFailureCode();
    const noOverlapsOrJams = !ev.hasAnyOverlap && !ev.hasContradictoryConstraint;
    const pathConnected = ev.isPathConnected;
    const directionValid =
      pathConnected && ev.outputDirection === this.config.requiredOutputDirection;
    const speedInRange =
      pathConnected &&
      ev.outputRpmMagnitude >= this.config.targetOutputRpmMin &&
      ev.outputRpmMagnitude <= this.config.targetOutputRpmMax;
    const torqueSufficient =
      pathConnected &&
      ev.outputTorqueUnits >= this.config.minRequiredTorqueUnits &&
      failure !== 'mechanical_overload';
    const driveRunning = transmission.drive.isDriveRunning();

    return {
      pathConnected,
      noOverlapsOrJams,
      directionValid,
      speedInRange,
      torqueSufficient,
      driveRunning,
      holdSeconds: Math.round(this.holdSeconds * 10) / 10,
      holdDurationSeconds: this.config.puzzleHoldDurationSeconds,
      puzzleSolved: this.puzzleSolved,
    };
  }

  public step(dt: number, transmission: TransmissionSystem): { justSolved: boolean } {
    const safeDt = Math.max(0, dt);
    const status = this.evaluateStatus(transmission);
    const allCriteriaMet =
      status.pathConnected &&
      status.noOverlapsOrJams &&
      status.directionValid &&
      status.speedInRange &&
      status.torqueSufficient &&
      status.driveRunning;

    if (this.puzzleSolved) {
      return { justSolved: false };
    }

    if (allCriteriaMet) {
      this.holdSeconds = Math.min(
        this.config.puzzleHoldDurationSeconds,
        this.holdSeconds + safeDt,
      );
      if (this.holdSeconds >= this.config.puzzleHoldDurationSeconds - 1e-4) {
        this.puzzleSolved = true;
        return { justSolved: true };
      }
    } else {
      this.holdSeconds = 0;
    }

    return { justSolved: false };
  }

  public reset(): void {
    this.holdSeconds = 0;
    this.puzzleSolved = false;
    this.hintLevel = 0;
  }

  public restore(params: {
    holdSeconds: number;
    puzzleSolved: boolean;
    hintLevel?: number;
  }): void {
    this.puzzleSolved = Boolean(params.puzzleSolved);
    this.holdSeconds = this.puzzleSolved
      ? this.config.puzzleHoldDurationSeconds
      : Number.isFinite(params.holdSeconds)
        ? clamp(params.holdSeconds, 0, this.config.puzzleHoldDurationSeconds)
        : 0;
    this.hintLevel =
      typeof params.hintLevel === 'number' && Number.isFinite(params.hintLevel)
        ? clamp(Math.floor(params.hintLevel), 0, BROKEN_TRANSMISSION_HINTS.length)
        : 0;
  }
}
