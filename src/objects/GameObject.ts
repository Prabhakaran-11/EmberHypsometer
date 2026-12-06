export interface GameObject {
  readonly id: string;
  x: number;
  y: number;
  width: number;
  height: number;
  layer: number;
  update(dt: number, elapsedTime: number): void;
  render(ctx: CanvasRenderingContext2D): void;
}
