import { clamp } from '../utils/math';
import { EquipmentConditionSnapshot } from './EquipmentConditionController';
import {
  FROZEN_TRANSMISSION_CONFIG,
  FROZEN_TRANSMISSION_HINTS,
  MechanicalSystemConfig,
} from './MechanicalConfiguration';
import { TransmissionSystem } from './TransmissionSystem';

export interface AdvancedPuzzleRequirementsStatus {
  readonly pathConnected: boolean;
  readonly noOverlapsOrJams: boolean;
  readonly compoundShaftUsed: boolean;
  readonly minMeshesMet: boolean;
  readonly directionValid: boolean;
  readonly speedInRange: boolean;
  readonly torqueSufficient: boolean;
  readonly driveRunning: boolean;
  readonly conditionBelowCritical: boolean;
  readonly holdSeconds: number;
  readonly holdDurationSeconds: number;
  readonly puzzleSolved: boolean;
}

/**
 * Manages High Ridge Hearth Level 2 Puzzle: "The Frozen Transmission".
 * Tests actual gear network topology (at least 2 external meshes and at least
 * 1 functional coaxial compound shaft), output 15-25 RPM CW, >= 25 torque units,
 * zero jams, and 15 consecutive seconds of stable running.
 */
export class AdvancedGearPuzzleController {
  public readonly puzzleId = 'frozen-transmission';
  public readonly puzzleName = 'The Frozen Transmission';
  public readonly objectiveDescription =
    'Build a multi-stage compound gear transmission delivering 15–25 RPM CW and ≥ 25 torque units for 15s.';

  private readonly config: MechanicalSystemConfig;
  private holdSeconds = 0;
  private puzzleSolved = false;
  private hintLevel = 0;

  constructor(config: MechanicalSystemConfig = FROZEN_TRANSMISSION_CONFIG) {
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

  public getMaxHints(): number {
    return FROZEN_TRANSMISSION_HINTS.length;
  }

  public getActiveHints(): string[] {
    return FROZEN_TRANSMISSION_HINTS.slice(0, this.hintLevel);
  }

  public requestNextHint(): { hint: string; hintLevel: number; maxHints: number } {
    if (this.hintLevel < FROZEN_TRANSMISSION_HINTS.length) {
      this.hintLevel += 1;
    }
    const idx = Math.max(0, this.hintLevel - 1);
    return {
      hint: FROZEN_TRANSMISSION_HINTS[idx],
      hintLevel: this.hintLevel,
      maxHints: FROZEN_TRANSMISSION_HINTS.length,
    };
  }

  public evaluateStatus(
    transmission: TransmissionSystem,
    conditionSnap: EquipmentConditionSnapshot,
  ): AdvancedPuzzleRequirementsStatus {
    const ev = transmission.getEvaluation();
    const validation = transmission.getValidation();
    const noOverlapsOrJams =
      !ev.hasAnyOverlap && !ev.hasContradictoryConstraint && !conditionSnap.isJammed;
    const pathConnected = ev.isPathConnected && ev.disconnectedInstalledSlotIds.length === 0;
    const compoundShaftUsed =
      validation.hasFunctionalCompoundShaft && ev.functionalCompoundShaftIds.length >= 1;
    const minMeshesMet = ev.meshCountInPath >= this.config.minRequiredMeshes;
    const directionValid =
      pathConnected && ev.outputDirection === this.config.requiredOutputDirection;
    const speedInRange =
      pathConnected &&
      ev.outputRpmMagnitude >= this.config.targetOutputRpmMin &&
      ev.outputRpmMagnitude <= this.config.targetOutputRpmMax;
    const torqueSufficient =
      pathConnected &&
      ev.outputTorqueUnits >= this.config.minRequiredTorqueUnits &&
      validation.failureCode !== 'mechanical_overload';
    const driveRunning = transmission.drive.isDriveRunning();
    const conditionBelowCritical = conditionSnap.isBelowCritical;

    return {
      pathConnected,
      noOverlapsOrJams,
      compoundShaftUsed,
      minMeshesMet,
      directionValid,
      speedInRange,
      torqueSufficient,
      driveRunning,
      conditionBelowCritical,
      holdSeconds: Math.round(this.holdSeconds * 10) / 10,
      holdDurationSeconds: this.config.puzzleHoldDurationSeconds,
      puzzleSolved: this.puzzleSolved,
    };
  }

  public step(
    dt: number,
    transmission: TransmissionSystem,
    conditionSnap: EquipmentConditionSnapshot,
  ): { justSolved: boolean } {
    const safeDt = Math.max(0, dt);
    const status = this.evaluateStatus(transmission, conditionSnap);
    const allCriteriaMet =
      status.pathConnected &&
      status.noOverlapsOrJams &&
      status.compoundShaftUsed &&
      status.minMeshesMet &&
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
        ? clamp(Math.floor(params.hintLevel), 0, FROZEN_TRANSMISSION_HINTS.length)
        : 0;
  }
}
