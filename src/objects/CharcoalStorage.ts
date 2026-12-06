import { FORGE_PALETTE } from '../assets/ForgePalette';
import { clamp } from '../utils/math';
import { GameObject } from './GameObject';

export class CharcoalStorage implements GameObject {
  public readonly id = 'charcoal-storage';
  public x: number;
  public y: number;
  public width: number;
  public height: number;
  public readonly layer = 3;

  private emberDustPhase = 0;
  private fillRatio = 1;

  constructor(x = 372, y = 472, width = 138, height = 124) {
    this.x = x;
    this.y = y;
    this.width = width;
    this.height = height;
  }

  public setFillRatio(ratio: number): void {
    this.fillRatio = clamp(ratio, 0, 1);
  }

  public update(_dt: number, elapsedTime: number): void {
    this.emberDustPhase = elapsedTime;
  }

  public render(ctx: CanvasRenderingContext2D): void {
    const { x, y, width, height } = this;
    ctx.save();

    // Floor contact shadow
    ctx.fillStyle = 'rgba(0, 0, 0, 0.45)';
    ctx.fillRect(x + 6, y + height - 6, width - 8, 9);

    // Heaped charcoal chunks protruding from bin top scaled by fillRatio
    const coalCenterX = x + width * 0.46;
    const coalBaseY = y + 36 + (1 - this.fillRatio) * 14;
    const chunks = [
      [-32, 6, 15],
      [-14, -4, 18],
      [8, -8, 17],
      [26, 2, 14],
      [-4, 8, 16],
      [18, 10, 14],
    ];

    const visibleCount = this.fillRatio <= 0 ? 0 : Math.max(1, Math.ceil(this.fillRatio * chunks.length));
    for (let i = 0; i < visibleCount; i++) {
      const [ox, oy, r] = chunks[i];
      const cx = coalCenterX + ox;
      const cy = coalBaseY + oy * clamp(0.4 + this.fillRatio * 0.6, 0.4, 1);
      const grad = ctx.createRadialGradient(cx - 3, cy - 3, 2, cx, cy, r);
      grad.addColorStop(0, '#36312E');
      grad.addColorStop(0.65, '#191716');
      grad.addColorStop(1, '#0C0B0A');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(cx, cy, r, 0, Math.PI * 2);
      ctx.fill();
    }

    // Subtle warm hearth light reflecting off top charcoal facets when stocked
    if (visibleCount > 0) {
      const sheenAlpha = (0.12 + Math.sin(this.emberDustPhase * 1.9) * 0.03) * clamp(this.fillRatio * 1.2, 0.3, 1);
      ctx.fillStyle = `rgba(217, 91, 22, ${sheenAlpha.toFixed(3)})`;
      ctx.beginPath();
      ctx.arc(coalCenterX - 18, coalBaseY - 2, 8, 0, Math.PI * 2);
      ctx.fill();
    }

    // Heavy timber & iron bunker walls
    const binX = x + 6;
    const binY = y + 34;
    const binW = width - 28;
    const binH = height - 36;

    const woodGrad = ctx.createLinearGradient(binX, binY, binX + binW, binY);
    woodGrad.addColorStop(0, FORGE_PALETTE.timberMid);
    woodGrad.addColorStop(0.55, FORGE_PALETTE.timberDark);
    woodGrad.addColorStop(1, '#1A110C');
    ctx.fillStyle = woodGrad;
    ctx.fillRect(binX, binY, binW, binH);

    // Plank seams
    ctx.strokeStyle = 'rgba(0, 0, 0, 0.5)';
    ctx.lineWidth = 1.5;
    for (let py = binY + 22; py < binY + binH - 8; py += 22) {
      ctx.beginPath();
      ctx.moveTo(binX, py);
      ctx.lineTo(binX + binW, py);
      ctx.stroke();
    }

    // Iron corner strapping & rivets
    ctx.fillStyle = FORGE_PALETTE.ironMid;
    ctx.fillRect(binX - 2, binY, binW + 4, 9);
    ctx.fillRect(binX - 2, binY + binH - 12, binW + 4, 10);
    ctx.fillRect(binX, binY, 10, binH);
    ctx.fillRect(binX + binW - 10, binY, 10, binH);

    ctx.fillStyle = FORGE_PALETTE.bronze;
    for (const rx of [binX + 5, binX + binW - 5]) {
      for (const ry of [binY + 5, binY + binH - 7]) {
        ctx.beginPath();
        ctx.arc(rx, ry, 2, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // Wrought-iron coal scoop shovel leaning on right side of bunker
    const shovelX = x + width - 16;
    ctx.strokeStyle = FORGE_PALETTE.timberEdge;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(shovelX + 6, y + 6);
    ctx.lineTo(shovelX - 4, y + height - 26);
    ctx.stroke();

    ctx.fillStyle = FORGE_PALETTE.ironMid;
    ctx.beginPath();
    ctx.moveTo(shovelX - 12, y + height - 26);
    ctx.lineTo(shovelX + 4, y + height - 26);
    ctx.lineTo(shovelX + 2, y + height - 4);
    ctx.lineTo(shovelX - 14, y + height - 4);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = FORGE_PALETTE.ironRim;
    ctx.lineWidth = 1.5;
    ctx.stroke();

    ctx.restore();
  }
}
