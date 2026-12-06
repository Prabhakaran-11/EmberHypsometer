import { FORGE_PALETTE } from '../assets/ForgePalette';
import { hexToRgba } from '../utils/color';
import { GameObject } from './GameObject';

export class Furnace implements GameObject {
  public readonly id = 'furnace-hearth';
  public x: number;
  public y: number;
  public width: number;
  public height: number;
  public readonly layer = 2;

  private pulsePhase = 0;
  private glowIntensity = 0.85;
  private flareBoost = 0;

  constructor(x = 118, y = 230, width = 280, height = 365) {
    this.x = x;
    this.y = y;
    this.width = width;
    this.height = height;
  }

  public triggerFlare(): void {
    this.flareBoost = Math.min(0.45, this.flareBoost + 0.28);
  }

  public getEmberOrigin(): { x: number; y: number } {
    return {
      x: this.x + this.width * 0.5,
      y: this.y + this.height * 0.69,
    };
  }

  public getHearthCenter(): { x: number; y: number } {
    return {
      x: this.x + this.width * 0.5,
      y: this.y + this.height * 0.64,
    };
  }

  public getGlowIntensity(): number {
    return this.glowIntensity;
  }

  public update(dt: number, elapsedTime: number): void {
    this.pulsePhase = elapsedTime;
    this.flareBoost = Math.max(0, this.flareBoost - dt * 0.45);
    const waveA = Math.sin(this.pulsePhase * 2.1) * 0.06;
    const waveB = Math.sin(this.pulsePhase * 5.3 + 1.1) * 0.035;
    this.glowIntensity = 0.82 + waveA + waveB + this.flareBoost;
  }

  public render(ctx: CanvasRenderingContext2D): void {
    const { x, y, width, height } = this;
    const centerX = x + width * 0.5;

    ctx.save();

    // Chimney flue rising to ceiling beam
    const flueW = width * 0.48;
    const flueX = centerX - flueW * 0.5;
    ctx.fillStyle = FORGE_PALETTE.ironDark;
    ctx.fillRect(flueX, 0, flueW, y + 26);

    // Tapered forged-iron hood
    ctx.beginPath();
    ctx.moveTo(flueX - 10, y + 18);
    ctx.lineTo(flueX + flueW + 10, y + 18);
    ctx.lineTo(x + width - 16, y + 118);
    ctx.lineTo(x + 16, y + 118);
    ctx.closePath();
    const hoodGrad = ctx.createLinearGradient(x, y, x + width, y + 120);
    hoodGrad.addColorStop(0, FORGE_PALETTE.ironDark);
    hoodGrad.addColorStop(0.5, FORGE_PALETTE.ironMid);
    hoodGrad.addColorStop(1, '#191716');
    ctx.fillStyle = hoodGrad;
    ctx.fill();
    ctx.strokeStyle = FORGE_PALETTE.ironRim;
    ctx.lineWidth = 2;
    ctx.stroke();

    // Rivets on chimney hood collar
    ctx.fillStyle = FORGE_PALETTE.bronze;
    for (let rx = x + 28; rx <= x + width - 28; rx += 28) {
      ctx.beginPath();
      ctx.arc(rx, y + 110, 3, 0, Math.PI * 2);
      ctx.fill();
    }

    // Main stone masonry furnace body
    const bodyY = y + 118;
    const bodyH = height - 118;
    const bodyGrad = ctx.createLinearGradient(x, bodyY, x + width, bodyY + bodyH);
    bodyGrad.addColorStop(0, FORGE_PALETTE.stoneMid);
    bodyGrad.addColorStop(0.5, FORGE_PALETTE.stoneDark);
    bodyGrad.addColorStop(1, FORGE_PALETTE.sootDeep);
    ctx.fillStyle = bodyGrad;
    ctx.fillRect(x, bodyY, width, bodyH);

    // Stone border trim & hearth ledge
    ctx.strokeStyle = FORGE_PALETTE.mortarDark;
    ctx.lineWidth = 2;
    ctx.strokeRect(x, bodyY, width, bodyH);

    ctx.fillStyle = FORGE_PALETTE.stoneHighlight;
    ctx.fillRect(x - 10, bodyY + bodyH - 28, width + 20, 28);
    ctx.fillStyle = 'rgba(245, 158, 11, 0.14)';
    ctx.fillRect(x - 10, bodyY + bodyH - 28, width + 20, 3);

    // Recessed hearth arch
    const archW = width * 0.62;
    const archH = bodyH * 0.54;
    const archX = centerX - archW * 0.5;
    const archY = bodyY + 46;
    const archRadius = archW * 0.5;

    ctx.beginPath();
    ctx.moveTo(archX, archY + archH);
    ctx.lineTo(archX, archY + archRadius * 0.55);
    ctx.arc(centerX, archY + archRadius * 0.55, archRadius, Math.PI, 0, false);
    ctx.lineTo(archX + archW, archY + archH);
    ctx.closePath();

    // Inner glowing chamber
    const chamberGrad = ctx.createRadialGradient(
      centerX,
      archY + archH - 18,
      14,
      centerX,
      archY + archH * 0.55,
      archW * 0.72,
    );
    chamberGrad.addColorStop(0, hexToRgba(FORGE_PALETTE.hearthWhite, Math.min(1, this.glowIntensity)));
    chamberGrad.addColorStop(0.32, hexToRgba(FORGE_PALETTE.amberGlow, 0.92));
    chamberGrad.addColorStop(0.68, hexToRgba(FORGE_PALETTE.burntOrange, 0.78));
    chamberGrad.addColorStop(1, '#260E05');
    ctx.fillStyle = chamberGrad;
    ctx.fill();

    // Glowing coal bed mounds at base of arch
    ctx.save();
    ctx.clip();
    const coalBaseY = archY + archH - 18;
    for (let i = 0; i < 9; i++) {
      const cx = archX + 14 + i * ((archW - 28) / 8);
      const cy = coalBaseY + Math.sin(i * 1.9 + this.pulsePhase * 1.6) * 3;
      const r = 13 + (i % 3) * 4;
      const coalGrad = ctx.createRadialGradient(cx, cy - 3, 2, cx, cy, r);
      coalGrad.addColorStop(0, FORGE_PALETTE.hearthWhite);
      coalGrad.addColorStop(0.45, FORGE_PALETTE.burntOrange);
      coalGrad.addColorStop(1, '#2B1107');
      ctx.fillStyle = coalGrad;
      ctx.beginPath();
      ctx.arc(cx, cy, r, 0, Math.PI * 2);
      ctx.fill();
    }

    // Iron firebox grate bars
    ctx.fillStyle = '#181311';
    for (let gx = archX + 20; gx <= archX + archW - 20; gx += 22) {
      ctx.fillRect(gx - 2, archY + archH - 42, 4, 42);
    }
    ctx.fillRect(archX, archY + archH - 22, archW, 5);
    ctx.restore();

    // Arch keystone surround ring
    ctx.strokeStyle = FORGE_PALETTE.ironMid;
    ctx.lineWidth = 8;
    ctx.stroke();
    ctx.strokeStyle = hexToRgba(FORGE_PALETTE.burntOrange, 0.35);
    ctx.lineWidth = 2;
    ctx.stroke();

    // Side draft damper plate (placeholder lever mount)
    ctx.fillStyle = FORGE_PALETTE.ironMid;
    ctx.fillRect(x + width - 38, bodyY + 84, 24, 58);
    ctx.fillStyle = FORGE_PALETTE.bronze;
    ctx.fillRect(x + width - 30, bodyY + 94, 8, 38);

    ctx.restore();
  }
}
