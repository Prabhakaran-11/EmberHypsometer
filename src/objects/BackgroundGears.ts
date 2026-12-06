import { FORGE_PALETTE } from '../assets/ForgePalette';
import { GameObject } from './GameObject';

interface GearNode {
  cx: number;
  cy: number;
  radius: number;
  teeth: number;
  speed: number;
  angle: number;
  fill: string;
  alpha: number;
}

export class BackgroundGears implements GameObject {
  public readonly id = 'background-gears';
  public x = 440;
  public y = 60;
  public width = 560;
  public height = 280;
  public readonly layer = 0;

  private readonly gears: GearNode[] = [
    {
      cx: 685,
      cy: 175,
      radius: 86,
      teeth: 16,
      speed: 0.12,
      angle: 0.2,
      fill: FORGE_PALETTE.ironMid,
      alpha: 0.48,
    },
    {
      cx: 816,
      cy: 222,
      radius: 54,
      teeth: 10,
      speed: -0.192,
      angle: 0.45,
      fill: FORGE_PALETTE.bronze,
      alpha: 0.42,
    },
    {
      cx: 562,
      cy: 128,
      radius: 44,
      teeth: 9,
      speed: -0.213,
      angle: 0.1,
      fill: FORGE_PALETTE.copper,
      alpha: 0.36,
    },
  ];

  public update(dt: number, _elapsedTime: number, reducedMotion = false): void {
    if (reducedMotion) return;
    for (const gear of this.gears) {
      gear.angle = (gear.angle + gear.speed * dt) % (Math.PI * 2);
    }
  }

  public render(ctx: CanvasRenderingContext2D): void {
    ctx.save();
    for (const gear of this.gears) {
      this.drawBackgroundGear(ctx, gear);
    }
    ctx.restore();
  }

  private drawBackgroundGear(ctx: CanvasRenderingContext2D, gear: GearNode): void {
    ctx.save();
    ctx.globalAlpha = gear.alpha;
    ctx.translate(gear.cx, gear.cy);
    ctx.rotate(gear.angle);

    const outerR = gear.radius + 9;
    const innerR = gear.radius - 4;

    ctx.beginPath();
    for (let i = 0; i < gear.teeth; i++) {
      const a0 = (i / gear.teeth) * Math.PI * 2;
      const a1 = ((i + 0.28) / gear.teeth) * Math.PI * 2;
      const a2 = ((i + 0.56) / gear.teeth) * Math.PI * 2;
      const a3 = ((i + 0.84) / gear.teeth) * Math.PI * 2;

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

    ctx.fillStyle = gear.fill;
    ctx.fill();
    ctx.strokeStyle = FORGE_PALETTE.charcoalBlack;
    ctx.lineWidth = 2;
    ctx.stroke();

    // Inner wheel cutout and spokes
    ctx.globalCompositeOperation = 'source-over';
    ctx.fillStyle = FORGE_PALETTE.sootDeep;
    ctx.beginPath();
    ctx.arc(0, 0, gear.radius * 0.62, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = gear.fill;
    ctx.lineWidth = 7;
    for (let s = 0; s < 3; s++) {
      const sa = (s * Math.PI) / 3;
      ctx.beginPath();
      ctx.moveTo(Math.cos(sa) * gear.radius * 0.62, Math.sin(sa) * gear.radius * 0.62);
      ctx.lineTo(-Math.cos(sa) * gear.radius * 0.62, -Math.sin(sa) * gear.radius * 0.62);
      ctx.stroke();
    }

    ctx.fillStyle = FORGE_PALETTE.ironRim;
    ctx.beginPath();
    ctx.arc(0, 0, 10, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
  }
}
