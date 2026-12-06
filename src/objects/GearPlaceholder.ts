import { FORGE_PALETTE } from '../assets/ForgePalette';
import { GameObject } from './GameObject';

export class GearPlaceholder implements GameObject {
  public readonly id = 'coupled-gear-mechanism';
  public x: number;
  public y: number;
  public width: number;
  public height: number;
  public readonly layer = 2;

  private mainAngle = 0.15;
  private shaftPhase = 0;

  constructor(x = 955, y = 252, width = 235, height = 326) {
    this.x = x;
    this.y = y;
    this.width = width;
    this.height = height;
  }

  public update(dt: number, elapsedTime: number, reducedMotion = false): void {
    if (reducedMotion) return;
    // Slow environmental rotation in Phase 3 (no functional gear ratio puzzles yet)
    this.mainAngle = (this.mainAngle + dt * 0.24) % (Math.PI * 2);
    this.shaftPhase = elapsedTime;
  }

  private drawGearWheel(
    ctx: CanvasRenderingContext2D,
    cx: number,
    cy: number,
    radius: number,
    teeth: number,
    angle: number,
    color: string,
  ): void {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(angle);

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
    ctx.fillRect(x + 10, y + 14, width - 20, height - 24);
    ctx.strokeStyle = FORGE_PALETTE.ironMid;
    ctx.lineWidth = 3;
    ctx.strokeRect(x + 10, y + 14, width - 20, height - 24);

    // Vertical mechanical drive shaft running through right bay with reciprocating collar
    const shaftX = x + width - 34;
    ctx.fillStyle = FORGE_PALETTE.ironMid;
    ctx.fillRect(shaftX - 5, 62, 10, y + height - 74);
    ctx.fillStyle = FORGE_PALETTE.ironRim;
    ctx.fillRect(shaftX - 5, 62, 3, y + height - 74);

    const collarOffset = Math.sin(this.shaftPhase * 1.4) * 16;
    ctx.fillStyle = FORGE_PALETTE.bronzeLight;
    ctx.fillRect(shaftX - 12, y + 128 + collarOffset, 24, 16);
    ctx.strokeStyle = FORGE_PALETTE.ironDark;
    ctx.lineWidth = 1.5;
    ctx.strokeRect(shaftX - 12, y + 128 + collarOffset, 24, 16);

    // Corner mounting bolts
    ctx.fillStyle = FORGE_PALETTE.bronze;
    const bolts = [
      [x + 24, y + 28],
      [x + width - 24, y + 28],
      [x + 24, y + height - 24],
      [x + width - 24, y + height - 24],
    ];
    for (const [bx, by] of bolts) {
      ctx.beginPath();
      ctx.arc(bx, by, 4, 0, Math.PI * 2);
      ctx.fill();
    }

    // Three slowly meshing bronze, copper, and iron gears
    this.drawGearWheel(ctx, x + 82, y + 114, 52, 14, this.mainAngle, FORGE_PALETTE.bronze);
    this.drawGearWheel(ctx, x + 150, y + 194, 38, 10, -this.mainAngle * 1.4 + 0.25, FORGE_PALETTE.copper);
    this.drawGearWheel(ctx, x + 76, y + 252, 30, 8, this.mainAngle * 1.75, FORGE_PALETTE.ironRim);

    ctx.restore();
  }
}
