import { FORGE_PALETTE } from '../assets/ForgePalette';
import { MechanicalSimulationSnapshot } from '../mechanics/MechanicalSimulation';
import { hexToRgba } from '../utils/color';
import { GameObject } from './GameObject';

export class GearPlaceholder implements GameObject {
  public readonly id = 'coupled-gear-mechanism';
  public x: number;
  public y: number;
  public width: number;
  public height: number;
  public readonly layer = 2;

  private readonly bellowsTargetX: number;
  private readonly bellowsTargetY: number;

  private mainAngle = 0.15;
  private shaftPhase = 0;
  private elapsedTime = 0;
  private reducedMotion = false;
  private mechSnapshot: MechanicalSimulationSnapshot | null = null;
  private vibrationX = 0;
  private vibrationY = 0;
  private lubricationPulse = 0;

  constructor(
    x = 955,
    y = 252,
    width = 235,
    height = 326,
    options?: {
      bellowsTargetX?: number;
      bellowsTargetY?: number;
    },
  ) {
    this.x = x;
    this.y = y;
    this.width = width;
    this.height = height;
    this.bellowsTargetX = options?.bellowsTargetX ?? 540;
    this.bellowsTargetY = options?.bellowsTargetY ?? 178;
  }

  public triggerLubricationPulse(): void {
    this.lubricationPulse = 1;
  }

  public update(
    dt: number,
    elapsedTime: number,
    reducedMotion = false,
    mechanicalSnapshot?: MechanicalSimulationSnapshot,
  ): void {
    this.elapsedTime = elapsedTime;
    this.reducedMotion = reducedMotion;
    if (this.lubricationPulse > 0) {
      this.lubricationPulse = Math.max(0, this.lubricationPulse - Math.max(0, dt) * 1.4);
    }

    if (mechanicalSnapshot) {
      this.mechSnapshot = mechanicalSnapshot;
      this.shaftPhase = mechanicalSnapshot.outputShaftAngleRad;

      const stressPct = mechanicalSnapshot.stress?.stressPct ?? 0;
      const cond = mechanicalSnapshot.condition?.condition ?? 'Normal';
      const isFaultShake =
        !reducedMotion &&
        (mechanicalSnapshot.operatingStatus === 'jammed' ||
          mechanicalSnapshot.operatingStatus === 'overload' ||
          cond === 'Critical' ||
          cond === 'Jammed' ||
          (mechanicalSnapshot.driveRunning && stressPct >= 50));
      if (isFaultShake) {
        const amp =
          cond === 'Jammed' || mechanicalSnapshot.operatingStatus === 'jammed'
            ? 1.9
            : cond === 'Critical'
              ? 1.5
              : 0.75;
        this.vibrationX = Math.sin(elapsedTime * 54) * amp;
        this.vibrationY = Math.cos(elapsedTime * 48) * amp * 0.7;
      } else {
        this.vibrationX = 0;
        this.vibrationY = 0;
      }
      return;
    }

    this.mechSnapshot = null;
    this.vibrationX = 0;
    this.vibrationY = 0;
    if (reducedMotion) return;
    // Slow environmental rotation for MainMenuPreview fallback
    this.mainAngle = (this.mainAngle + dt * 0.24) % (Math.PI * 2);
    this.shaftPhase = elapsedTime;
  }

  private drawGearWheel(
    ctx: CanvasRenderingContext2D,
    cx: number,
    cy: number,
    radius: number,
    teeth: number,
    angle: number,
    color: string,
    highlightBorder?: string,
  ): void {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(angle);

    const visualTeeth = Math.max(8, Math.min(30, teeth));
    const toothDepth = Math.max(3, Math.min(6.5, radius * 0.16));
    const outerR = radius + toothDepth * 0.55;
    const innerR = Math.max(6, radius - toothDepth * 0.45);

    ctx.beginPath();
    for (let i = 0; i < visualTeeth; i++) {
      const a0 = (i / visualTeeth) * Math.PI * 2;
      const a1 = ((i + 0.26) / visualTeeth) * Math.PI * 2;
      const a2 = ((i + 0.58) / visualTeeth) * Math.PI * 2;
      const a3 = ((i + 0.84) / visualTeeth) * Math.PI * 2;

      if (i === 0) {
        ctx.moveTo(Math.cos(a0) * innerR, Math.sin(a0) * innerR);
      } else {
        ctx.lineTo(Math.cos(a0) * innerR, Math.sin(a0) * innerR);
      }
      ctx.lineTo(Math.cos(a1) * outerR, Math.sin(a1) * outerR);
      ctx.lineTo(Math.cos(a2) * outerR, Math.sin(a2) * outerR);
      ctx.lineTo(Math.cos(a3) * innerR, Math.sin(a3) * innerR);
    }
    ctx.closePath();

    ctx.fillStyle = color;
    ctx.fill();
    ctx.strokeStyle = highlightBorder ?? FORGE_PALETTE.ironDark;
    ctx.lineWidth = highlightBorder ? 2.2 : 1.8;
    ctx.stroke();

    ctx.fillStyle = FORGE_PALETTE.ironDark;
    ctx.beginPath();
    ctx.arc(0, 0, Math.max(4, radius * 0.56), 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = color;
    ctx.lineWidth = Math.max(2.5, Math.min(5.5, radius * 0.14));
    for (let s = 0; s < 4; s++) {
      const sa = (s * Math.PI) / 2 + 0.35;
      const spokeR = Math.max(3.5, radius * 0.56);
      ctx.beginPath();
      ctx.moveTo(Math.cos(sa) * spokeR, Math.sin(sa) * spokeR);
      ctx.lineTo(-Math.cos(sa) * spokeR, -Math.sin(sa) * spokeR);
      ctx.stroke();
    }

    ctx.fillStyle = FORGE_PALETTE.ironRim;
    ctx.beginPath();
    ctx.arc(0, 0, Math.max(3.5, Math.min(7.5, radius * 0.24)), 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
  }

  private drawEmptyShaftHub(
    ctx: CanvasRenderingContext2D,
    cx: number,
    cy: number,
    label: string,
    isCompound = false,
  ): void {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.strokeStyle = isCompound
      ? hexToRgba('#E5A952', 0.72)
      : hexToRgba(FORGE_PALETTE.bronzeLight, 0.55);
    ctx.setLineDash([4, 3]);
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.arc(0, 0, 16, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);

    ctx.fillStyle = isCompound ? FORGE_PALETTE.copper : FORGE_PALETTE.ironMid;
    ctx.beginPath();
    ctx.arc(0, 0, 5.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = FORGE_PALETTE.bronze;
    ctx.lineWidth = 1.4;
    ctx.stroke();

    ctx.fillStyle = hexToRgba('#E7D5B8', 0.72);
    ctx.font = '600 8px "JetBrains Mono", monospace';
    ctx.textAlign = 'center';
    ctx.fillText(label, 0, -19);
    ctx.restore();
  }

  public render(ctx: CanvasRenderingContext2D): void {
    const x = this.x + this.vibrationX;
    const y = this.y + this.vibrationY;
    const { width, height } = this;
    ctx.save();

    const condState = this.mechSnapshot?.condition?.condition ?? 'Normal';
    const isCriticalOrJammed =
      condState === 'Critical' ||
      condState === 'Jammed' ||
      this.mechSnapshot?.operatingStatus === 'jammed' ||
      this.mechSnapshot?.operatingStatus === 'overload';

    // Cast-iron mounting backplate anchored to stone wall
    ctx.fillStyle = FORGE_PALETTE.ironDark;
    ctx.fillRect(x + 10, y + 14, width - 20, height - 24);
    ctx.strokeStyle = isCriticalOrJammed
      ? '#DC2626'
      : this.mechSnapshot?.operatingStatus === 'engaged'
        ? FORGE_PALETTE.bronzeLight
        : condState === 'High Stress'
          ? '#EA580C'
          : FORGE_PALETTE.ironMid;
    ctx.lineWidth = 3;
    ctx.strokeRect(x + 10, y + 14, width - 20, height - 24);

    // Subtle lubrication sheen glow when maintenance lubricant was just applied
    if (this.lubricationPulse > 0.02) {
      ctx.fillStyle = hexToRgba('#38BDF8', this.lubricationPulse * 0.22);
      ctx.fillRect(x + 12, y + 16, width - 24, height - 28);
    }

    // Vertical mechanical drive shaft running through right bay with reciprocating collar
    const shaftX = x + width - 34;
    ctx.fillStyle = FORGE_PALETTE.ironMid;
    ctx.fillRect(shaftX - 5, 62, 10, y + height - 74);
    ctx.fillStyle = FORGE_PALETTE.ironRim;
    ctx.fillRect(shaftX - 5, 62, 3, y + height - 74);

    const engaged = Boolean(this.mechSnapshot?.bellowsAutomation.gearCoupled);
    const collarOffset = this.mechSnapshot
      ? engaged
        ? Math.sin(this.shaftPhase) * 16
        : 0
      : Math.sin(this.shaftPhase * 1.4) * 16;

    // Overhead drive cable / linkage running from gear shaft pulley toward Bellows Assembly
    if (this.mechSnapshot) {
      ctx.save();
      ctx.strokeStyle = engaged
        ? FORGE_PALETTE.bronzeLight
        : hexToRgba(FORGE_PALETTE.ironRim, 0.45);
      ctx.lineWidth = engaged ? 3 : 2;
      if (!engaged) {
        ctx.setLineDash([6, 6]);
      }
      ctx.beginPath();
      ctx.moveTo(shaftX, 74);
      ctx.lineTo(
        this.bellowsTargetX,
        this.bellowsTargetY + (engaged ? Math.sin(this.shaftPhase) * 6 : 0),
      );
      ctx.stroke();
      ctx.setLineDash([]);

      // Overhead pulley wheel at top of drive shaft
      ctx.fillStyle = engaged ? FORGE_PALETTE.copperBright : FORGE_PALETTE.ironRim;
      ctx.beginPath();
      ctx.arc(shaftX, 74, 8, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    ctx.fillStyle = engaged ? FORGE_PALETTE.glowingAmber : FORGE_PALETTE.bronzeLight;
    ctx.fillRect(shaftX - 12, y + 128 + collarOffset, 24, 16);
    ctx.strokeStyle = FORGE_PALETTE.ironDark;
    ctx.lineWidth = 1.5;
    ctx.strokeRect(shaftX - 12, y + 128 + collarOffset, 24, 16);

    // Corner mounting bolts
    ctx.fillStyle = FORGE_PALETTE.bronze;
    const bolts = [
      [x + 24, y + 28],
      [x + width - 24, y + 28],
      [x + 24, y + height - 24],
      [x + width - 24, y + height - 24],
    ];
    for (const [bx, by] of bolts) {
      ctx.beginPath();
      ctx.arc(bx, by, 4, 0, Math.PI * 2);
      ctx.fill();
    }

    const fitScale = Math.min(1, width / 235);

    if (!this.mechSnapshot) {
      // Decorative fallback
      this.drawGearWheel(
        ctx,
        x + width * 0.35,
        y + 114,
        52 * fitScale,
        14,
        this.mainAngle,
        FORGE_PALETTE.bronze,
      );
      this.drawGearWheel(
        ctx,
        x + width * 0.64,
        y + 194,
        38 * fitScale,
        10,
        -this.mainAngle * 1.4 + 0.25,
        FORGE_PALETTE.copper,
      );
      this.drawGearWheel(
        ctx,
        x + width * 0.32,
        y + 252,
        30 * fitScale,
        8,
        this.mainAngle * 1.75,
        FORGE_PALETTE.ironRim,
      );
      ctx.restore();
      return;
    }

    const snap = this.mechSnapshot;
    const isLevel2 = snap.mode === 'frozen-transmission';
    const originX = isLevel2 ? x + 8 : x + 6;
    const originY = isLevel2 ? y + 42 : y + 48;
    const scale = isLevel2 ? Math.min(0.42, (width - 54) / 260) : 0.85 * fitScale;
    const gearById = new Map(snap.allGears.map((g) => [g.id, g]));

    // Draw rear plane first, then front plane
    const sortedSlots = [...snap.slots].sort((a, b) =>
      a.plane === 'rear' && b.plane !== 'rear'
        ? -1
        : b.plane === 'rear' && a.plane !== 'rear'
          ? 1
          : 0,
    );

    if (isLevel2) {
      const inp = snap.slots.find((s) => s.id === 'l2-input-shaft');
      const comp = snap.slots.find((s) => s.id === 'l2-compound-front');
      const out = snap.slots.find((s) => s.id === 'l2-output-shaft');
      if (inp && comp && out) {
        ctx.strokeStyle = hexToRgba(FORGE_PALETTE.copperBright, 0.25);
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.moveTo(originX + inp.x * scale, originY + inp.y * scale);
        ctx.lineTo(originX + comp.x * scale, originY + comp.y * scale);
        ctx.lineTo(originX + out.x * scale, originY + out.y * scale);
        ctx.stroke();
      }
    } else {
      const inputSlot = snap.slots.find((s) => s.id === 'input-shaft');
      const midSlot = snap.slots.find((s) => s.id === 'mid-primary');
      const outputSlot = snap.slots.find((s) => s.id === 'output-shaft');
      if (inputSlot && midSlot && outputSlot) {
        ctx.strokeStyle = hexToRgba(FORGE_PALETTE.bronze, 0.22);
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(originX + inputSlot.x * scale, originY + inputSlot.y * scale);
        ctx.lineTo(originX + midSlot.x * scale, originY + midSlot.y * scale);
        ctx.lineTo(originX + outputSlot.x * scale, originY + outputSlot.y * scale);
        ctx.stroke();
      }
    }

    for (const slot of sortedSlots) {
      const cx = originX + slot.x * scale;
      const cy = originY + slot.y * scale;
      const gear = slot.installedGearId ? gearById.get(slot.installedGearId) : null;

      if (!gear) {
        if (slot.id === 'mid-primary') {
          this.drawEmptyShaftHub(ctx, cx, cy, 'EMPTY');
        } else if (isLevel2 && slot.id === 'l2-compound-front') {
          this.drawEmptyShaftHub(ctx, cx, cy, 'COMP', true);
        }
        continue;
      }

      const radius = gear.pitchRadiusPx * scale * (slot.plane === 'rear' ? 0.9 : 1);
      const color =
        slot.plane === 'rear'
          ? '#7B6550'
          : gear.type === 'small'
            ? FORGE_PALETTE.copperBright
            : gear.type === 'tooth18'
              ? '#DF9B4F'
              : gear.type === 'medium'
                ? FORGE_PALETTE.bronze
                : gear.type === 'large'
                  ? FORGE_PALETTE.copper
                  : gear.type === 'giant'
                    ? '#A98A5C'
                    : FORGE_PALETTE.ironRim;

      const border =
        slot.hasOverlapError || slot.hasJamError || condState === 'Jammed'
          ? '#EF4444'
          : condState === 'Critical'
            ? '#F97316'
            : snap.operatingStatus === 'engaged' && slot.connectedToInput
              ? FORGE_PALETTE.glowingAmber
              : undefined;

      this.drawGearWheel(
        ctx,
        cx,
        cy,
        radius,
        gear.teeth,
        slot.angleRad,
        color,
        border,
      );

      if (isLevel2 && slot.coaxialPartnerSlotId && slot.plane === 'front') {
        ctx.fillStyle = FORGE_PALETTE.copperBright;
        ctx.beginPath();
        ctx.arc(cx, cy, 4.2, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // Hand-crank handle on Input Shaft
    const inputSlot = snap.slots.find((s) => s.role === 'input');
    if (inputSlot) {
      const ix = originX + inputSlot.x * scale;
      const iy = originY + inputSlot.y * scale;
      ctx.save();
      ctx.translate(ix, iy);
      ctx.rotate(snap.crankAngleRad);
      ctx.strokeStyle = FORGE_PALETTE.ironRim;
      ctx.lineWidth = 3.5;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(18, 0);
      ctx.stroke();
      ctx.fillStyle = snap.driveRunning ? FORGE_PALETTE.glowingAmber : FORGE_PALETTE.bronzeLight;
      ctx.beginPath();
      ctx.arc(18, 0, 4.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // Mechanical status indicator lamp on top-right of housing
    const lampColor =
      isCriticalOrJammed
        ? '#EF4444'
        : condState === 'High Stress'
          ? '#F97316'
          : snap.operatingStatus === 'engaged'
            ? '#F59E0B'
            : snap.operatingStatus === 'running'
              ? '#38BDF8'
              : '#57534E';
    ctx.fillStyle = lampColor;
    ctx.beginPath();
    ctx.arc(x + width - 56, y + 32, 5.5, 0, Math.PI * 2);
    ctx.fill();
    if (!this.reducedMotion && (snap.operatingStatus === 'engaged' || isCriticalOrJammed)) {
      const pulse = 0.25 + 0.15 * Math.sin(this.elapsedTime * (isCriticalOrJammed ? 8 : 4));
      ctx.fillStyle = hexToRgba(isCriticalOrJammed ? '#EF4444' : '#F59E0B', pulse);
      ctx.beginPath();
      ctx.arc(x + width - 56, y + 32, 11, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.restore();
  }
}
