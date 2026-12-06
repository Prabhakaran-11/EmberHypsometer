import { FORGE_PALETTE } from '../assets/ForgePalette';
import { hexToRgba } from '../utils/color';
import { GameObject } from './GameObject';

export class Furnace implements GameObject {
  public readonly id = 'cinder-hearth';
  public x: number;
  public y: number;
  public width: number;
  public height: number;
  public readonly layer = 2;

  private pulsePhase = 0;
  private glowIntensity = 0.86;
  private flareBoost = 0;
  private reducedMotion = false;

  constructor(x = 92, y = 222, width = 266, height = 374) {
    this.x = x;
    this.y = y;
    this.width = width;
    this.height = height;
  }

  public triggerFlare(): void {
    this.flareBoost = Math.min(0.55, this.flareBoost + 0.34);
  }

  public getEmberOrigin(): { x: number; y: number } {
    return {
      x: this.x + this.width * 0.5,
      y: this.y + this.height * 0.67,
    };
  }

  public getHearthCenter(): { x: number; y: number } {
    return {
      x: this.x + this.width * 0.5,
      y: this.y + this.height * 0.63,
    };
  }

  public getGlowIntensity(): number {
    return this.glowIntensity;
  }

  public update(dt: number, elapsedTime: number, reducedMotion = false): void {
    this.reducedMotion = reducedMotion;
    this.pulsePhase = elapsedTime;
    this.flareBoost = Math.max(0, this.flareBoost - dt * 0.42);
    if (reducedMotion) {
      this.glowIntensity = 0.86 + this.flareBoost * 0.5;
      return;
    }
    const waveA = Math.sin(this.pulsePhase * 2.2) * 0.07;
    const waveB = Math.sin(this.pulsePhase * 5.7 + 1.1) * 0.04;
    const waveC = Math.sin(this.pulsePhase * 9.3 + 0.4) * 0.02;
    this.glowIntensity = 0.84 + waveA + waveB + waveC + this.flareBoost;
  }

  public render(ctx: CanvasRenderingContext2D): void {
    const { x, y, width, height } = this;
    const centerX = x + width * 0.5;

    ctx.save();

    // Animated furnace drop shadow cast onto stone masonry & floor
    const shadowStretch = (this.glowIntensity - 0.84) * 18;
    ctx.fillStyle = 'rgba(0, 0, 0, 0.42)';
    ctx.fillRect(x - 14 - shadowStretch * 0.3, y + 124, 14, height - 124);
    ctx.fillRect(x + width, y + 124, 16 + shadowStretch * 0.4, height - 124);

    // Chimney flue rising to ceiling beam
    const flueW = width * 0.48;
    const flueX = centerX - flueW * 0.5;
    ctx.fillStyle = FORGE_PALETTE.ironDark;
    ctx.fillRect(flueX, 0, flueW, y + 26);

    // Iron flue banding collars
    ctx.fillStyle = FORGE_PALETTE.ironMid;
    ctx.fillRect(flueX - 4, 62, flueW + 8, 10);
    ctx.fillRect(flueX - 4, 148, flueW + 8, 10);

    // Tapered forged-iron hood
    ctx.beginPath();
    ctx.moveTo(flueX - 12, y + 18);
    ctx.lineTo(flueX + flueW + 12, y + 18);
    ctx.lineTo(x + width - 14, y + 118);
    ctx.lineTo(x + 14, y + 118);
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

    // Brass rivets on chimney hood collar
    ctx.fillStyle = FORGE_PALETTE.bronzeLight;
    for (let rx = x + 26; rx <= x + width - 26; rx += 26) {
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

    // Stone block horizontal coursing lines on furnace body
    ctx.strokeStyle = 'rgba(10, 9, 8, 0.55)';
    ctx.lineWidth = 2;
    ctx.strokeRect(x, bodyY, width, bodyH);
    for (let sy = bodyY + 42; sy < bodyY + bodyH - 36; sy += 42) {
      ctx.beginPath();
      ctx.moveTo(x, sy);
      ctx.lineTo(x + width, sy);
      ctx.stroke();
    }

    // Hearth apron stone ledge
    ctx.fillStyle = FORGE_PALETTE.stoneHighlight;
    ctx.fillRect(x - 10, bodyY + bodyH - 28, width + 20, 28);
    ctx.fillStyle = hexToRgba(FORGE_PALETTE.amberGlow, 0.22 * this.glowIntensity);
    ctx.fillRect(x - 10, bodyY + bodyH - 28, width + 20, 4);

    // Recessed hearth firebox arch
    const archW = width * 0.64;
    const archH = bodyH * 0.56;
    const archX = centerX - archW * 0.5;
    const archY = bodyY + 40;
    const archRadius = archW * 0.5;

    ctx.beginPath();
    ctx.moveTo(archX, archY + archH);
    ctx.lineTo(archX, archY + archRadius * 0.55);
    ctx.arc(centerX, archY + archRadius * 0.55, archRadius, Math.PI, 0, false);
    ctx.lineTo(archX + archW, archY + archH);
    ctx.closePath();

    // Inner glowing combustion chamber
    const chamberGrad = ctx.createRadialGradient(
      centerX,
      archY + archH - 20,
      14,
      centerX,
      archY + archH * 0.52,
      archW * 0.74,
    );
    chamberGrad.addColorStop(0, hexToRgba(FORGE_PALETTE.hearthWhite, Math.min(1, this.glowIntensity)));
    chamberGrad.addColorStop(0.32, hexToRgba(FORGE_PALETTE.amberGlow, 0.94));
    chamberGrad.addColorStop(0.68, hexToRgba(FORGE_PALETTE.burntOrange, 0.8));
    chamberGrad.addColorStop(1, '#220C04');
    ctx.fillStyle = chamberGrad;
    ctx.fill();

    ctx.save();
    ctx.clip();

    // Animated dynamic multi-tongue flames inside firebox
    this.renderAnimatedFlames(ctx, centerX, archY + archH - 18, archW);

    // Glowing coal bed mounds at base of arch
    const coalBaseY = archY + archH - 15;
    for (let i = 0; i < 10; i++) {
      const cx = archX + 12 + i * ((archW - 24) / 9);
      const bob = this.reducedMotion ? 0 : Math.sin(i * 1.9 + this.pulsePhase * 1.8) * 2.5;
      const cy = coalBaseY + bob;
      const r = 12 + (i % 3) * 4;
      const coalGrad = ctx.createRadialGradient(cx, cy - 3, 2, cx, cy, r);
      coalGrad.addColorStop(0, FORGE_PALETTE.hearthWhite);
      coalGrad.addColorStop(0.42, FORGE_PALETTE.burntOrange);
      coalGrad.addColorStop(1, '#250E05');
      ctx.fillStyle = coalGrad;
      ctx.beginPath();
      ctx.arc(cx, cy, r, 0, Math.PI * 2);
      ctx.fill();
    }

    // Iron firebox grate bars & animated bar shadow
    ctx.fillStyle = '#14100E';
    for (let gx = archX + 18; gx <= archX + archW - 18; gx += 21) {
      ctx.fillRect(gx - 2, archY + archH - 44, 4, 44);
    }
    ctx.fillRect(archX, archY + archH - 22, archW, 5);
    ctx.restore();

    // Arch keystone iron frame
    ctx.strokeStyle = FORGE_PALETTE.ironMid;
    ctx.lineWidth = 8;
    ctx.stroke();
    ctx.strokeStyle = hexToRgba(FORGE_PALETTE.burntOrange, 0.42 * this.glowIntensity);
    ctx.lineWidth = 2;
    ctx.stroke();

    // Subtle rising heat shimmer waves above hearth lip (skipped under reducedMotion)
    if (!this.reducedMotion) {
      ctx.strokeStyle = hexToRgba(FORGE_PALETTE.emberHot, 0.08 * this.glowIntensity);
      ctx.lineWidth = 2;
      for (let h = 0; h < 3; h++) {
        const hy = archY + 14 - h * 18;
        ctx.beginPath();
        for (let sx = archX + 20; sx <= archX + archW - 20; sx += 12) {
          const offset = Math.sin(sx * 0.08 + this.pulsePhase * 4.5 + h * 1.7) * 2.4;
          if (sx === archX + 20) ctx.moveTo(sx, hy + offset);
          else ctx.lineTo(sx, hy + offset);
        }
        ctx.stroke();
      }
    }

    // Side draft damper plate & tuyere flange receiving air from Bellows Assembly
    ctx.fillStyle = FORGE_PALETTE.ironMid;
    ctx.fillRect(x + width - 34, bodyY + 54, 24, 56);
    ctx.fillStyle = FORGE_PALETTE.copper;
    ctx.fillRect(x + width - 10, bodyY + 72, 16, 20);
    ctx.fillStyle = FORGE_PALETTE.bronze;
    ctx.fillRect(x + width - 26, bodyY + 64, 8, 36);

    ctx.restore();
  }

  private renderAnimatedFlames(
    ctx: CanvasRenderingContext2D,
    centerX: number,
    baseY: number,
    archW: number,
  ): void {
    const t = this.reducedMotion ? 0.5 : this.pulsePhase;
    const tongues = 5;

    for (let i = 0; i < tongues; i++) {
      const spread = (i - (tongues - 1) * 0.5) * (archW * 0.14);
      const sway = this.reducedMotion ? 0 : Math.sin(t * (3.2 + i * 0.65) + i * 1.4) * 9;
      const heightBoost = this.reducedMotion ? 0 : Math.cos(t * (4.1 + i * 0.5) + i) * 11;
      const flameH = (56 + (i === 2 ? 22 : (i % 2) * 12) + heightBoost) * (0.9 + this.flareBoost * 0.5);
      const flameW = 16 + (i === 2 ? 8 : 0);

      const fx = centerX + spread;
      const tipX = fx + sway;
      const tipY = baseY - flameH;

      const flameGrad = ctx.createLinearGradient(fx, baseY, tipX, tipY);
      flameGrad.addColorStop(0, 'rgba(255, 236, 185, 0.92)');
      flameGrad.addColorStop(0.45, 'rgba(245, 158, 11, 0.78)');
      flameGrad.addColorStop(1, 'rgba(217, 91, 22, 0)');

      ctx.fillStyle = flameGrad;
      ctx.beginPath();
      ctx.moveTo(fx - flameW, baseY);
      ctx.quadraticCurveTo(fx - flameW * 0.6, baseY - flameH * 0.55, tipX, tipY);
      ctx.quadraticCurveTo(fx + flameW * 0.6, baseY - flameH * 0.55, fx + flameW, baseY);
      ctx.closePath();
      ctx.fill();
    }
  }
}
