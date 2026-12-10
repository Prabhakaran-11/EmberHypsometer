export type GearType = 'small' | 'tooth18' | 'medium' | 'large' | 'heavy' | 'giant';

export type RotationDirection = 'cw' | 'ccw' | 'none';

export type MechanicalPuzzleMode = 'broken-transmission' | 'frozen-transmission';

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
  readonly mode: MechanicalPuzzleMode;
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
  readonly requireCompoundShaft: boolean;
  readonly minRequiredMeshes: number;
  readonly ambientTemperatureC: number;
  readonly coldStartStressPenalty: number;
  /**
   * Bellows crank cadence calibration:
   * strokes per output shaft revolution and speed-to-airflow curve baseline.
   */
  readonly strokesPerOutputRevolution: number;
  readonly baseAutomatedAirflowPct: number;
  readonly airflowPerOutputRpmPct: number;
}

export const PITCH_MODULE_PX = 2.5;
export const INITIAL_LUBRICANT_CHARGES = 5;

export const GEAR_SPECS: Record<GearType, GearSpec> = {
  small: {
    type: 'small',
    name: '12T Pinion',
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
  tooth18: {
    type: 'tooth18',
    name: '18T Coupler',
    shortLabel: '18T Brass',
    teeth: 18,
    pitchRadiusPx: (18 * PITCH_MODULE_PX) / 2, // 22.5 px
    outerRadiusPx: (18 * PITCH_MODULE_PX) / 2 + 4.2,
    relativeInertia: 0.7,
    recommendedRole: 'Fine-ratio stage pinion',
    description: 'Precision 18-tooth brass gear for half-step reduction stages and idlers.',
    rimColor: '#DF9B4F',
    spokeColor: '#865B30',
  },
  medium: {
    type: 'medium',
    name: '24T Wheel',
    shortLabel: '24T Medium',
    teeth: 24,
    pitchRadiusPx: (24 * PITCH_MODULE_PX) / 2, // 30 px
    outerRadiusPx: (24 * PITCH_MODULE_PX) / 2 + 4.5,
    relativeInertia: 1.0,
    recommendedRole: 'Balanced compound / idler',
    description: 'Balanced 24-tooth brass wheel ideal for intermediate or compound stages.',
    rimColor: '#C89B54',
    spokeColor: '#7E5D32',
  },
  large: {
    type: 'large',
    name: '36T Wheel',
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
    name: '48T Heavy',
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
  giant: {
    type: 'giant',
    name: '60T Crown',
    shortLabel: '60T Giant',
    teeth: 60,
    pitchRadiusPx: (60 * PITCH_MODULE_PX) / 2, // 75 px
    outerRadiusPx: (60 * PITCH_MODULE_PX) / 2 + 6,
    relativeInertia: 4.0,
    recommendedRole: 'Final high-torque bull gear',
    description: 'Monumental 60-tooth forged crown wheel built for severe cold-hearth loads.',
    rimColor: '#A98A5C',
    spokeColor: '#5B4631',
  },
};

export const LEVEL_1_GEAR_CATALOG: readonly GearSpec[] = [
  GEAR_SPECS.small,
  GEAR_SPECS.medium,
  GEAR_SPECS.large,
  GEAR_SPECS.heavy,
];

export const LEVEL_2_GEAR_CATALOG: readonly GearSpec[] = [
  GEAR_SPECS.small,
  GEAR_SPECS.tooth18,
  GEAR_SPECS.medium,
  GEAR_SPECS.large,
  GEAR_SPECS.heavy,
  GEAR_SPECS.giant,
];

export const DEFAULT_MECHANICAL_CONFIG: MechanicalSystemConfig = {
  mode: 'broken-transmission',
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
  requireCompoundShaft: false,
  minRequiredMeshes: 2,
  ambientTemperatureC: 20,
  coldStartStressPenalty: 0,
  strokesPerOutputRevolution: 1,
  baseAutomatedAirflowPct: 64,
  airflowPerOutputRpmPct: 0.65,
};

export const FROZEN_TRANSMISSION_CONFIG: MechanicalSystemConfig = {
  mode: 'frozen-transmission',
  pitchModulePx: PITCH_MODULE_PX,
  meshingTolerancePx: 4,
  inputRpm: 60,
  inputDirection: 'cw',
  inputTorqueUnits: 12,
  meshEfficiency: 0.9,
  requiredOutputDirection: 'cw',
  targetOutputRpmMin: 15,
  targetOutputRpmMax: 25,
  excessiveOutputRpm: 40,
  minRequiredTorqueUnits: 25,
  maxSafeTorqueUnits: 60,
  puzzleHoldDurationSeconds: 15,
  automatedAirflowHoldSeconds: 15,
  automatedEquilibriumHoldSeconds: 30,
  requireCompoundShaft: true,
  minRequiredMeshes: 2,
  ambientTemperatureC: -10,
  coldStartStressPenalty: 22,
  strokesPerOutputRevolution: 1,
  baseAutomatedAirflowPct: 63,
  airflowPerOutputRpmPct: 0.7,
};

/**
 * Foothill Forge Puzzle 1: "The Broken Transmission"
 * Preserved untouched for Level 1 regression parity.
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

/**
 * High Ridge Hearth Level 2: "The Frozen Transmission"
 *
 * Exact geometric layout (SVG board 360 x 290, module = 2.5 px/tooth):
 * - l2-input-shaft    (front, fixed):    (80, 166)
 * - l2-compound-front (front, compound): (140, 121) -> D(Input, Compound) = 75.0 px
 *     Matches: 24T(30) + 36T(45) = 75.0 px | 12T(15) + 48T(60) = 75.0 px
 * - l2-compound-rear  (rear, coaxial):   (140, 121) -> Locked same speed/direction as Compound Front
 * - l2-idler-front    (front, idler):    (140.47, 196) -> D(Input, Idler) = 67.5 px (18T+36T),
 *                                                           D(Idler, Compound) = 75.0 px
 * - l2-output-shaft   (rear, fixed):     (245, 121) -> D(Compound-Rear, Output) = 105.0 px
 *     Matches: 24T(30) + 60T(75) = 105.0 px | 36T(45) + 48T(60) = 105.0 px
 * - l2-aux-branch     (rear, fixed):     (245, 211) -> D(Output, Aux) = 90.0 px
 *     Matches: 12T(15) + 60T(75) = 90.0 px | 24T(30) + 48T(60) = 90.0 px | 36T(45) + 36T(45) = 90.0 px
 *
 * Verified compound solutions (Input 60 RPM CW, 12 torque, 90% per mesh):
 * - Solution A: Input 24T -> Compound Front 36T == Compound Rear 24T -> Output 60T
 *     Stage 1: -40.0 RPM CCW, 16.20 u (1.50:1)
 *     Coaxial: -40.0 RPM CCW, 16.20 u (1.00:1, 100% eff)
 *     Stage 2: +16.0 RPM CW,  36.45 u (2.50:1, total ratio 3.75:1, eff 81.0%)
 * - Solution B: Input 12T -> Compound Front 48T == Compound Rear 48T -> Output 36T
 *     Stage 1: -15.0 RPM CCW, 43.20 u (4.00:1)
 *     Coaxial: -15.0 RPM CCW, 43.20 u (1.00:1, 100% eff)
 *     Stage 2: +20.0 RPM CW,  29.16 u (0.75:1, total ratio 3.00:1, eff 81.0%)
 */
export const FROZEN_TRANSMISSION_SLOTS: readonly GearSlotConfig[] = [
  {
    id: 'l2-input-shaft',
    label: 'Input Crank Shaft (Front)',
    shortLabel: 'Input',
    role: 'input',
    shaftId: 'l2-shaft-input',
    x: 80,
    y: 166,
    isFixedShaft: true,
    plane: 'front',
  },
  {
    id: 'l2-compound-front',
    label: 'Compound Shaft (Front Stage)',
    shortLabel: 'Comp Front',
    role: 'intermediate',
    shaftId: 'l2-shaft-compound',
    x: 140,
    y: 121,
    isFixedShaft: false,
    coaxialPartnerSlotId: 'l2-compound-rear',
    plane: 'front',
  },
  {
    id: 'l2-compound-rear',
    label: 'Compound Shaft (Rear Stage)',
    shortLabel: 'Comp Rear',
    role: 'intermediate',
    shaftId: 'l2-shaft-compound',
    x: 140,
    y: 121,
    isFixedShaft: false,
    coaxialPartnerSlotId: 'l2-compound-front',
    plane: 'rear',
  },
  {
    id: 'l2-idler-front',
    label: 'Intermediate Idler Shaft (Front)',
    shortLabel: 'Idler',
    role: 'intermediate',
    shaftId: 'l2-shaft-idler',
    x: 140.47,
    y: 196,
    isFixedShaft: false,
    plane: 'front',
  },
  {
    id: 'l2-output-shaft',
    label: 'Output Bellows Shaft (Rear)',
    shortLabel: 'Output',
    role: 'output',
    shaftId: 'l2-shaft-output',
    x: 245,
    y: 121,
    isFixedShaft: true,
    plane: 'rear',
  },
  {
    id: 'l2-aux-branch',
    label: 'Auxiliary Load Shaft (Rear)',
    shortLabel: 'Aux Branch',
    role: 'intermediate',
    shaftId: 'l2-shaft-aux',
    x: 245,
    y: 211,
    isFixedShaft: true,
    plane: 'rear',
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

export const FROZEN_TRANSMISSION_GEARS: readonly InitialInventoryGearDef[] = [
  { id: 'l2-gear-12-1', type: 'small', initialSlotId: 'l2-input-shaft' },
  { id: 'l2-gear-12-2', type: 'small', initialSlotId: null },
  { id: 'l2-gear-18-1', type: 'tooth18', initialSlotId: null },
  { id: 'l2-gear-18-2', type: 'tooth18', initialSlotId: null },
  { id: 'l2-gear-24-1', type: 'medium', initialSlotId: null },
  { id: 'l2-gear-24-2', type: 'medium', initialSlotId: null },
  { id: 'l2-gear-36-1', type: 'large', initialSlotId: 'l2-output-shaft' },
  { id: 'l2-gear-36-2', type: 'large', initialSlotId: null },
  { id: 'l2-gear-48-1', type: 'heavy', initialSlotId: null },
  { id: 'l2-gear-48-2', type: 'heavy', initialSlotId: null },
  { id: 'l2-gear-60-1', type: 'giant', initialSlotId: null },
];

export const BROKEN_TRANSMISSION_HINTS: readonly string[] = [
  'The Input Shaft (90 px from Output) cannot mesh directly with the current gears. Bridge the gap through the Intermediate Shaft.',
  'Pitch radii add together to match shaft spacing: Input-to-Mid is 45 px (12T + 24T = 15 + 30 px) and Mid-to-Output is 75 px (24T + 36T = 30 + 45 px).',
  'Two external gear meshes preserve Clockwise (CW) output rotation while multiplying torque (12 × 3.00 × 81% = 29.16 units) at 20 RPM.',
  'Solution: Keep Small (12T) on Input, place Medium (24T) on Intermediate Front, leave Intermediate Rear empty, and keep Large (36T) on Output — then Start Drive and Engage Transmission.',
];

export const FROZEN_TRANSMISSION_HINTS: readonly string[] = [
  'Input sits on the Front plane and Output sits on the Rear plane. Power must transfer across the shared Compound Shaft (Comp Front + Comp Rear coaxial).',
  'Check shaft spacings: Input to Compound Front is 75.0 px (sum of pitch radii = 75 px) and Compound Rear to Output is 105.0 px (sum of pitch radii = 105 px).',
  'Two external meshes give Clockwise (CW) rotation, 81% efficiency, and require a total reduction between 2.4× and 4.0× to reach 15–25 RPM and at least 25 torque units. Keep Aux Branch empty so no torque is diverted.',
  'Complete Solution: Mount 24T on Input, 36T on Compound Front, 24T on Compound Rear, and 60T on Output (16.0 RPM CW, 36.45 u) — OR 12T on Input, 48T on Comp Front, 48T on Comp Rear, and 36T on Output (20.0 RPM CW, 29.16 u).',
];
