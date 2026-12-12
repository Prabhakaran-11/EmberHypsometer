import { ElevationAccuracyCategory } from '../elevation/ElevationState';
import {
  AchievementCategory,
  AchievementRarity,
  AchievementRecord,
} from '../progression/LevelResult';
import { PlaythroughRecord, ValidatedExperimentRecord } from './PlaythroughRecord';

export type AnalyticsSortField = 'date' | 'score' | 'duration' | 'error';
export type SortDirection = 'asc' | 'desc';
export type AchievementUnlockFilter = 'all' | 'unlocked' | 'locked';

export interface AnalyticsFilterState {
  readonly levelId: 'all' | string;
  readonly playthroughId: 'all' | string;
  readonly experimentId: 'all' | string;
  readonly dateFrom: string;
  readonly dateTo: string;
  readonly achievementCategory: 'all' | AchievementCategory;
  readonly achievementRarity: 'all' | AchievementRarity;
  readonly achievementStatus: AchievementUnlockFilter;
  readonly accuracyCategory: 'all' | ElevationAccuracyCategory;
  readonly searchQuery: string;
  readonly sortBy: AnalyticsSortField;
  readonly sortDirection: SortDirection;
}

export function createDefaultAnalyticsFilterState(): AnalyticsFilterState {
  return {
    levelId: 'all',
    playthroughId: 'all',
    experimentId: 'all',
    dateFrom: '',
    dateTo: '',
    achievementCategory: 'all',
    achievementRarity: 'all',
    achievementStatus: 'all',
    accuracyCategory: 'all',
    searchQuery: '',
    sortBy: 'date',
    sortDirection: 'desc',
  };
}

function matchesDateRange(isoTimestamp: string, dateFrom: string, dateTo: string): boolean {
  const datePart = isoTimestamp.slice(0, 10);
  if (dateFrom && datePart < dateFrom) return false;
  if (dateTo && datePart > dateTo) return false;
  return true;
}

export class AnalyticsFilterController {
  public filterAndSortHistory(
    records: readonly PlaythroughRecord[],
    filters: AnalyticsFilterState,
  ): PlaythroughRecord[] {
    const query = filters.searchQuery.trim().toLowerCase();
    const filtered = records.filter((record) => {
      if (filters.levelId !== 'all' && record.levelId !== filters.levelId) return false;
      if (filters.playthroughId !== 'all' && record.playthroughId !== filters.playthroughId) {
        return false;
      }
      if (filters.accuracyCategory !== 'all' && record.accuracyCategory !== filters.accuracyCategory) {
        return false;
      }
      if (!matchesDateRange(record.completedAt, filters.dateFrom, filters.dateTo)) {
        return false;
      }
      if (query) {
        const haystack = `${record.levelName} ${record.challengeName} ${record.rankTitle} ${record.accuracyLabel} ${record.playthroughId}`.toLowerCase();
        if (!haystack.includes(query)) return false;
      }
      return true;
    });

    const mult = filters.sortDirection === 'asc' ? 1 : -1;
    return [...filtered].sort((a, b) => {
      switch (filters.sortBy) {
        case 'score':
          return (a.score - b.score) * mult;
        case 'duration': {
          const da = a.activeDurationSeconds ?? Number.POSITIVE_INFINITY;
          const db = b.activeDurationSeconds ?? Number.POSITIVE_INFINITY;
          return (da - db) * mult;
        }
        case 'error':
          return (a.elevationErrorM - b.elevationErrorM) * mult;
        case 'date':
        default:
          return a.completedAt.localeCompare(b.completedAt) * mult;
      }
    });
  }

  public filterAndSortExperiments(
    experiments: readonly ValidatedExperimentRecord[],
    filters: AnalyticsFilterState,
  ): ValidatedExperimentRecord[] {
    const query = filters.searchQuery.trim().toLowerCase();
    const filtered = experiments.filter((exp) => {
      if (filters.levelId !== 'all' && exp.levelId !== filters.levelId) return false;
      if (filters.experimentId !== 'all' && exp.experimentKey !== filters.experimentId) {
        return false;
      }
      if (filters.accuracyCategory !== 'all' && exp.accuracyCategory !== filters.accuracyCategory) {
        return false;
      }
      if (!matchesDateRange(exp.recordedAtIso, filters.dateFrom, filters.dateTo)) {
        return false;
      }
      if (query) {
        const haystack = `${exp.experimentName} ${exp.experimentId} ${exp.levelName} ${exp.accuracyLabel}`.toLowerCase();
        if (!haystack.includes(query)) return false;
      }
      return true;
    });

    const mult = filters.sortDirection === 'asc' ? 1 : -1;
    return [...filtered].sort((a, b) => {
      switch (filters.sortBy) {
        case 'error':
          return (a.absoluteErrorM - b.absoluteErrorM) * mult;
        case 'score':
        case 'duration':
        case 'date':
        default:
          return a.recordedAtIso.localeCompare(b.recordedAtIso) * mult;
      }
    });
  }

  public filterAchievements(
    records: readonly AchievementRecord[],
    filters: AnalyticsFilterState,
  ): AchievementRecord[] {
    const query = filters.searchQuery.trim().toLowerCase();
    return records.filter((item) => {
      if (filters.achievementCategory !== 'all' && item.category !== filters.achievementCategory) {
        return false;
      }
      if (filters.achievementRarity !== 'all' && item.rarity !== filters.achievementRarity) {
        return false;
      }
      if (filters.achievementStatus === 'unlocked' && !item.unlocked) return false;
      if (filters.achievementStatus === 'locked' && item.unlocked) return false;
      if (query) {
        const haystack = `${item.title} ${item.description} ${item.requirement} ${item.category} ${item.rarity}`.toLowerCase();
        if (!haystack.includes(query)) return false;
      }
      return true;
    });
  }
}
