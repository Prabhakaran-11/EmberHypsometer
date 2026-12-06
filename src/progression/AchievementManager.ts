import { ACHIEVEMENT_REGISTRY, isValidAchievementId } from './AchievementRegistry';
import {
  AchievementId,
  AchievementRecord,
  UnlockedAchievementEvent,
} from './LevelResult';

export interface PersistedAchievementEntry {
  readonly id: AchievementId;
  readonly unlockedAtSeconds: number | null;
}

export class AchievementManager {
  private unlockedAtById: Map<AchievementId, number | null> = new Map();
  private pendingNotifications: UnlockedAchievementEvent[] = [];

  public isUnlocked(id: AchievementId): boolean {
    return this.unlockedAtById.has(id);
  }

  public getUnlockedCount(): number {
    return this.unlockedAtById.size;
  }

  public getTotalCount(): number {
    return ACHIEVEMENT_REGISTRY.length;
  }

  /**
   * Unlocks an achievement at most once across saves and replays.
   * Returns true only when transitioning from locked -> unlocked.
   */
  public unlock(id: AchievementId, atActiveSeconds: number | null): boolean {
    if (this.unlockedAtById.has(id)) {
      return false;
    }
    const def = ACHIEVEMENT_REGISTRY.find((item) => item.id === id);
    if (!def) {
      return false;
    }
    const cleanTime =
      typeof atActiveSeconds === 'number' && Number.isFinite(atActiveSeconds)
        ? Math.max(0, Math.round(atActiveSeconds * 10) / 10)
        : null;
    this.unlockedAtById.set(id, cleanTime);

    if (!this.pendingNotifications.some((item) => item.id === id)) {
      this.pendingNotifications.push({
        id: def.id,
        title: def.title,
        description: def.description,
        badgeSymbol: def.badgeSymbol,
      });
    }
    return true;
  }

  public peekNotification(): UnlockedAchievementEvent | null {
    return this.pendingNotifications.length > 0 ? this.pendingNotifications[0] : null;
  }

  public dismissCurrentNotification(): void {
    if (this.pendingNotifications.length > 0) {
      this.pendingNotifications.shift();
    }
  }

  public clearPendingNotifications(): void {
    this.pendingNotifications = [];
  }

  public getRecords(): AchievementRecord[] {
    return ACHIEVEMENT_REGISTRY.map((def) => {
      const unlocked = this.unlockedAtById.has(def.id);
      return {
        id: def.id,
        title: def.title,
        description: def.description,
        badgeSymbol: def.badgeSymbol,
        unlocked,
        unlockedAtSeconds: unlocked ? (this.unlockedAtById.get(def.id) ?? null) : null,
      };
    });
  }

  public serialize(): PersistedAchievementEntry[] {
    return Array.from(this.unlockedAtById.entries()).map(([id, unlockedAtSeconds]) => ({
      id,
      unlockedAtSeconds,
    }));
  }

  public restore(entries: readonly PersistedAchievementEntry[] | undefined): void {
    this.unlockedAtById.clear();
    this.pendingNotifications = [];
    if (!Array.isArray(entries)) {
      return;
    }
    for (const entry of entries) {
      if (!entry || !isValidAchievementId(entry.id)) {
        continue;
      }
      if (this.unlockedAtById.has(entry.id)) {
        continue;
      }
      const cleanTime =
        typeof entry.unlockedAtSeconds === 'number' && Number.isFinite(entry.unlockedAtSeconds)
          ? Math.max(0, Math.round(entry.unlockedAtSeconds * 10) / 10)
          : null;
      this.unlockedAtById.set(entry.id, cleanTime);
    }
  }

  public resetAll(): void {
    this.unlockedAtById.clear();
    this.pendingNotifications = [];
  }
}
