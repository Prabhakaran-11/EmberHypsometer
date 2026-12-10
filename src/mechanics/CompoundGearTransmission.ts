import {
  computeSimulatedPowerIndex,
  GearInstance,
  getDirectionFromSignedRpm,
} from './Gear';
import { GearMesh } from './GearMesh';
import { GearSlotState } from './GearSlot';
import {
  DEFAULT_MECHANICAL_CONFIG,
  MechanicalSystemConfig,
  RotationDirection,
} from './MechanicalConfiguration';

export interface BranchPowerShare {
  readonly slotId: string;
  readonly shaftId: string;
  readonly teeth: number;
  readonly signedRpm: number;
  readonly allocatedTorqueUnits: number;
  readonly powerIndex: number;
  readonly shareRatio: number;
}

export interface CompoundTransmissionEvaluation {
  readonly slots: Record<string, GearSlotState>;
  readonly meshes: GearMesh[];
  readonly activePathSlotIds: string[];
  readonly activeMeshIds: string[];
  readonly hasAnyOverlap: boolean;
  readonly overlapPairs: Array<{ a: string; b: string; overlapPx: number }>;
  readonly gapPairs: Array<{ a: string; b: string; gapPx: number }>;
  readonly hasContradictoryConstraint: boolean;
  readonly jamReason: string | null;
  readonly disconnectedInstalledSlotIds: string[];
  readonly functionalCompoundShaftIds: string[];
  readonly auxBranchCoupled: boolean;
  readonly auxBranchShareRatio: number;
  readonly auxBranchPowerIndex: number;
  readonly branches: BranchPowerShare[];
  readonly inputHasGear: boolean;
  readonly outputHasGear: boolean;
  readonly isPathConnected: boolean;
  readonly meshCountInPath: number;
  readonly compoundGearRatio: number;
  readonly totalEfficiency: number;
  readonly signedOutputRpm: number;
  readonly outputRpmMagnitude: number;
  readonly outputDirection: RotationDirection;
  readonly outputTorqueUnits: number;
  readonly grossOutputTorqueBeforeSplit: number;
  readonly inputPowerIndex: number;
  readonly outputPowerIndex: number;
  readonly totalConsumedPowerIndex: number;
}

/**
 * Generalized compound & multi-stage gear network solver.
 *
 * Physics & conservation rules:
 * - External mesh:
 *     omega_out  = -omega_in * (driverTeeth / drivenTeeth)
 *     torque_out = torque_in * (drivenTeeth / driverTeeth) * meshEfficiency
 * - Coaxial compound shaft:
 *     omega_coaxial  = omega_shaft (identical signed angular velocity & direction)
 *     torque_coaxial = torque_shaft (100% rigid shaft coupling)
 * - Strict power conservation & branch allocation:
 *     P = omega * torque; P_bellows + P_aux <= P_in * product(meshEfficiency)
 *     Downstream auxiliary branches draw proportional power share without duplicating torque.
 */
export class CompoundGearTransmission {
  public static evaluate(
    slotStates: readonly GearSlotState[],
    gearsById: ReadonlyMap<string, GearInstance>,
    config: MechanicalSystemConfig = DEFAULT_MECHANICAL_CONFIG,
  ): CompoundTransmissionEvaluation {
    const slotMap = new Map<string, GearSlotState>();
    const clonedSlots: Record<string, GearSlotState> = {};

    for (const slot of slotStates) {
      const copy: GearSlotState = {
        ...slot,
        angularVelocityRpm: 0,
        direction: 'none',
        torqueUnits: 0,
        connectedToInput: false,
        hasOverlapError: false,
        hasJamError: false,
      };
      slotMap.set(copy.id, copy);
      clonedSlots[copy.id] = copy;
    }

    const inputSlot =
      Array.from(slotMap.values()).find((s) => s.role === 'input') ?? null;
    const outputSlot =
      Array.from(slotMap.values()).find((s) => s.role === 'output') ?? null;

    const inputGear = inputSlot?.installedGearId
      ? gearsById.get(inputSlot.installedGearId) ?? null
      : null;
    const outputGear = outputSlot?.installedGearId
      ? gearsById.get(outputSlot.installedGearId) ?? null
      : null;

    // Level 1 legacy compound-plane rule vs Level 2 pure-plane isolation
    const midCompound = slotMap.get('mid-compound') ?? null;
    const compoundOccupiedL1 = Boolean(
      midCompound?.installedGearId && gearsById.has(midCompound.installedGearId),
    );

    const canSlotsPhysicallyInteract = (a: GearSlotState, b: GearSlotState): boolean => {
      if (a.shaftId === b.shaftId) return false;
      if (config.mode === 'broken-transmission') {
        if (compoundOccupiedL1) {
          if (a.id === 'mid-compound' && b.id === 'input-shaft') return false;
          if (b.id === 'mid-compound' && a.id === 'input-shaft') return false;
          if (a.id === 'mid-primary' && b.id === 'output-shaft') return false;
          if (b.id === 'mid-primary' && a.id === 'output-shaft') return false;
          return true;
        }
        return a.plane === b.plane;
      }
      // Level 2 & general multi-plane trains strictly require matching axial plane
      return a.plane === b.plane;
    };

    const meshes: GearMesh[] = [];
    const overlapPairs: Array<{ a: string; b: string; overlapPx: number }> = [];
    const gapPairs: Array<{ a: string; b: string; gapPx: number }> = [];
    const adjacency = new Map<
      string,
      Array<{ targetSlotId: string; type: 'mesh' | 'coaxial'; meshId?: string }>
    >();

    for (const s of slotMap.values()) {
      adjacency.set(s.id, []);
    }

    const slotList = Array.from(slotMap.values());
    for (let i = 0; i < slotList.length; i++) {
      for (let j = i + 1; j < slotList.length; j++) {
        const a = slotList[i];
        const b = slotList[j];

        // Rigid coaxial compound shaft coupling
        if (a.shaftId === b.shaftId) {
          const gA = a.installedGearId ? gearsById.get(a.installedGearId) : null;
          const gB = b.installedGearId ? gearsById.get(b.installedGearId) : null;
          if (gA && gB && gA.teeth > 0 && gB.teeth > 0) {
            const meshId = `coaxial:${a.id}<->${b.id}`;
            meshes.push({
              id: meshId,
              fromSlotId: a.id,
              toSlotId: b.id,
              fromTeeth: gA.teeth,
              toTeeth: gB.teeth,
              centerDistancePx: 0,
              requiredDistancePx: 0,
              clearancePx: 0,
              ratio: 1,
              efficiency: 1,
              status: 'coaxial',
              activeInPowerPath: false,
            });
            adjacency.get(a.id)?.push({ targetSlotId: b.id, type: 'coaxial', meshId });
            adjacency.get(b.id)?.push({ targetSlotId: a.id, type: 'coaxial', meshId });
          }
          continue;
        }

        if (!canSlotsPhysicallyInteract(a, b)) continue;

        const gA = a.installedGearId ? gearsById.get(a.installedGearId) : null;
        const gB = b.installedGearId ? gearsById.get(b.installedGearId) : null;
        if (!gA || !gB || gA.teeth <= 0 || gB.teeth <= 0) continue;

        const centerDistance = Math.hypot(b.x - a.x, b.y - a.y);
        const requiredDistance = gA.pitchRadiusPx + gB.pitchRadiusPx;
        const clearance = centerDistance - requiredDistance;
        const tol = config.meshingTolerancePx;

        let status: GearMesh['status'];
        if (clearance < -tol) {
          status = 'overlap';
          a.hasOverlapError = true;
          b.hasOverlapError = true;
          overlapPairs.push({
            a: a.id,
            b: b.id,
            overlapPx: Math.round(Math.abs(clearance) * 10) / 10,
          });
        } else if (clearance <= tol) {
          status = 'meshed';
        } else {
          status = 'gap';
          gapPairs.push({
            a: a.id,
            b: b.id,
            gapPx: Math.round(clearance * 10) / 10,
          });
        }

        const meshId = `mesh:${a.id}<->${b.id}`;
        meshes.push({
          id: meshId,
          fromSlotId: a.id,
          toSlotId: b.id,
          fromTeeth: gA.teeth,
          toTeeth: gB.teeth,
          centerDistancePx: Math.round(centerDistance * 10) / 10,
          requiredDistancePx: Math.round(requiredDistance * 10) / 10,
          clearancePx: Math.round(clearance * 10) / 10,
          ratio: gB.teeth / gA.teeth,
          efficiency: config.meshEfficiency,
          status,
          activeInPowerPath: false,
        });

        if (status === 'meshed') {
          adjacency.get(a.id)?.push({ targetSlotId: b.id, type: 'mesh', meshId });
          adjacency.get(b.id)?.push({ targetSlotId: a.id, type: 'mesh', meshId });
        }
      }
    }

    const inputSign = config.inputDirection === 'cw' ? 1 : -1;
    const baseInputRpm = inputSign * Math.max(0, config.inputRpm);
    const baseInputTorque = Math.max(0, config.inputTorqueUnits);
    const inputPowerIndex = inputGear
      ? computeSimulatedPowerIndex(baseInputRpm, baseInputTorque)
      : 0;

    let hasContradictoryConstraint = false;
    let jamReason: string | null = null;
    const parentMap = new Map<
      string,
      { prevSlotId: string; meshId: string; type: 'mesh' | 'coaxial' }
    >();
    const meshCountMap = new Map<string, number>();

    if (inputSlot && inputGear && inputGear.teeth > 0) {
      inputSlot.angularVelocityRpm = baseInputRpm;
      inputSlot.direction = getDirectionFromSignedRpm(baseInputRpm);
      inputSlot.torqueUnits = baseInputTorque;
      inputSlot.connectedToInput = true;
      meshCountMap.set(inputSlot.id, 0);

      const queue: string[] = [inputSlot.id];

      while (queue.length > 0) {
        const currentId = queue.shift()!;
        const currentSlot = slotMap.get(currentId);
        const currentGear = currentSlot?.installedGearId
          ? gearsById.get(currentSlot.installedGearId)
          : null;
        if (!currentSlot || !currentGear || currentGear.teeth <= 0) continue;

        const neighbors = adjacency.get(currentId) ?? [];
        for (const edge of neighbors) {
          const nextSlot = slotMap.get(edge.targetSlotId);
          const nextGear = nextSlot?.installedGearId
            ? gearsById.get(nextSlot.installedGearId)
            : null;
          if (!nextSlot || !nextGear || nextGear.teeth <= 0) continue;

          const expectedRpm =
            edge.type === 'coaxial'
              ? currentSlot.angularVelocityRpm
              : -currentSlot.angularVelocityRpm * (currentGear.teeth / nextGear.teeth);
          const stageRatio = edge.type === 'coaxial' ? 1 : nextGear.teeth / currentGear.teeth;
          const stageEff = edge.type === 'coaxial' ? 1 : config.meshEfficiency;
          const expectedTorque = currentSlot.torqueUnits * stageRatio * stageEff;
          const nextMeshCount =
            (meshCountMap.get(currentId) ?? 0) + (edge.type === 'mesh' ? 1 : 0);

          if (!Number.isFinite(expectedRpm) || !Number.isFinite(expectedTorque)) {
            hasContradictoryConstraint = true;
            jamReason = 'Invalid non-finite gear transmission speed detected.';
            continue;
          }

          if (!nextSlot.connectedToInput) {
            nextSlot.connectedToInput = true;
            nextSlot.angularVelocityRpm = expectedRpm;
            nextSlot.direction = getDirectionFromSignedRpm(expectedRpm);
            nextSlot.torqueUnits = expectedTorque;
            meshCountMap.set(nextSlot.id, nextMeshCount);
            if (edge.meshId) {
              parentMap.set(nextSlot.id, {
                prevSlotId: currentId,
                meshId: edge.meshId,
                type: edge.type,
              });
            }
            queue.push(nextSlot.id);
          } else {
            const diff = Math.abs(nextSlot.angularVelocityRpm - expectedRpm);
            const signConflict =
              Math.sign(nextSlot.angularVelocityRpm) !== Math.sign(expectedRpm);
            if (diff > 0.05 || signConflict) {
              hasContradictoryConstraint = true;
              currentSlot.hasJamError = true;
              nextSlot.hasJamError = true;
              jamReason =
                'Gear jam detected: closed gear loop forces contradictory rotation directions or speeds.';
            }
          }
        }
      }
    }

    const hasAnyOverlap = overlapPairs.length > 0;
    const isPathConnected = Boolean(
      outputSlot &&
        outputGear &&
        outputSlot.connectedToInput &&
        !hasAnyOverlap &&
        !hasContradictoryConstraint,
    );

    const activePathSlotIds: string[] = [];
    const activeMeshIds: string[] = [];
    const functionalCompoundShaftIds: string[] = [];

    if (outputSlot && outputSlot.connectedToInput) {
      let cursor: string | undefined = outputSlot.id;
      const guard = new Set<string>();
      while (cursor && !guard.has(cursor)) {
        guard.add(cursor);
        activePathSlotIds.unshift(cursor);
        const parent = parentMap.get(cursor);
        if (!parent) break;
        activeMeshIds.unshift(parent.meshId);
        if (parent.type === 'coaxial') {
          const curSlot = slotMap.get(cursor);
          if (curSlot && !functionalCompoundShaftIds.includes(curSlot.shaftId)) {
            functionalCompoundShaftIds.push(curSlot.shaftId);
          }
        }
        cursor = parent.prevSlotId;
      }
    }

    for (let i = 0; i < meshes.length; i++) {
      if (activeMeshIds.includes(meshes[i].id) && isPathConnected) {
        meshes[i] = { ...meshes[i], activeInPowerPath: true };
      }
    }

    if (hasAnyOverlap || hasContradictoryConstraint) {
      for (const slot of slotMap.values()) {
        if (slot.hasOverlapError || slot.hasJamError) {
          slot.angularVelocityRpm = 0;
          slot.direction = 'none';
          slot.torqueUnits = 0;
        }
      }
    }

    // Track disconnected installed gears (e.g., gear placed on Aux or Idler without meshing input)
    const disconnectedInstalledSlotIds: string[] = [];
    for (const slot of slotMap.values()) {
      if (slot.installedGearId && !slot.connectedToInput) {
        disconnectedInstalledSlotIds.push(slot.id);
      }
    }

    const meshCountInPath =
      isPathConnected && outputSlot ? meshCountMap.get(outputSlot.id) ?? 0 : 0;

    let signedOutputRpm = 0;
    let grossOutputTorqueBeforeSplit = 0;
    let outputTorqueUnits = 0;
    let compoundGearRatio = 0;
    let totalEfficiency = 0;

    // Power distribution across downstream output branches (no torque duplication!)
    let auxBranchCoupled = false;
    let auxBranchShareRatio = 0;
    let auxBranchPowerIndex = 0;
    const branches: BranchPowerShare[] = [];

    if (isPathConnected && outputSlot && outputGear && Math.abs(outputSlot.angularVelocityRpm) > 0.001) {
      signedOutputRpm = outputSlot.angularVelocityRpm;
      grossOutputTorqueBeforeSplit = outputSlot.torqueUnits;
      compoundGearRatio = Math.abs(baseInputRpm / signedOutputRpm);
      totalEfficiency = Math.pow(config.meshEfficiency, meshCountInPath);

      const auxSlot = slotMap.get('l2-aux-branch') ?? null;
      const auxGear = auxSlot?.installedGearId
        ? gearsById.get(auxSlot.installedGearId) ?? null
        : null;

      if (auxSlot && auxGear && auxSlot.connectedToInput && Math.abs(auxSlot.angularVelocityRpm) > 0.001) {
        auxBranchCoupled = true;
        // Aux branch draws power inversely/proportionally based on its gear load inertia
        const auxDemandWeight = Math.max(0.25, auxGear.relativeInertia * 0.45);
        const primaryWeight = 1.0;
        const totalWeight = primaryWeight + auxDemandWeight;
        const primaryShare = primaryWeight / totalWeight;
        auxBranchShareRatio = auxDemandWeight / totalWeight;

        outputTorqueUnits = grossOutputTorqueBeforeSplit * primaryShare;
        outputSlot.torqueUnits = outputTorqueUnits;

        // Power delivered to aux branch is strictly bounded by remaining share * stage mesh eff
        const stageToAuxEff = parentMap.get(auxSlot.id)?.type === 'mesh' ? config.meshEfficiency : 1;
        const auxAllocatedTorqueAtAux =
          grossOutputTorqueBeforeSplit *
          auxBranchShareRatio *
          (auxGear.teeth / outputGear.teeth) *
          stageToAuxEff;
        auxSlot.torqueUnits = auxAllocatedTorqueAtAux;
        auxBranchPowerIndex = computeSimulatedPowerIndex(
          auxSlot.angularVelocityRpm,
          auxAllocatedTorqueAtAux,
        );

        branches.push({
          slotId: outputSlot.id,
          shaftId: outputSlot.shaftId,
          teeth: outputGear.teeth,
          signedRpm: signedOutputRpm,
          allocatedTorqueUnits: outputTorqueUnits,
          powerIndex: computeSimulatedPowerIndex(signedOutputRpm, outputTorqueUnits),
          shareRatio: primaryShare,
        });
        branches.push({
          slotId: auxSlot.id,
          shaftId: auxSlot.shaftId,
          teeth: auxGear.teeth,
          signedRpm: auxSlot.angularVelocityRpm,
          allocatedTorqueUnits: auxAllocatedTorqueAtAux,
          powerIndex: auxBranchPowerIndex,
          shareRatio: auxBranchShareRatio,
        });
      } else {
        outputTorqueUnits = grossOutputTorqueBeforeSplit;
        branches.push({
          slotId: outputSlot.id,
          shaftId: outputSlot.shaftId,
          teeth: outputGear.teeth,
          signedRpm: signedOutputRpm,
          allocatedTorqueUnits: outputTorqueUnits,
          powerIndex: computeSimulatedPowerIndex(signedOutputRpm, outputTorqueUnits),
          shareRatio: 1,
        });
      }
    }

    const outputRpmMagnitude = Math.abs(signedOutputRpm);
    const outputDirection = getDirectionFromSignedRpm(signedOutputRpm);
    const outputPowerIndex = isPathConnected
      ? computeSimulatedPowerIndex(outputRpmMagnitude, outputTorqueUnits)
      : 0;
    const totalConsumedPowerIndex = Math.min(
      inputPowerIndex * totalEfficiency + 1e-6,
      outputPowerIndex + auxBranchPowerIndex,
    );

    return {
      slots: clonedSlots,
      meshes,
      activePathSlotIds,
      activeMeshIds,
      hasAnyOverlap,
      overlapPairs,
      gapPairs,
      hasContradictoryConstraint,
      jamReason,
      disconnectedInstalledSlotIds,
      functionalCompoundShaftIds,
      auxBranchCoupled,
      auxBranchShareRatio,
      auxBranchPowerIndex,
      branches,
      inputHasGear: Boolean(inputGear),
      outputHasGear: Boolean(outputGear),
      isPathConnected,
      meshCountInPath,
      compoundGearRatio,
      totalEfficiency,
      signedOutputRpm,
      outputRpmMagnitude,
      outputDirection,
      outputTorqueUnits,
      grossOutputTorqueBeforeSplit,
      inputPowerIndex,
      outputPowerIndex,
      totalConsumedPowerIndex,
    };
  }
}
