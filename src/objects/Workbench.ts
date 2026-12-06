import { FORGE_PALETTE } from '../assets/ForgePalette';
import { GameObject } from './GameObject';

export class Workbench implements GameObject {
  public readonly id = 'blacksmith-workbench';
  public x: number;
  public y: number;
  public width: number;
  public height: number;
  public readonly layer = 3;

  private elapsedTime = 0;
  private reducedMotion = false;

  constructor(x = 535, y = 432, width = 395, height = 164) {
    this.x = x;
    this.y = y;
    this.width = width;
    this.height = height;
  }

  public update(_dt: number, elapsedTime: number, reducedMotion = false): void {
    this.elapsedTime = elapsedTime;
    this.reducedMotion = reducedMotion;
  }

  public render(ctx: CanvasRenderingContext2D): void {
    const { x, y, width, height } = this;
    ctx.save();

    // Floor contact shadow under bench
    ctx.fillStyle = 'rgba(0, 0, 0, 0.45)';
    ctx.fillRect(x + 16, y + height - 4, width - 32, 8);

    // Heavy oak legs
    const legW = 24;
    const topH = 26;
    ctx.fillStyle = FORGE_PALETTE.darkTimber;
    ctx.fillRect(x + 22, y + topH, legW, height - topH);
    ctx.fillRect(x + width - 46, y + topH, legW, height - topH);

    // Lower tool shelf stretcher
    ctx.fillStyle = FORGE_PALETTE.timberMid;
    ctx.fillRect(x + 26, y + height - 48, width - 52, 16);

    // Stowed iron ingots & spare bar on lower shelf
    ctx.fillStyle = FORGE_PALETTE.ironMid;
    ctx.fillRect(x + 68, y + height - 60, 44, 12);
    ctx.fillRect(x + 118, y + height - 58, 36, 10);
    ctx.fillStyle = FORGE_PALETTE.copper;
    ctx.fillRect(x + width - 135, y + height - 58, 52, 10);

    // Iron corner brackets & rivets
    ctx.fillStyle = FORGE_PALETTE.ironMid;
    ctx.fillRect(x + 18, y + topH, 32, 18);
    ctx.fillRect(x + width - 50, y + topH, 32, 18);

    // Thick oak workbench slab
    const slabGrad = ctx.createLinearGradient(x, y, x, y + topH);
    slabGrad.addColorStop(0, FORGE_PALETTE.timberEdge);
    slabGrad.addColorStop(1, FORGE_PALETTE.darkTimber);
    ctx.fillStyle = slabGrad;
    ctx.fillRect(x, y, width, topH);

    // Warm rim reflection from furnace on left edge
    ctx.fillStyle = 'rgba(245, 158, 11, 0.24)';
    ctx.fillRect(x, y, width * 0.62, 3);

    // Bench anvil & smithing hammer on left side of workbench
    ctx.fillStyle = FORGE_PALETTE.ironMid;
    ctx.fillRect(x + 34, y - 22, 56, 22);
    ctx.fillStyle = FORGE_PALETTE.ironRim;
    ctx.fillRect(x + 24, y - 31, 76, 10);

    // Smithing hammer resting beside anvil
    ctx.strokeStyle = FORGE_PALETTE.timberEdge;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(x + 98, y - 6);
    ctx.lineTo(x + 128, y - 26);
    ctx.stroke();
    ctx.fillStyle = FORGE_PALETTE.ironRim;
    ctx.fillRect(x + 120, y - 34, 18, 12);

    // Coiled copper tubing & brass calipers on right side of bench
    ctx.strokeStyle = FORGE_PALETTE.copper;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(x + width - 64, y - 14, 14, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(x + width - 56, y - 12, 11, 0, Math.PI * 2);
    ctx.stroke();

    // Precision Hypsometer Instrument mounted prominently on center copper plate (x: 668..794, y: 288..440)
    this.renderHypsometerInstrument(ctx, 731, y);

    ctx.restore();
  }

  private renderHypsometerInstrument(
    ctx: CanvasRenderingContext2D,
    centerX: number,
    benchTopY: number,
  ): void {
    // Copper instrument baseplate
    ctx.fillStyle = FORGE_PALETTE.antiqueBronze;
    ctx.fillRect(centerX - 56, benchTopY - 7, 112, 7);
    ctx.fillStyle = FORGE_PALETTE.copper;
    ctx.fillRect(centerX - 48, benchTopY - 11, 96, 4);

    // Brass tripod legs
    ctx.strokeStyle = FORGE_PALETTE.bronzeLight;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(centerX - 30, benchTopY - 11);
    ctx.lineTo(centerX - 14, benchTopY - 68);
    ctx.moveTo(centerX + 30, benchTopY - 11);
    ctx.lineTo(centerX + 14, benchTopY - 68);
    ctx.stroke();

    // Small spirit-heater copper reservoir under boiler flask
    ctx.fillStyle = FORGE_PALETTE.ironMid;
    ctx.fillRect(centerX - 16, benchTopY - 26, 32, 15);
    ctx.fillStyle = 'rgba(245, 158, 11, 0.55)';
    ctx.beginPath();
    ctx.arc(centerX, benchTopY - 32, 5, 0, Math.PI * 2);
    ctx.fill();

    // Copper boiler drum
    ctx.fillStyle = FORGE_PALETTE.agedCopper;
    ctx.fillRect(centerX - 24, benchTopY - 88, 48, 36);
    ctx.strokeStyle = FORGE_PALETTE.bronzeLight;
    ctx.lineWidth = 2;
    ctx.strokeRect(centerX - 24, benchTopY - 88, 48, 36);

    // Graduated vertical glass hypsometer column
    const colY = benchTopY - 140;
    const colH = 52;
    ctx.fillStyle = '#120F0E';
    ctx.fillRect(centerX - 10, colY, 20, colH);

    // Warm glowing liquid level inside column
    const meniscusBob = this.reducedMotion ? 0 : Math.sin(this.elapsedTime * 2.4) * 1.5;
    const fillH = 26 + meniscusBob;
    ctx.fillStyle = 'rgba(245, 158, 11, 0.45)';
    ctx.fillRect(centerX - 8, colY + colH - fillH, 16, fillH);

    ctx.strokeStyle = FORGE_PALETTE.copperBright;
    ctx.lineWidth = 2;
    ctx.strokeRect(centerX - 10, colY, 20, colH);

    // Brass Vernier scale ticks
    ctx.strokeStyle = 'rgba(255, 225, 168, 0.5)';
    ctx.lineWidth = 1;
    for (let ty = colY + 6; ty < colY + colH - 4; ty += 7) {
      ctx.beginPath();
      ctx.moveTo(centerX + 3, ty);
      ctx.lineTo(centerX + 9, ty);
      ctx.stroke();
    }

    // Top condenser cap
    ctx.fillStyle = FORGE_PALETTE.bronzeLight;
    ctx.fillRect(centerX - 14, colY - 7, 28, 7);
  }
}
