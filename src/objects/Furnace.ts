import { FORGE_PALETTE } from '../assets/ForgePalette';
import { AirflowBand } from '../heat/AirflowConfiguration';
import { FurnaceOperatingState } from '../heat/FurnaceState';
import { hexToRgba } from '../utils/color';
import { clamp } from '../utils/math';
import { GameObject } from './GameObject';

export interface FurnaceThermalVisual {
  temperatureC: number;
  ambientTemperatureC: number;
  maxTemperatureC: number;
  operatingState: FurnaceOperatingState;
  isLit: boolean;
  fuelRatio: number;
  effectiveAirflowPct?: number;
  airflowBand?: AirflowBand;
  draftOpeningPct?: number;
  ductPulse?: number;
}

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

  private thermalState: FurnaceOperatingState = 'stable';
  private isLit = true;
  private heatFactor = 0.85;
  private fuelRatio = 0.7;
  private effectiveAirflowPct = 40;
  private airflowBand: AirflowBand = 'moderate';
  private draftOpeningPct = 100;
  private ductPulse = 0;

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

  public update(
    dt: number,
    elapsedTime: number,
    reducedMotion = false,
    thermalVisual?: FurnaceThermalVisual,
  ): void {
    this.reducedMotion = reducedMotion;
    this.pulsePhase = elapsedTime;
    this.flareBoost = Math.max(0, this.flareBoost - dt * 0.42);

    if (thermalVisual) {
      this.thermalState = thermalVisual.operatingState;
      this.isLit = thermalVisual.isLit;
      this.fuelRatio = clamp(thermalVisual.fuelRatio, 0, 1);
      this.effectiveAirflowPct = clamp(thermalVisual.effectiveAirflowPct ?? 40, 0, 100);
      this.airflowBand = thermalVisual.airflowBand ?? 'moderate';
      this.draftOpeningPct = clamp(thermalVisual.draftOpeningPct ?? 100, 0, 100);
      this.ductPulse = clamp(thermalVisual.ductPulse ?? 0, 0, 1);

      const norm = clamp(
        (thermalVisual.temperatureC - thermalVisual.ambientTemperatureC) / 975,
        0,
        1.25,
      );
      this.heatFactor = norm;

      if (this.thermalState === 'cold' && !this.isLit && norm <= 0.01) {
        this.glowIntensity = 0.04;
        return;
      }

      const airflowGlowScale = this.isLit
        ? clamp(0.72 + (this.effectiveAirflowPct / 100) * 0.45, 0.68, 1.18)
        : 1.0;

      const baseGlow = this.isLit
        ? clamp((0.24 + norm * 0.82) * airflowGlowScale, 0.2, 1.32)
        : clamp(0.04 + norm * 0.68, 0.04, 0.75);

      if (reducedMotion) {
        this.glowIntensity = baseGlow + this.flareBoost * (this.isLit ? 0.45 : 0.15);
        return;
      }

      const flickerScale = this.isLit
        ? (0.07 + norm * 0.045) * (0.8 + (this.effectiveAirflowPct / 100) * 0.55)
        : norm * 0.04;
      const waveA = Math.sin(this.pulsePhase * 2.2) * flickerScale * 0.55;
      const waveB = Math.sin(this.pulsePhase * 5.7 + 1.1) * flickerScale * 0.32;
      const waveC = Math.sin(this.pulsePhase * 9.3 + 0.4) * flickerScale * 0.18;
      this.glowIntensity = Math.max(
        0.04,
        baseGlow +
          waveA +
          waveB +
          waveC +
          (this.flareBoost + this.ductPulse * 0.25) * (this.isLit ? 0.65 : 0.2),
      );
      return;
    }

    // Default decorative hearth animation for MainMenu preview
    this.thermalState = 'stable';
    this.isLit = true;
    this.heatFactor = 0.85;
    this.fuelRatio = 0.7;
    this.effectiveAirflowPct = 40;
    this.airflowBand = 'moderate';
    this.draftOpeningPct = 100;
    this.ductPulse = 0;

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
    const heat = this.heatFactor;
    const isOverheating = this.thermalState === 'overheating';

    ctx.save();

    // Animated furnace drop shadow cast onto stone masonry & floor
    const shadowStretch = Math.max(0, this.glowIntensity - 0.5) * 14;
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
    ctx.strokeStyle = isOverheating ? '#D94A1E' : FORGE_PALETTE.ironRim;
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

    // Inner combustion chamber scaled by thermal intensity
    const chamberGrad = ctx.createRadialGradient(
      centerX,
      archY + archH - 20,
      14,
      centerX,
      archY + archH * 0.52,
      archW * 0.74,
    );
    const coreAlpha = clamp(this.glowIntensity, 0, 1);
    const midAlpha = clamp(this.glowIntensity * 0.92, 0.04, 0.96);
    const rimAlpha = clamp(this.glowIntensity * 0.78, 0.04, 0.85);

    if (this.thermalState === 'cold' && heat <= 0.02) {
      chamberGrad.addColorStop(0, '#1A1614');
      chamberGrad.addColorStop(0.55, '#12100E');
      chamberGrad.addColorStop(1, '#0B0A09');
    } else {
      chamberGrad.addColorStop(
        0,
        hexToRgba(isOverheating ? '#FFF5D6' : FORGE_PALETTE.hearthWhite, coreAlpha),
      );
      chamberGrad.addColorStop(
        0.34,
        hexToRgba(isOverheating ? '#FF9D2E' : FORGE_PALETTE.amberGlow, midAlpha),
      );
      chamberGrad.addColorStop(0.7, hexToRgba(FORGE_PALETTE.burntOrange, rimAlpha));
      chamberGrad.addColorStop(1, '#1A0B05');
    }
    ctx.fillStyle = chamberGrad;
    ctx.fill();

    ctx.save();
    ctx.clip();

    // Animated dynamic multi-tongue flames inside firebox when lit
    if (this.isLit) {
      this.renderAnimatedFlames(ctx, centerX, archY + archH - 18, archW);
    }

    // Coal bed mounds at base of arch (reflects both fuel load and temperature glow)
    const coalBaseY = archY + archH - 15;
    const emberHeat = clamp(heat, 0, 1.15);
    const showLoadedCoals = this.fuelRatio > 0 || emberHeat > 0.02;
    const coalCount = showLoadedCoals ? Math.max(5, Math.round(5 + this.fuelRatio * 5)) : 4;
    for (let i = 0; i < coalCount; i++) {
      const denom = Math.max(1, coalCount - 1);
      const cx = archX + 14 + i * ((archW - 28) / denom);
      const bob =
        this.reducedMotion || !this.isLit
          ? 0
          : Math.sin(i * 1.9 + this.pulsePhase * 1.8) * (1.2 + emberHeat * 1.5);
      const cy = coalBaseY + bob;
      const r = 10 + (i % 3) * 3.5 + this.fuelRatio * 2.5;
      const coalGrad = ctx.createRadialGradient(cx, cy - 3, 2, cx, cy, r);
      if (emberHeat <= 0.02 && !this.isLit) {
        coalGrad.addColorStop(0, this.fuelRatio > 0 ? '#322D2A' : '#1E1B19');
        coalGrad.addColorStop(0.6, '#171412');
        coalGrad.addColorStop(1, '#0C0B0A');
      } else {
        const coreColor =
          emberHeat > 0.72
            ? FORGE_PALETTE.hearthWhite
            : emberHeat > 0.28
              ? FORGE_PALETTE.emberHot
              : FORGE_PALETTE.burntOrange;
        coalGrad.addColorStop(0, hexToRgba(coreColor, clamp(0.35 + emberHeat * 0.7, 0.2, 1)));
        coalGrad.addColorStop(0.45, hexToRgba(FORGE_PALETTE.burntOrange, clamp(0.28 + emberHeat * 0.65, 0.15, 0.95)));
        coalGrad.addColorStop(1, '#1C0D07');
      }
      ctx.fillStyle = coalGrad;
      ctx.beginPath();
      ctx.arc(cx, cy, r, 0, Math.PI * 2);
      ctx.fill();
    }

    // Iron firebox grate bars
    ctx.fillStyle = '#14100E';
    for (let gx = archX + 18; gx <= archX + archW - 18; gx += 21) {
      ctx.fillRect(gx - 2, archY + archH - 44, 4, 44);
    }
    ctx.fillRect(archX, archY + archH - 22, archW, 5);
    ctx.restore();

    // Arch keystone iron frame + heat/overheating rim
    ctx.strokeStyle = FORGE_PALETTE.ironMid;
    ctx.lineWidth = 8;
    ctx.stroke();
    ctx.strokeStyle = isOverheating
      ? hexToRgba('#EF4444', this.reducedMotion ? 0.72 : 0.56 + Math.sin(this.pulsePhase * 4.5) * 0.18)
      : hexToRgba(FORGE_PALETTE.burntOrange, 0.36 * clamp(this.glowIntensity, 0, 1.2));
    ctx.lineWidth = isOverheating ? 2.8 : 2;
    ctx.stroke();

    // Subtle rising heat shimmer waves above hearth lip when hot (skipped under reducedMotion)
    if (!this.reducedMotion && heat > 0.25) {
      ctx.strokeStyle = hexToRgba(FORGE_PALETTE.emberHot, 0.08 * clamp(heat, 0, 1.1));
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
    // Movable draft shutter plate height tracks draftOpeningPct
    const shutterClosedOffset = Math.round((1 - this.draftOpeningPct / 100) * 14);
    ctx.fillStyle = FORGE_PALETTE.bronze;
    ctx.fillRect(x + width - 26, bodyY + 64 + shutterClosedOffset, 8, 36 - shutterClosedOffset);

    if (this.isLit && this.ductPulse > 0.04 && this.draftOpeningPct > 4) {
      ctx.fillStyle = hexToRgba(
        this.airflowBand === 'excessive' ? '#FB923C' : FORGE_PALETTE.glowingAmber,
        this.ductPulse * 0.42,
      );
      ctx.fillRect(x + width - 12, bodyY + 75, 16, 14);
    }

    ctx.restore();
  }

  private renderAnimatedFlames(
    ctx: CanvasRenderingContext2D,
    centerX: number,
    baseY: number,
    archW: number,
  ): void {
    const t = this.reducedMotion ? 0.5 : this.pulsePhase;
    const airflowScale = clamp(0.62 + (this.effectiveAirflowPct / 100) * 0.85, 0.58, 1.48);
    const heatScale = clamp((0.32 + this.heatFactor * 0.78) * airflowScale, 0.28, 1.45);
    const isExcessiveAir = this.airflowBand === 'excessive';
    const isInsufficientAir = this.airflowBand === 'insufficient';
    const tongues = isInsufficientAir && this.heatFactor < 0.25 ? 3 : 5;
    const isOverheating = this.thermalState === 'overheating';
    const swaySpeedBoost = 1 + (this.effectiveAirflowPct / 100) * 0.65;

    for (let i = 0; i < tongues; i++) {
      const spread = (i - (tongues - 1) * 0.5) * (archW * 0.14);
      const sway = this.reducedMotion
        ? 0
        : Math.sin(t * (3.2 + i * 0.65) * swaySpeedBoost + i * 1.4) *
          (4 + this.heatFactor * 4 + (this.effectiveAirflowPct / 100) * 4);
      const heightBoost = this.reducedMotion
        ? 0
        : Math.cos(t * (4.1 + i * 0.5) * swaySpeedBoost + i) *
          (4 + this.heatFactor * 6 + this.ductPulse * 8);
      const flameH =
        (44 + (i === 2 ? 18 : (i % 2) * 10) + heightBoost) *
        heatScale *
        (0.92 + this.flareBoost * 0.45 + this.ductPulse * 0.18);
      const flameW =
        (13 + (i === 2 ? 7 : 0)) *
        clamp(0.7 + this.heatFactor * 0.3 + (this.effectiveAirflowPct / 100) * 0.14, 0.65, 1.22);

      const fx = centerX + spread;
      const tipX = fx + sway;
      const tipY = baseY - flameH;

      const flameGrad = ctx.createLinearGradient(fx, baseY, tipX, tipY);
      if (isInsufficientAir && !isOverheating) {
        flameGrad.addColorStop(0, 'rgba(245, 158, 82, 0.78)');
        flameGrad.addColorStop(0.5, 'rgba(194, 78, 22, 0.62)');
        flameGrad.addColorStop(1, 'rgba(120, 38, 12, 0)');
      } else if (isOverheating || isExcessiveAir) {
        flameGrad.addColorStop(0, 'rgba(255, 252, 232, 0.98)');
        flameGrad.addColorStop(0.45, 'rgba(251, 146, 60, 0.92)');
        flameGrad.addColorStop(0.8, 'rgba(239, 68, 68, 0.58)');
        flameGrad.addColorStop(1, 'rgba(185, 28, 28, 0)');
      } else {
        flameGrad.addColorStop(0, 'rgba(255, 236, 185, 0.94)');
        flameGrad.addColorStop(0.45, 'rgba(245, 158, 11, 0.82)');
        flameGrad.addColorStop(1, 'rgba(217, 91, 22, 0)');
      }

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
