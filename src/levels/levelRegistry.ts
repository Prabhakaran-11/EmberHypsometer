import foothillPreview from '../assets/images/level_foothill_forge_1796570051224.jpg';
import highRidgePreview from '../assets/images/level_high_ridge_hearth_1796570052238.jpg';
import { DEFAULT_BAROMETRIC_CONFIG } from '../barometric/BarometricConfiguration';
import { calculateReferenceElevationFromPressure } from '../elevation/ElevationCalculator';
import { LevelConfig, StationPlacement } from './levelTypes';

const FOOTHILL_REFERENCE_ELEVATION_M = Math.round(
  calculateReferenceElevationFromPressure(DEFAULT_BAROMETRIC_CONFIG.atmosphericPressureKpa),
);

export const FORGE_WORKSTATIONS: readonly StationPlacement[] = [
  {
    id: 'cinder-hearth',
    label: 'Cinder Hearth',
    shortRole: 'Primary Combustion Chamber',
    description:
      'Stone-vaulted blacksmith furnace housing glowing ember coals beneath a riveted wrought-iron flue hood.',
    plannedMechanicsNote: 'Active mechanics (combustion & heat output) arrive in later phases.',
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
    plannedMechanicsNote: 'Active mechanics (manual airflow pumping & draft control) arrive in later phases.',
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
    plannedMechanicsNote: 'Active mechanics (charcoal rationing & hearth refueling) arrive in later phases.',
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
    plannedMechanicsNote: 'Active mechanics (live pressure telemetry & thresholds) arrive in later phases.',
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
    plannedMechanicsNote: 'Active mechanics (gear ratio coupling & torque transfer) arrive in later phases.',
    priority: 1,
    x: 955,
    y: 252,
    width: 235,
    height: 326,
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
  hearthBaseIntensity: 0.85,
  introTagline: 'A sheltered stone workshop housing the cinder-hearth and brass instrumentation.',
  objectiveLabel: 'Inspect the forge equipment',
  description: 'Initial forge bay housing the cinder-hearth, workbench, and mechanical equipment.',
  stations: [...FORGE_WORKSTATIONS],
};

// Two playable levels (metadata and preview frames ready; puzzle mechanics implemented in later phases)
export const PLAYABLE_LEVELS: readonly LevelConfig[] = [
  {
    id: 'level-01-foothill-forge',
    order: 1,
    name: 'Level 1: Foothill Forge',
    shortTitle: 'Foothill Forge',
    difficulty: 'Standard',
    elevationMeters: FOOTHILL_REFERENCE_ELEVATION_M,
    ambientBoilingPointC: 97.8,
    hearthBaseIntensity: 0.84,
    introTagline: 'Stoke the valley hearth and inspect the barometric instrumentation.',
    objectiveLabel: 'Inspect the forge equipment',
    description:
      'Calibrate charcoal draft flow and stabilize the primary boiling barometric tube inside the lower valley smithy.',
    previewImageUrl: foothillPreview,
    stations: [...FORGE_WORKSTATIONS],
  },
  {
    id: 'level-02-high-ridge-hearth',
    order: 2,
    name: 'Level 2: High Ridge Hearth',
    shortTitle: 'High Ridge Hearth',
    difficulty: 'Challenging',
    elevationMeters: 2150,
    ambientBoilingPointC: 92.9,
    hearthBaseIntensity: 0.92,
    introTagline: 'Thin mountain air demands precise gear coupling and draft timing.',
    objectiveLabel: 'Inspect the forge equipment',
    description:
      'Balance reduced atmospheric pressure with coupled bronze gear ratios and disciplined charcoal rationing on the summit ridge.',
    previewImageUrl: highRidgePreview,
    stations: [...FORGE_WORKSTATIONS],
  },
];

export const VALID_PLAYABLE_LEVEL_IDS: readonly string[] = PLAYABLE_LEVELS.map((lvl) => lvl.id);

export function getLevelById(levelId: string): LevelConfig {
  return PLAYABLE_LEVELS.find((lvl) => lvl.id === levelId) ?? PLAYABLE_LEVELS[0];
}

export function getStationById(stationId: string | null): StationPlacement | null {
  if (!stationId) return null;
  return FORGE_WORKSTATIONS.find((s) => s.id === stationId) ?? null;
}

export function findStationAtPoint(x: number, y: number): StationPlacement | null {
  let matched: StationPlacement | null = null;
  for (const station of FORGE_WORKSTATIONS) {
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
