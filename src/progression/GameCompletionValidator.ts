import { PLAYABLE_LEVELS } from '../levels/levelRegistry';
import { LevelBestResult, LevelCompletionResult } from './LevelResult';

const LEVEL_1_ID = PLAYABLE_LEVELS[0].id;
const LEVEL_2_ID = PLAYABLE_LEVELS[1].id;

export interface GameCompletionValidationInput {
  readonly completedLevelIds: ReadonlySet<string>;
  readonly level1Best: LevelBestResult | null;
  readonly level2Best: LevelBestResult | null;
  readonly latestLevel1Result: LevelCompletionResult | null;
  readonly latestLevel2Result: LevelCompletionResult | null;
}

export interface GameCompletionValidationResult {
  readonly valid: boolean;
  readonly level1Validated: boolean;
  readonly level2Validated: boolean;
  readonly reasons: readonly string[];
}

function isValidBestRecord(record: LevelBestResult | null, expectedLevelId: string): boolean {
  if (!record || !record.completed || record.levelId !== expectedLevelId) {
    return false;
  }
  if (!Number.isFinite(record.bestScore) || record.bestScore < 0 || record.bestScore > 100) {
    return false;
  }
  if (record.bestStars !== 1 && record.bestStars !== 2 && record.bestStars !== 3) {
    return false;
  }
  return true;
}

function isValidLatestRecord(
  record: LevelCompletionResult | null,
  expectedLevelId: string,
): boolean {
  if (!record || record.levelId !== expectedLevelId) {
    return false;
  }
  const score = record.scoreBreakdown?.normalizedScore;
  if (!Number.isFinite(score) || score < 0 || score > 100) {
    return false;
  }
  return true;
}

export class GameCompletionValidator {
  public validate(input: GameCompletionValidationInput): GameCompletionValidationResult {
    const reasons: string[] = [];

    const l1Flag = input.completedLevelIds.has(LEVEL_1_ID);
    const l1RecordOk =
      isValidBestRecord(input.level1Best, LEVEL_1_ID) ||
      isValidLatestRecord(input.latestLevel1Result, LEVEL_1_ID);
    const level1Validated = l1Flag && l1RecordOk;

    if (!level1Validated) {
      reasons.push('Level 1 (Foothill Forge) does not have a validated completion record.');
    }

    const l2Flag = input.completedLevelIds.has(LEVEL_2_ID);
    const l2RecordOk =
      isValidBestRecord(input.level2Best, LEVEL_2_ID) ||
      isValidLatestRecord(input.latestLevel2Result, LEVEL_2_ID);
    const level2Validated = l2Flag && l2RecordOk;

    if (!level2Validated) {
      reasons.push('Level 2 (High Ridge Hearth) does not have a validated completion record.');
    }

    return {
      valid: level1Validated && level2Validated,
      level1Validated,
      level2Validated,
      reasons,
    };
  }
}
