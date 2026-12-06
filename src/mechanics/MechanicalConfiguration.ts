export type GearType = 'small' | 'medium' | 'large' | 'heavy';

export type RotationDirection = 'cw' | 'ccw' | 'none';

export interface GearSpec {
  readonly type: GearType;
  readonly name: string;
  readonly shortLabel: string;
  readonly teeth: number;
  readonly pitchRadiusPx: number;
  readonly outerRadiusPx: number;
  readonly relativeInertia: number;
  readonly recommendedRole: string;
  readonly description: string;
  readonly rimColor: string;
  readonly spokeColor: string;
}

export interface GearSlotConfig {
  readonly id: string;
  readonly label: string;
  readonly shortLabel: string;
  readonly role: 'input' | 'intermediate' | 'output';
  readonly shaftId: string;
  readonly x: number;
  readonly y: number;
  readonly isFixedShaft: boolean;
  readonly coaxialPartnerSlotId?: string;
  readonly plane: 'front' | 'rear';
}

export interface MechanicalSystemConfig {
  /**
   * Simplified gameplay simulation pitch module (px per tooth).
   * Pitch radius = (teeth * pitchModulePx) / 2.
   */
  readonly pitchModulePx: number;
  readonly meshingTolerancePx: number;
  readonly inputRpm: number;
  readonly inputDirection: Exclude<RotationDirection, 'none'>;
  /**
   * Simplified simulated torque units (NOT real-world N·m).
   */
  readonly inputTorqueUnits: number;
  /**
   * Mechanical efficiency per external gear mesh (0.90 = 90%).
   */
  readonly meshEfficiency: number;
  readonly requiredOutputDirection: Exclude<RotationDirection, 'none'>;
  readonly targetOutputRpmMin: number;
  readonly targetOutputRpmMax: number;
  readonly excessiveOutputRpm: number;
  readonly minRequiredTorqueUnits: number;
  readonly maxSafeTorqueUnits: number;
  readonly puzzleHoldDurationSeconds: number;
  readonly automatedAirflowHoldSeconds: number;
  readonly automatedEquilibriumHoldSeconds: number;
  /**
   * Bellows crank cadence calibration:
   * strokes per output shaft revolution and speed-to-airflow curve baseline.
   */
  readonly strokesPerOutputRevolution: number;
  readonly baseAutomatedAirflowPct: number;
  readonly airflowPerOutputRpmPct: number;
}

export const PITCH_MODULE_PX = 2.5;

export const GEAR_SPECS: Record<GearType, GearSpec> = {
  small: {
    type: 'small',
    name: 'Small Gear',
    shortLabel: '12T Small',
    teeth: 12,
    pitchRadiusPx: (12 * PITCH_MODULE_PX) / 2, // 15 px
    outerRadiusPx: (12 * PITCH_MODULE_PX) / 2 + 4,
    relativeInertia: 0.4,
    recommendedRole: 'High-speed driver / pinion',
    description: 'Compact 12-tooth bronze pinion suited for high rotational speed.',
    rimColor: '#D48349',
    spokeColor: '#8C6239',
  },
  medium: {
    type: 'medium',
    name: 'Medium Gear',
    shortLabel: '24T Medium',
    teeth: 24,
    pitchRadiusPx: (24 * PITCH_MODULE_PX) / 2, // 30 px
    outerRadiusPx: (24 * PITCH_MODULE_PX) / 2 + 4.5,
    relativeInertia: 1.0,
    recommendedRole: 'Balanced intermediate idler',
    description: 'Balanced 24-tooth brass wheel ideal for intermediate transmission.',
    rimColor: '#C89B54',
    spokeColor: '#7E5D32',
  },
  large: {
    type: 'large',
    name: 'Large Gear',
    shortLabel: '36T Large',
    teeth: 36,
    pitchRadiusPx: (36 * PITCH_MODULE_PX) / 2, // 45 px
    outerRadiusPx: (36 * PITCH_MODULE_PX) / 2 + 5,
    relativeInertia: 1.8,
    recommendedRole: 'Torque-multiplying driven wheel',
    description: '36-tooth copper-bronze wheel that increases output torque while reducing speed.',
    rimColor: '#B86B35',
    spokeColor: '#6F4427',
  },
  heavy: {
    type: 'heavy',
    name: 'Heavy Gear',
    shortLabel: '48T Heavy',
    teeth: 48,
    pitchRadiusPx: (48 * PITCH_MODULE_PX) / 2, // 60 px
    outerRadiusPx: (48 * PITCH_MODULE_PX) / 2 + 5.5,
    relativeInertia: 2.8,
    recommendedRole: 'High-torque reduction wheel',
    description: 'Massive 48-tooth cast-iron & brass wheel for heavy torque multiplication.',
    rimColor: '#9C8D7E',
    spokeColor: '#574E46',
  },
};

export const DEFAULT_MECHANICAL_CONFIG: MechanicalSystemConfig = {
  pitchModulePx: PITCH_MODULE_PX,
  meshingTolerancePx: 4,
  inputRpm: 60,
  inputDirection: 'cw',
  inputTorqueUnits: 12,
  meshEfficiency: 0.9,
  requiredOutputDirection: 'cw',
  targetOutputRpmMin: 15,
  targetOutputRpmMax: 30,
  excessiveOutputRpm: 45,
  minRequiredTorqueUnits: 20,
  maxSafeTorqueUnits: 55,
  puzzleHoldDurationSeconds: 10,
  automatedAirflowHoldSeconds: 15,
  automatedEquilibriumHoldSeconds: 20,
  strokesPerOutputRevolution: 1,
  baseAutomatedAirflowPct: 64,
  airflowPerOutputRpmPct: 0.65,
};

/**
 * Foothill Forge Puzzle 1: "The Broken Transmission"
 *
 * Geometry uses a (45, 75, 90) shaft spacing triangle:
 * - input-shaft:  (90, 155)
 * - mid-primary:  (115, 117.583) -> distance to input = 45.00 px, distance to output = 75.00 px
 * - mid-compound: (115, 117.583) -> coaxial rigid partner on same intermediate shaft
 * - output-shaft: (180, 155)     -> distance to input = 90.00 px
 *
 * Verified primary solution (Idler reduction train):
 *   Input: Small (12T, r=15) -> Intermediate: Medium (24T, r=30) -> Output: Large (36T, r=45)
 *   - Distances: 15+30 = 45 px, 30+45 = 75 px (no direct 12T-36T interference across 90 px)
 *   - Output Speed: +20.0 RPM (CW) within 15-30 RPM
 *   - Gear Ratio: 3.00:1
 *   - Efficiency (2 meshes): 0.90 * 0.90 = 81%
 *   - Output Torque: 12 * 3.00 * 0.81 = 29.16 simulated torque units (>= 20)
 */
export const BROKEN_TRANSMISSION_SLOTS: readonly GearSlotConfig[] = [
  {
    id: 'input-shaft',
    label: 'Input Drive Shaft',
    shortLabel: 'Input',
    role: 'input',
    shaftId: 'shaft-input',
    x: 90,
    y: 155,
    isFixedShaft: true,
    plane: 'front',
  },
  {
    id: 'mid-primary',
    label: 'Intermediate Shaft (Front)',
    shortLabel: 'Mid Front',
    role: 'intermediate',
    shaftId: 'shaft-intermediate',
    x: 115,
    y: 117.583,
    isFixedShaft: false,
    coaxialPartnerSlotId: 'mid-compound',
    plane: 'front',
  },
  {
    id: 'mid-compound',
    label: 'Intermediate Shaft (Compound Rear)',
    shortLabel: 'Mid Rear',
    role: 'intermediate',
    shaftId: 'shaft-intermediate',
    x: 115,
    y: 117.583,
    isFixedShaft: false,
    coaxialPartnerSlotId: 'mid-primary',
    plane: 'rear',
  },
  {
    id: 'output-shaft',
    label: 'Output Bellows Shaft',
    shortLabel: 'Output',
    role: 'output',
    shaftId: 'shaft-output',
    x: 180,
    y: 155,
    isFixedShaft: true,
    plane: 'front',
  },
];

export interface InitialInventoryGearDef {
  readonly id: string;
  readonly type: GearType;
  readonly initialSlotId: string | null;
}

export const INITIAL_PUZZLE_GEARS: readonly InitialInventoryGearDef[] = [
  { id: 'gear-small-1', type: 'small', initialSlotId: 'input-shaft' },
  { id: 'gear-small-2', type: 'small', initialSlotId: null },
  { id: 'gear-medium-1', type: 'medium', initialSlotId: null },
  { id: 'gear-medium-2', type: 'medium', initialSlotId: null },
  { id: 'gear-large-1', type: 'large', initialSlotId: 'output-shaft' },
  { id: 'gear-heavy-1', type: 'heavy', initialSlotId: null },
];

export const BROKEN_TRANSMISSION_HINTS: readonly string[] = [
  'The Input Shaft (90 px from Output) cannot mesh directly with the current gears. Bridge the gap through the Intermediate Shaft.',
  'Pitch radii add together to match shaft spacing: Input-to-Mid is 45 px (12T + 24T = 15 + 30 px) and Mid-to-Output is 75 px (24T + 36T = 30 + 45 px).',
  'Two external gear meshes preserve Clockwise (CW) output rotation while multiplying torque (12 × 3.00 × 81% = 29.16 units) at 20 RPM.',
  'Solution: Keep Small (12T) on Input, place Medium (24T) on Intermediate Front, leave Intermediate Rear empty, and keep Large (36T) on Output — then Start Drive and Engage Transmission.',
];
