import { FORGE_PALETTE } from '../assets/ForgePalette';
import { hexToRgba } from '../utils/color';
import { clamp } from '../utils/math';
import { PlayerFacing } from '../utils/storage';
import { PlayerPose } from './PlayerAnimationController';

export interface PlayerRenderParams {
  hearthCenter: { x: number; y: number };
  hearthIntensity: number;
  supportY: number;
  pose: PlayerPose;
}

export class PlayerEntity {
  public readonly width = 34;
  public readonly height = 136;

  // Logical center X and feet bottom Y
  public x: number;
  public y: number;
  public vx = 0;
  public vy = 0;
  public facing: PlayerFacing = 'right';
  public grounded = true;

  constructor(x = 522, y = 595, facing: PlayerFacing = 'right') {
    this.x = x;
    this.y = y;
    this.facing = facing;
  }

  public render(ctx: CanvasRenderingContext2D, params: PlayerRenderParams): void {
    const { hearthCenter, hearthIntensity, supportY, pose } = params;
    const facingDir = this.facing === 'right' ? 1 : -1;

    // 1. Grounded contact shadow on supporting floor/platform surface
    const heightAboveSupport = Math.max(0, supportY - this.y);
    const shadowScale = clamp(1 - heightAboveSupport / 220, 0.42, 1);
    const shadowAlpha = 0.48 * shadowScale;

    ctx.save();
    ctx.fillStyle = `rgba(5, 4, 3, ${shadowAlpha.toFixed(3)})`;
    ctx.beginPath();
    ctx.ellipse(this.x, supportY + 1, 24 * shadowScale, 6 * shadowScale, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // Compute dynamic warm furnace rim factor from distance & facing relative to hearth
    const charCenterY = this.y - this.height * 0.52;
    const dxToHearth = hearthCenter.x - this.x;
    const distToHearth = Math.hypot(dxToHearth, hearthCenter.y - charCenterY);
    const hearthProximity = clamp(1 - distToHearth / 760, 0.14, 1);
    const rimAlpha = clamp(hearthProximity * hearthIntensity * 0.68, 0.1, 0.72);
    const hearthOnLeft = dxToHearth < 0;
    const rimSide = hearthOnLeft ? -facingDir : facingDir; // Local X direction facing furnace

    ctx.save();
    ctx.translate(this.x, this.y);
    ctx.scale(facingDir, pose.squashY);

    // Subtle vertical bob applied to upper body & hips
    const hipY = -58 + pose.torsoBob;
    const torsoH = 44 * pose.breathScale;
    const shoulderY = hipY - torsoH;

    // Helper for rounded capsule segment
    const drawLimbSegment = (
      x1: number,
      y1: number,
      x2: number,
      y2: number,
      thickness: number,
      color: string,
    ): void => {
      ctx.strokeStyle = color;
      ctx.lineWidth = thickness;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(x1, y1);
      ctx.lineTo(x2, y2);
      ctx.stroke();
    };

    const drawLeg = (
      legAngle: number,
      kneeBend: number,
      trouserColor: string,
      bootColor: string,
      soleColor: string,
    ): void => {
      ctx.save();
      ctx.translate(0, hipY + 2);
      ctx.rotate(legAngle);

      const thighLen = 28;
      const shinLen = 26;
      const kneeX = 0;
      const kneeY = thighLen;
      const ankleX = -Math.sin(kneeBend) * shinLen;
      const ankleY = kneeY + Math.cos(kneeBend) * shinLen;

      // Medieval wool trousers
      drawLimbSegment(0, 0, kneeX, kneeY, 13, trouserColor);
      drawLimbSegment(kneeX, kneeY, ankleX, ankleY - 6, 11, trouserColor);

      // Brown leather work boot cuff, shaft, toe, and sole
      ctx.save();
      ctx.translate(ankleX, ankleY);
      ctx.rotate(kneeBend * 0.25);

      // Boot upper shaft & fold cuff
      ctx.fillStyle = bootColor;
      ctx.beginPath();
      ctx.roundRect(-6.5, -18, 13, 16, 2.5);
      ctx.fill();
      ctx.fillStyle = '#3B2516';
      ctx.fillRect(-7.5, -19, 15, 4);

      // Boot foot & toe cap
      ctx.fillStyle = bootColor;
      ctx.beginPath();
      ctx.moveTo(-6, -3);
      ctx.lineTo(9, -3);
      ctx.quadraticCurveTo(14, -2, 14, 3);
      ctx.lineTo(-6, 3);
      ctx.closePath();
      ctx.fill();

      // Heavy boot sole + brass buckle accent
      ctx.fillStyle = soleColor;
      ctx.fillRect(-6.5, 2, 21, 3.5);
      ctx.fillStyle = FORGE_PALETTE.bronze;
      ctx.fillRect(-2, -11, 5, 3);
      ctx.restore();

      ctx.restore();
    };

    const drawArm = (
      armAngle: number,
      forearmBend: number,
      sleeveColor: string,
      skinColor: string,
      gloveColor: string,
      isFront: boolean,
    ): void => {
      ctx.save();
      ctx.translate(isFront ? 3 : -4, shoulderY + 7);
      ctx.rotate(armAngle);

      const upperLen = 20;
      const elbowX = 0;
      const elbowY = upperLen;

      // Tunic upper sleeve + rolled-up linen cuff
      drawLimbSegment(0, 0, elbowX, elbowY - 3, 11.5, sleeveColor);
      ctx.fillStyle = '#7E6E5D';
      ctx.fillRect(-6.5, elbowY - 7, 13, 5.5);
      ctx.strokeStyle = '#382E26';
      ctx.lineWidth = 1;
      ctx.strokeRect(-6.5, elbowY - 7, 13, 5.5);

      // Forearm & protective leather forge glove
      ctx.save();
      ctx.translate(elbowX, elbowY - 2);
      ctx.rotate(forearmBend);

      const forearmLen = 19;
      drawLimbSegment(0, 0, 0, forearmLen - 6, 8.5, skinColor);

      // Leather protective gauntlet cuff & palm
      ctx.fillStyle = gloveColor;
      ctx.beginPath();
      ctx.roundRect(-5.5, forearmLen - 10, 11, 12, 2);
      ctx.fill();
      ctx.fillStyle = '#4C3324';
      ctx.fillRect(-6, forearmLen - 10, 12, 3.5);

      // Gloved fingers/fist
      ctx.fillStyle = gloveColor;
      ctx.beginPath();
      ctx.ellipse(1, forearmLen + 4, 5.2, 5.8, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      ctx.restore();
    };

    // 2. Back arm & back leg (recessed shading for clean depth separation)
    drawArm(pose.backArmAngle, pose.backForearmBend, '#3B251B', '#A97C5A', '#2B1B13', false);
    drawLeg(pose.backLegAngle, pose.backKneeBend, '#231D1A', '#3D2718', '#1A0F09');

    // 3. Torso (medieval work tunic + dark leather blacksmith apron + utility belt)
    ctx.save();
    ctx.translate(0, hipY);
    ctx.rotate(pose.torsoLean);

    // Medieval wool/linen work tunic torso
    const tunicGrad = ctx.createLinearGradient(-15, -torsoH, 15, 0);
    tunicGrad.addColorStop(0, '#5A3A2B');
    tunicGrad.addColorStop(0.65, '#462B1F');
    tunicGrad.addColorStop(1, '#2D1C14');
    ctx.fillStyle = tunicGrad;
    ctx.beginPath();
    ctx.roundRect(-14, -torsoH, 28, torsoH + 5, 6);
    ctx.fill();

    // Tunic neckline & subtle collar stitch
    ctx.fillStyle = '#7E6E5D';
    ctx.fillRect(-6, -torsoH, 12, 5);

    // Dark leather blacksmith apron bib & lower skirt
    const apronGrad = ctx.createLinearGradient(-12, -torsoH + 8, 12, 24);
    apronGrad.addColorStop(0, '#2B201A');
    apronGrad.addColorStop(0.6, '#1E1612');
    apronGrad.addColorStop(1, '#140E0C');
    ctx.fillStyle = apronGrad;

    // Apron upper bib + shoulder strap
    ctx.fillRect(-10, -torsoH + 9, 20, torsoH - 9);
    ctx.fillStyle = '#3A2A20';
    ctx.fillRect(-8, -torsoH, 4.5, 11);
    ctx.fillRect(3.5, -torsoH, 4.5, 11);

    // Apron skirt hanging over upper thighs with dynamic sway
    ctx.save();
    ctx.rotate(pose.apronSway);
    ctx.fillStyle = apronGrad;
    ctx.beginPath();
    ctx.moveTo(-12, -2);
    ctx.lineTo(13, -2);
    ctx.lineTo(15, 29);
    ctx.lineTo(-13, 29);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#473428';
    ctx.lineWidth = 1.4;
    ctx.stroke();

    // Brass apron pocket & chest rivets
    ctx.fillStyle = FORGE_PALETTE.bronze;
    ctx.beginPath();
    ctx.arc(-6, -torsoH + 13, 1.8, 0, Math.PI * 2);
    ctx.arc(6, -torsoH + 13, 1.8, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // Utility belt, brass buckle, leather tool pouch & iron tongs loop
    ctx.fillStyle = '#4E321F';
    ctx.fillRect(-15, -7, 30, 7.5);
    ctx.strokeStyle = '#25170E';
    ctx.lineWidth = 1;
    ctx.strokeRect(-15, -7, 30, 7.5);

    // Brass belt buckle on front side
    ctx.fillStyle = FORGE_PALETTE.bronzeLight;
    ctx.fillRect(5, -7.5, 7, 8.5);
    ctx.fillStyle = '#2A1B12';
    ctx.fillRect(7, -5.5, 3, 4.5);

    // Side utility pouch & hanging steel tongs loop
    ctx.fillStyle = '#3C2517';
    ctx.beginPath();
    ctx.roundRect(-13, -3, 10, 12, 2);
    ctx.fill();
    ctx.strokeStyle = FORGE_PALETTE.ironRim;
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.moveTo(-3, 0);
    ctx.lineTo(-5, 14);
    ctx.stroke();

    // Warm furnace rim highlight along hearth-facing torso/apron edge
    ctx.strokeStyle = hexToRgba(FORGE_PALETTE.amberGlow, rimAlpha * 0.72);
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(rimSide * 13.5, -torsoH + 5);
    ctx.lineTo(rimSide * 13.5, 22);
    ctx.stroke();

    // 4. Head, face profile & chestnut apprentice hair
    ctx.save();
    ctx.translate(2, -torsoH - 3);
    ctx.rotate(pose.headTilt);

    // Neck
    ctx.fillStyle = '#BA8B67';
    ctx.fillRect(-5, -4, 10, 7);

    // Side-view head silhouette
    ctx.fillStyle = '#CFA07A';
    ctx.beginPath();
    ctx.arc(0, -14, 11.5, 0, Math.PI * 2);
    ctx.fill();

    // Nose & chin profile toward facing (+X)
    ctx.beginPath();
    ctx.moveTo(9, -15);
    ctx.lineTo(13.5, -11);
    ctx.lineTo(9.5, -9);
    ctx.lineTo(9, -4);
    ctx.lineTo(2, -3);
    ctx.closePath();
    ctx.fill();

    // Focused eye & brow
    ctx.fillStyle = '#1E1510';
    ctx.fillRect(5.5, -15.5, 2.6, 2.2);
    ctx.fillStyle = '#3B2518';
    ctx.fillRect(4.5, -18, 4.5, 1.6);

    // Tousled dark chestnut hair + leather brow strap
    ctx.fillStyle = '#2A1D16';
    ctx.beginPath();
    ctx.arc(-1, -16, 12, Math.PI * 0.9, Math.PI * 2.15);
    ctx.lineTo(9, -18);
    ctx.lineTo(-3, -15);
    ctx.lineTo(-10, -8);
    ctx.closePath();
    ctx.fill();

    // Forehead leather apprentice headband
    ctx.fillStyle = '#4B2F1D';
    ctx.fillRect(-10.5, -20.5, 21, 3.2);

    // Warm furnace highlight on hearth-facing side of cheek/brow
    ctx.strokeStyle = hexToRgba(FORGE_PALETTE.emberHot, rimAlpha * 0.65);
    ctx.lineWidth = 2;
    ctx.beginPath();
    if (rimSide > 0) {
      ctx.arc(1, -13, 11, -0.7, 0.9);
    } else {
      ctx.arc(-1, -13, 11, Math.PI - 0.9, Math.PI + 0.7);
    }
    ctx.stroke();
    ctx.restore();

    ctx.restore(); // end torso lean

    // 5. Front leg & brown leather boot
    drawLeg(pose.frontLegAngle, pose.frontKneeBend, '#332B27', '#543420', '#23140C');

    // 6. Front arm, rolled linen sleeve & protective glove
    ctx.save();
    ctx.translate(0, hipY - torsoH);
    ctx.rotate(pose.torsoLean * 0.7);
    ctx.translate(0, -(hipY - torsoH));
    drawArm(pose.frontArmAngle, pose.frontForearmBend, '#5B3A2A', '#CE9D76', '#3A261B', true);
    ctx.restore();

    ctx.restore(); // end player transform
  }
}
