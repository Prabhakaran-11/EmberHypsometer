import { AchievementDefinition, AchievementId } from './LevelResult';

export const ACHIEVEMENT_REGISTRY: readonly AchievementDefinition[] = [
  {
    id: 'first-flame',
    title: 'First Flame',
    description: 'Ignite the Cinder Hearth furnace and bring the forge embers to life.',
    badgeSymbol: 'FLM',
  },
  {
    id: 'mechanical-mind',
    title: 'Mechanical Mind',
    description: 'Repair and solve the Coupled Gear Mechanism for automated bellows drive.',
    badgeSymbol: 'GER',
  },
  {
    id: 'steam-scholar',
    title: 'Steam Scholar',
    description: 'Complete the three-column barometric tube boiling experiment.',
    badgeSymbol: 'STM',
  },
  {
    id: 'precision-scientist',
    title: 'Precision Scientist',
    description: 'Complete two-point reference calibration on the Hypsometer Instrument.',
    badgeSymbol: 'CAL',
  },
  {
    id: 'height-seeker',
    title: 'Height Seeker',
    description: 'Complete all six elevation calculation stages and submit your survey.',
    badgeSymbol: 'ELV',
  },
  {
    id: 'forge-master',
    title: 'Forge Master',
    description: 'Complete The Forge Master’s Trial and conquer Level 1: Foothill Forge.',
    badgeSymbol: 'FRG',
  },
  {
    id: 'scientific-excellence',
    title: 'Scientific Excellence',
    description: 'Submit an elevation survey rated Excellent (error within 100 m).',
    badgeSymbol: 'EXC',
  },
  {
    id: 'master-artificer',
    title: 'Master Artificer',
    description: 'Earn a three-star rating (90+ points) in Level 1: Foothill Forge.',
    badgeSymbol: 'III',
  },
  {
    id: 'mountain-explorer',
    title: 'Mountain Explorer',
    description: 'Enter High Ridge Hearth and begin alpine operations.',
    badgeSymbol: 'MNT',
  },
  {
    id: 'winter-flame',
    title: 'Winter Flame',
    description: 'Complete The Frozen Hearth and stabilize the alpine furnace.',
    badgeSymbol: 'WNT',
  },
  {
    id: 'gear-architect',
    title: 'Gear Architect',
    description: 'Complete The Frozen Transmission compound gear puzzle.',
    badgeSymbol: 'ARC',
  },
  {
    id: 'wind-conqueror',
    title: 'Wind Conqueror',
    description: 'Complete Against the Mountain Wind under sustained alpine gusts.',
    badgeSymbol: 'WND',
  },
  {
    id: 'steam-pioneer',
    title: 'Steam Pioneer',
    description: 'Complete The Mountain Boiling Experiment across all three columns.',
    badgeSymbol: 'PNE',
  },
  {
    id: 'cold-precision',
    title: 'Cold Precision',
    description: 'Complete Precision in the Cold after thermally stabilizing and calibrating the hypsometer.',
    badgeSymbol: 'CLD',
  },
  {
    id: 'summit-scientist',
    title: 'Summit Scientist',
    description: 'Complete The Height of the Mountain high-altitude elevation survey.',
    badgeSymbol: 'SMT',
  },
  {
    id: 'summit-master',
    title: 'Summit Master',
    description: 'Complete The Summit Master’s Trial and conquer Level 2: High Ridge Hearth.',
    badgeSymbol: 'MTR',
  },
  {
    id: 'mountain-excellence',
    title: 'Mountain Excellence',
    description: 'Achieve Excellent scientific accuracy (within 75 m) in Level 2.',
    badgeSymbol: 'MEX',
  },
  {
    id: 'alpine-artificer',
    title: 'Alpine Artificer',
    description: 'Earn a three-star rating (90+ points) in Level 2: High Ridge Hearth.',
    badgeSymbol: 'ALP',
  },
  {
    id: 'journey-complete',
    title: 'Journey Complete',
    description: 'Successfully complete both Foothill Forge and High Ridge Hearth.',
    badgeSymbol: 'JRN',
  },
  {
    id: 'grand-master-of-ember',
    title: 'Grand Master of Ember',
    description: 'Earn all six stars across both Foothill Forge and High Ridge Hearth.',
    badgeSymbol: 'GME',
  },
] as const;

export const VALID_ACHIEVEMENT_IDS: ReadonlySet<AchievementId> = new Set(
  ACHIEVEMENT_REGISTRY.map((a) => a.id),
);

export function isValidAchievementId(value: unknown): value is AchievementId {
  return typeof value === 'string' && VALID_ACHIEVEMENT_IDS.has(value as AchievementId);
}

export function getAchievementDefinition(id: AchievementId): AchievementDefinition {
  const found = ACHIEVEMENT_REGISTRY.find((item) => item.id === id);
  if (!found) {
    throw new Error(`Unknown achievement ID: ${String(id)}`);
  }
  return found;
}
