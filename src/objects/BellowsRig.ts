import { FORGE_PALETTE } from '../assets/ForgePalette';
import { GameObject } from './GameObject';

export class BellowsRig implements GameObject {
  public readonly id = 'bellows-assembly';
  public x: number;
  public y: number;
  public width: number;
  public height: number;
  public readonly layer = 2;

  private swayAngle = 0;
  private breathScale = 1;

  constructor(x = 368, y = 162, width = 174, height = 146) {
    this.x = x;
    this.y = y;
    this.width = width;
    this.height = height;
  }

  public update(_dt: number, elapsedTime: number, reducedMotion = false): void {
    if (reducedMotion) {
      this.swayAngle = 0;
      this.breathScale = 1;
      return;
    }
    this.swayAngle = Math.sin(elapsedTime * 1.15) * 0.04;
    this.breathScale = 1 + Math.sin(elapsedTime * 1.35) * 0.065;
  }

  public render(ctx: CanvasRenderingContext2D): void {
    const { x, y, width, height } = this;
    ctx.save();

    // Iron air-blast nozzle duct dropping left into Furnace tuyere
    ctx.strokeStyle = FORGE_PALETTE.ironMid;
    ctx.lineWidth = 12;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(x + 28, y + 66);
    ctx.lineTo(x + 4, y + 66);
    ctx.lineTo(x + 4, y + 248);
    ctx.lineTo(x - 16, y + 248);
    ctx.stroke();

    ctx.strokeStyle = FORGE_PALETTE.copper;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(x + 4, y + 185);
    ctx.lineTo(x + 4, y + 248);
    ctx.lineTo(x - 16, y + 248);
    ctx.stroke();

    // Overhead timber mounting crossbeam
    ctx.fillStyle = FORGE_PALETTE.timberMid;
    ctx.fillRect(x + 8, y + 4, width - 16, 16);
    ctx.fillStyle = FORGE_PALETTE.ironMid;
    ctx.fillRect(x + 18, y, 16, 24);
    ctx.fillRect(x + width - 34, y, 16, 24);

    // Pleated leather & oak bellows body with subtle breathing expansion
    const bx = x + 26;
    const by = y + 24;
    const bw = width - 48;
    const baseBh = height - 62;
    const bh = baseBh * this.breathScale;

    ctx.beginPath();
    ctx.moveTo(bx, by + 20);
    ctx.lineTo(bx + bw, by);
    ctx.lineTo(bx + bw, by + bh);
    ctx.lineTo(bx, by + bh - 16);
    ctx.closePath();

    const leatherGrad = ctx.createLinearGradient(bx, by, bx, by + bh);
    leatherGrad.addColorStop(0, '#2F1F16');
    leatherGrad.addColorStop(0.55, '#201510');
    leatherGrad.addColorStop(1, '#150F0C');
    ctx.fillStyle = leatherGrad;
    ctx.fill();
    ctx.strokeStyle = FORGE_PALETTE.timberEdge;
    ctx.lineWidth = 3;
    ctx.stroke();

    // Pleat fold lines & brass corner studs
    ctx.strokeStyle = FORGE_PALETTE.ironRim;
    ctx.lineWidth = 1.5;
    for (let i = 1; i <= 4; i++) {
      const rx = bx + (bw / 5) * i;
      ctx.beginPath();
      ctx.moveTo(rx, by + 7);
      ctx.lineTo(rx, by + bh - 7);
      ctx.stroke();
    }

    ctx.fillStyle = FORGE_PALETTE.bronze;
    ctx.fillRect(bx + bw - 8, by - 3, 12, bh + 6);

    // Hanging draft pull chain with gentle idle sway
    ctx.save();
    ctx.translate(x + width - 22, by + bh - 4);
    ctx.rotate(this.swayAngle);
    ctx.strokeStyle = FORGE_PALETTE.ironRim;
    ctx.lineWidth = 2.5;
    for (let ly = 0; ly < 60; ly += 9) {
      ctx.strokeRect(-2.5, ly, 5, 6);
    }
    ctx.fillStyle = FORGE_PALETTE.copperBright;
    ctx.beginPath();
    ctx.arc(0, 66, 7, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    ctx.restore();
  }
}
