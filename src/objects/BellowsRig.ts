import { FORGE_PALETTE } from '../assets/ForgePalette';
import { GameObject } from './GameObject';

export class BellowsRig implements GameObject {
  public readonly id = 'bellows-rig';
  public x: number;
  public y: number;
  public width: number;
  public height: number;
  public readonly layer = 2;

  private swayAngle = 0;

  constructor(x = 170, y = 92, width = 190, height = 120) {
    this.x = x;
    this.y = y;
    this.width = width;
    this.height = height;
  }

  public update(_dt: number, elapsedTime: number): void {
    // Subtle idle pendulum breath on hanging draft chain
    this.swayAngle = Math.sin(elapsedTime * 1.15) * 0.035;
  }

  public render(ctx: CanvasRenderingContext2D): void {
    const { x, y, width, height } = this;
    ctx.save();

    // Overhead timber mounting bracket
    ctx.fillStyle = FORGE_PALETTE.timberMid;
    ctx.fillRect(x, y, width, 16);
    ctx.fillStyle = FORGE_PALETTE.ironMid;
    ctx.fillRect(x + 12, y - 6, 16, 28);
    ctx.fillRect(x + width - 28, y - 6, 16, 28);

    // Tapered leather & wood bellows body
    const bx = x + 30;
    const by = y + 22;
    const bw = width - 60;
    const bh = height - 42;

    ctx.beginPath();
    ctx.moveTo(bx, by + 16);
    ctx.lineTo(bx + bw, by);
    ctx.lineTo(bx + bw, by + bh);
    ctx.lineTo(bx, by + bh - 14);
    ctx.closePath();

    ctx.fillStyle = '#241812';
    ctx.fill();
    ctx.strokeStyle = FORGE_PALETTE.timberEdge;
    ctx.lineWidth = 3;
    ctx.stroke();

    // Pleated leather ribs
    ctx.strokeStyle = FORGE_PALETTE.ironRim;
    ctx.lineWidth = 1.5;
    for (let i = 1; i <= 3; i++) {
      const rx = bx + (bw / 4) * i;
      ctx.beginPath();
      ctx.moveTo(rx, by + 6);
      ctx.lineTo(rx, by + bh - 6);
      ctx.stroke();
    }

    // Hanging draft pull chain with gentle idle sway
    ctx.save();
    ctx.translate(x + width - 24, by + bh - 6);
    ctx.rotate(this.swayAngle);
    ctx.strokeStyle = FORGE_PALETTE.ironRim;
    ctx.lineWidth = 2.5;
    for (let ly = 0; ly < 64; ly += 10) {
      ctx.strokeRect(-2.5, ly, 5, 7);
    }
    ctx.fillStyle = FORGE_PALETTE.copper;
    ctx.beginPath();
    ctx.arc(0, 72, 7, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    ctx.restore();
  }
}
