export interface StationPlacement {
  id: string;
  label: string;
  shortRole: string;
  description: string;
  plannedMechanicsNote: string;
  priority: number;
  x: number;
  y: number;
  width: number;
  height: number;
}

export type LevelDifficulty = 'Standard' | 'Challenging';

export interface LevelConfig {
  id: string;
  order: number;
  name: string;
  shortTitle: string;
  difficulty: LevelDifficulty;
  elevationMeters: number;
  ambientBoilingPointC: number;
  hearthBaseIntensity: number;
  introTagline: string;
  objectiveLabel: string;
  description: string;
  previewImageUrl?: string;
  stations: StationPlacement[];
}
