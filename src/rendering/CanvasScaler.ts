import { LOGICAL_ASPECT_RATIO, LOGICAL_HEIGHT, LOGICAL_WIDTH } from '../utils/constants';

export interface ScaledViewport {
  displayWidth: number;
  displayHeight: number;
  dpr: number;
  scale: number;
}

export class CanvasScaler {
  private viewport: ScaledViewport = {
    displayWidth: LOGICAL_WIDTH,
    displayHeight: LOGICAL_HEIGHT,
    dpr: 1,
    scale: 1,
  };

  public resize(canvas: HTMLCanvasElement, container: HTMLElement): ScaledViewport {
    const rect = container.getBoundingClientRect();
    const availWidth = Math.max(320, rect.width);
    const availHeight = Math.max(180, rect.height);

    let displayWidth = availWidth;
    let displayHeight = displayWidth / LOGICAL_ASPECT_RATIO;

    if (displayHeight > availHeight) {
      displayHeight = availHeight;
      displayWidth = displayHeight * LOGICAL_ASPECT_RATIO;
    }

    displayWidth = Math.floor(displayWidth);
    displayHeight = Math.floor(displayHeight);

    const dpr = typeof window !== 'undefined' ? Math.min(window.devicePixelRatio || 1, 2) : 1;

    canvas.style.width = `${displayWidth}px`;
    canvas.style.height = `${displayHeight}px`;

    const targetBackingWidth = Math.round(LOGICAL_WIDTH * dpr);
    const targetBackingHeight = Math.round(LOGICAL_HEIGHT * dpr);

    if (canvas.width !== targetBackingWidth || canvas.height !== targetBackingHeight) {
      canvas.width = targetBackingWidth;
      canvas.height = targetBackingHeight;
    }

    this.viewport = {
      displayWidth,
      displayHeight,
      dpr,
      scale: displayWidth / LOGICAL_WIDTH,
    };

    return this.viewport;
  }

  public getViewport(): ScaledViewport {
    return this.viewport;
  }

  public clientToLogical(canvas: HTMLCanvasElement, clientX: number, clientY: number): { x: number; y: number } {
    const rect = canvas.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) {
      return { x: 0, y: 0 };
    }
    const normX = (clientX - rect.left) / rect.width;
    const normY = (clientY - rect.top) / rect.height;
    return {
      x: normX * LOGICAL_WIDTH,
      y: normY * LOGICAL_HEIGHT,
    };
  }
}
