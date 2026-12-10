import { CompoundTransmissionEvaluation } from './CompoundGearTransmission';
import { GearSlotState } from './GearSlot';
import { MechanicalSystemConfig } from './MechanicalConfiguration';

export type NetworkFailureCode =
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

export interface NetworkValidationResult {
  readonly valid: boolean;
  readonly failureCode: NetworkFailureCode;
  readonly failureMessage: string | null;
  readonly topologySummary: string;
  readonly hasFunctionalCompoundShaft: boolean;
}

/**
 * Validates gear board topology, rotational constraints, compound shaft usage,
 * branch torque splits, and speed/torque envelopes before allowing engagement.
 */
export class GearNetworkValidator {
  public static validate(
    ev: CompoundTransmissionEvaluation,
    slots: ReadonlyMap<string, GearSlotState>,
    config: MechanicalSystemConfig,
  ): NetworkValidationResult {
    const hasCompoundShaft = ev.functionalCompoundShaftIds.length > 0;

    if (ev.hasAnyOverlap) {
      const first = ev.overlapPairs[0];
      const slotA = slots.get(first.a)?.shortLabel ?? first.a;
      const slotB = slots.get(first.b)?.shortLabel ?? first.b;
      return {
        valid: false,
        failureCode: 'gear_overlap',
        failureMessage: `Gear overlap between ${slotA} and ${slotB} (${first.overlapPx.toFixed(1)} px interference). Choose smaller pitch radii.`,
        topologySummary: 'Overlapping pitch circles detected',
        hasFunctionalCompoundShaft: hasCompoundShaft,
      };
    }

    if (ev.hasContradictoryConstraint) {
      return {
        valid: false,
        failureCode: 'gear_jam',
        failureMessage:
          ev.jamReason ??
          'Mechanical jam: closed gear loop forces conflicting rotation directions.',
        topologySummary: 'Contradictory closed-loop lock',
        hasFunctionalCompoundShaft: hasCompoundShaft,
      };
    }

    if (!ev.inputHasGear || !ev.outputHasGear) {
      return {
        valid: false,
        failureCode: 'missing_gear',
        failureMessage: !ev.inputHasGear
          ? 'Missing driver gear on the Input Shaft.'
          : 'Missing driven gear on the Output Shaft.',
        topologySummary: 'Incomplete drive endpoints',
        hasFunctionalCompoundShaft: hasCompoundShaft,
      };
    }

    if (!ev.isPathConnected) {
      if (config.mode === 'broken-transmission') {
        const midPrimary = slots.get('mid-primary');
        if (!midPrimary?.installedGearId) {
          return {
            valid: false,
            failureCode: 'missing_gear',
            failureMessage:
              'Transmission incomplete — place a compatible gear on the Intermediate Shaft to bridge the 90 px span.',
            topologySummary: 'Open intermediate stage',
            hasFunctionalCompoundShaft: hasCompoundShaft,
          };
        }
      } else {
        const compFront = slots.get('l2-compound-front');
        const compRear = slots.get('l2-compound-rear');
        if (!compFront?.installedGearId || !compRear?.installedGearId) {
          return {
            valid: false,
            failureCode: 'missing_gear',
            failureMessage:
              !compFront?.installedGearId
                ? 'Transmission open — mount a front-stage gear on Compound Front (75.0 px from Input).'
                : 'Rear stage open — mount a coaxial gear on Compound Rear (105.0 px from Output) to couple front and rear planes.',
            topologySummary: 'Compound stage incomplete',
            hasFunctionalCompoundShaft: hasCompoundShaft,
          };
        }
      }

      if (ev.gapPairs.length > 0) {
        const g = ev.gapPairs[0];
        const slotA = slots.get(g.a)?.shortLabel ?? g.a;
        const slotB = slots.get(g.b)?.shortLabel ?? g.b;
        return {
          valid: false,
          failureCode: 'disconnected_transmission',
          failureMessage: `Disconnected gear train: ${g.gapPx.toFixed(1)} px pitch gap between ${slotA} and ${slotB}.`,
          topologySummary: 'Pitch gap between stages',
          hasFunctionalCompoundShaft: hasCompoundShaft,
        };
      }

      return {
        valid: false,
        failureCode: 'disconnected_transmission',
        failureMessage: 'Transmission disconnected — gears do not reach the Output Shaft.',
        topologySummary: 'Disconnected gear network',
        hasFunctionalCompoundShaft: hasCompoundShaft,
      };
    }

    if (
      config.mode === 'frozen-transmission' &&
      ev.disconnectedInstalledSlotIds.length > 0
    ) {
      const firstId = ev.disconnectedInstalledSlotIds[0];
      const slotLabel = slots.get(firstId)?.shortLabel ?? firstId;
      return {
        valid: false,
        failureCode: 'disconnected_transmission',
        failureMessage: `Disconnected gear mounted on ${slotLabel} — align its pitch radius with an adjacent stage or remove unused gears.`,
        topologySummary: `Unmeshed gear on ${slotLabel}`,
        hasFunctionalCompoundShaft: hasCompoundShaft,
      };
    }

    if (config.requireCompoundShaft && !hasCompoundShaft) {
      return {
        valid: false,
        failureCode: 'invalid_placement',
        failureMessage:
          'Requires a functional compound shaft: couple Compound Front and Compound Rear on the shared shaft.',
        topologySummary: 'No coaxial compound transfer',
        hasFunctionalCompoundShaft: false,
      };
    }

    if (ev.meshCountInPath < config.minRequiredMeshes) {
      return {
        valid: false,
        failureCode: 'invalid_placement',
        failureMessage: `Requires at least ${config.minRequiredMeshes} external gear meshes in the active power path (currently ${ev.meshCountInPath}).`,
        topologySummary: `Insufficient stage count (${ev.meshCountInPath}/${config.minRequiredMeshes})`,
        hasFunctionalCompoundShaft: hasCompoundShaft,
      };
    }

    if (ev.outputDirection !== config.requiredOutputDirection) {
      return {
        valid: false,
        failureCode: 'incorrect_direction',
        failureMessage: `Incorrect output rotation (${ev.outputDirection.toUpperCase()}) — Bellows crank requires ${config.requiredOutputDirection.toUpperCase()} via an even number of external meshes.`,
        topologySummary: `Wrong direction (${ev.outputDirection.toUpperCase()})`,
        hasFunctionalCompoundShaft: hasCompoundShaft,
      };
    }

    if (ev.outputTorqueUnits > config.maxSafeTorqueUnits) {
      return {
        valid: false,
        failureCode: 'mechanical_overload',
        failureMessage: `Mechanical overload (${ev.outputTorqueUnits.toFixed(1)} > ${config.maxSafeTorqueUnits} max units) — excessive reduction stresses shafts.`,
        topologySummary: 'Torque overload',
        hasFunctionalCompoundShaft: hasCompoundShaft,
      };
    }

    if (ev.outputRpmMagnitude > config.excessiveOutputRpm) {
      return {
        valid: false,
        failureCode: 'excessive_speed',
        failureMessage: `Excessive output speed (${ev.outputRpmMagnitude.toFixed(1)} RPM > ${config.excessiveOutputRpm} RPM safe limit) — add torque-multiplying reduction.`,
        topologySummary: 'Overspeed fault',
        hasFunctionalCompoundShaft: hasCompoundShaft,
      };
    }

    if (ev.outputTorqueUnits < config.minRequiredTorqueUnits) {
      const auxNote = ev.auxBranchCoupled
        ? ` (Aux Branch diverting ${Math.round(ev.auxBranchShareRatio * 100)}% of torque — remove Aux gear to deliver full ${ev.grossOutputTorqueBeforeSplit.toFixed(1)} u)`
        : '';
      return {
        valid: false,
        failureCode: 'insufficient_torque',
        failureMessage: `Insufficient output torque (${ev.outputTorqueUnits.toFixed(1)} < ${config.minRequiredTorqueUnits} required units)${auxNote}.`,
        topologySummary: 'Low output torque',
        hasFunctionalCompoundShaft: hasCompoundShaft,
      };
    }

    if (
      ev.outputRpmMagnitude < config.targetOutputRpmMin ||
      ev.outputRpmMagnitude > config.targetOutputRpmMax
    ) {
      return {
        valid: false,
        failureCode: 'incorrect_ratio',
        failureMessage: `Output speed ${ev.outputRpmMagnitude.toFixed(1)} RPM outside target ${config.targetOutputRpmMin}–${config.targetOutputRpmMax} RPM window.`,
        topologySummary: `Speed outside ${config.targetOutputRpmMin}–${config.targetOutputRpmMax} RPM`,
        hasFunctionalCompoundShaft: hasCompoundShaft,
      };
    }

    return {
      valid: true,
      failureCode: 'none',
      failureMessage: null,
      topologySummary: hasCompoundShaft
        ? `${ev.meshCountInPath}-mesh compound train · ${ev.compoundGearRatio.toFixed(2)}:1`
        : `${ev.meshCountInPath}-mesh gear train · ${ev.compoundGearRatio.toFixed(2)}:1`,
      hasFunctionalCompoundShaft: hasCompoundShaft,
    };
  }
}
