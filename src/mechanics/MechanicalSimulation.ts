import {
  BellowsAutomationStatus,
  BellowsDriveAdapter,
} from './BellowsDriveAdapter';
import { GearInstance } from './Gear';
import { GearMesh } from './GearMesh';
import { GearSlotState } from './GearSlot';
import {
  GearPuzzleController,
  PuzzleRequirementsStatus,
} from './GearPuzzleController';
import {
  DEFAULT_MECHANICAL_CONFIG,
  GEAR_SPECS,
  GearSpec,
  MechanicalSystemConfig,
  RotationDirection,
} from './MechanicalConfiguration';
import {
  GearActionResult,
  MechanicalFailureCode,
  MechanicalOperatingStatus,
  TransmissionSystem,
} from './TransmissionSystem';

export type { MechanicalFailureCode, MechanicalOperatingStatus };

export interface ReadOnlyMechanicalTelemetry {
  readonly driveRunning: boolean;
  readonly transmissionEngaged: boolean;
  readonly operatingStatus: MechanicalOperatingStatus;
  readonly failureCode: MechanicalFailureCode;
  readonly failureMessage: string | null;
  readonly inputRpm: number;
  readonly inputDirection: RotationDirection;
  readonly inputTorqueUnits: number;
  readonly signedOutputRpm: number;
  readonly outputRpmMagnitude: number;
  readonly outputDirection: RotationDirection;
  readonly compoundGearRatio: number;
  readonly outputTorqueUnits: number;
  readonly totalEfficiencyPct: number;
  readonly bellowsAutomated: boolean;
  readonly bellowsCadenceHz: number;
  readonly automatedAirflowTargetPct: number;
  readonly puzzleSolved: boolean;
}

export interface MechanicalSimulationSnapshot {
  readonly driveRunning: boolean;
  readonly transmissionEngaged: boolean;
  readonly operatingStatus: MechanicalOperatingStatus;
  readonly statusLabel: string;
  readonly failureCode: MechanicalFailureCode;
  readonly failureMessage: string | null;
  readonly inputRpm: number;
  readonly inputDirection: RotationDirection;
  readonly inputTorqueUnits: number;
  readonly signedOutputRpm: number;
  readonly outputRpmMagnitude: number;
  readonly outputDirection: RotationDirection;
  readonly compoundGearRatio: number;
  readonly outputTorqueUnits: number;
  readonly totalEfficiencyPct: number;
  readonly inputPowerIndex: number;
  readonly outputPowerIndex: number;
  readonly meshCountInPath: number;
  readonly crankAngleRad: number;
  readonly outputShaftAngleRad: number;
  readonly slots: GearSlotState[];
  readonly meshes: GearMesh[];
  readonly availableGears: GearInstance[];
  readonly allGears: GearInstance[];
  readonly gearCatalog: readonly GearSpec[];
  readonly puzzleId: string;
  readonly puzzleName: string;
  readonly puzzleObjective: string;
  readonly puzzleRequirements: PuzzleRequirementsStatus;
  readonly activeHints: string[];
  readonly hintLevel: number;
  readonly maxHints: number;
  readonly bellowsAutomation: BellowsAutomationStatus;
  readonly requiredOutputDirection: Exclude<RotationDirection, 'none'>;
  readonly targetOutputRpmMin: number;
  readonly targetOutputRpmMax: number;
  readonly minRequiredTorqueUnits: number;
  readonly maxSafeTorqueUnits: number;
  readonly excessiveOutputRpm: number;
}

export interface MechanicalStepEvents {
  readonly puzzleJustSolved: boolean;
  readonly failureTriggered: MechanicalFailureCode | null;
  readonly crankTurned: boolean;
  readonly outputTurned: boolean;
  readonly automation: BellowsAutomationStatus;
}

function getMechanicalStatusLabel(status: MechanicalOperatingStatus): string {
  switch (status) {
    case 'idle':
      return 'Disconnected';
    case 'ready':
      return 'Ready (Drive Stopped)';
    case 'running':
      return 'Drive Running (Disengaged)';
    case 'engaged':
      return 'Engaged · Driving Bellows';
    case 'fault':
      return 'Configuration Fault';
    case 'jammed':
      return 'Jammed · Halted';
    case 'overload':
      return 'Mechanical Overload';
  }
}

export class MechanicalSimulation {
  public readonly config: MechanicalSystemConfig;
  public readonly transmission: TransmissionSystem;
  public readonly puzzle: GearPuzzleController;
  public readonly bellowsAdapter: BellowsDriveAdapter;

  private lastFailureCode: MechanicalFailureCode = 'missing_gear';

  constructor(config: MechanicalSystemConfig = DEFAULT_MECHANICAL_CONFIG) {
    this.config = config;
    this.transmission = new TransmissionSystem(config);
    this.puzzle = new GearPuzzleController(config);
    this.bellowsAdapter = new BellowsDriveAdapter(config);
    this.lastFailureCode = this.transmission.getFailureCode();
  }

  public placeGear(slotId: string, gearId: string): GearActionResult {
    return this.transmission.placeGear(slotId, gearId);
  }

  public removeGear(slotId: string): GearActionResult {
    return this.transmission.removeGear(slotId);
  }

  public replaceGear(slotId: string, gearId: string): GearActionResult {
    return this.transmission.placeGear(slotId, gearId);
  }

  public resetPuzzle(): void {
    this.transmission.reset();
    this.puzzle.reset();
    this.lastFailureCode = this.transmission.getFailureCode();
  }

  public startDrive(): GearActionResult {
    return this.transmission.startDrive();
  }

  public stopDrive(): GearActionResult {
    return this.transmission.stopDrive();
  }

  public engageTransmission(): GearActionResult {
    return this.transmission.engageTransmission();
  }

  public disengageTransmission(): GearActionResult {
    return this.transmission.disengageTransmission();
  }

  public testTransmission(): GearActionResult {
    const startRes = this.transmission.startDrive();
    if (!startRes.ok) {
      return startRes;
    }
    const ev = this.transmission.getEvaluation();
    const fail = this.transmission.getFailureCode();
    if (fail !== 'none') {
      return {
        ok: false,
        failureCode: fail,
        reason:
          this.transmission.getFailureMessage() ??
          'Transmission active for diagnostic test — fault detected.',
      };
    }
    return {
      ok: true,
      reason: `Transmission test running: ${ev.outputRpmMagnitude.toFixed(1)} RPM ${ev.outputDirection.toUpperCase()}, ${ev.outputTorqueUnits.toFixed(1)} torque units.`,
    };
  }

  public requestHint(): { hint: string; hintLevel: number; maxHints: number } {
    return this.puzzle.requestNextHint();
  }

  public step(dt: number): MechanicalStepEvents {
    const stepRes = this.transmission.step(dt);
    const puzzleRes = this.puzzle.step(dt, this.transmission);
    const automation = this.bellowsAdapter.evaluate(this.transmission);
    const currentFail = this.transmission.getFailureCode();

    let failureTriggered: MechanicalFailureCode | null = null;
    if (
      currentFail !== this.lastFailureCode &&
      (currentFail === 'gear_jam' ||
        currentFail === 'gear_overlap' ||
        currentFail === 'mechanical_overload')
    ) {
      failureTriggered = currentFail;
    }
    this.lastFailureCode = currentFail;

    return {
      puzzleJustSolved: puzzleRes.justSolved,
      failureTriggered,
      crankTurned: stepRes.crankTurned,
      outputTurned: stepRes.outputTurned,
      automation,
    };
  }

  public getReadOnlyTelemetry(): ReadOnlyMechanicalTelemetry {
    const ev = this.transmission.getEvaluation();
    const automation = this.bellowsAdapter.evaluate(this.transmission);
    return {
      driveRunning: this.transmission.drive.isDriveRunning(),
      transmissionEngaged: this.transmission.drive.isTransmissionEngaged(),
      operatingStatus: this.transmission.getOperatingStatus(),
      failureCode: this.transmission.getFailureCode(),
      failureMessage: this.transmission.getFailureMessage(),
      inputRpm: this.config.inputRpm,
      inputDirection: this.config.inputDirection,
      inputTorqueUnits: this.config.inputTorqueUnits,
      signedOutputRpm: Math.round(ev.signedOutputRpm * 10) / 10,
      outputRpmMagnitude: Math.round(ev.outputRpmMagnitude * 10) / 10,
      outputDirection: ev.outputDirection,
      compoundGearRatio: Math.round(ev.compoundGearRatio * 100) / 100,
      outputTorqueUnits: Math.round(ev.outputTorqueUnits * 10) / 10,
      totalEfficiencyPct: Math.round(ev.totalEfficiency * 1000) / 10,
      bellowsAutomated: automation.gearCoupled,
      bellowsCadenceHz: Math.round(automation.targetCadenceHz * 1000) / 1000,
      automatedAirflowTargetPct: Math.round(automation.automatedAirflowTargetPct * 10) / 10,
      puzzleSolved: this.puzzle.isSolved(),
    };
  }

  public getSnapshot(): MechanicalSimulationSnapshot {
    const ev = this.transmission.getEvaluation();
    const automation = this.bellowsAdapter.evaluate(this.transmission);
    const puzzleStatus = this.puzzle.evaluateStatus(this.transmission);
    const status = this.transmission.getOperatingStatus();
    const hints = this.puzzle.getActiveHints();

    return {
      driveRunning: this.transmission.drive.isDriveRunning(),
      transmissionEngaged: this.transmission.drive.isTransmissionEngaged(),
      operatingStatus: status,
      statusLabel: getMechanicalStatusLabel(status),
      failureCode: this.transmission.getFailureCode(),
      failureMessage: this.transmission.getFailureMessage(),
      inputRpm: this.config.inputRpm,
      inputDirection: this.config.inputDirection,
      inputTorqueUnits: this.config.inputTorqueUnits,
      signedOutputRpm: Math.round(ev.signedOutputRpm * 10) / 10,
      outputRpmMagnitude: Math.round(ev.outputRpmMagnitude * 10) / 10,
      outputDirection: ev.outputDirection,
      compoundGearRatio: Math.round(ev.compoundGearRatio * 100) / 100,
      outputTorqueUnits: Math.round(ev.outputTorqueUnits * 10) / 10,
      totalEfficiencyPct: Math.round(ev.totalEfficiency * 1000) / 10,
      inputPowerIndex: Math.round(ev.inputPowerIndex * 10) / 10,
      outputPowerIndex: Math.round(ev.outputPowerIndex * 10) / 10,
      meshCountInPath: ev.meshCountInPath,
      crankAngleRad: this.transmission.drive.getCrankAngleRad(),
      outputShaftAngleRad: this.transmission.drive.getOutputShaftAngleRad(),
      slots: this.transmission.getSlots(),
      meshes: ev.meshes,
      availableGears: this.transmission.inventory.getAvailableGears(),
      allGears: this.transmission.inventory.getAllGears(),
      gearCatalog: Object.values(GEAR_SPECS),
      puzzleId: this.puzzle.puzzleId,
      puzzleName: this.puzzle.puzzleName,
      puzzleObjective: this.puzzle.objectiveDescription,
      puzzleRequirements: puzzleStatus,
      activeHints: hints,
      hintLevel: this.puzzle.getHintLevel(),
      maxHints: 4,
      bellowsAutomation: automation,
      requiredOutputDirection: this.config.requiredOutputDirection,
      targetOutputRpmMin: this.config.targetOutputRpmMin,
      targetOutputRpmMax: this.config.targetOutputRpmMax,
      minRequiredTorqueUnits: this.config.minRequiredTorqueUnits,
      maxSafeTorqueUnits: this.config.maxSafeTorqueUnits,
      excessiveOutputRpm: this.config.excessiveOutputRpm,
    };
  }

  public getInstalledAssignments(): Record<string, string | null> {
    return this.transmission.getInstalledAssignments();
  }

  public reset(): void {
    this.resetPuzzle();
  }

  public restore(params: {
    assignments: Record<string, string | null>;
    driveRunning: boolean;
    transmissionEngaged: boolean;
    holdSeconds: number;
    puzzleSolved: boolean;
    hintLevel?: number;
  }): boolean {
    const ok = this.transmission.restore({
      assignments: params.assignments,
      driveRunning: params.driveRunning,
      transmissionEngaged: params.transmissionEngaged,
    });
    if (!ok) {
      this.reset();
      return false;
    }
    this.puzzle.restore({
      holdSeconds: params.holdSeconds,
      puzzleSolved: params.puzzleSolved,
      hintLevel: params.hintLevel,
    });
    this.lastFailureCode = this.transmission.getFailureCode();
    return true;
  }
}
