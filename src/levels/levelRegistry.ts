import { LevelConfig } from './levelTypes';

export const FORGE_PREVIEW_CONFIG: LevelConfig = {
  id: 'forge-preview',
  order: 0,
  name: 'Blacksmith Forge — Preview',
  elevationMeters: 420,
  ambientBoilingPointC: 98.6,
  hearthBaseIntensity: 0.85,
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

// Planned playable levels (metadata stubs for Phase 1 architecture; gameplay implemented in later phases)
export const PLAYABLE_LEVELS: readonly LevelConfig[] = [
  {
    id: 'level-01-foothill-forge',
    order: 1,
    name: 'Level 1: Foothill Forge',
    elevationMeters: 650,
    ambientBoilingPointC: 97.8,
    hearthBaseIntensity: 0.8,
    description: 'Calibrate the cinder-hearth draft and stabilize the primary boiling barometric tube.',
    stations: FORGE_PREVIEW_CONFIG.stations,
  },
  {
    id: 'level-02-high-ridge-hearth',
    order: 2,
    name: 'Level 2: High Ridge Hearth',
    elevationMeters: 2150,
    ambientBoilingPointC: 92.9,
    hearthBaseIntensity: 0.92,
    description: 'Balance reduced atmospheric pressure with coupled bronze gear ratios and charcoal draft timing.',
    stations: FORGE_PREVIEW_CONFIG.stations,
  },
];
