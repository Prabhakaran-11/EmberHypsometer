import { PlaythroughRecord } from './PlaythroughRecord';

export const MAX_GAMEPLAY_HISTORY_RECORDS = 50;

/**
 * Maintains a bounded, idempotent history of the 50 most recent completed playthroughs.
 * Lifetime statistics and personal best records live separately so pruning never erases them.
 */
export class GameplayHistoryManager {
  private records: PlaythroughRecord[] = [];
  private readonly maxRecords: number;

  constructor(maxRecords: number = MAX_GAMEPLAY_HISTORY_RECORDS) {
    this.maxRecords = Math.max(1, Math.floor(maxRecords));
  }

  public recordPlaythrough(record: PlaythroughRecord): boolean {
    if (this.records.some((existing) => existing.playthroughId === record.playthroughId)) {
      return false;
    }
    const next = [record, ...this.records].sort((a, b) =>
      b.completedAt.localeCompare(a.completedAt),
    );
    this.records = next.slice(0, this.maxRecords);
    return true;
  }

  public getRecords(): readonly PlaythroughRecord[] {
    return this.records.map((record) => ({
      ...record,
      achievementsUnlockedDuringRun: [...record.achievementsUnlockedDuringRun],
    }));
  }

  public getCount(): number {
    return this.records.length;
  }

  public serialize(): PlaythroughRecord[] {
    return this.getRecords().map((r) => ({ ...r }));
  }

  public restore(saved?: readonly PlaythroughRecord[] | null): void {
    if (!Array.isArray(saved)) {
      this.records = [];
      return;
    }
    const deduped: PlaythroughRecord[] = [];
    const seen = new Set<string>();
    for (const item of saved) {
      if (!item || typeof item !== 'object') continue;
      if (typeof item.playthroughId !== 'string' || item.playthroughId.length === 0) continue;
      if (seen.has(item.playthroughId)) continue;
      if (
        typeof item.levelId !== 'string' ||
        typeof item.levelName !== 'string' ||
        typeof item.completedAt !== 'string' ||
        typeof item.score !== 'number' ||
        !Number.isFinite(item.score) ||
        item.score < 0 ||
        item.score > 100
      ) {
        continue;
      }
      seen.add(item.playthroughId);
      deduped.push({
        ...item,
        achievementsUnlockedDuringRun: Array.isArray(item.achievementsUnlockedDuringRun)
          ? [...item.achievementsUnlockedDuringRun]
          : [],
      });
    }
    deduped.sort((a, b) => b.completedAt.localeCompare(a.completedAt));
    this.records = deduped.slice(0, this.maxRecords);
  }

  public reset(): void {
    this.records = [];
  }
}
