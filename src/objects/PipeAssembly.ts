import { FORGE_PALETTE } from '../assets/ForgePalette';
import { BarometricSimulationSnapshot } from '../barometric/BarometricSimulation';
import { BarometricTubeSnapshot } from '../barometric/BarometricTube';
import { clamp } from '../utils/math';
import { GameObject } from './GameObject';

export class PipeAssembly implements GameObject {
  public readonly id = 'barometric-tubes';
  public x: number;
  public y: number;
  public width: number;
  public height: number;
  public readonly layer = 1;

  private readonly pipeStartX: number;
  private readonly pipeEndX: number;
  private readonly gaugeCenterX: number;
  private readonly gaugeCenterY: number;

  private elapsedTime = 0;
  private reducedMotion = false;
  private barometric: BarometricSimulationSnapshot | null = null;

  constructor(
    x = 552,
    y = 168,
    width = 158,
    height = 220,
    options?: {
      pipeStartX?: number;
      pipeEndX?: number;
      gaugeCenterX?: number;
      gaugeCenterY?: number;
    },
  ) {
    this.x = x;
    this.y = y;
    this.width = width;
    this.height = height;
    this.pipeStartX = options?.pipeStartX ?? 352;
    this.pipeEndX = options?.pipeEndX ?? x + width + 184;
    this.gaugeCenterX = options?.gaugeCenterX ?? 784;
    this.gaugeCenterY = options?.gaugeCenterY ?? 256;
  }

  public update(
    _dt: number,
    elapsedTime: number,
    reducedMotion = false,
    barometricSnapshot?: BarometricSimulationSnapshot,
  ): void {
    this.elapsedTime = elapsedTime;
    this.reducedMotion = reducedMotion;
    this.barometric = barometricSnapshot ?? null;
  }

  public render(ctx: CanvasRenderingContext2D): void {
    const { x, y, width, height } = this;
    const steamEnergy = this.barometric ? this.barometric.maxSteamIntensity : 0.12;
    const vibY = this.reducedMotion
      ? 0
      : Math.sin(this.elapsedTime * 19) * (0.35 + steamEnergy * 0.45);
    const needleSwing = this.reducedMotion
      ? 0
      : Math.sin(this.elapsedTime * 1.8) * 0.14 + Math.sin(this.elapsedTime * 6.4) * 0.03;

    ctx.save();

    // Overhead copper & iron piping spanning furnace, barometric columns, pressure gauge, and gears
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    ctx.strokeStyle = 'rgba(0, 0, 0, 0.48)';
    ctx.lineWidth = 14;
    ctx.beginPath();
    ctx.moveTo(this.pipeStartX + 2, y + 66);
    ctx.lineTo(this.pipeEndX + 1, y + 66);
    ctx.stroke();

    ctx.strokeStyle = FORGE_PALETTE.agedCopper;
    ctx.lineWidth = 10;
    ctx.beginPath();
    ctx.moveTo(this.pipeStartX, y + 62 + vibY);
    ctx.lineTo(this.pipeEndX, y + 62 + vibY);
    ctx.stroke();

    // Heat distribution manifold rising into the 3 Barometric Tubes
    ctx.strokeStyle = FORGE_PALETTE.copper;
    ctx.lineWidth = 8;
    ctx.beginPath();
    ctx.moveTo(x + 22, y + 62 + vibY);
    ctx.lineTo(x + 22, y + height - 16);
    ctx.lineTo(x + width - 16, y + height - 16);
    ctx.lineTo(x + width - 16, y + 62 + vibY);
    ctx.stroke();

    // Lower steam conduit linking toward Pressure Gauge & Coupled Gear wall
    ctx.strokeStyle = FORGE_PALETTE.ironMid;
    ctx.lineWidth = 8;
    ctx.beginPath();
    ctx.moveTo(x + width - 10, y + 122 + vibY * 0.6);
    ctx.lineTo(Math.max(this.pipeEndX, this.gaugeCenterX + 52), y + 122 + vibY * 0.6);
    ctx.stroke();

    // Brass pipe flange collars
    const drawFlange = (fx: number, fy: number): void => {
      ctx.fillStyle = FORGE_PALETTE.bronzeLight;
      ctx.fillRect(fx - 4, fy - 9, 8, 18);
    };
    drawFlange(Math.round((this.pipeStartX + x) * 0.5), y + 62 + vibY);
    drawFlange(x + 12, y + 62 + vibY);
    drawFlange(x + width + 24, y + 62 + vibY);
    drawFlange(this.pipeEndX - 32, y + 62 + vibY);

    // Three vertical Barometric Tubes inside iron mounting rack
    const rackX = x + 10;
    const rackY = y + 14;
    const rackW = width - 20;
    const rackH = height - 40;

    ctx.fillStyle = FORGE_PALETTE.ironDark;
    ctx.fillRect(rackX, rackY, rackW, rackH);
    ctx.strokeStyle = FORGE_PALETTE.antiqueBronze;
    ctx.lineWidth = 3;
    ctx.strokeRect(rackX, rackY, rackW, rackH);

    // Header brass bar engraved subtly
    ctx.fillStyle = '#1B1612';
    ctx.fillRect(rackX + 4, rackY + 3, rackW - 8, 9);

    const tubes = this.barometric?.tubes ?? null;
    const centers = [
      rackX + rackW * 0.21,
      rackX + rackW * 0.5,
      rackX + rackW * 0.79,
    ];

    for (let idx = 0; idx < 3; idx++) {
      const tubeSnap: BarometricTubeSnapshot | null = tubes?.[idx] ?? null;
      this.drawBarometricColumn(
        ctx,
        centers[idx],
        rackY,
        rackH,
        tubeSnap,
        idx,
      );
    }

    // Ornate wall-mounted Brass Pressure Gauge station
    const dialX = this.gaugeCenterX;
    const dialY = this.gaugeCenterY;
    const dialR = 38;

    ctx.fillStyle = FORGE_PALETTE.ironDark;
    ctx.fillRect(dialX - 46, dialY - 46, 92, 96);
    ctx.strokeStyle = FORGE_PALETTE.ironMid;
    ctx.lineWidth = 2;
    ctx.strokeRect(dialX - 46, dialY - 46, 92, 96);

    ctx.fillStyle = '#181411';
    ctx.beginPath();
    ctx.arc(dialX, dialY, dialR, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = FORGE_PALETTE.bronzeLight;
    ctx.lineWidth = 5;
    ctx.stroke();

    ctx.strokeStyle = 'rgba(231, 185, 138, 0.6)';
    ctx.lineWidth = 1.5;
    for (let t = 0; t <= 8; t++) {
      const a = Math.PI * 0.8 + (t / 8) * Math.PI * 1.4;
      ctx.beginPath();
      ctx.moveTo(dialX + Math.cos(a) * (dialR - 11), dialY + Math.sin(a) * (dialR - 11));
      ctx.lineTo(dialX + Math.cos(a) * (dialR - 5), dialY + Math.sin(a) * (dialR - 5));
      ctx.stroke();
    }

    const needleAngle = -Math.PI * 0.35 + needleSwing;
    ctx.strokeStyle = FORGE_PALETTE.burntOrange;
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(dialX, dialY);
    ctx.lineTo(
      dialX + Math.cos(needleAngle) * (dialR - 9),
      dialY + Math.sin(needleAngle) * (dialR - 9),
    );
    ctx.stroke();

    ctx.fillStyle = FORGE_PALETTE.bronzeLight;
    ctx.beginPath();
    ctx.arc(dialX, dialY, 5, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
  }

  private drawBarometricColumn(
    ctx: CanvasRenderingContext2D,
    tx: number,
    rackY: number,
    rackH: number,
    tube: BarometricTubeSnapshot | null,
    index: number,
  ): void {
    const tubeW = 20;
    const tubeH = rackH - 36;
    const tubeY = rackY + 18;
    const phaseOffset = index * 1.7;

    const fillRatio = tube ? tube.fillRatio : 0.5;
    const tempNorm = tube
      ? clamp((tube.temperatureC - 25) / Math.max(1, tube.boilingPointC - 25), 0, 1)
      : 0.2;
    const bubbleInt = tube ? tube.bubbleIntensity : 0;
    const steamInt = tube ? tube.steamIntensity : 0;
    const valveRatio = tube ? tube.valvePct / 100 : 0.5;
    const isEmpty = tube ? tube.isEmpty : false;
    const isLowWater = tube ? tube.isLowWater : false;

    // Subtle glass interior backing
    ctx.fillStyle = '#0F0D0C';
    ctx.fillRect(tx - tubeW * 0.5, tubeY, tubeW, tubeH);

    // Water column inside transparent glass tube
    if (fillRatio > 0.002) {
      const agitation =
        this.reducedMotion || bubbleInt <= 0.05
          ? 0
          : Math.sin(this.elapsedTime * (7 + bubbleInt * 8) + phaseOffset) *
            (0.8 + bubbleInt * 1.8);
      const colH = clamp(tubeH * fillRatio + agitation, 3, tubeH - 2);
      const colTop = tubeY + tubeH - colH;

      // Temperature-graded water palette (cool slate-cyan -> warm amber-gold -> glowing boiling white-gold)
      const topR = Math.round(56 + tempNorm * 195);
      const topG = Math.round(145 + tempNorm * 72);
      const topB = Math.round(192 - tempNorm * 112);

      const botR = Math.round(28 + tempNorm * 165);
      const botG = Math.round(92 + tempNorm * 58);
      const botB = Math.round(148 - tempNorm * 110);

      const fluidGrad = ctx.createLinearGradient(tx, colTop, tx, tubeY + tubeH);
      fluidGrad.addColorStop(0, `rgba(${topR}, ${topG}, ${topB}, ${0.78 + tempNorm * 0.16})`);
      fluidGrad.addColorStop(1, `rgba(${botR}, ${botG}, ${botB}, 0.88)`);
      ctx.fillStyle = fluidGrad;
      ctx.fillRect(tx - tubeW * 0.5 + 2.5, colTop, tubeW - 5, colH);

      // Meniscus bright rim
      ctx.fillStyle =
        tempNorm > 0.85
          ? 'rgba(255, 236, 179, 0.85)'
          : 'rgba(186, 230, 253, 0.65)';
      ctx.fillRect(tx - tubeW * 0.5 + 2.5, colTop, tubeW - 5, 2);

      // Rising boiling bubbles inside water column
      if (bubbleInt > 0.06) {
        const bubbleCount = Math.max(2, Math.round(bubbleInt * 7));
        ctx.fillStyle = 'rgba(255, 248, 225, 0.78)';
        for (let b = 0; b < bubbleCount; b++) {
          const seed = index * 13 + b * 7.3;
          const speed = 18 + bubbleInt * 32 + (b % 3) * 6;
          const progress = this.reducedMotion
            ? (b + 0.5) / bubbleCount
            : ((this.elapsedTime * speed + seed * 11) % Math.max(8, colH - 4)) /
              Math.max(8, colH - 4);
          const bx = tx + Math.sin(seed + progress * 6) * (tubeW * 0.24);
          const by = tubeY + tubeH - 3 - progress * Math.max(4, colH - 6);
          const br = 1.1 + (b % 2) * 0.65;
          ctx.beginPath();
          ctx.arc(bx, by, br, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    }

    // Low-water threshold tick mark in crimson/amber on glass wall
    const lowLineY = tubeY + tubeH * (1 - 80 / 500);
    ctx.strokeStyle = isLowWater || isEmpty ? 'rgba(239, 68, 68, 0.9)' : 'rgba(231, 185, 138, 0.35)';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(tx - tubeW * 0.5 + 1, lowLineY);
    ctx.lineTo(tx - 1, lowLineY);
    ctx.stroke();

    // Etched brass graduation ticks
    ctx.strokeStyle = 'rgba(231, 185, 138, 0.35)';
    ctx.lineWidth = 1;
    for (let ty = tubeY + 10; ty < tubeY + tubeH - 8; ty += 12) {
      ctx.beginPath();
      ctx.moveTo(tx + 2, ty);
      ctx.lineTo(tx + 6, ty);
      ctx.stroke();
    }

    // Glass tube frame & vertical specular sheen
    ctx.strokeStyle = isEmpty
      ? '#EF4444'
      : isLowWater
        ? '#F59E0B'
        : FORGE_PALETTE.ironRim;
    ctx.lineWidth = isEmpty || isLowWater ? 2 : 1.75;
    ctx.strokeRect(tx - tubeW * 0.5, tubeY, tubeW, tubeH);

    ctx.fillStyle = 'rgba(255, 245, 232, 0.16)';
    ctx.fillRect(tx - tubeW * 0.5 + 2.5, tubeY + 3, 2.5, tubeH - 6);

    // Top vented brass cap & bottom heat coupler
    const isAlpineAltitude = Boolean(
      this.barometric && this.barometric.theoreticalBoilingPointC < 94,
    );
    ctx.fillStyle = FORGE_PALETTE.copper;
    ctx.fillRect(tx - tubeW * 0.5 - 2, tubeY - 5, tubeW + 4, 6);
    ctx.fillRect(tx - tubeW * 0.5 - 2, tubeY + tubeH - 1, tubeW + 4, 6);

    // Subtle alpine frost rim when column is still cold at high altitude
    if (isAlpineAltitude && (!tube || tube.temperatureC < 32)) {
      ctx.fillStyle = 'rgba(186, 230, 253, 0.42)';
      ctx.fillRect(tx - tubeW * 0.5 - 1, tubeY - 5, tubeW + 2, 2);
      ctx.fillRect(tx - tubeW * 0.5 + 1, tubeY + 2, 2, tubeH * 0.35);
    }

    // Escaping steam wisps from top atmospheric vent
    if (steamInt > 0.08) {
      const puffCount = this.reducedMotion ? 1 : isAlpineAltitude ? 4 : 3;
      for (let s = 0; s < puffCount; s++) {
        const cycle = this.reducedMotion
          ? 0.45
          : ((this.elapsedTime * (0.75 + steamInt * 0.65) + s * (1 / puffCount) + index * 0.19) % 1);
        const sy = tubeY - 7 - cycle * (isAlpineAltitude ? 34 : 28);
        const sx = tx + (this.reducedMotion ? 0 : Math.sin(cycle * 5 + index) * 4);
        const sr = 3.2 + cycle * (4.5 + steamInt * (isAlpineAltitude ? 3.8 : 3));
        const alpha = (1 - cycle) * (isAlpineAltitude ? 0.46 : 0.38) * steamInt;
        ctx.fillStyle = `rgba(241, 245, 249, ${alpha.toFixed(3)})`;
        ctx.beginPath();
        ctx.arc(sx, sy, sr, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // Individual brass heat control valve indicator beneath tube
    const valveY = tubeY + tubeH + 11;
    ctx.fillStyle = isEmpty ? '#7F1D1D' : valveRatio > 0.02 ? FORGE_PALETTE.bronzeLight : '#57534E';
    ctx.beginPath();
    ctx.arc(tx, valveY, 5.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#1C1917';
    ctx.lineWidth = 1.5;
    const handleAngle = -Math.PI * 0.75 + valveRatio * Math.PI * 1.5;
    ctx.beginPath();
    ctx.moveTo(tx, valveY);
    ctx.lineTo(tx + Math.cos(handleAngle) * 5, valveY + Math.sin(handleAngle) * 5);
    ctx.stroke();
  }
}
