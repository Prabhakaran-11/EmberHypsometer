import { clamp } from '../utils/math';
import { OverallMasteryTitle } from './LevelResult';

export interface MasteryTitleEvaluation {
  readonly title: OverallMasteryTitle;
  readonly minPercentage: number;
  readonly summary: string;
}

export const MASTERY_TITLE_TIERS: readonly MasteryTitleEvaluation[] = [
  {
    title: 'Grand Master of Ember',
    minPercentage: 90,
    summary:
      'Supreme command of hearth thermodynamics, compound mechanics, alpine resilience, and barometric altitude science across every ridge.',
  },
  {
    title: 'Master Hypsometrist',
    minPercentage: 80,
    summary:
      'High scientific rigor, balanced fuel and water stewardship, and disciplined instrumentation from foothills to high summit.',
  },
  {
    title: 'Distinguished Artificer',
    minPercentage: 70,
    summary:
      'Reliable mechanical craft and validated barometric altitude measurements across both expeditions.',
  },
  {
    title: 'Mountain Scholar',
    minPercentage: 60,
    summary:
      'Sound scientific understanding of altitude, pressure, and boiling equilibrium demonstrated across both levels.',
  },
  {
    title: 'Forge Explorer',
    minPercentage: 0,
    summary:
      'Completed the full journey from Foothill Forge to High Ridge Hearth. Replay either forge to refine precision and rank.',
  },
] as const;

export function evaluateOverallMastery(overallPercentage: number): MasteryTitleEvaluation {
  const cleanPct = clamp(
    Number.isFinite(overallPercentage) ? overallPercentage : 0,
    0,
    100,
  );
  for (const tier of MASTERY_TITLE_TIERS) {
    if (cleanPct >= tier.minPercentage) {
      return tier;
    }
  }
  return MASTERY_TITLE_TIERS[MASTERY_TITLE_TIERS.length - 1];
}
