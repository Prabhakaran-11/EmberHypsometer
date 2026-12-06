import { CanvasScaler } from '../rendering/CanvasScaler';
import { LOGICAL_HEIGHT, LOGICAL_WIDTH } from '../utils/constants';
import { clamp } from '../utils/math';

export interface PointerSnapshot {
  x: number;
  y: number;
  isDown: boolean;
  justPressed: boolean;
  justReleased: boolean;
  insideCanvas: boolean;
}

export class InputManager {
  private readonly canvas: HTMLCanvasElement;
  private readonly scaler: CanvasScaler;

  private readonly keysDown: Set<string> = new Set();
  private readonly keysJustPressed: Set<string> = new Set();

  private pointerX = LOGICAL_WIDTH * 0.5;
  private pointerY = LOGICAL_HEIGHT * 0.5;
  private pointerDown = false;
  private pointerJustPressed = false;
  private pointerJustReleased = false;
  private insideCanvas = false;

  private readonly onKeyDownBound: (event: KeyboardEvent) => void;
  private readonly onKeyUpBound: (event: KeyboardEvent) => void;
  private readonly onBlurBound: () => void;
  private readonly onPointerMoveBound: (event: PointerEvent) => void;
  private readonly onPointerDownBound: (event: PointerEvent) => void;
  private readonly onPointerUpBound: (event: PointerEvent) => void;
  private readonly onPointerLeaveBound: () => void;

  constructor(canvas: HTMLCanvasElement, scaler: CanvasScaler) {
    this.canvas = canvas;
    this.scaler = scaler;

    this.onKeyDownBound = this.handleKeyDown.bind(this);
    this.onKeyUpBound = this.handleKeyUp.bind(this);
    this.onBlurBound = this.handleWindowBlur.bind(this);
    this.onPointerMoveBound = this.handlePointerMove.bind(this);
    this.onPointerDownBound = this.handlePointerDown.bind(this);
    this.onPointerUpBound = this.handlePointerUp.bind(this);
    this.onPointerLeaveBound = this.handlePointerLeave.bind(this);

    window.addEventListener('keydown', this.onKeyDownBound);
    window.addEventListener('keyup', this.onKeyUpBound);
    window.addEventListener('blur', this.onBlurBound);
    this.canvas.addEventListener('pointermove', this.onPointerMoveBound);
    this.canvas.addEventListener('pointerdown', this.onPointerDownBound);
    window.addEventListener('pointerup', this.onPointerUpBound);
    this.canvas.addEventListener('pointerleave', this.onPointerLeaveBound);
  }

  public isKeyDown(code: string): boolean {
    return this.keysDown.has(code);
  }

  public wasKeyJustPressed(code: string): boolean {
    return this.keysJustPressed.has(code);
  }

  public getPointer(): PointerSnapshot {
    return {
      x: this.pointerX,
      y: this.pointerY,
      isDown: this.pointerDown,
      justPressed: this.pointerJustPressed,
      justReleased: this.pointerJustReleased,
      insideCanvas: this.insideCanvas,
    };
  }

  public endFrame(): void {
    this.keysJustPressed.clear();
    this.pointerJustPressed = false;
    this.pointerJustReleased = false;
  }

  private handleKeyDown(event: KeyboardEvent): void {
    if (event.code === 'F3') {
      event.preventDefault();
    }
    if (event.repeat) return;
    if (!this.keysDown.has(event.code)) {
      this.keysJustPressed.add(event.code);
    }
    this.keysDown.add(event.code);
  }

  private handleKeyUp(event: KeyboardEvent): void {
    this.keysDown.delete(event.code);
  }

  private handleWindowBlur(): void {
    this.keysDown.clear();
    this.keysJustPressed.clear();
    this.pointerDown = false;
  }

  private updatePointerCoords(clientX: number, clientY: number): void {
    const logical = this.scaler.clientToLogical(this.canvas, clientX, clientY);
    this.pointerX = clamp(logical.x, 0, LOGICAL_WIDTH);
    this.pointerY = clamp(logical.y, 0, LOGICAL_HEIGHT);
  }

  private handlePointerMove(event: PointerEvent): void {
    this.insideCanvas = true;
    this.updatePointerCoords(event.clientX, event.clientY);
  }

  private handlePointerDown(event: PointerEvent): void {
    if (event.button !== 0) return;
    this.insideCanvas = true;
    this.updatePointerCoords(event.clientX, event.clientY);
    this.pointerDown = true;
    this.pointerJustPressed = true;
  }

  private handlePointerUp(event: PointerEvent): void {
    if (event.button !== 0) return;
    if (this.pointerDown) {
      this.pointerJustReleased = true;
    }
    this.pointerDown = false;
  }

  private handlePointerLeave(): void {
    this.insideCanvas = false;
  }

  public destroy(): void {
    window.removeEventListener('keydown', this.onKeyDownBound);
    window.removeEventListener('keyup', this.onKeyUpBound);
    window.removeEventListener('blur', this.onBlurBound);
    this.canvas.removeEventListener('pointermove', this.onPointerMoveBound);
    this.canvas.removeEventListener('pointerdown', this.onPointerDownBound);
    window.removeEventListener('pointerup', this.onPointerUpBound);
    this.canvas.removeEventListener('pointerleave', this.onPointerLeaveBound);
  }
}
