import { FORGE_PALETTE } from '../assets/ForgePalette';
import { GameObject } from './GameObject';

export class Workbench implements GameObject {
  public readonly id = 'workbench';
  public x: number;
  public y: number;
  public width: number;
  public height: number;
  public readonly layer = 3;

  constructor(x = 520, y = 430, width = 410, height = 170) {
    this.x = x;
    this.y = y;
    this.width = width;
    this.height = height;
  }

  public update(_dt: number, _elapsedTime: number): void {
    // Static workshop fixture in Phase 1.
  }

  public render(ctx: CanvasRenderingContext2D): void {
    const { x, y, width, height } = this;
    ctx.save();

    // Heavy oak legs
    const legW = 24;
    const topH = 26;
    ctx.fillStyle = FORGE_PALETTE.timberDark;
    ctx.fillRect(x + 24, y + topH, legW, height - topH);
    ctx.fillRect(x + width - 48, y + topH, legW, height - topH);

    // Lower cross-stretcher timber beam
    ctx.fillStyle = FORGE_PALETTE.timberMid;
    ctx.fillRect(x + 28, y + height - 46, width - 56, 16);

    // Iron corner brackets & rivets
    ctx.fillStyle = FORGE_PALETTE.ironMid;
    ctx.fillRect(x + 20, y + topH, 32, 18);
    ctx.fillRect(x + width - 52, y + topH, 32, 18);

    // Thick oak workbench slab
    const slabGrad = ctx.createLinearGradient(x, y, x, y + topH);
    slabGrad.addColorStop(0, FORGE_PALETTE.timberEdge);
    slabGrad.addColorStop(1, FORGE_PALETTE.timberDark);
    ctx.fillStyle = slabGrad;
    ctx.fillRect(x, y, width, topH);

    // Warm rim reflection from furnace on left top edge
    ctx.fillStyle = 'rgba(245, 158, 11, 0.22)';
    ctx.fillRect(x, y, width * 0.55, 3);

    // Copper mounting plate for future hypsometer instrumentation
    const plateX = x + 135;
    const plateW = 155;
    ctx.fillStyle = FORGE_PALETTE.bronze;
    ctx.fillRect(plateX, y - 6, plateW, 6);
    ctx.fillStyle = FORGE_PALETTE.copper;
    ctx.fillRect(plateX + 8, y - 10, plateW - 16, 4);

    // Placeholder hypsometer tripod / brass stand silhouette
    const standCenter = plateX + plateW * 0.5;
    ctx.strokeStyle = FORGE_PALETTE.bronzeLight;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(standCenter - 26, y - 10);
    ctx.lineTo(standCenter - 10, y - 92);
    ctx.moveTo(standCenter + 26, y - 10);
    ctx.lineTo(standCenter + 10, y - 92);
    ctx.stroke();

    // Placeholder vertical brass frame & empty glass boiler tube outline
    ctx.fillStyle = FORGE_PALETTE.ironMid;
    ctx.fillRect(standCenter - 18, y - 106, 36, 14);
    ctx.strokeStyle = 'rgba(212, 131, 73, 0.55)';
    ctx.lineWidth = 2.5;
    ctx.strokeRect(standCenter - 11, y - 168, 22, 62);
    ctx.fillStyle = 'rgba(245, 158, 11, 0.08)';
    ctx.fillRect(standCenter - 9, y - 166, 18, 58);

    // Brass collar cap
    ctx.fillStyle = FORGE_PALETTE.copper;
    ctx.fillRect(standCenter - 14, y - 174, 28, 7);

    // Small anvil / hammer block silhouette on left of bench
    ctx.fillStyle = FORGE_PALETTE.ironMid;
    ctx.fillRect(x + 36, y - 22, 54, 22);
    ctx.fillStyle = FORGE_PALETTE.ironRim;
    ctx.fillRect(x + 28, y - 30, 70, 9);

    // Coiled copper wire / caliper prop on right of bench
    ctx.strokeStyle = FORGE_PALETTE.copper;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(x + width - 64, y - 14, 14, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(x + width - 58, y - 12, 11, 0, Math.PI * 2);
    ctx.stroke();

    ctx.restore();
  }
}
