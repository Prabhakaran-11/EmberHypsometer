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
