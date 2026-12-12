import {
  DEFAULT_PLAYER_DISPLAY_NAME,
  PlayerProfile,
  sanitizePlayerDisplayName,
} from './PlayerProfileState';

export class PlayerProfileManager {
  private profile: PlayerProfile;

  constructor(nowIso: string = new Date().toISOString()) {
    this.profile = {
      displayName: DEFAULT_PLAYER_DISPLAY_NAME,
      createdAt: nowIso,
      updatedAt: nowIso,
    };
  }

  public getProfile(): PlayerProfile {
    return { ...this.profile };
  }

  public setDisplayName(nextName: string, nowIso: string = new Date().toISOString()): PlayerProfile {
    const clean = sanitizePlayerDisplayName(nextName);
    this.profile = {
      ...this.profile,
      displayName: clean,
      updatedAt: nowIso,
    };
    return this.getProfile();
  }

  public touch(nowIso: string = new Date().toISOString()): void {
    this.profile = {
      ...this.profile,
      updatedAt: nowIso,
    };
  }

  public serialize(): PlayerProfile {
    return { ...this.profile };
  }

  public restore(saved?: Partial<PlayerProfile> | null): void {
    const fallbackNow = new Date().toISOString();
    if (!saved || typeof saved !== 'object') {
      this.profile = {
        displayName: DEFAULT_PLAYER_DISPLAY_NAME,
        createdAt: fallbackNow,
        updatedAt: fallbackNow,
      };
      return;
    }
    const createdAt =
      typeof saved.createdAt === 'string' && saved.createdAt.trim().length > 0
        ? saved.createdAt
        : fallbackNow;
    const updatedAt =
      typeof saved.updatedAt === 'string' && saved.updatedAt.trim().length > 0
        ? saved.updatedAt
        : createdAt;
    this.profile = {
      displayName: sanitizePlayerDisplayName(saved.displayName),
      createdAt,
      updatedAt,
    };
  }

  public reset(nowIso: string = new Date().toISOString()): void {
    this.profile = {
      displayName: DEFAULT_PLAYER_DISPLAY_NAME,
      createdAt: nowIso,
      updatedAt: nowIso,
    };
  }
}
