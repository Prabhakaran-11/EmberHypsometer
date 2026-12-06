import { FORGE_PALETTE } from '../assets/ForgePalette';
import { GameObject } from './GameObject';

export class PipeAssembly implements GameObject {
  public readonly id = 'pipe-assembly';
  public x: number;
  public y: number;
  public width: number;
  public height: number;
  public readonly layer = 1;

  constructor(x = 455, y = 165, width = 310, height = 240) {
    this.x = x;
    this.y = y;
    this.width = width;
    this.height = height;
  }

  public update(_dt: number, _elapsedTime: number): void {
    // Static wall-mounted barometric conduit placeholder in Phase 1.
  }

  public render(ctx: CanvasRenderingContext2D): void {
    const { x, y, width, height } = this;
    ctx.save();

    // Horizontal iron & copper pipe runs
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    // Shadow offset
    ctx.strokeStyle = 'rgba(0, 0, 0, 0.45)';
    ctx.lineWidth = 14;
    ctx.beginPath();
    ctx.moveTo(x - 62, y + 66);
    ctx.lineTo(x + width * 0.48, y + 66);
    ctx.lineTo(x + width * 0.48, y + height - 24);
    ctx.lineTo(x + width + 185, y + height - 24);
    ctx.stroke();

    // Main copper conduit pipe
    ctx.strokeStyle = FORGE_PALETTE.copper;
    ctx.lineWidth = 11;
    ctx.beginPath();
    ctx.moveTo(x - 65, y + 62);
    ctx.lineTo(x + width * 0.48, y + 62);
    ctx.lineTo(x + width * 0.48, y + height - 28);
    ctx.lineTo(x + width + 182, y + height - 28);
    ctx.stroke();

    // Metallic pipe highlight
    ctx.strokeStyle = 'rgba(255, 204, 153, 0.25)';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(x - 65, y + 59);
    ctx.lineTo(x + width * 0.48, y + 59);
    ctx.stroke();

    // Brass pipe flange collars
    const drawFlange = (fx: number, fy: number, horizontal: boolean): void => {
      ctx.fillStyle = FORGE_PALETTE.bronzeLight;
      if (horizontal) {
        ctx.fillRect(fx - 4, fy - 10, 8, 20);
      } else {
        ctx.fillRect(fx - 10, fy - 4, 20, 8);
      }
    };
    drawFlange(x + 36, y + 62, true);
    drawFlange(x + width * 0.48, y + 118, false);
    drawFlange(x + width * 0.78, y + height - 28, true);

    // Wall-mounted barometric gauge dial & reservoir cylinder (placeholder)
    const tankX = x + width * 0.72;
    const tankY = y + 34;
    ctx.fillStyle = FORGE_PALETTE.ironDark;
    ctx.fillRect(tankX - 24, tankY, 48, 118);
    ctx.strokeStyle = FORGE_PALETTE.bronze;
    ctx.lineWidth = 3;
    ctx.strokeRect(tankX - 24, tankY, 48, 118);

    // Sight-glass vertical slit
    ctx.fillStyle = 'rgba(217, 91, 22, 0.12)';
    ctx.fillRect(tankX - 5, tankY + 14, 10, 90);
    ctx.strokeStyle = FORGE_PALETTE.ironRim;
    ctx.lineWidth = 1.5;
    ctx.strokeRect(tankX - 5, tankY + 14, 10, 90);

    // Analog brass barometer dial placeholder
    const dialX = x + 82;
    const dialY = y + 18;
    ctx.fillStyle = FORGE_PALETTE.ironDark;
    ctx.beginPath();
    ctx.arc(dialX, dialY, 24, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = FORGE_PALETTE.bronzeLight;
    ctx.lineWidth = 3.5;
    ctx.stroke();

    // Static needle
    ctx.strokeStyle = FORGE_PALETTE.amberGlow;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(dialX, dialY);
    ctx.lineTo(dialX + 11, dialY - 9);
    ctx.stroke();

    ctx.restore();
  }
}
