import { ACHIEVEMENT_REGISTRY, isValidAchievementId } from './AchievementRegistry';
import {
  AchievementId,
  AchievementRecord,
  UnlockedAchievementEvent,
} from './LevelResult';

export interface PersistedAchievementEntry {
  readonly id: AchievementId;
  readonly unlockedAtSeconds: number | null;
  readonly unlockedAtIso?: string | null;
}

interface StoredUnlockMetadata {
  readonly unlockedAtSeconds: number | null;
  readonly unlockedAtIso: string | null;
}

export class AchievementManager {
  private unlockedById: Map<AchievementId, StoredUnlockMetadata> = new Map();
  private pendingNotifications: UnlockedAchievementEvent[] = [];

  public isUnlocked(id: AchievementId): boolean {
    return this.unlockedById.has(id);
  }

  public getUnlockedCount(): number {
    return this.unlockedById.size;
  }

  public getTotalCount(): number {
    return ACHIEVEMENT_REGISTRY.length;
  }

  /**
   * Unlocks an achievement at most once across saves and replays.
   * Returns true only when transitioning from locked -> unlocked.
   */
  public unlock(
    id: AchievementId,
    atActiveSeconds: number | null,
    unlockedAtIso: string | null = new Date().toISOString(),
  ): boolean {
    if (this.unlockedById.has(id)) {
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
    const cleanIso =
      typeof unlockedAtIso === 'string' && unlockedAtIso.trim().length > 0
        ? unlockedAtIso
        : null;
    this.unlockedById.set(id, {
      unlockedAtSeconds: cleanTime,
      unlockedAtIso: cleanIso,
    });

    if (!this.pendingNotifications.some((item) => item.id === id)) {
      this.pendingNotifications.push({
        id: def.id,
        title: def.title,
        description: def.description,
        requirement: def.requirement,
        badgeSymbol: def.badgeSymbol,
        category: def.category,
        rarity: def.rarity,
      });
    }
    return true;
  }

  /**
   * Silent backfill for migrated historical records without queueing toast popups.
   */
  public unlockSilently(
    id: AchievementId,
    atActiveSeconds: number | null,
    unlockedAtIso: string | null = null,
  ): boolean {
    if (this.unlockedById.has(id)) {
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
    const cleanIso =
      typeof unlockedAtIso === 'string' && unlockedAtIso.trim().length > 0
        ? unlockedAtIso
        : null;
    this.unlockedById.set(id, {
      unlockedAtSeconds: cleanTime,
      unlockedAtIso: cleanIso,
    });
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
      const meta = this.unlockedById.get(def.id);
      const unlocked = meta !== undefined;
      return {
        id: def.id,
        title: def.title,
        description: def.description,
        requirement: def.requirement,
        badgeSymbol: def.badgeSymbol,
        category: def.category,
        rarity: def.rarity,
        targetCount: def.targetCount,
        unlocked,
        unlockedAtSeconds: unlocked ? (meta?.unlockedAtSeconds ?? null) : null,
        unlockedAtIso: unlocked ? (meta?.unlockedAtIso ?? null) : null,
      };
    });
  }

  public serialize(): PersistedAchievementEntry[] {
    return Array.from(this.unlockedById.entries()).map(([id, meta]) => ({
      id,
      unlockedAtSeconds: meta.unlockedAtSeconds,
      unlockedAtIso: meta.unlockedAtIso,
    }));
  }

  public restore(entries: readonly PersistedAchievementEntry[] | undefined): void {
    this.unlockedById.clear();
    this.pendingNotifications = [];
    if (!Array.isArray(entries)) {
      return;
    }
    for (const entry of entries) {
      if (!entry || !isValidAchievementId(entry.id)) {
        continue;
      }
      if (this.unlockedById.has(entry.id)) {
        continue;
      }
      const cleanTime =
        typeof entry.unlockedAtSeconds === 'number' && Number.isFinite(entry.unlockedAtSeconds)
          ? Math.max(0, Math.round(entry.unlockedAtSeconds * 10) / 10)
          : null;
      const cleanIso =
        typeof entry.unlockedAtIso === 'string' && entry.unlockedAtIso.trim().length > 0
          ? entry.unlockedAtIso
          : null;
      this.unlockedById.set(entry.id, {
        unlockedAtSeconds: cleanTime,
        unlockedAtIso: cleanIso,
      });
    }
  }

  public resetAll(): void {
    this.unlockedById.clear();
    this.pendingNotifications = [];
  }
}
