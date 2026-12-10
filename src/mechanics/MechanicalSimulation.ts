import {
  AdvancedGearPuzzleController,
  AdvancedPuzzleRequirementsStatus,
} from './AdvancedGearPuzzleController';
import {
  BellowsAutomationStatus,
  BellowsDriveAdapter,
} from './BellowsDriveAdapter';
import {
  EquipmentConditionController,
  EquipmentConditionSnapshot,
  EquipmentConditionState,
} from './EquipmentConditionController';
import { GearInstance } from './Gear';
import { GearMesh } from './GearMesh';
import {
  GearPuzzleController,
  PuzzleRequirementsStatus,
} from './GearPuzzleController';
import { GearSlotState } from './GearSlot';
import {
  MaintenanceActionResult,
  MaintenanceController,
  MaintenanceSnapshot,
} from './MaintenanceController';
import {
  DEFAULT_MECHANICAL_CONFIG,
  GearSpec,
  LEVEL_1_GEAR_CATALOG,
  LEVEL_2_GEAR_CATALOG,
  MechanicalPuzzleMode,
  MechanicalSystemConfig,
  RotationDirection,
} from './MechanicalConfiguration';
import {
  MechanicalLoadCalculator,
  MechanicalLoadEvaluation,
} from './MechanicalLoadCalculator';
import {
  MechanicalStressModel,
  MechanicalStressSnapshot,
} from './MechanicalStressModel';
import {
  MountainStabilityValidator,
  MountainWindStabilityStatus,
} from './MountainStabilityValidator';
import {
  GearActionResult,
  MechanicalFailureCode,
  MechanicalOperatingStatus,
  TransmissionSystem,
} from './TransmissionSystem';

export type {
  EquipmentConditionState,
  MechanicalFailureCode,
  MechanicalOperatingStatus,
};

export interface MechanicalRuntimeContext {
  readonly windIntensityPct: number;
  readonly gustActive: boolean;
  readonly windShieldPositionPct: number;
  readonly ambientTemperatureC: number;
  readonly furnaceTempC: number;
  readonly furnaceLit: boolean;
  readonly furnaceOverheating: boolean;
  readonly effectiveAirflowPct: number;
  readonly trackMountainWindChallenge: boolean;
}

export interface ReadOnlyMechanicalTelemetry {
  readonly mode: MechanicalPuzzleMode;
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
  readonly equipmentCondition: EquipmentConditionState;
  readonly stressPct: number;
  readonly lubricantRemaining: number;
}

export interface MechanicalSimulationSnapshot {
  readonly mode: MechanicalPuzzleMode;
  readonly driveRunning: boolean;
  readonly transmissionEngaged: boolean;
  readonly operatingStatus: MechanicalOperatingStatus;
  readonly statusLabel: string;
  readonly failureCode: MechanicalFailureCode;
  readonly failureMessage: string | null;
  readonly topologySummary: string;
  readonly hasFunctionalCompoundShaft: boolean;
  readonly disconnectedInstalledSlotIds: readonly string[];
  readonly auxBranchCoupled: boolean;
  readonly auxBranchShareRatio: number;
  readonly auxBranchPowerIndex: number;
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
  readonly totalConsumedPowerIndex: number;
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
  readonly advancedPuzzleRequirements: AdvancedPuzzleRequirementsStatus | null;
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
  // Level 2 advanced condition, stress, load & maintenance telemetry
  readonly load: MechanicalLoadEvaluation;
  readonly stress: MechanicalStressSnapshot;
  readonly condition: EquipmentConditionSnapshot;
  readonly maintenance: MaintenanceSnapshot;
  readonly mountainStability: MountainWindStabilityStatus;
}

export interface MechanicalStepEvents {
  readonly puzzleJustSolved: boolean;
  readonly mountainChallengeJustCompleted: boolean;
  readonly failureTriggered: MechanicalFailureCode | null;
  readonly jamJustTriggered: boolean;
  readonly enteredCriticalStress: boolean;
  readonly crankTurned: boolean;
  readonly outputTurned: boolean;
  readonly automation: BellowsAutomationStatus;
}

function getMechanicalStatusLabel(
  status: MechanicalOperatingStatus,
  conditionState?: EquipmentConditionState,
): string {
  if (conditionState === 'Jammed' || status === 'jammed') {
    return 'Jammed · Halted';
  }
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
    case 'overload':
      return 'Mechanical Overload';
  }
}

export class MechanicalSimulation {
  public readonly config: MechanicalSystemConfig;
  public readonly transmission: TransmissionSystem;
  public readonly puzzle: GearPuzzleController;
  public readonly advancedPuzzle: AdvancedGearPuzzleController;
  public readonly bellowsAdapter: BellowsDriveAdapter;
  public readonly loadCalculator: MechanicalLoadCalculator;
  public readonly stressModel: MechanicalStressModel;
  public readonly conditionController: EquipmentConditionController;
  public readonly maintenance: MaintenanceController;
  public readonly mountainValidator: MountainStabilityValidator;

  private lastFailureCode: MechanicalFailureCode = 'missing_gear';
  private lastLoadEval: MechanicalLoadEvaluation = {
    loadPct: 0,
    loadLabel: 'No Load (Stopped)',
    coldFrictionPenaltyPct: 0,
    windResistancePct: 0,
    speedLoadPct: 0,
    pumpingLoadPct: 0,
    suddenLoadSpike: false,
  };

  constructor(config: MechanicalSystemConfig = DEFAULT_MECHANICAL_CONFIG) {
    this.config = config;
    this.transmission = new TransmissionSystem(config);
    this.puzzle = new GearPuzzleController(config);
    this.advancedPuzzle = new AdvancedGearPuzzleController(config);
    this.bellowsAdapter = new BellowsDriveAdapter(config);
    this.loadCalculator = new MechanicalLoadCalculator();
    this.stressModel = new MechanicalStressModel();
    this.conditionController = new EquipmentConditionController();
    this.maintenance = new MaintenanceController();
    this.mountainValidator = new MountainStabilityValidator();
    this.lastFailureCode = this.transmission.getFailureCode();
  }

  public isLevel2Mode(): boolean {
    return this.config.mode === 'frozen-transmission';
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
    this.advancedPuzzle.reset();
    this.loadCalculator.reset();
    this.stressModel.reset();
    this.conditionController.reset();
    this.maintenance.reset();
    this.mountainValidator.reset();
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

  public inspectEquipmentCondition(): MaintenanceActionResult {
    const condSnap = this.getConditionSnapshot();
    return this.maintenance.inspectCondition(condSnap, this.stressModel.getStressPct());
  }

  public applyLubricant(): MaintenanceActionResult {
    return this.maintenance.applyLubricant(this.stressModel);
  }

  public clearMechanicalJam(): MaintenanceActionResult {
    return this.maintenance.clearJam(
      this.transmission,
      this.conditionController,
      this.stressModel,
    );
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
    return this.isLevel2Mode()
      ? this.advancedPuzzle.requestNextHint()
      : this.puzzle.requestNextHint();
  }

  private getConditionSnapshot(): EquipmentConditionSnapshot {
    const ev = this.transmission.getEvaluation();
    const topologyJam = ev.hasAnyOverlap || ev.hasContradictoryConstraint;
    return this.conditionController.getSnapshot(this.stressModel.getStressPct(), topologyJam);
  }

  public step(dt: number, ctx?: MechanicalRuntimeContext): MechanicalStepEvents {
    const isL2 = this.isLevel2Mode();
    const stepRes = this.transmission.step(dt);
    const ev = stepRes.evaluation;
    const failureCode = this.transmission.getFailureCode();
    const driveRunning = this.transmission.drive.isDriveRunning();
    const engaged = this.transmission.drive.isTransmissionEngaged();

    let jamJustTriggered = false;
    let enteredCriticalStress = false;
    let puzzleJustSolved = false;
    let mountainChallengeJustCompleted = false;

    if (isL2) {
      this.maintenance.step(dt, driveRunning);

      this.lastLoadEval = this.loadCalculator.evaluate(
        ev,
        this.config,
        driveRunning,
        engaged,
        this.stressModel.getColdWarmupProgress(),
        {
          windIntensityPct: ctx?.windIntensityPct ?? 35,
          gustActive: ctx?.gustActive ?? false,
          windShieldPositionPct: ctx?.windShieldPositionPct ?? 0,
          ambientTemperatureC: ctx?.ambientTemperatureC ?? this.config.ambientTemperatureC,
          lubricationReductionRatio: this.maintenance.getFrictionReductionRatio(),
        },
      );

      const preCond = this.conditionController.isRecoverableJamActive();
      const stressSnap = this.stressModel.step({
        dt,
        config: this.config,
        driveRunning,
        engaged,
        failureCode,
        outputRpm: ev.outputRpmMagnitude,
        outputTorqueUnits: ev.outputTorqueUnits,
        load: this.lastLoadEval,
        lubricationReductionRatio: this.maintenance.getFrictionReductionRatio(),
        jammed: preCond || ev.hasAnyOverlap || ev.hasContradictoryConstraint,
      });

      const condEvents = this.conditionController.step({
        dt,
        enabled: true,
        stressPct: stressSnap.stressPct,
        driveRunning,
        failureCode,
        failureMessage: this.transmission.getFailureMessage(),
      });
      jamJustTriggered = condEvents.jamJustTriggered;
      enteredCriticalStress = condEvents.enteredCritical;

      if (condEvents.snapshot.recoverableJamActive) {
        this.transmission.setConditionJammedLock(true);
      }

      const advRes = this.advancedPuzzle.step(dt, this.transmission, condEvents.snapshot);
      puzzleJustSolved = advRes.justSolved;

      const mtnRes = this.mountainValidator.step({
        dt,
        enabled: true,
        trackHold: Boolean(ctx?.trackMountainWindChallenge),
        furnaceTempC: ctx?.furnaceTempC ?? -10,
        furnaceLit: Boolean(ctx?.furnaceLit),
        furnaceOverheating: Boolean(ctx?.furnaceOverheating),
        effectiveAirflowPct: ctx?.effectiveAirflowPct ?? 0,
        transmissionEngagedAndRunning:
          this.transmission.drive.isDriveRunning() &&
          this.transmission.drive.isTransmissionEngaged() &&
          failureCode === 'none' &&
          !condEvents.snapshot.isJammed,
        conditionSnap: condEvents.snapshot,
      });
      mountainChallengeJustCompleted = mtnRes.justCompleted;
    } else {
      const puzzleRes = this.puzzle.step(dt, this.transmission);
      puzzleJustSolved = puzzleRes.justSolved;
    }

    const condSnap = this.getConditionSnapshot();
    const automation = this.bellowsAdapter.evaluate(
      this.transmission,
      isL2 ? condSnap.isJammed : false,
    );

    let failureTriggered: MechanicalFailureCode | null = null;
    if (
      failureCode !== this.lastFailureCode &&
      (failureCode === 'gear_jam' ||
        failureCode === 'gear_overlap' ||
        failureCode === 'mechanical_overload')
    ) {
      failureTriggered = failureCode;
    }
    this.lastFailureCode = failureCode;

    return {
      puzzleJustSolved,
      mountainChallengeJustCompleted,
      failureTriggered,
      jamJustTriggered,
      enteredCriticalStress,
      crankTurned: stepRes.crankTurned,
      outputTurned: stepRes.outputTurned,
      automation,
    };
  }

  public getReadOnlyTelemetry(): ReadOnlyMechanicalTelemetry {
    const isL2 = this.isLevel2Mode();
    const ev = this.transmission.getEvaluation();
    const condSnap = this.getConditionSnapshot();
    const automation = this.bellowsAdapter.evaluate(
      this.transmission,
      isL2 ? condSnap.isJammed : false,
    );
    return {
      mode: this.config.mode,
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
      puzzleSolved: isL2 ? this.advancedPuzzle.isSolved() : this.puzzle.isSolved(),
      equipmentCondition: isL2 ? condSnap.condition : 'Normal',
      stressPct: isL2 ? Math.round(this.stressModel.getStressPct() * 10) / 10 : 0,
      lubricantRemaining: this.maintenance.getLubricantRemaining(),
    };
  }

  public getSnapshot(): MechanicalSimulationSnapshot {
    const isL2 = this.isLevel2Mode();
    const ev = this.transmission.getEvaluation();
    const validation = this.transmission.getValidation();
    const condSnap = this.getConditionSnapshot();
    const automation = this.bellowsAdapter.evaluate(
      this.transmission,
      isL2 ? condSnap.isJammed : false,
    );
    const l1PuzzleStatus = this.puzzle.evaluateStatus(this.transmission);
    const advPuzzleStatus = isL2
      ? this.advancedPuzzle.evaluateStatus(this.transmission, condSnap)
      : null;

    // Normalize PuzzleRequirementsStatus cleanly for shared HUD consumers
    const puzzleRequirements: PuzzleRequirementsStatus = advPuzzleStatus
      ? {
          pathConnected: advPuzzleStatus.pathConnected,
          noOverlapsOrJams: advPuzzleStatus.noOverlapsOrJams,
          directionValid: advPuzzleStatus.directionValid,
          speedInRange: advPuzzleStatus.speedInRange,
          torqueSufficient: advPuzzleStatus.torqueSufficient,
          driveRunning: advPuzzleStatus.driveRunning,
          holdSeconds: advPuzzleStatus.holdSeconds,
          holdDurationSeconds: advPuzzleStatus.holdDurationSeconds,
          puzzleSolved: advPuzzleStatus.puzzleSolved,
        }
      : l1PuzzleStatus;

    const status = this.transmission.getOperatingStatus();
    const stressSnap = this.stressModel.getSnapshot(
      this.config,
      ev.outputRpmMagnitude,
      this.lastLoadEval.loadPct,
    );
    const maintSnap = this.maintenance.getSnapshot(this.transmission, condSnap);

    return {
      mode: this.config.mode,
      driveRunning: this.transmission.drive.isDriveRunning(),
      transmissionEngaged: this.transmission.drive.isTransmissionEngaged(),
      operatingStatus: status,
      statusLabel: getMechanicalStatusLabel(status, isL2 ? condSnap.condition : undefined),
      failureCode: this.transmission.getFailureCode(),
      failureMessage: this.transmission.getFailureMessage(),
      topologySummary: validation.topologySummary,
      hasFunctionalCompoundShaft: validation.hasFunctionalCompoundShaft,
      disconnectedInstalledSlotIds: ev.disconnectedInstalledSlotIds,
      auxBranchCoupled: ev.auxBranchCoupled,
      auxBranchShareRatio: Math.round(ev.auxBranchShareRatio * 1000) / 1000,
      auxBranchPowerIndex: Math.round(ev.auxBranchPowerIndex * 10) / 10,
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
      totalConsumedPowerIndex: Math.round(ev.totalConsumedPowerIndex * 10) / 10,
      meshCountInPath: ev.meshCountInPath,
      crankAngleRad: this.transmission.drive.getCrankAngleRad(),
      outputShaftAngleRad: this.transmission.drive.getOutputShaftAngleRad(),
      slots: this.transmission.getSlots(),
      meshes: ev.meshes,
      availableGears: this.transmission.inventory.getAvailableGears(),
      allGears: this.transmission.inventory.getAllGears(),
      gearCatalog: isL2 ? LEVEL_2_GEAR_CATALOG : LEVEL_1_GEAR_CATALOG,
      puzzleId: isL2 ? this.advancedPuzzle.puzzleId : this.puzzle.puzzleId,
      puzzleName: isL2 ? this.advancedPuzzle.puzzleName : this.puzzle.puzzleName,
      puzzleObjective: isL2
        ? this.advancedPuzzle.objectiveDescription
        : this.puzzle.objectiveDescription,
      puzzleRequirements,
      advancedPuzzleRequirements: advPuzzleStatus,
      activeHints: isL2
        ? this.advancedPuzzle.getActiveHints()
        : this.puzzle.getActiveHints(),
      hintLevel: isL2 ? this.advancedPuzzle.getHintLevel() : this.puzzle.getHintLevel(),
      maxHints: isL2 ? this.advancedPuzzle.getMaxHints() : 4,
      bellowsAutomation: automation,
      requiredOutputDirection: this.config.requiredOutputDirection,
      targetOutputRpmMin: this.config.targetOutputRpmMin,
      targetOutputRpmMax: this.config.targetOutputRpmMax,
      minRequiredTorqueUnits: this.config.minRequiredTorqueUnits,
      maxSafeTorqueUnits: this.config.maxSafeTorqueUnits,
      excessiveOutputRpm: this.config.excessiveOutputRpm,
      load: isL2
        ? this.lastLoadEval
        : {
            loadPct: 0,
            loadLabel: 'Standard',
            coldFrictionPenaltyPct: 0,
            windResistancePct: 0,
            speedLoadPct: 0,
            pumpingLoadPct: 0,
            suddenLoadSpike: false,
          },
      stress: stressSnap,
      condition: isL2
        ? condSnap
        : {
            condition: 'Normal',
            isBelowCritical: true,
            isJammed: false,
            stressPct: 0,
            criticalHoldSeconds: 0,
            recoverableJamActive: false,
            jamCause: null,
            diagnosticSummary: 'Mechanical assembly operating nominally.',
          },
      maintenance: maintSnap,
      mountainStability: this.mountainValidator.getStatus(),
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
    stressPct?: number;
    coldWarmupProgress?: number;
    peakStressPct?: number;
    recoverableJamActive?: boolean;
    jamCause?: string | null;
    criticalHoldSeconds?: number;
    lubricantRemaining?: number;
    applicationsUsed?: number;
    lubricationQualityPct?: number;
    conditionInspected?: boolean;
    jamsClearedCount?: number;
    mountainWindHoldSeconds?: number;
    mountainWindChallengeCompleted?: boolean;
  }): boolean {
    const isL2 = this.isLevel2Mode();
    if (isL2) {
      this.conditionController.restore({
        recoverableJamActive: params.recoverableJamActive,
        jamCause: params.jamCause,
        criticalHoldSeconds: params.criticalHoldSeconds,
      });
      this.stressModel.restore({
        stressPct: params.stressPct,
        coldWarmupProgress: params.coldWarmupProgress,
        peakStressPct: params.peakStressPct,
      });
      this.maintenance.restore({
        lubricantRemaining: params.lubricantRemaining,
        applicationsUsed: params.applicationsUsed,
        lubricationQualityPct: params.lubricationQualityPct,
        conditionInspected: params.conditionInspected,
        jamsClearedCount: params.jamsClearedCount,
      });
      this.mountainValidator.restore({
        holdSeconds: params.mountainWindHoldSeconds,
        challengeCompleted: params.mountainWindChallengeCompleted,
      });
    } else {
      this.conditionController.reset();
      this.stressModel.reset();
      this.maintenance.reset();
      this.mountainValidator.reset();
    }

    const ok = this.transmission.restore({
      assignments: params.assignments,
      driveRunning: params.driveRunning,
      transmissionEngaged: params.transmissionEngaged,
      conditionJammedLock: isL2 ? this.conditionController.isRecoverableJamActive() : false,
    });
    if (!ok) {
      this.reset();
      return false;
    }

    if (isL2) {
      this.advancedPuzzle.restore({
        holdSeconds: params.holdSeconds,
        puzzleSolved: params.puzzleSolved,
        hintLevel: params.hintLevel,
      });
    } else {
      this.puzzle.restore({
        holdSeconds: params.holdSeconds,
        puzzleSolved: params.puzzleSolved,
        hintLevel: params.hintLevel,
      });
    }

    this.lastFailureCode = this.transmission.getFailureCode();
    return true;
  }
}
