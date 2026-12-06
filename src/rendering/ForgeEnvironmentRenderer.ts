import { AssetRegistry } from '../assets/AssetRegistry';
import { FORGE_PALETTE } from '../assets/ForgePalette';
import { LOGICAL_HEIGHT, LOGICAL_WIDTH } from '../utils/constants';

export class ForgeEnvironmentRenderer {
  public renderArchitecture(ctx: CanvasRenderingContext2D, assets: AssetRegistry): void {
    const textures = assets.getTextures();

    // 1. Stone masonry backdrop
    if (textures?.stoneWallCanvas) {
      ctx.drawImage(textures.stoneWallCanvas, 0, 0, LOGICAL_WIDTH, LOGICAL_HEIGHT);
    } else {
      ctx.fillStyle = FORGE_PALETTE.stoneDark;
      ctx.fillRect(0, 0, LOGICAL_WIDTH, LOGICAL_HEIGHT);
    }

    // 2. Soot & smoke gradient from upper ceiling down into the workshop
    const sootGrad = ctx.createLinearGradient(0, 0, 0, LOGICAL_HEIGHT * 0.72);
    sootGrad.addColorStop(0, 'rgba(9, 8, 7, 0.88)');
    sootGrad.addColorStop(0.38, 'rgba(13, 12, 11, 0.45)');
    sootGrad.addColorStop(1, 'rgba(13, 12, 11, 0.12)');
    ctx.fillStyle = sootGrad;
    ctx.fillRect(0, 0, LOGICAL_WIDTH, LOGICAL_HEIGHT);

    // 3. Stone flagstone floor
    const floorY = 595;
    const floorGrad = ctx.createLinearGradient(0, floorY, 0, LOGICAL_HEIGHT);
    floorGrad.addColorStop(0, '#1D1815');
    floorGrad.addColorStop(1, '#0B0A09');
    ctx.fillStyle = floorGrad;
    ctx.fillRect(0, floorY, LOGICAL_WIDTH, LOGICAL_HEIGHT - floorY);

    ctx.strokeStyle = 'rgba(0, 0, 0, 0.5)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(0, floorY);
    ctx.lineTo(LOGICAL_WIDTH, floorY);
    for (let fx = 120; fx < LOGICAL_WIDTH; fx += 155) {
      ctx.moveTo(fx, floorY);
      ctx.lineTo(fx - 35, LOGICAL_HEIGHT);
    }
    ctx.moveTo(0, floorY + 52);
    ctx.lineTo(LOGICAL_WIDTH, floorY + 52);
    ctx.stroke();

    // 4. Heavy timber & iron ceiling beams and vertical structural posts
    this.renderTimberAndIronStructure(ctx, textures?.timberGrainCanvas ?? null, floorY);

    // 5. Recessed iron wall window / vent grate on upper right
    this.renderVentWindow(ctx, 975, 110, 150, 108);
  }

  private renderTimberAndIronStructure(
    ctx: CanvasRenderingContext2D,
    timberTex: HTMLCanvasElement | null,
    floorY: number,
  ): void {
    // Top main oak lintel beam
    const beamH = 56;
    if (timberTex) {
      const pattern = ctx.createPattern(timberTex, 'repeat-x');
      ctx.fillStyle = pattern ?? FORGE_PALETTE.timberDark;
    } else {
      ctx.fillStyle = FORGE_PALETTE.timberDark;
    }
    ctx.fillRect(0, 0, LOGICAL_WIDTH, beamH);

    // Beam bottom edge trim
    ctx.fillStyle = FORGE_PALETTE.timberEdge;
    ctx.fillRect(0, beamH - 4, LOGICAL_WIDTH, 4);

    // Angled timber roof braces
    const drawBrace = (x: number, dir: 1 | -1): void => {
      ctx.save();
      ctx.fillStyle = FORGE_PALETTE.timberMid;
      ctx.beginPath();
      ctx.moveTo(x, beamH);
      ctx.lineTo(x + 28 * dir, beamH);
      ctx.lineTo(x + 92 * dir, beamH + 86);
      ctx.lineTo(x + 64 * dir, beamH + 86);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = FORGE_PALETTE.ironDark;
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.restore();
    };

    drawBrace(44, 1);
    drawBrace(1236, -1);

    // Left and right heavy timber framing columns with forged iron straps
    const pillars = [34, 422, 1208];
    for (const px of pillars) {
      const pw = px === 422 ? 26 : 38;
      ctx.fillStyle = FORGE_PALETTE.timberDark;
      ctx.fillRect(px, beamH, pw, floorY - beamH);

      ctx.fillStyle = FORGE_PALETTE.timberEdge;
      ctx.fillRect(px + pw - 4, beamH, 4, floorY - beamH);

      // Iron strapping collars
      ctx.fillStyle = FORGE_PALETTE.ironMid;
      ctx.fillRect(px - 2, beamH + 22, pw + 4, 14);
      ctx.fillRect(px - 2, floorY - 56, pw + 4, 16);

      ctx.fillStyle = FORGE_PALETTE.bronze;
      ctx.beginPath();
      ctx.arc(px + pw * 0.5, beamH + 29, 2.5, 0, Math.PI * 2);
      ctx.arc(px + pw * 0.5, floorY - 48, 2.5, 0, Math.PI * 2);
      ctx.fill();
    }

    // Overhead wrought-iron pulley rail
    ctx.fillStyle = FORGE_PALETTE.ironDark;
    ctx.fillRect(448, 78, 760, 12);
    ctx.fillStyle = FORGE_PALETTE.ironRim;
    ctx.fillRect(448, 78, 760, 2);
  }

  private renderVentWindow(
    ctx: CanvasRenderingContext2D,
    x: number,
    y: number,
    w: number,
    h: number,
  ): void {
    ctx.save();
    ctx.fillStyle = '#0B0B0D';
    ctx.fillRect(x, y, w, h);

    // Faint cool twilight slate contrast from high forge vent
    const skyGrad = ctx.createLinearGradient(x, y, x, y + h);
    skyGrad.addColorStop(0, 'rgba(54, 65, 82, 0.24)');
    skyGrad.addColorStop(1, 'rgba(13, 12, 11, 0.08)');
    ctx.fillStyle = skyGrad;
    ctx.fillRect(x, y, w, h);

    // Iron bars
    ctx.fillStyle = FORGE_PALETTE.ironDark;
    for (let bx = x + 22; bx < x + w; bx += 26) {
      ctx.fillRect(bx, y, 5, h);
    }
    ctx.fillRect(x, y + h * 0.5 - 2, w, 5);

    ctx.strokeStyle = FORGE_PALETTE.stoneHighlight;
    ctx.lineWidth = 4;
    ctx.strokeRect(x, y, w, h);
    ctx.restore();
  }
}
