import { GearInstance } from './Gear';
import { GearInventory } from './GearInventory';
import { GearSlotState } from './GearSlot';
import { GearTrain, GearTrainEvaluation } from './GearTrain';
import {
  BROKEN_TRANSMISSION_SLOTS,
  DEFAULT_MECHANICAL_CONFIG,
  INITIAL_PUZZLE_GEARS,
  MechanicalSystemConfig,
} from './MechanicalConfiguration';
import { MechanicalDrive } from './MechanicalDrive';

export type MechanicalFailureCode =
  | 'none'
  | 'missing_gear'
  | 'disconnected_transmission'
  | 'invalid_placement'
  | 'gear_overlap'
  | 'gear_jam'
  | 'incorrect_direction'
  | 'incorrect_ratio'
  | 'insufficient_torque'
  | 'excessive_speed'
  | 'mechanical_overload';

export type MechanicalOperatingStatus =
  | 'idle'
  | 'ready'
  | 'running'
  | 'engaged'
  | 'fault'
  | 'jammed'
  | 'overload';

export interface GearActionResult {
  readonly ok: boolean;
  readonly reason?: string;
  readonly failureCode?: MechanicalFailureCode;
}

/**
 * Coordinates GearInventory, GearSlots, GearTrain topology caching,
 * MechanicalDrive, and failure classification.
 */
export class TransmissionSystem {
  public readonly config: MechanicalSystemConfig;
  public readonly inventory: GearInventory;
  public readonly drive: MechanicalDrive;

  private readonly slotOrder: string[] = [];
  private readonly slots: Map<string, GearSlotState> = new Map();
  private readonly slotAngles: Map<string, number> = new Map();
  private cachedEvaluation: GearTrainEvaluation | null = null;
  private topologyDirty = true;

  private failureCode: MechanicalFailureCode = 'missing_gear';
  private failureMessage: string | null = null;
  private operatingStatus: MechanicalOperatingStatus = 'idle';

  constructor(config: MechanicalSystemConfig = DEFAULT_MECHANICAL_CONFIG) {
    this.config = config;
    this.inventory = new GearInventory(INITIAL_PUZZLE_GEARS);
    this.drive = new MechanicalDrive(config);
    this.initializeSlots();
    this.recomputeIfNeeded();
  }

  private initializeSlots(): void {
    this.slotOrder.length = 0;
    this.slots.clear();
    this.slotAngles.clear();

    for (const def of BROKEN_TRANSMISSION_SLOTS) {
      const initialGear = INITIAL_PUZZLE_GEARS.find((g) => g.initialSlotId === def.id);
      this.slotOrder.push(def.id);
      this.slots.set(def.id, {
        ...def,
        installedGearId: initialGear ? initialGear.id : null,
        angularVelocityRpm: 0,
        direction: 'none',
        torqueUnits: 0,
        angleRad: 0,
        connectedToInput: false,
        hasOverlapError: false,
        hasJamError: false,
      });
      this.slotAngles.set(def.id, 0);
    }
  }

  public markTopologyDirty(): void {
    this.topologyDirty = true;
  }

  public getEvaluation(): GearTrainEvaluation {
    this.recomputeIfNeeded();
    return this.cachedEvaluation!;
  }

  public getSlots(): GearSlotState[] {
    this.recomputeIfNeeded();
    const evalNow = this.cachedEvaluation!;
    return this.slotOrder.map((id) => ({
      ...evalNow.slots[id],
      angleRad: this.slotAngles.get(id) ?? 0,
    }));
  }

  public getSlotById(slotId: string): GearSlotState | null {
    this.recomputeIfNeeded();
    const slot = this.cachedEvaluation!.slots[slotId];
    if (!slot) return null;
    return {
      ...slot,
      angleRad: this.slotAngles.get(slotId) ?? 0,
    };
  }

  public getFailureCode(): MechanicalFailureCode {
    this.recomputeIfNeeded();
    return this.failureCode;
  }

  public getFailureMessage(): string | null {
    this.recomputeIfNeeded();
    return this.failureMessage;
  }

  public getOperatingStatus(): MechanicalOperatingStatus {
    this.recomputeIfNeeded();
    return this.operatingStatus;
  }

  public placeGear(slotId: string, gearId: string): GearActionResult {
    const slot = this.slots.get(slotId);
    if (!slot) {
      return {
        ok: false,
        reason: 'Invalid mounting slot selected.',
        failureCode: 'invalid_placement',
      };
    }

    const candidateGear = this.inventory.getGearById(gearId);
    if (!candidateGear) {
      return {
        ok: false,
        reason: 'Selected gear is not recognized.',
        failureCode: 'invalid_placement',
      };
    }

    if (!this.inventory.isAvailable(gearId)) {
      return {
        ok: false,
        reason: `${candidateGear.name} is already mounted elsewhere — remove it first to relocate.`,
        failureCode: 'invalid_placement',
      };
    }

    // If slot already holds a gear, return previous gear cleanly (replace)
    const previousGearId = slot.installedGearId;
    const taken = this.inventory.takeGear(gearId);
    if (!taken) {
      return {
        ok: false,
        reason: `${candidateGear.name} is unavailable in inventory.`,
        failureCode: 'invalid_placement',
      };
    }

    if (previousGearId) {
      this.inventory.returnGear(previousGearId);
    }

    slot.installedGearId = taken.id;
    this.topologyDirty = true;
    this.recomputeIfNeeded();

    // Auto-disengage safely if placement creates an overlap or mechanical jam
    if (this.failureCode === 'gear_overlap' || this.failureCode === 'gear_jam') {
      this.drive.disengageTransmission();
      this.drive.stopDrive();
      this.updateOperatingStatus();
    }

    return {
      ok: true,
      failureCode: this.failureCode,
      reason: this.failureMessage ?? undefined,
    };
  }

  public removeGear(slotId: string): GearActionResult {
    const slot = this.slots.get(slotId);
    if (!slot) {
      return { ok: false, reason: 'Invalid mounting slot selected.' };
    }
    if (!slot.installedGearId) {
      return { ok: false, reason: `${slot.label} is already empty.` };
    }

    const removedId = slot.installedGearId;
    slot.installedGearId = null;
    this.inventory.returnGear(removedId);
    this.topologyDirty = true;
    this.recomputeIfNeeded();

    if (!this.cachedEvaluation!.isPathConnected) {
      this.drive.disengageTransmission();
      this.updateOperatingStatus();
    }

    return { ok: true };
  }

  public startDrive(): GearActionResult {
    this.recomputeIfNeeded();
    if (this.failureCode === 'gear_overlap' || this.failureCode === 'gear_jam') {
      return {
        ok: false,
        failureCode: this.failureCode,
        reason:
          this.failureMessage ??
          'Cannot start drive while gears are overlapping or jammed — resolve gear spacing first.',
      };
    }
    if (this.failureCode === 'mechanical_overload') {
      return {
        ok: false,
        failureCode: 'mechanical_overload',
        reason:
          this.failureMessage ??
          'Cannot run drive under mechanical overload — reduce gear ratio below load limit.',
      };
    }
    this.drive.startDrive();
    this.updateOperatingStatus();
    return { ok: true };
  }

  public stopDrive(): GearActionResult {
    this.drive.stopDrive();
    this.updateOperatingStatus();
    return { ok: true };
  }

  public engageTransmission(): GearActionResult {
    this.recomputeIfNeeded();
    if (this.failureCode !== 'none') {
      this.drive.disengageTransmission();
      this.updateOperatingStatus();
      return {
        ok: false,
        failureCode: this.failureCode,
        reason: this.failureMessage ?? 'Transmission cannot engage while mechanical fault is active.',
      };
    }
    if (!this.drive.isDriveRunning()) {
      return {
        ok: false,
        reason: 'Start the Input Drive crank before engaging the Bellows Transmission.',
      };
    }
    this.drive.engageTransmission();
    this.updateOperatingStatus();
    return { ok: true };
  }

  public disengageTransmission(): GearActionResult {
    this.drive.disengageTransmission();
    this.updateOperatingStatus();
    return { ok: true };
  }

  public step(dt: number): {
    evaluation: GearTrainEvaluation;
    crankTurned: boolean;
    outputTurned: boolean;
  } {
    this.recomputeIfNeeded();
    const evalNow = this.cachedEvaluation!;
    const safeDt = Math.max(0, dt);

    const canSpin =
      this.drive.isDriveRunning() &&
      !evalNow.hasAnyOverlap &&
      !evalNow.hasContradictoryConstraint &&
      this.failureCode !== 'mechanical_overload';

    const inputRpm =
      canSpin && evalNow.inputHasGear
        ? (this.config.inputDirection === 'cw' ? 1 : -1) * this.config.inputRpm
        : 0;
    const outputRpm = canSpin && evalNow.isPathConnected ? evalNow.signedOutputRpm : 0;

    const driveEvents = this.drive.step(safeDt, inputRpm, outputRpm);

    if (canSpin && safeDt > 0) {
      const twoPi = Math.PI * 2;
      for (const id of this.slotOrder) {
        const evalSlot = evalNow.slots[id];
        if (!evalSlot || !evalSlot.installedGearId || !evalSlot.connectedToInput) continue;
        const omegaRadPerSec = (evalSlot.angularVelocityRpm / 60) * twoPi;
        const prev = this.slotAngles.get(id) ?? 0;
        const next = (((prev + omegaRadPerSec * safeDt) % twoPi) + twoPi) % twoPi;
        this.slotAngles.set(id, next);
      }
    }

    this.updateOperatingStatus();
    return {
      evaluation: evalNow,
      crankTurned: driveEvents.crankCompletedTurn,
      outputTurned: driveEvents.outputCompletedTurn,
    };
  }

  private recomputeIfNeeded(): void {
    if (!this.topologyDirty && this.cachedEvaluation) {
      return;
    }

    const gearMap = new Map<string, GearInstance>();
    for (const gear of this.inventory.getAllGears()) {
      gearMap.set(gear.id, gear);
    }

    const currentSlots = this.slotOrder.map((id) => this.slots.get(id)!);
    this.cachedEvaluation = GearTrain.evaluate(currentSlots, gearMap, this.config);
    this.topologyDirty = false;
    this.classifyFailure();
    this.updateOperatingStatus();
  }

  private classifyFailure(): void {
    const ev = this.cachedEvaluation!;

    if (ev.hasAnyOverlap) {
      const first = ev.overlapPairs[0];
      const slotA = this.slots.get(first.a)?.shortLabel ?? first.a;
      const slotB = this.slots.get(first.b)?.shortLabel ?? first.b;
      this.failureCode = 'gear_overlap';
      this.failureMessage = `Gear overlap between ${slotA} and ${slotB} (${first.overlapPx.toFixed(1)} px interference). Choose smaller pitch radii.`;
      return;
    }

    if (ev.hasContradictoryConstraint) {
      this.failureCode = 'gear_jam';
      this.failureMessage =
        ev.jamReason ?? 'Mechanical jam: closed gear loop forces conflicting rotation directions.';
      return;
    }

    if (!ev.inputHasGear || !ev.outputHasGear) {
      this.failureCode = 'missing_gear';
      this.failureMessage = !ev.inputHasGear
        ? 'Missing driver gear on the Input Shaft.'
        : 'Missing driven gear on the Output Shaft.';
      return;
    }

    if (!ev.isPathConnected) {
      const midPrimary = this.slots.get('mid-primary');
      if (!midPrimary?.installedGearId) {
        this.failureCode = 'missing_gear';
        this.failureMessage =
          'Transmission incomplete — place a compatible gear on the Intermediate Shaft to bridge the 90 px span.';
      } else if (ev.gapPairs.length > 0) {
        const g = ev.gapPairs[0];
        const slotA = this.slots.get(g.a)?.shortLabel ?? g.a;
        const slotB = this.slots.get(g.b)?.shortLabel ?? g.b;
        this.failureCode = 'disconnected_transmission';
        this.failureMessage = `Disconnected gear train: ${g.gapPx.toFixed(1)} px gap between ${slotA} and ${slotB}.`;
      } else {
        this.failureCode = 'disconnected_transmission';
        this.failureMessage = 'Transmission disconnected — gears do not reach the Output Shaft.';
      }
      return;
    }

    if (ev.outputDirection !== this.config.requiredOutputDirection) {
      this.failureCode = 'incorrect_direction';
      this.failureMessage = `Incorrect output rotation (${ev.outputDirection.toUpperCase()}) — Bellows crank requires ${this.config.requiredOutputDirection.toUpperCase()} via an even number of gear meshes.`;
      return;
    }

    if (ev.outputTorqueUnits > this.config.maxSafeTorqueUnits) {
      this.failureCode = 'mechanical_overload';
      this.failureMessage = `Mechanical overload (${ev.outputTorqueUnits.toFixed(1)} > ${this.config.maxSafeTorqueUnits} max units) — gear reduction exceeds shaft torque rating.`;
      return;
    }

    if (ev.outputRpmMagnitude > this.config.excessiveOutputRpm) {
      this.failureCode = 'excessive_speed';
      this.failureMessage = `Excessive output speed (${ev.outputRpmMagnitude.toFixed(1)} RPM > ${this.config.excessiveOutputRpm} RPM safe limit) — add torque-multiplying reduction.`;
      return;
    }

    if (ev.outputTorqueUnits < this.config.minRequiredTorqueUnits) {
      this.failureCode = 'insufficient_torque';
      this.failureMessage = `Insufficient output torque (${ev.outputTorqueUnits.toFixed(1)} < ${this.config.minRequiredTorqueUnits} required units) to drive bellows compression.`;
      return;
    }

    if (
      ev.outputRpmMagnitude < this.config.targetOutputRpmMin ||
      ev.outputRpmMagnitude > this.config.targetOutputRpmMax
    ) {
      this.failureCode = 'incorrect_ratio';
      this.failureMessage = `Output speed ${ev.outputRpmMagnitude.toFixed(1)} RPM outside target ${this.config.targetOutputRpmMin}–${this.config.targetOutputRpmMax} RPM window.`;
      return;
    }

    this.failureCode = 'none';
    this.failureMessage = null;
  }

  private updateOperatingStatus(): void {
    if (this.failureCode === 'gear_jam' || this.failureCode === 'gear_overlap') {
      this.operatingStatus = 'jammed';
      return;
    }
    if (this.failureCode === 'mechanical_overload') {
      this.operatingStatus = 'overload';
      return;
    }
    if (this.failureCode !== 'none') {
      this.operatingStatus = 'fault';
      return;
    }
    if (this.drive.isDriveRunning() && this.drive.isTransmissionEngaged()) {
      this.operatingStatus = 'engaged';
      return;
    }
    if (this.drive.isDriveRunning()) {
      this.operatingStatus = 'running';
      return;
    }
    this.operatingStatus = 'ready';
  }

  public getInstalledAssignments(): Record<string, string | null> {
    const out: Record<string, string | null> = {};
    for (const id of this.slotOrder) {
      out[id] = this.slots.get(id)?.installedGearId ?? null;
    }
    return out;
  }

  public reset(): void {
    this.inventory.reset();
    this.drive.reset();
    this.initializeSlots();
    this.topologyDirty = true;
    this.recomputeIfNeeded();
  }

  public restore(params: {
    assignments: Record<string, string | null>;
    driveRunning: boolean;
    transmissionEngaged: boolean;
    crankAngleRad?: number;
    outputShaftAngleRad?: number;
  }): boolean {
    const installedIds = new Set<string>();
    const nextMap = new Map<string, string | null>();

    for (const slotId of this.slotOrder) {
      const candidate = params.assignments[slotId] ?? null;
      if (candidate !== null) {
        if (typeof candidate !== 'string' || installedIds.has(candidate)) {
          return false;
        }
        if (!this.inventory.getGearById(candidate)) {
          return false;
        }
        installedIds.add(candidate);
      }
      nextMap.set(slotId, candidate);
    }

    if (!this.inventory.restore(installedIds)) {
      return false;
    }

    for (const [slotId, gearId] of nextMap.entries()) {
      const slot = this.slots.get(slotId);
      if (slot) {
        slot.installedGearId = gearId;
      }
      this.slotAngles.set(slotId, 0);
    }

    this.topologyDirty = true;
    this.recomputeIfNeeded();

    if (
      this.failureCode === 'gear_overlap' ||
      this.failureCode === 'gear_jam' ||
      this.failureCode === 'mechanical_overload'
    ) {
      this.drive.restore({ driveRunning: false, transmissionEngaged: false });
    } else if (this.failureCode !== 'none') {
      this.drive.restore({
        driveRunning: params.driveRunning,
        transmissionEngaged: false,
        crankAngleRad: params.crankAngleRad,
        outputShaftAngleRad: params.outputShaftAngleRad,
      });
    } else {
      this.drive.restore({
        driveRunning: params.driveRunning,
        transmissionEngaged: params.transmissionEngaged,
        crankAngleRad: params.crankAngleRad,
        outputShaftAngleRad: params.outputShaftAngleRad,
      });
    }

    this.updateOperatingStatus();
    return true;
  }
}
