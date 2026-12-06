import { FORGE_PALETTE } from '../assets/ForgePalette';
import { GameObject } from './GameObject';

export class PipeAssembly implements GameObject {
  public readonly id = 'barometric-tubes';
  public x: number;
  public y: number;
  public width: number;
  public height: number;
  public readonly layer = 1;

  private elapsedTime = 0;
  private reducedMotion = false;

  constructor(x = 552, y = 168, width = 158, height = 220) {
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
    const vibY = this.reducedMotion ? 0 : Math.sin(this.elapsedTime * 19) * 0.45;
    const needleSwing = this.reducedMotion ? 0 : Math.sin(this.elapsedTime * 1.8) * 0.14 + Math.sin(this.elapsedTime * 6.4) * 0.03;

    ctx.save();

    // Overhead copper & iron piping spanning furnace, barometric columns, pressure gauge, and gears
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    ctx.strokeStyle = 'rgba(0, 0, 0, 0.48)';
    ctx.lineWidth = 14;
    ctx.beginPath();
    ctx.moveTo(354, y + 66);
    ctx.lineTo(x + width + 185, y + 66);
    ctx.stroke();

    ctx.strokeStyle = FORGE_PALETTE.agedCopper;
    ctx.lineWidth = 10;
    ctx.beginPath();
    ctx.moveTo(352, y + 62 + vibY);
    ctx.lineTo(x + width + 184, y + 62 + vibY);
    ctx.stroke();

    // Secondary copper riser into Barometric Tubes
    ctx.strokeStyle = FORGE_PALETTE.copper;
    ctx.lineWidth = 8;
    ctx.beginPath();
    ctx.moveTo(x + 36, y + 62 + vibY);
    ctx.lineTo(x + 36, y + height - 20);
    ctx.lineTo(x + width - 22, y + height - 20);
    ctx.lineTo(x + width - 22, y + 62 + vibY);
    ctx.stroke();

    // Lower steam conduit linking toward Pressure Gauge & Coupled Gear wall
    ctx.strokeStyle = FORGE_PALETTE.ironMid;
    ctx.lineWidth = 8;
    ctx.beginPath();
    ctx.moveTo(x + width - 10, y + 122 + vibY * 0.6);
    ctx.lineTo(x + width + 255, y + 122 + vibY * 0.6);
    ctx.stroke();

    // Brass pipe flange collars
    const drawFlange = (fx: number, fy: number): void => {
      ctx.fillStyle = FORGE_PALETTE.bronzeLight;
      ctx.fillRect(fx - 4, fy - 9, 8, 18);
    };
    drawFlange(445, y + 62 + vibY);
    drawFlange(x + 12, y + 62 + vibY);
    drawFlange(x + width + 42, y + 62 + vibY);
    drawFlange(x + width + 148, y + 62 + vibY);

    // Twin vertical Barometric Tubes inside iron mounting rack
    const rackX = x + 16;
    const rackY = y + 18;
    const rackW = width - 32;
    const rackH = height - 46;

    ctx.fillStyle = FORGE_PALETTE.ironDark;
    ctx.fillRect(rackX, rackY, rackW, rackH);
    ctx.strokeStyle = FORGE_PALETTE.antiqueBronze;
    ctx.lineWidth = 3;
    ctx.strokeRect(rackX, rackY, rackW, rackH);

    const drawGlassTube = (tx: number, fluidHeightRatio: number, phaseOffset: number): void => {
      const tubeW = 24;
      const tubeH = rackH - 28;
      const tubeY = rackY + 14;

      // Glass interior
      ctx.fillStyle = '#100E0D';
      ctx.fillRect(tx - tubeW * 0.5, tubeY, tubeW, tubeH);

      // Decorative amber barometric fluid column (no real calculation)
      const shimmer = this.reducedMotion ? 0 : Math.sin(this.elapsedTime * 2.1 + phaseOffset) * 3;
      const colH = tubeH * fluidHeightRatio + shimmer;
      const fluidGrad = ctx.createLinearGradient(tx, tubeY + tubeH - colH, tx, tubeY + tubeH);
      fluidGrad.addColorStop(0, 'rgba(245, 158, 11, 0.72)');
      fluidGrad.addColorStop(1, 'rgba(184, 107, 53, 0.85)');
      ctx.fillStyle = fluidGrad;
      ctx.fillRect(tx - tubeW * 0.5 + 3, tubeY + tubeH - colH, tubeW - 6, colH);

      // Etched brass graduation ticks
      ctx.strokeStyle = 'rgba(231, 185, 138, 0.35)';
      ctx.lineWidth = 1;
      for (let ty = tubeY + 10; ty < tubeY + tubeH - 8; ty += 12) {
        ctx.beginPath();
        ctx.moveTo(tx - 6, ty);
        ctx.lineTo(tx - 1, ty);
        ctx.stroke();
      }

      // Glass tube border & highlight streak
      ctx.strokeStyle = FORGE_PALETTE.ironRim;
      ctx.lineWidth = 2;
      ctx.strokeRect(tx - tubeW * 0.5, tubeY, tubeW, tubeH);

      ctx.fillStyle = 'rgba(255, 240, 220, 0.16)';
      ctx.fillRect(tx - tubeW * 0.5 + 3, tubeY + 4, 3, tubeH - 8);

      // Top & bottom brass end caps
      ctx.fillStyle = FORGE_PALETTE.copper;
      ctx.fillRect(tx - tubeW * 0.5 - 3, tubeY - 5, tubeW + 6, 7);
      ctx.fillRect(tx - tubeW * 0.5 - 3, tubeY + tubeH - 2, tubeW + 6, 7);
    };

    drawGlassTube(rackX + rackW * 0.33, 0.56, 0);
    drawGlassTube(rackX + rackW * 0.67, 0.42, 1.8);

    // Ornate wall-mounted Brass Pressure Gauge station (x: 728..840, y: 198..320)
    const dialX = 784;
    const dialY = 256;
    const dialR = 38;

    // Iron mounting backplate
    ctx.fillStyle = FORGE_PALETTE.ironDark;
    ctx.fillRect(dialX - 46, dialY - 46, 92, 96);
    ctx.strokeStyle = FORGE_PALETTE.ironMid;
    ctx.lineWidth = 2;
    ctx.strokeRect(dialX - 46, dialY - 46, 92, 96);

    // Dial face & antique bronze bezel
    ctx.fillStyle = '#181411';
    ctx.beginPath();
    ctx.arc(dialX, dialY, dialR, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = FORGE_PALETTE.bronzeLight;
    ctx.lineWidth = 5;
    ctx.stroke();

    // Scale tick marks around upper arc
    ctx.strokeStyle = 'rgba(231, 185, 138, 0.6)';
    ctx.lineWidth = 1.5;
    for (let t = 0; t <= 8; t++) {
      const a = Math.PI * 0.8 + (t / 8) * Math.PI * 1.4;
      ctx.beginPath();
      ctx.moveTo(dialX + Math.cos(a) * (dialR - 11), dialY + Math.sin(a) * (dialR - 11));
      ctx.lineTo(dialX + Math.cos(a) * (dialR - 5), dialY + Math.sin(a) * (dialR - 5));
      ctx.stroke();
    }

    // Subtly oscillating indicator needle
    const needleAngle = -Math.PI * 0.35 + needleSwing;
    ctx.strokeStyle = FORGE_PALETTE.burntOrange;
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(dialX, dialY);
    ctx.lineTo(dialX + Math.cos(needleAngle) * (dialR - 9), dialY + Math.sin(needleAngle) * (dialR - 9));
    ctx.stroke();

    ctx.fillStyle = FORGE_PALETTE.bronzeLight;
    ctx.beginPath();
    ctx.arc(dialX, dialY, 5, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
  }
}
