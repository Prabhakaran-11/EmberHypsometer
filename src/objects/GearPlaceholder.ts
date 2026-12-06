import { FORGE_PALETTE } from '../assets/ForgePalette';
import { GameObject } from './GameObject';

export class GearPlaceholder implements GameObject {
  public readonly id = 'gear-mount';
  public x: number;
  public y: number;
  public width: number;
  public height: number;
  public readonly layer = 2;

  constructor(x = 960, y = 280, width = 195, height = 285) {
    this.x = x;
    this.y = y;
    this.width = width;
    this.height = height;
  }

  public update(_dt: number, _elapsedTime: number): void {
    // Uncoupled mechanical placeholder in Phase 1 (rotational coupling added in later phases).
  }

  private drawGearWheel(
    ctx: CanvasRenderingContext2D,
    cx: number,
    cy: number,
    radius: number,
    teeth: number,
    color: string,
  ): void {
    ctx.save();
    ctx.translate(cx, cy);

    const outerR = radius + 8;
    const innerR = radius - 3;

    ctx.beginPath();
    for (let i = 0; i < teeth; i++) {
      const a0 = (i / teeth) * Math.PI * 2;
      const a1 = ((i + 0.3) / teeth) * Math.PI * 2;
      const a2 = ((i + 0.55) / teeth) * Math.PI * 2;
      const a3 = ((i + 0.85) / teeth) * Math.PI * 2;

      if (i === 0) {
        ctx.moveTo(Math.cos(a0) * innerR, Math.sin(a0) * innerR);
      } else {
        ctx.lineTo(Math.cos(a0) * innerR, Math.sin(a0) * innerR);
      }
      ctx.lineTo(Math.cos(a1) * outerR, Math.sin(a1) * outerR);
      ctx.lineTo(Math.cos(a2) * outerR, Math.sin(a2) * outerR);
      ctx.lineTo(Math.cos(a3) * innerR, Math.sin(a3) * innerR);
    }
    ctx.closePath();

    ctx.fillStyle = color;
    ctx.fill();
    ctx.strokeStyle = FORGE_PALETTE.ironDark;
    ctx.lineWidth = 2;
    ctx.stroke();

    // Inner cutout ring & spokes
    ctx.fillStyle = FORGE_PALETTE.ironDark;
    ctx.beginPath();
    ctx.arc(0, 0, radius * 0.62, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = color;
    ctx.lineWidth = 6;
    for (let s = 0; s < 4; s++) {
      const sa = (s * Math.PI) / 2 + 0.35;
      ctx.beginPath();
      ctx.moveTo(Math.cos(sa) * (radius * 0.62), Math.sin(sa) * (radius * 0.62));
      ctx.lineTo(-Math.cos(sa) * (radius * 0.62), -Math.sin(sa) * (radius * 0.62));
      ctx.stroke();
    }

    // Center axle pin
    ctx.fillStyle = FORGE_PALETTE.ironRim;
    ctx.beginPath();
    ctx.arc(0, 0, 9, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
  }

  public render(ctx: CanvasRenderingContext2D): void {
    const { x, y, width, height } = this;
    ctx.save();

    // Cast-iron mounting backplate anchored to stone wall
    ctx.fillStyle = FORGE_PALETTE.ironDark;
    ctx.fillRect(x + 12, y + 12, width - 24, height - 24);
    ctx.strokeStyle = FORGE_PALETTE.ironMid;
    ctx.lineWidth = 3;
    ctx.strokeRect(x + 12, y + 12, width - 24, height - 24);

    // Corner mounting bolts
    ctx.fillStyle = FORGE_PALETTE.bronze;
    const bolts = [
      [x + 24, y + 24],
      [x + width - 24, y + 24],
      [x + 24, y + height - 24],
      [x + width - 24, y + height - 24],
    ];
    for (const [bx, by] of bolts) {
      ctx.beginPath();
      ctx.arc(bx, by, 4, 0, Math.PI * 2);
      ctx.fill();
    }

    // Two uncoupled bronze gears (spaced slightly apart to indicate placeholder state)
    this.drawGearWheel(ctx, x + 76, y + 104, 46, 12, FORGE_PALETTE.bronze);
    this.drawGearWheel(ctx, x + 132, y + 202, 34, 10, FORGE_PALETTE.copper);

    // Empty idler pin socket waiting for coupling gear
    ctx.strokeStyle = FORGE_PALETTE.ironRim;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(x + 138, y + 86, 10, 0, Math.PI * 2);
    ctx.stroke();

    ctx.restore();
  }
}
