import { FORGE_PALETTE } from '../assets/ForgePalette';
import { BellowsCyclePhase } from '../heat/AirflowState';
import { hexToRgba } from '../utils/color';
import { clamp } from '../utils/math';
import { GameObject } from './GameObject';

export interface BellowsVisualState {
  compressionRatio: number;
  phase: BellowsCyclePhase;
  effectiveAirflowPct: number;
  draftOpeningPct: number;
  ductPulse: number;
  gearAutomated?: boolean;
}

export class BellowsRig implements GameObject {
  public readonly id = 'bellows-assembly';
  public x: number;
  public y: number;
  public width: number;
  public height: number;
  public readonly layer = 2;

  private elapsedTime = 0;
  private reducedMotion = false;
  private swayAngle = 0;
  private breathScale = 1;
  private compressionRatio = 0;
  private handleTiltRad = -0.18;
  private draftOpeningPct = 100;
  private effectiveAirflowPct = 40;
  private ductPulse = 0;
  private phase: BellowsCyclePhase = 'idle';
  private vibrationX = 0;
  private vibrationY = 0;
  private pumpFlare = 0;
  private gearAutomated = false;

  constructor(x = 368, y = 162, width = 174, height = 146) {
    this.x = x;
    this.y = y;
    this.width = width;
    this.height = height;
  }

  public triggerPumpPulse(): void {
    this.pumpFlare = 1;
  }

  public update(
    dt: number,
    elapsedTime: number,
    reducedMotion = false,
    visual?: BellowsVisualState,
  ): void {
    this.elapsedTime = elapsedTime;
    this.reducedMotion = reducedMotion;
    this.pumpFlare = Math.max(0, this.pumpFlare - Math.max(0, dt) * 2.4);

    if (visual) {
      this.compressionRatio = clamp(visual.compressionRatio, 0, 1);
      this.phase = visual.phase;
      this.effectiveAirflowPct = clamp(visual.effectiveAirflowPct, 0, 100);
      this.draftOpeningPct = clamp(visual.draftOpeningPct, 0, 100);
      this.ductPulse = clamp(Math.max(visual.ductPulse, this.pumpFlare * 0.75), 0, 1);
      this.gearAutomated = Boolean(visual.gearAutomated);

      const idleBreath = reducedMotion ? 0 : Math.sin(elapsedTime * 1.35) * 0.025;
      this.breathScale = clamp(1 - this.compressionRatio * 0.34 + idleBreath, 0.62, 1.06);
      this.handleTiltRad = -0.26 + this.compressionRatio * 0.56;
      this.swayAngle = reducedMotion
        ? 0
        : Math.sin(elapsedTime * 1.15) * 0.035 + (this.phase === 'compressing' ? -0.09 : 0);

      if (!reducedMotion && (this.ductPulse > 0.08 || this.effectiveAirflowPct > 65)) {
        const intensity =
          this.ductPulse * 1.4 + Math.max(0, (this.effectiveAirflowPct - 65) / 35) * 0.9;
        this.vibrationX = Math.sin(elapsedTime * 38) * intensity;
        this.vibrationY = Math.cos(elapsedTime * 44) * intensity * 0.6;
      } else {
        this.vibrationX = 0;
        this.vibrationY = 0;
      }
      return;
    }

    // Default decorative breathing animation for MainMenu preview
    this.phase = 'idle';
    this.compressionRatio = 0;
    this.effectiveAirflowPct = 40;
    this.draftOpeningPct = 100;
    this.ductPulse = 0.25;
    this.gearAutomated = false;
    this.vibrationX = 0;
    this.vibrationY = 0;

    if (reducedMotion) {
      this.swayAngle = 0;
      this.breathScale = 1;
      this.handleTiltRad = -0.14;
      return;
    }
    this.swayAngle = Math.sin(elapsedTime * 1.15) * 0.04;
    this.breathScale = 1 + Math.sin(elapsedTime * 1.35) * 0.065;
    this.handleTiltRad = -0.14 + Math.sin(elapsedTime * 1.35) * 0.09;
  }

  public render(ctx: CanvasRenderingContext2D): void {
    const x = this.x + this.vibrationX;
    const y = this.y + this.vibrationY;
    const { width, height } = this;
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

    // Animated airflow pressure pulse glow along tuyere duct
    const flowGlow = clamp(
      (this.effectiveAirflowPct / 100) * 0.35 + this.ductPulse * 0.65,
      0,
      1,
    );
    if (flowGlow > 0.08 && this.draftOpeningPct > 4) {
      ctx.save();
      ctx.strokeStyle = hexToRgba(
        this.effectiveAirflowPct > 80 ? '#FB923C' : FORGE_PALETTE.glowingAmber,
        flowGlow * 0.45,
      );
      ctx.lineWidth = 6;
      ctx.beginPath();
      ctx.moveTo(x + 26, y + 66);
      ctx.lineTo(x + 4, y + 66);
      ctx.lineTo(x + 4, y + 248);
      ctx.lineTo(x - 16, y + 248);
      ctx.stroke();

      if (!this.reducedMotion && this.ductPulse > 0.06) {
        const travel = (this.elapsedTime * 2.8) % 1;
        const pulseY = y + 72 + travel * 172;
        ctx.fillStyle = hexToRgba('#FDE68A', this.ductPulse * 0.85);
        ctx.beginPath();
        ctx.arc(x + 4, pulseY, 4.2, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }

    // Rotating Draft Vent Damper Plate & Lever on vertical tuyere duct
    const damperX = x + 4;
    const damperY = y + 174;
    const damperAngle = ((100 - this.draftOpeningPct) / 100) * (Math.PI * 0.46);
    ctx.save();
    ctx.translate(damperX, damperY);
    ctx.fillStyle = FORGE_PALETTE.ironDark;
    ctx.fillRect(-10, -10, 20, 20);
    ctx.strokeStyle = FORGE_PALETTE.bronzeLight;
    ctx.lineWidth = 1.5;
    ctx.strokeRect(-10, -10, 20, 20);

    // Damper butterfly vane & external lever handle
    ctx.rotate(damperAngle);
    ctx.fillStyle = FORGE_PALETTE.copperBright;
    ctx.fillRect(-2, -13, 4, 26);
    ctx.fillStyle = FORGE_PALETTE.bronzeLight;
    ctx.fillRect(2, -2, 16, 4);
    ctx.beginPath();
    ctx.arc(18, 0, 3.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // Overhead timber mounting crossbeam
    ctx.fillStyle = FORGE_PALETTE.timberMid;
    ctx.fillRect(x + 8, y + 4, width - 16, 16);
    ctx.fillStyle = FORGE_PALETTE.ironMid;
    ctx.fillRect(x + 18, y, 16, 24);
    ctx.fillRect(x + width - 34, y, 16, 24);

    // Pleated leather & oak bellows body with compression & expansion
    const bx = x + 26;
    const by = y + 24;
    const bw = (width - 48) * (1 + this.compressionRatio * 0.05);
    const baseBh = height - 62;
    const bh = baseBh * this.breathScale;

    ctx.beginPath();
    ctx.moveTo(bx, by + 20);
    ctx.lineTo(bx + bw, by);
    ctx.lineTo(bx + bw, by + bh);
    ctx.lineTo(bx, by + bh - 16);
    ctx.closePath();

    const leatherGrad = ctx.createLinearGradient(bx, by, bx, by + bh);
    leatherGrad.addColorStop(0, '#362319');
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

    // Oak & bronze lower compression plate
    ctx.fillStyle = FORGE_PALETTE.bronze;
    ctx.fillRect(bx + bw - 8, by - 3, 12, bh + 6);

    // Pivoting mechanical handle lever + connecting rod linkage
    const pivotX = x + width - 14;
    const pivotY = y + 18;
    ctx.save();
    ctx.translate(pivotX, pivotY);
    ctx.rotate(this.handleTiltRad);
    // Wooden & iron pump lever arm
    ctx.fillStyle = FORGE_PALETTE.ironMid;
    ctx.fillRect(-48, -4, 72, 8);
    ctx.fillStyle = FORGE_PALETTE.timberEdge;
    ctx.fillRect(10, -5, 22, 10);
    ctx.fillStyle = this.gearAutomated ? FORGE_PALETTE.glowingAmber : FORGE_PALETTE.bronzeLight;
    ctx.beginPath();
    ctx.arc(0, 0, this.gearAutomated ? 6.5 : 5, 0, Math.PI * 2);
    ctx.fill();
    if (this.gearAutomated) {
      ctx.strokeStyle = FORGE_PALETTE.copperBright;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(0, 0, 10, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.restore();

    // Vertical linkage rod joining handle end to lower bellows plate
    const leverTipX = pivotX - Math.cos(this.handleTiltRad) * 28;
    const leverTipY = pivotY - Math.sin(this.handleTiltRad) * 28;
    ctx.strokeStyle = FORGE_PALETTE.ironRim;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(leverTipX, leverTipY);
    ctx.lineTo(bx + bw - 2, by + bh);
    ctx.stroke();

    // Hanging draft pull chain tracking bellows motion
    ctx.save();
    ctx.translate(x + width - 22, by + bh - 4);
    ctx.rotate(this.swayAngle);
    ctx.strokeStyle = FORGE_PALETTE.ironRim;
    ctx.lineWidth = 2.5;
    for (let ly = 0; ly < 60; ly += 9) {
      ctx.strokeRect(-2.5, ly, 5, 6);
    }
    ctx.fillStyle =
      this.phase === 'compressing' ? FORGE_PALETTE.glowingAmber : FORGE_PALETTE.copperBright;
    ctx.beginPath();
    ctx.arc(0, 66, 7, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    ctx.restore();
  }
}
