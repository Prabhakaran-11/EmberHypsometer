import {
  CompoundGearTransmission,
  CompoundTransmissionEvaluation,
} from './CompoundGearTransmission';
import { GearInstance } from './Gear';
import { GearSlotState } from './GearSlot';
import {
  DEFAULT_MECHANICAL_CONFIG,
  MechanicalSystemConfig,
} from './MechanicalConfiguration';

export type GearTrainEvaluation = CompoundTransmissionEvaluation;

/**
 * Simplified gameplay mechanical solver for spur gear trains & rigid countershafts.
 * Delegates to CompoundGearTransmission so Level 1 single-plane and Level 2
 * multi-stage compound gear topologies share one deterministic physics kernel.
 */
export class GearTrain {
  public static evaluate(
    slotStates: readonly GearSlotState[],
    gearsById: ReadonlyMap<string, GearInstance>,
    config: MechanicalSystemConfig = DEFAULT_MECHANICAL_CONFIG,
  ): GearTrainEvaluation {
    return CompoundGearTransmission.evaluate(slotStates, gearsById, config);
  }
}
