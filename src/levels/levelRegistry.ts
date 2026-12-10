import foothillPreview from '../assets/images/level_foothill_forge_1796570051224.jpg';
import highRidgePreview from '../assets/images/level_high_ridge_hearth_1796570052238.jpg';
import { DEFAULT_BAROMETRIC_CONFIG } from '../barometric/BarometricConfiguration';
import { BoilingPointModel } from '../barometric/BoilingPointModel';
import { HIGH_RIDGE_ENVIRONMENT_PROFILE } from '../environment/EnvironmentConfiguration';
import { calculateReferenceElevationFromPressure } from '../elevation/ElevationCalculator';
import { LevelConfig, StationPlacement } from './levelTypes';

const boilingModel = new BoilingPointModel();

const FOOTHILL_REFERENCE_ELEVATION_M = Math.round(
  calculateReferenceElevationFromPressure(DEFAULT_BAROMETRIC_CONFIG.atmosphericPressureKpa),
);

const HIGH_RIDGE_REFERENCE_ELEVATION_M = Math.round(
  calculateReferenceElevationFromPressure(HIGH_RIDGE_ENVIRONMENT_PROFILE.atmosphericPressureKpa),
);

const HIGH_RIDGE_BOILING_POINT_C =
  Math.round(
    boilingModel.calculateBoilingPointC(HIGH_RIDGE_ENVIRONMENT_PROFILE.atmosphericPressureKpa) *
      10,
  ) / 10;

export const FORGE_WORKSTATIONS: readonly StationPlacement[] = [
  {
    id: 'cinder-hearth',
    label: 'Cinder Hearth',
    shortRole: 'Primary Combustion Chamber',
    description:
      'Stone-vaulted blacksmith furnace housing glowing ember coals beneath a riveted wrought-iron flue hood.',
    plannedMechanicsNote: 'Active mechanics (combustion & heat output) calibrated.',
    priority: 1,
    x: 92,
    y: 222,
    width: 266,
    height: 374,
  },
  {
    id: 'bellows-assembly',
    label: 'Bellows Assembly',
    shortRole: 'Airflow & Draft Intake',
    description:
      'Timber-framed pleated leather bellows feeding pressurized oxygen through an iron tuyere into the furnace hearth.',
    plannedMechanicsNote: 'Active mechanics (manual airflow pumping & draft control) calibrated.',
    priority: 1,
    x: 368,
    y: 162,
    width: 174,
    height: 146,
  },
  {
    id: 'charcoal-storage',
    label: 'Charcoal Storage',
    shortRole: 'Fuel Reserve Bin',
    description:
      'Iron-strapped oak coal bunker holding crushed forge charcoal and a wrought-iron stoking shovel.',
    plannedMechanicsNote: 'Active mechanics (charcoal rationing & hearth refueling) calibrated.',
    priority: 1,
    x: 372,
    y: 472,
    width: 138,
    height: 124,
  },
  {
    id: 'barometric-tubes',
    label: 'Barometric Tubes',
    shortRole: 'Three-Tube Boiling Columns',
    description:
      'Three independent vertical glass water tubes braced by copper manifold collars, brass heat valves, and atmospheric steam vents.',
    plannedMechanicsNote: 'Active mechanics (heat transfer, boiling equilibrium & water management) calibrated.',
    priority: 1,
    x: 552,
    y: 168,
    width: 158,
    height: 220,
  },
  {
    id: 'pressure-gauge',
    label: 'Pressure Gauge',
    shortRole: 'Manifold Dial Indicator',
    description:
      'Antique bronze bourdon pressure dial linked directly to the overhead copper steam conduit.',
    plannedMechanicsNote: 'Active manifold inspection dial.',
    priority: 2,
    x: 728,
    y: 198,
    width: 112,
    height: 122,
  },
  {
    id: 'hypsometer-instrument',
    label: 'Hypsometer Instrument',
    shortRole: 'Precision Hypsometer Calibration Rig',
    description:
      'Precision brass tripod boiler and graduated thermometer column seated atop the workbench copper plate.',
    plannedMechanicsNote:
      'Active mechanics (two-point calibration, noise/lag simulation & scientific measurement analysis) calibrated.',
    priority: 3,
    x: 668,
    y: 288,
    width: 126,
    height: 152,
  },
  {
    id: 'blacksmith-workbench',
    label: 'Blacksmith Workbench',
    shortRole: 'Scientific Calculation Station',
    description:
      'Thick oiled oak workbench fitted with an iron bench anvil, smithing hammer, brass dividers, and an engraved parchment elevation calculation ledger.',
    plannedMechanicsNote:
      'Active mechanics (6-stage Antoine & ISA elevation calculation, uncertainty analysis & scientific journal) calibrated.',
    priority: 1,
    x: 535,
    y: 432,
    width: 395,
    height: 164,
  },
  {
    id: 'coupled-gear-mechanism',
    label: 'Coupled Gear Mechanism',
    shortRole: 'Mechanical Drive Train',
    description:
      'Cast-iron wall frame supporting meshing bronze and copper gear wheels coupled to a vertical drive shaft.',
    plannedMechanicsNote: 'Active mechanics (gear ratio coupling & torque transfer) calibrated.',
    priority: 1,
    x: 955,
    y: 252,
    width: 235,
    height: 326,
  },
];

export const HIGH_RIDGE_WORKSTATIONS: readonly StationPlacement[] = [
  {
    id: 'charcoal-storage',
    label: 'Charcoal Storage',
    shortRole: 'Frost-Braced Fuel Bunker',
    description:
      'Snow-dusted iron-strapped coal bunker holding 80 rationed mountain charcoal units beneath frost-rimed timber eaves.',
    plannedMechanicsNote: 'Operational — rations 80 mountain charcoal units (20 carry cap).',
    priority: 1,
    x: 84,
    y: 472,
    width: 136,
    height: 124,
  },
  {
    id: 'cinder-hearth',
    label: 'Cinder Hearth',
    shortRole: 'Heavy Iron Mountain Furnace',
    description:
      'Thick-walled riveted iron mountain furnace fighting −10°C alpine air with glowing embers and a towering stone chimney hood.',
    plannedMechanicsNote: 'Operational — maintain 850°C–950°C against alpine heat loss.',
    priority: 1,
    x: 236,
    y: 214,
    width: 246,
    height: 382,
  },
  {
    id: 'wind-shield-control',
    label: 'Furnace Wind Shield',
    shortRole: 'Protective Flue Shutter',
    description:
      'Counterweighted iron storm shutter mounted along the hearth intake flank to deflect freezing ridge gusts while preserving draft ventilation.',
    plannedMechanicsNote: 'Operational — adjustable 0%–100% wind shutter reducing crosswind heat loss.',
    priority: 3,
    x: 424,
    y: 278,
    width: 90,
    height: 166,
  },
  {
    id: 'bellows-assembly',
    label: 'Bellows Assembly',
    shortRole: 'Ridge-Deck Draft Intake',
    description:
      'Elevated oak-and-leather bellows mounted above the stone bench deck, driving alpine oxygen down copper pipes into the heavy iron firebox.',
    plannedMechanicsNote: 'Operational — pump airflow to hold 60%–80% Optimal combustion.',
    priority: 1,
    x: 536,
    y: 230,
    width: 156,
    height: 144,
  },
  {
    id: 'barometric-tubes',
    label: 'Barometric Tubes',
    shortRole: 'Insulated Boiling Columns',
    description:
      'Three frost-shielded vertical glass columns fed by a 2400 mL frozen water reservoir and overhead copper heat conduits.',
    plannedMechanicsNote: 'Operational — balanced water conservation across 2400 mL reservoir + 3×250 mL columns.',
    priority: 1,
    x: 696,
    y: 174,
    width: 144,
    height: 202,
  },
  {
    id: 'pressure-gauge',
    label: 'Atmospheric Pressure Gauge',
    shortRole: 'Copper Manifold Dial',
    description:
      'Brass aneroid-and-manifold gauge mounted beside the upper steam conduit; full atmospheric survey calibration unlocks in later ridge expeditions.',
    plannedMechanicsNote: 'Inspectable manifold gauge — summit barometric survey proceeds in later phases.',
    priority: 2,
    x: 844,
    y: 196,
    width: 98,
    height: 116,
  },
  {
    id: 'hypsometer-instrument',
    label: 'Hypsometer Instrument',
    shortRole: 'Brass Hypsometer Rig',
    description:
      'Precision brass hypsometer tripod mounted atop the frost-carved oak workbench plate.',
    plannedMechanicsNote: 'Operational — calibrated thermal probe rig ready for expedition assays.',
    priority: 3,
    x: 786,
    y: 312,
    width: 110,
    height: 136,
  },
  {
    id: 'blacksmith-workbench',
    label: 'Scientific Workbench',
    shortRole: 'Ridge Assay & Survey Table',
    description:
      'Reinforced stone-and-oak ridge workbench bearing a frosted ledger, iron anvil block, and brass dividers.',
    plannedMechanicsNote: 'Operational — scientific calculation bench for alpine assays.',
    priority: 1,
    x: 536,
    y: 448,
    width: 360,
    height: 148,
  },
  {
    id: 'coupled-gear-mechanism',
    label: 'Coupled Gear Mechanism',
    shortRole: 'Cold-Iron Drive Frame',
    description:
      'Heavy iron wall frame housing bronze and copper transmission gears aligned toward the upper bellows shaft.',
    plannedMechanicsNote: 'Operational — mechanical drive assembly ready for coupling.',
    priority: 1,
    x: 912,
    y: 266,
    width: 156,
    height: 326,
  },
  {
    id: 'mountain-weather-station',
    label: 'Mountain Weather Station',
    shortRole: 'Alpine Wind & Frost Monitor',
    description:
      'Exposed timber-and-brass anemometer vane, frost thermometer, and gust barometer set beside the frozen ridge casement.',
    plannedMechanicsNote: 'Operational — live alpine wind, ambient temperature, gust warning, and heat-loss diagnostics.',
    priority: 2,
    x: 1076,
    y: 318,
    width: 126,
    height: 178,
  },
];

export const FORGE_PREVIEW_CONFIG: LevelConfig = {
  id: 'forge-preview',
  order: 0,
  name: 'Foothill Forge',
  shortTitle: 'Foothill Forge',
  difficulty: 'Standard',
  elevationMeters: FOOTHILL_REFERENCE_ELEVATION_M,
  ambientBoilingPointC: 97.8,
  ambientTemperatureC: 25,
  hearthBaseIntensity: 0.85,
  introTagline: 'A sheltered stone workshop housing the cinder-hearth and brass instrumentation.',
  objectiveLabel: 'Inspect the forge equipment',
  description: 'Initial forge bay housing the cinder-hearth, workbench, and mechanical equipment.',
  stations: [...FORGE_WORKSTATIONS],
};

export const PLAYABLE_LEVELS: readonly LevelConfig[] = [
  {
    id: 'level-01-foothill-forge',
    order: 1,
    name: 'Level 1: Foothill Forge',
    shortTitle: 'Foothill Forge',
    difficulty: 'Standard',
    elevationMeters: FOOTHILL_REFERENCE_ELEVATION_M,
    ambientBoilingPointC: 97.8,
    ambientTemperatureC: 25,
    hearthBaseIntensity: 0.84,
    introTagline: 'Stoke the valley hearth and inspect the barometric instrumentation.',
    objectiveLabel: 'Inspect the forge equipment',
    description:
      'Calibrate charcoal draft flow and stabilize the primary boiling barometric tube inside the lower valley smithy.',
    previewImageUrl: foothillPreview,
    spawn: { x: 522, y: 595, facing: 'right' },
    stations: [...FORGE_WORKSTATIONS],
  },
  {
    id: 'level-02-high-ridge-hearth',
    order: 2,
    name: 'Level 2: High Ridge Hearth',
    shortTitle: 'High Ridge Hearth',
    difficulty: 'Challenging',
    elevationMeters: HIGH_RIDGE_REFERENCE_ELEVATION_M,
    ambientBoilingPointC: HIGH_RIDGE_BOILING_POINT_C,
    ambientTemperatureC: HIGH_RIDGE_ENVIRONMENT_PROFILE.ambientTemperatureC,
    hearthBaseIntensity: 0.92,
    introTagline: 'Sub-zero mountain winds test hearth heat retention and wind-shield discipline.',
    objectiveLabel: 'The Frozen Hearth',
    description:
      'Brave −10°C alpine winds at the high-altitude stone forge: monitor the Mountain Weather Station, shield the hearth from gusts, and ration 80 charcoal units.',
    previewImageUrl: highRidgePreview,
    spawn: { x: 492, y: 595, facing: 'left' },
    stations: [...HIGH_RIDGE_WORKSTATIONS],
  },
];

export const VALID_PLAYABLE_LEVEL_IDS: readonly string[] = PLAYABLE_LEVELS.map((lvl) => lvl.id);

export function getLevelById(levelId: string): LevelConfig {
  return PLAYABLE_LEVELS.find((lvl) => lvl.id === levelId) ?? PLAYABLE_LEVELS[0];
}

export function getWorkstationsForLevel(levelId?: string): readonly StationPlacement[] {
  if (levelId === 'level-02-high-ridge-hearth') {
    return HIGH_RIDGE_WORKSTATIONS;
  }
  return FORGE_WORKSTATIONS;
}

export function getStationById(
  stationId: string | null,
  levelId?: string,
): StationPlacement | null {
  if (!stationId) return null;
  const list = getWorkstationsForLevel(levelId);
  return list.find((s) => s.id === stationId) ?? null;
}

export function findStationAtPoint(
  x: number,
  y: number,
  levelId?: string,
): StationPlacement | null {
  const list = getWorkstationsForLevel(levelId);
  let matched: StationPlacement | null = null;
  for (const station of list) {
    if (
      x >= station.x &&
      x <= station.x + station.width &&
      y >= station.y &&
      y <= station.y + station.height
    ) {
      if (!matched || station.priority > matched.priority) {
        matched = station;
      }
    }
  }
  return matched;
}
