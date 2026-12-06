import { MAX_DELTA_TIME } from '../utils/constants';

export type FrameCallback = (dt: number) => void;

export class GameLoop {
  private readonly onFrame: FrameCallback;
  private rafId: number | null = null;
  private lastTimestamp = 0;
  private running = false;

  constructor(onFrame: FrameCallback) {
    this.onFrame = onFrame;
  }

  public start(): void {
    if (this.running) return;
    this.running = true;
    this.lastTimestamp = performance.now();
    this.rafId = window.requestAnimationFrame(this.tick);
  }

  public stop(): void {
    this.running = false;
    if (this.rafId !== null) {
      window.cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
  }

  public isRunning(): boolean {
    return this.running;
  }

  private readonly tick = (timestamp: number): void => {
    if (!this.running) return;

    const rawDt = Math.max(0, (timestamp - this.lastTimestamp) / 1000);
    this.lastTimestamp = timestamp;
    const clampedDt = Math.min(rawDt, MAX_DELTA_TIME);

    this.onFrame(clampedDt);

    if (this.running) {
      this.rafId = window.requestAnimationFrame(this.tick);
    }
  };
}
