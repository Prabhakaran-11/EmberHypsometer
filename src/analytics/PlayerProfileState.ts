export const DEFAULT_PLAYER_DISPLAY_NAME = 'Master Artificer';
export const MAX_PLAYER_DISPLAY_NAME_LENGTH = 32;

export interface PlayerProfile {
  readonly displayName: string;
  readonly createdAt: string;
  readonly updatedAt: string;
}

export function sanitizePlayerDisplayName(raw: unknown): string {
  if (typeof raw !== 'string') {
    return DEFAULT_PLAYER_DISPLAY_NAME;
  }
  const collapsed = raw.replace(/[\r\n\t]+/g, ' ').trim().slice(0, MAX_PLAYER_DISPLAY_NAME_LENGTH);
  return collapsed.length > 0 ? collapsed : DEFAULT_PLAYER_DISPLAY_NAME;
}
