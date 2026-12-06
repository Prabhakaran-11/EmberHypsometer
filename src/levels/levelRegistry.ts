import foothillPreview from '../assets/images/level_foothill_forge_1796570051224.jpg';
import highRidgePreview from '../assets/images/level_high_ridge_hearth_1796570052238.jpg';
import { LevelConfig } from './levelTypes';

export const FORGE_PREVIEW_CONFIG: LevelConfig = {
  id: 'forge-preview',
  order: 0,
  name: 'Blacksmith Forge — Preview',
  shortTitle: 'Forge Preview',
  difficulty: 'Standard',
  elevationMeters: 420,
  ambientBoilingPointC: 98.6,
  hearthBaseIntensity: 0.85,
  introTagline: 'A sheltered stone workshop housing the cinder-hearth and brass instrumentation.',
  description: 'Initial forge bay housing the cinder-hearth, workbench, and uncoupled mechanical fixtures.',
  stations: [
    {
      id: 'furnace-hearth',
      label: 'Cinder Hearth Furnace',
      x: 118,
      y: 230,
      width: 280,
      height: 365,
    },
    {
      id: 'bellows-rig',
      label: 'Overhead Draft Bellows',
      x: 170,
      y: 92,
      width: 190,
      height: 120,
    },
    {
      id: 'pipe-assembly',
      label: 'Barometric Conduit Rig',
      x: 455,
      y: 165,
      width: 310,
      height: 240,
    },
    {
      id: 'workbench',
      label: 'Artificer Workbench',
      x: 520,
      y: 430,
      width: 410,
      height: 170,
    },
    {
      id: 'gear-mount',
      label: 'Uncoupled Bronze Gear Train',
      x: 960,
      y: 280,
      width: 195,
      height: 285,
    },
  ],
};

// Two playable levels (metadata and preview frames ready; puzzle mechanics implemented in later phases)
export const PLAYABLE_LEVELS: readonly LevelConfig[] = [
  {
    id: 'level-01-foothill-forge',
    order: 1,
    name: 'Level 1: Foothill Forge',
    shortTitle: 'Foothill Forge',
    difficulty: 'Standard',
    elevationMeters: 650,
    ambientBoilingPointC: 97.8,
    hearthBaseIntensity: 0.82,
    introTagline: 'Stoke the valley hearth and steady the primary boiling column.',
    description:
      'Calibrate charcoal draft flow and stabilize the primary boiling barometric tube inside the lower valley smithy.',
    previewImageUrl: foothillPreview,
    stations: FORGE_PREVIEW_CONFIG.stations,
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
    description:
      'Balance reduced atmospheric pressure with coupled bronze gear ratios and disciplined charcoal rationing on the summit ridge.',
    previewImageUrl: highRidgePreview,
    stations: FORGE_PREVIEW_CONFIG.stations,
  },
];

export const VALID_PLAYABLE_LEVEL_IDS: readonly string[] = PLAYABLE_LEVELS.map((lvl) => lvl.id);

export function getLevelById(levelId: string): LevelConfig {
  return PLAYABLE_LEVELS.find((lvl) => lvl.id === levelId) ?? PLAYABLE_LEVELS[0];
}
