import { AssetRegistry } from '../assets/AssetRegistry';
import { FORGE_PALETTE } from '../assets/ForgePalette';
import { LOGICAL_HEIGHT, LOGICAL_WIDTH } from '../utils/constants';

export class ForgeEnvironmentRenderer {
  public renderDistantBackground(ctx: CanvasRenderingContext2D, elapsedTime: number, reducedMotion: boolean): void {
    ctx.save();

    // Deep slate twilight sky visible through high arched stone workshop window
    const winX = 968;
    const winY = 96;
    const winW = 164;
    const winH = 128;

    ctx.fillStyle = '#0B0C10';
    ctx.fillRect(winX, winY, winW, winH);

    const skyGrad = ctx.createLinearGradient(winX, winY, winX, winY + winH);
    skyGrad.addColorStop(0, '#1D2533');
    skyGrad.addColorStop(0.65, '#2A252B');
    skyGrad.addColorStop(1, '#1A1615');
    ctx.fillStyle = skyGrad;
    ctx.fillRect(winX, winY, winW, winH);

    // Distant mountain ridge silhouette
    ctx.fillStyle = '#12151C';
    ctx.beginPath();
    ctx.moveTo(winX, winY + winH);
    ctx.lineTo(winX + 34, winY + 62);
    ctx.lineTo(winX + 74, winY + 86);
    ctx.lineTo(winX + 118, winY + 44);
    ctx.lineTo(winX + winW, winY + 78);
    ctx.lineTo(winX + winW, winY + winH);
    ctx.closePath();
    ctx.fill();

    // Subtle drifting distant mist band across ridge
    const mistShift = reducedMotion ? 0 : Math.sin(elapsedTime * 0.25) * 8;
    ctx.fillStyle = 'rgba(180, 195, 215, 0.06)';
    ctx.fillRect(winX - 8 + mistShift, winY + 76, winW + 16, 18);

    ctx.restore();
  }

  public renderArchitecture(
    ctx: CanvasRenderingContext2D,
    assets: AssetRegistry,
    elapsedTime = 0,
    reducedMotion = false,
  ): void {
    const textures = assets.getTextures();

    // 1. Stone masonry backdrop (masked around window recess)
    if (textures?.stoneWallCanvas) {
      ctx.save();
      ctx.beginPath();
      ctx.rect(0, 0, LOGICAL_WIDTH, LOGICAL_HEIGHT);
      // Cut out window pane aperture so distant sky shows through
      ctx.rect(968, 96, 164, 128);
      ctx.clip('evenodd');
      ctx.drawImage(textures.stoneWallCanvas, 0, 0, LOGICAL_WIDTH, LOGICAL_HEIGHT);
      ctx.restore();
    } else {
      ctx.fillStyle = FORGE_PALETTE.stoneDark;
      ctx.fillRect(0, 0, LOGICAL_WIDTH, LOGICAL_HEIGHT);
    }

    // Iron window bars & masonry arch frame
    this.renderWindowBars(ctx, 968, 96, 164, 128);

    // 2. Soot & smoke atmospheric darkening from ceiling down
    const sootGrad = ctx.createLinearGradient(0, 0, 0, LOGICAL_HEIGHT * 0.72);
    sootGrad.addColorStop(0, 'rgba(9, 8, 7, 0.86)');
    sootGrad.addColorStop(0.38, 'rgba(13, 12, 11, 0.42)');
    sootGrad.addColorStop(1, 'rgba(13, 12, 11, 0.08)');
    ctx.fillStyle = sootGrad;
    ctx.fillRect(0, 0, LOGICAL_WIDTH, LOGICAL_HEIGHT);

    // 3. Stone flagstone floor
    const floorY = 595;
    const floorGrad = ctx.createLinearGradient(0, floorY, 0, LOGICAL_HEIGHT);
    floorGrad.addColorStop(0, '#1D1815');
    floorGrad.addColorStop(1, '#090807');
    ctx.fillStyle = floorGrad;
    ctx.fillRect(0, floorY, LOGICAL_WIDTH, LOGICAL_HEIGHT - floorY);

    ctx.strokeStyle = 'rgba(0, 0, 0, 0.55)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(0, floorY);
    ctx.lineTo(LOGICAL_WIDTH, floorY);
    for (let fx = 110; fx < LOGICAL_WIDTH; fx += 150) {
      ctx.moveTo(fx, floorY);
      ctx.lineTo(fx - 38, LOGICAL_HEIGHT);
    }
    ctx.moveTo(0, floorY + 52);
    ctx.lineTo(LOGICAL_WIDTH, floorY + 52);
    ctx.stroke();

    // 4. Heavy timber & iron ceiling beams, structural posts, iron platform catwalk, and tool wall rack
    this.renderTimberAndIronStructure(
      ctx,
      textures?.timberGrainCanvas ?? null,
      textures?.ironPlateCanvas ?? null,
      floorY,
      elapsedTime,
      reducedMotion,
    );
  }

  private renderWindowBars(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number): void {
    ctx.save();
    ctx.fillStyle = FORGE_PALETTE.ironDark;
    for (let bx = x + 24; bx < x + w; bx += 28) {
      ctx.fillRect(bx, y, 5, h);
    }
    ctx.fillRect(x, y + h * 0.5 - 2, w, 5);
    ctx.strokeStyle = FORGE_PALETTE.stoneHighlight;
    ctx.lineWidth = 5;
    ctx.strokeRect(x, y, w, h);
    ctx.restore();
  }

  private renderTimberAndIronStructure(
    ctx: CanvasRenderingContext2D,
    timberTex: HTMLCanvasElement | null,
    ironTex: HTMLCanvasElement | null,
    floorY: number,
    elapsedTime: number,
    reducedMotion: boolean,
  ): void {
    const beamH = 56;
    if (timberTex) {
      const pattern = ctx.createPattern(timberTex, 'repeat-x');
      ctx.fillStyle = pattern ?? FORGE_PALETTE.darkTimber;
    } else {
      ctx.fillStyle = FORGE_PALETTE.darkTimber;
    }
    ctx.fillRect(0, 0, LOGICAL_WIDTH, beamH);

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

    // Heavy timber structural columns with forged iron collars
    const pillars = [30, 514, 1212];
    for (const px of pillars) {
      const pw = px === 514 ? 22 : 36;
      ctx.fillStyle = FORGE_PALETTE.darkTimber;
      ctx.fillRect(px, beamH, pw, floorY - beamH);
      ctx.fillStyle = FORGE_PALETTE.timberEdge;
      ctx.fillRect(px + pw - 4, beamH, 4, floorY - beamH);

      ctx.fillStyle = FORGE_PALETTE.ironMid;
      ctx.fillRect(px - 2, beamH + 22, pw + 4, 14);
      ctx.fillRect(px - 2, floorY - 56, pw + 4, 16);

      ctx.fillStyle = FORGE_PALETTE.bronze;
      ctx.beginPath();
      ctx.arc(px + pw * 0.5, beamH + 29, 2.5, 0, Math.PI * 2);
      ctx.arc(px + pw * 0.5, floorY - 48, 2.5, 0, Math.PI * 2);
      ctx.fill();
    }

    // Elevated riveted iron platform / catwalk rail on upper right bay
    const platX = 870;
    const platY = 148;
    const platW = 342;
    if (ironTex) {
      const ironPat = ctx.createPattern(ironTex, 'repeat');
      ctx.fillStyle = ironPat ?? FORGE_PALETTE.weatheredIron;
    } else {
      ctx.fillStyle = FORGE_PALETTE.weatheredIron;
    }
    ctx.fillRect(platX, platY, platW, 14);
    ctx.fillStyle = FORGE_PALETTE.ironRim;
    ctx.fillRect(platX, platY, platW, 2);

    // Catwalk guardrail posts
    ctx.strokeStyle = FORGE_PALETTE.ironMid;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(platX, platY - 26);
    ctx.lineTo(platX + platW, platY - 26);
    for (let gx = platX + 18; gx < platX + platW; gx += 58) {
      ctx.moveTo(gx, platY);
      ctx.lineTo(gx, platY - 26);
    }
    ctx.stroke();

    // Overhead wrought-iron pulley rail
    ctx.fillStyle = FORGE_PALETTE.ironDark;
    ctx.fillRect(360, 74, 852, 11);
    ctx.fillStyle = FORGE_PALETTE.ironRim;
    ctx.fillRect(360, 74, 852, 2);

    // Wall-mounted medieval smithing tool rack (tongs, rasp, calipers)
    const rackX = 856;
    const rackY = 264;
    ctx.fillStyle = FORGE_PALETTE.timberMid;
    ctx.fillRect(rackX, rackY, 74, 10);
    ctx.strokeStyle = FORGE_PALETTE.ironRim;
    ctx.lineWidth = 2.5;
    for (let tx = rackX + 12; tx <= rackX + 60; tx += 16) {
      ctx.beginPath();
      ctx.moveTo(tx, rackY + 8);
      ctx.lineTo(tx, rackY + 56);
      ctx.stroke();
    }

    // Hanging iron chains from ceiling rail with gentle ambient pendulum sway
    const swayA = reducedMotion ? 0 : Math.sin(elapsedTime * 0.95) * 0.04;
    const swayB = reducedMotion ? 0 : Math.sin(elapsedTime * 1.2 + 1.4) * 0.035;
    this.renderHangingChain(ctx, 412, 84, 58, swayA);
    this.renderHangingChain(ctx, 888, 162, 66, swayB);
  }

  private renderHangingChain(
    ctx: CanvasRenderingContext2D,
    anchorX: number,
    anchorY: number,
    length: number,
    angle: number,
  ): void {
    ctx.save();
    ctx.translate(anchorX, anchorY);
    ctx.rotate(angle);
    ctx.strokeStyle = FORGE_PALETTE.ironRim;
    ctx.lineWidth = 2;
    for (let ly = 0; ly < length; ly += 10) {
      ctx.strokeRect(-2.5, ly, 5, 7);
    }
    ctx.fillStyle = FORGE_PALETTE.ironMid;
    ctx.beginPath();
    ctx.arc(0, length + 5, 5, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  public renderForegroundDecorations(ctx: CanvasRenderingContext2D): void {
    ctx.save();
    // Subtle dark foreground timber framing corners anchoring depth without blocking stations
    ctx.fillStyle = 'rgba(10, 9, 8, 0.92)';
    ctx.beginPath();
    ctx.moveTo(0, LOGICAL_HEIGHT);
    ctx.lineTo(0, LOGICAL_HEIGHT - 84);
    ctx.lineTo(74, LOGICAL_HEIGHT);
    ctx.closePath();
    ctx.fill();

    ctx.beginPath();
    ctx.moveTo(LOGICAL_WIDTH, LOGICAL_HEIGHT);
    ctx.lineTo(LOGICAL_WIDTH, LOGICAL_HEIGHT - 84);
    ctx.lineTo(LOGICAL_WIDTH - 74, LOGICAL_HEIGHT);
    ctx.closePath();
    ctx.fill();

    // Foreground floor iron trim bolts
    ctx.fillStyle = FORGE_PALETTE.ironDark;
    ctx.fillRect(0, 706, LOGICAL_WIDTH, 14);
    ctx.fillStyle = 'rgba(184, 107, 53, 0.25)';
    ctx.fillRect(0, 706, LOGICAL_WIDTH, 2);
    ctx.restore();
  }
}
