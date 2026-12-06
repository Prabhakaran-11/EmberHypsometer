export interface StationPlacement {
  id: string;
  label: string;
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface LevelConfig {
  id: string;
  order: number;
  name: string;
  elevationMeters: number;
  ambientBoilingPointC: number;
  hearthBaseIntensity: number;
  description: string;
  stations: StationPlacement[];
}
