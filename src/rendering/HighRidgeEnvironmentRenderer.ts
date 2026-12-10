import { AssetRegistry } from '../assets/AssetRegistry';
import { FORGE_PALETTE } from '../assets/ForgePalette';
import { hexToRgba } from '../utils/color';
import { LOGICAL_HEIGHT, LOGICAL_WIDTH } from '../utils/constants';
import { clamp } from '../utils/math';

const LEFT_WINDOW = { x: 96, y: 78, w: 148, h: 120 };
const RIGHT_WINDOW = { x: 924, y: 78, w: 190, h: 122 };

export class HighRidgeEnvironmentRenderer {
  public renderDistantBackground(
    ctx: CanvasRenderingContext2D,
    elapsedTime: number,
    reducedMotion: boolean,
    windDirectionDeg: number,
    windIntensityPct: number,
  ): void {
    ctx.save();

    const dirSign = windDirectionDeg >= 180 ? -1 : 1;
    const windSpeedFactor = 0.2 + (clamp(windIntensityPct, 0, 100) / 100) * 1.1;

    const drawMountainWindowBackdrop = (win: { x: number; y: number; w: number; h: number }, seedOffset: number): void => {
      const skyGrad = ctx.createLinearGradient(win.x, win.y, win.x, win.y + win.h);
      skyGrad.addColorStop(0, FORGE_PALETTE.alpineSkyTop);
      skyGrad.addColorStop(0.55, FORGE_PALETTE.alpineSkyHorizon);
      skyGrad.addColorStop(1, '#314D70');
      ctx.fillStyle = skyGrad;
      ctx.fillRect(win.x, win.y, win.w, win.h);

      // Distant mountain valley haze
      ctx.fillStyle = '#20334C';
      ctx.beginPath();
      ctx.moveTo(win.x, win.y + win.h);
      ctx.lineTo(win.x + win.w * 0.2, win.y + 62);
      ctx.lineTo(win.x + win.w * 0.52, win.y + 82);
      ctx.lineTo(win.x + win.w * 0.8, win.y + 52);
      ctx.lineTo(win.x + win.w, win.y + 72);
      ctx.lineTo(win.x + win.w, win.y + win.h);
      ctx.closePath();
      ctx.fill();

      // Closer snow-capped jagged ridge peaks
      ctx.fillStyle = '#152236';
      ctx.beginPath();
      ctx.moveTo(win.x, win.y + win.h);
      ctx.lineTo(win.x + win.w * 0.16, win.y + 52);
      ctx.lineTo(win.x + win.w * 0.34, win.y + 74);
      ctx.lineTo(win.x + win.w * 0.58, win.y + 34);
      ctx.lineTo(win.x + win.w * 0.84, win.y + 68);
      ctx.lineTo(win.x + win.w, win.y + 48);
      ctx.lineTo(win.x + win.w, win.y + win.h);
      ctx.closePath();
      ctx.fill();

      // Snow caps on peak shoulders
      ctx.fillStyle = hexToRgba(FORGE_PALETTE.snowCap, 0.82);
      ctx.beginPath();
      ctx.moveTo(win.x + win.w * 0.58, win.y + 34);
      ctx.lineTo(win.x + win.w * 0.48, win.y + 54);
      ctx.lineTo(win.x + win.w * 0.57, win.y + 50);
      ctx.lineTo(win.x + win.w * 0.67, win.y + 55);
      ctx.closePath();
      ctx.fill();

      ctx.beginPath();
      ctx.moveTo(win.x + win.w * 0.16, win.y + 52);
      ctx.lineTo(win.x + win.w * 0.08, win.y + 68);
      ctx.lineTo(win.x + win.w * 0.17, win.y + 65);
      ctx.lineTo(win.x + win.w * 0.25, win.y + 68);
      ctx.closePath();
      ctx.fill();

      // Drifting clouds / alpine mist
      const drift = reducedMotion
        ? 0
        : ((elapsedTime * 10 * windSpeedFactor * dirSign + seedOffset) % (win.w + 48)) - 24;
      ctx.fillStyle = 'rgba(226, 240, 255, 0.14)';
      ctx.fillRect(win.x + drift, win.y + 22, 46, 9);
      ctx.fillRect(win.x + ((drift + win.w * 0.55) % (win.w + 20)) - 10, win.y + 84, 58, 12);
    };

    drawMountainWindowBackdrop(LEFT_WINDOW, 18);
    drawMountainWindowBackdrop(RIGHT_WINDOW, 74);

    ctx.restore();
  }

  public renderArchitecture(
    ctx: CanvasRenderingContext2D,
    assets: AssetRegistry,
    elapsedTime: number,
    reducedMotion: boolean,
    windIntensityPct: number,
    gustActive: boolean,
    windDirectionDeg: number,
  ): void {
    const textures = assets.getTextures();

    // 1. Cold mountain stone wall backdrop (masked around the two frost windows)
    if (textures?.stoneWallCanvas) {
      ctx.save();
      ctx.beginPath();
      ctx.rect(0, 0, LOGICAL_WIDTH, LOGICAL_HEIGHT);
      ctx.rect(LEFT_WINDOW.x, LEFT_WINDOW.y, LEFT_WINDOW.w, LEFT_WINDOW.h);
      ctx.rect(RIGHT_WINDOW.x, RIGHT_WINDOW.y, RIGHT_WINDOW.w, RIGHT_WINDOW.h);
      ctx.clip('evenodd');
      ctx.drawImage(textures.stoneWallCanvas, 0, 0, LOGICAL_WIDTH, LOGICAL_HEIGHT);
      // Cool alpine stone tint over base warm stone texture
      ctx.fillStyle = 'rgba(20, 34, 54, 0.42)';
      ctx.fillRect(0, 0, LOGICAL_WIDTH, LOGICAL_HEIGHT);
      ctx.restore();
    } else {
      ctx.fillStyle = FORGE_PALETTE.mountainStone;
      ctx.fillRect(0, 0, LOGICAL_WIDTH, LOGICAL_HEIGHT);
    }

    // Frost-covered windows & icicle sills
    this.renderFrostWindowFrame(ctx, LEFT_WINDOW);
    this.renderFrostWindowFrame(ctx, RIGHT_WINDOW);

    // 2. Alpine soot & cold upper roof gradient
    const skyShade = ctx.createLinearGradient(0, 0, 0, LOGICAL_HEIGHT * 0.72);
    skyShade.addColorStop(0, 'rgba(8, 14, 24, 0.84)');
    skyShade.addColorStop(0.4, 'rgba(13, 22, 36, 0.36)');
    skyShade.addColorStop(1, 'rgba(13, 22, 36, 0.08)');
    ctx.fillStyle = skyShade;
    ctx.fillRect(0, 0, LOGICAL_WIDTH, LOGICAL_HEIGHT);

    // 3. Frozen rocky flagstone floor with frost & snow patches near outer edges
    const floorY = 595;
    const floorGrad = ctx.createLinearGradient(0, floorY, 0, LOGICAL_HEIGHT);
    floorGrad.addColorStop(0, '#1D2939');
    floorGrad.addColorStop(0.45, '#121A26');
    floorGrad.addColorStop(1, '#080C12');
    ctx.fillStyle = floorGrad;
    ctx.fillRect(0, floorY, LOGICAL_WIDTH, LOGICAL_HEIGHT - floorY);

    // Subtle icy glaze along floor top & rocky flagstones
    ctx.fillStyle = 'rgba(147, 197, 253, 0.14)';
    ctx.fillRect(0, floorY, LOGICAL_WIDTH, 4);

    ctx.strokeStyle = 'rgba(5, 9, 15, 0.68)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(0, floorY);
    ctx.lineTo(LOGICAL_WIDTH, floorY);
    for (let fx = 95; fx < LOGICAL_WIDTH; fx += 142) {
      ctx.moveTo(fx, floorY);
      ctx.lineTo(fx - 34, LOGICAL_HEIGHT);
    }
    ctx.moveTo(0, floorY + 52);
    ctx.lineTo(LOGICAL_WIDTH, floorY + 52);
    ctx.stroke();

    // Snow drifts along far left & far right floor walls
    ctx.fillStyle = 'rgba(224, 242, 254, 0.25)';
    ctx.beginPath();
    ctx.moveTo(0, floorY);
    ctx.quadraticCurveTo(45, floorY - 12, 92, floorY);
    ctx.closePath();
    ctx.fill();

    ctx.beginPath();
    ctx.moveTo(LOGICAL_WIDTH - 110, floorY);
    ctx.quadraticCurveTo(LOGICAL_WIDTH - 48, floorY - 14, LOGICAL_WIDTH, floorY);
    ctx.closePath();
    ctx.fill();

    // 4. Frozen water containers beside left wall (non-station environmental props)
    this.renderFrozenWaterCasks(ctx, 36, 514);

    // 5. Dark pine timber beams, snow-dusted eaves, and swaying lanterns
    this.renderTimberRoofAndSnowEaves(
      ctx,
      textures?.timberGrainCanvas ?? null,
      textures?.ironPlateCanvas ?? null,
      floorY,
      elapsedTime,
      reducedMotion,
      windIntensityPct,
      gustActive,
      windDirectionDeg,
    );
  }

  private renderFrostWindowFrame(
    ctx: CanvasRenderingContext2D,
    win: { x: number; y: number; w: number; h: number },
  ): void {
    ctx.save();

    // Frost glazing in pane corners
    const frostGrad = ctx.createRadialGradient(
      win.x + win.w * 0.5,
      win.y + win.h * 0.5,
      win.w * 0.16,
      win.x + win.w * 0.5,
      win.y + win.h * 0.5,
      win.w * 0.72,
    );
    frostGrad.addColorStop(0, 'rgba(186, 230, 253, 0.04)');
    frostGrad.addColorStop(1, 'rgba(224, 242, 254, 0.36)');
    ctx.fillStyle = frostGrad;
    ctx.fillRect(win.x, win.y, win.w, win.h);

    // Iron mullion bars
    ctx.fillStyle = '#1B2533';
    for (let bx = win.x + 34; bx < win.x + win.w - 10; bx += 36) {
      ctx.fillRect(bx, win.y, 4, win.h);
    }
    ctx.fillRect(win.x, win.y + win.h * 0.48, win.w, 4);

    // Stone sill + snow cap
    ctx.strokeStyle = FORGE_PALETTE.frostSlate;
    ctx.lineWidth = 5;
    ctx.strokeRect(win.x, win.y, win.w, win.h);

    ctx.fillStyle = hexToRgba(FORGE_PALETTE.snowCap, 0.76);
    ctx.fillRect(win.x - 4, win.y + win.h - 2, win.w + 8, 7);

    // Tiny icicles along top sill
    ctx.fillStyle = 'rgba(186, 230, 253, 0.65)';
    for (let ix = win.x + 12; ix < win.x + win.w - 8; ix += 22) {
      ctx.beginPath();
      ctx.moveTo(ix, win.y + 3);
      ctx.lineTo(ix + 5, win.y + 3);
      ctx.lineTo(ix + 2.5, win.y + 14 + (ix % 7));
      ctx.closePath();
      ctx.fill();
    }

    ctx.restore();
  }

  private renderFrozenWaterCasks(ctx: CanvasRenderingContext2D, x: number, y: number): void {
    ctx.save();
    // Wooden frost-rim cask 1
    ctx.fillStyle = FORGE_PALETTE.pineTimberDark;
    ctx.fillRect(x, y + 18, 42, 62);
    ctx.fillStyle = FORGE_PALETTE.ironMid;
    ctx.fillRect(x - 1, y + 28, 44, 5);
    ctx.fillRect(x - 1, y + 60, 44, 5);
    // Ice crust cap
    ctx.fillStyle = FORGE_PALETTE.iceHighlight;
    ctx.fillRect(x + 2, y + 14, 38, 6);
    ctx.fillStyle = FORGE_PALETTE.snowCap;
    ctx.fillRect(x + 4, y + 11, 22, 4);
    ctx.restore();
  }

  private renderTimberRoofAndSnowEaves(
    ctx: CanvasRenderingContext2D,
    timberTex: HTMLCanvasElement | null,
    ironTex: HTMLCanvasElement | null,
    floorY: number,
    elapsedTime: number,
    reducedMotion: boolean,
    windIntensityPct: number,
    gustActive: boolean,
    windDirectionDeg: number,
  ): void {
    const beamH = 54;
    if (timberTex) {
      const pattern = ctx.createPattern(timberTex, 'repeat-x');
      ctx.fillStyle = pattern ?? FORGE_PALETTE.pineTimberDark;
    } else {
      ctx.fillStyle = FORGE_PALETTE.pineTimberDark;
    }
    ctx.fillRect(0, 0, LOGICAL_WIDTH, beamH);

    // Cool slate glaze over timber beam
    ctx.fillStyle = 'rgba(20, 32, 48, 0.35)';
    ctx.fillRect(0, 0, LOGICAL_WIDTH, beamH);

    // Snow-covered rooftop eave band along top ceiling edge
    ctx.fillStyle = hexToRgba(FORGE_PALETTE.snowCap, 0.72);
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(LOGICAL_WIDTH, 0);
    ctx.lineTo(LOGICAL_WIDTH, 11);
    for (let sx = LOGICAL_WIDTH; sx >= 0; sx -= 80) {
      ctx.quadraticCurveTo(sx - 40, 18, sx - 80, 10);
    }
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = FORGE_PALETTE.pineTimberEdge;
    ctx.fillRect(0, beamH - 4, LOGICAL_WIDTH, 4);

    // Dark wooden angled roof braces
    const drawBrace = (bx: number, dir: 1 | -1): void => {
      ctx.save();
      ctx.fillStyle = FORGE_PALETTE.pineTimberDark;
      ctx.beginPath();
      ctx.moveTo(bx, beamH);
      ctx.lineTo(bx + 28 * dir, beamH);
      ctx.lineTo(bx + 90 * dir, beamH + 84);
      ctx.lineTo(bx + 62 * dir, beamH + 84);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = FORGE_PALETTE.frostSlate;
      ctx.lineWidth = 1.5;
      ctx.stroke();
      ctx.restore();
    };
    drawBrace(36, 1);
    drawBrace(1244, -1);

    // Structural dark timber columns
    const pillars = [24, 514, 1216];
    for (const px of pillars) {
      const pw = px === 514 ? 20 : 34;
      ctx.fillStyle = FORGE_PALETTE.pineTimberDark;
      ctx.fillRect(px, beamH, pw, floorY - beamH);
      ctx.fillStyle = FORGE_PALETTE.pineTimberEdge;
      ctx.fillRect(px + pw - 4, beamH, 4, floorY - beamH);

      ctx.fillStyle = FORGE_PALETTE.ironMid;
      ctx.fillRect(px - 2, beamH + 22, pw + 4, 13);
      ctx.fillRect(px - 2, floorY - 56, pw + 4, 15);
    }

    // Overhead alpine catwalk shelf on upper right
    const platX = 878;
    const platY = 148;
    const platW = 338;
    if (ironTex) {
      const ironPat = ctx.createPattern(ironTex, 'repeat');
      ctx.fillStyle = ironPat ?? FORGE_PALETTE.weatheredIron;
    } else {
      ctx.fillStyle = FORGE_PALETTE.weatheredIron;
    }
    ctx.fillRect(platX, platY, platW, 13);
    ctx.fillStyle = hexToRgba(FORGE_PALETTE.iceHighlight, 0.35);
    ctx.fillRect(platX, platY, platW, 2);

    // Overhead pulley rail
    ctx.fillStyle = FORGE_PALETTE.ironDark;
    ctx.fillRect(340, 72, 876, 10);
    ctx.fillStyle = FORGE_PALETTE.frostSlate;
    ctx.fillRect(340, 72, 876, 2);

    // Wind-responsive hanging lanterns
    const windFactor = clamp(windIntensityPct / 100, 0, 1);
    const dirBias = windDirectionDeg >= 180 ? -1 : 1;
    const swayBase = dirBias * (0.04 + windFactor * (gustActive ? 0.18 : 0.11));
    const swayA = reducedMotion
      ? swayBase * 0.4
      : swayBase + Math.sin(elapsedTime * (2.2 + windFactor * 2.5)) * (0.05 + windFactor * 0.08);
    const swayB = reducedMotion
      ? swayBase * 0.4
      : swayBase + Math.sin(elapsedTime * (2.5 + windFactor * 2.4) + 1.2) * (0.05 + windFactor * 0.08);

    this.renderHangingLantern(ctx, 522, 82, 58, swayA);
    this.renderHangingLantern(ctx, 865, 82, 62, swayB);
  }

  private renderHangingLantern(
    ctx: CanvasRenderingContext2D,
    anchorX: number,
    anchorY: number,
    chainLen: number,
    angle: number,
  ): void {
    ctx.save();
    ctx.translate(anchorX, anchorY);
    ctx.rotate(angle);

    // Chain links
    ctx.strokeStyle = FORGE_PALETTE.ironRim;
    ctx.lineWidth = 2;
    for (let ly = 0; ly < chainLen; ly += 10) {
      ctx.strokeRect(-2.5, ly, 5, 7);
    }

    // Lantern cap & housing
    const topY = chainLen;
    ctx.fillStyle = FORGE_PALETTE.ironDark;
    ctx.beginPath();
    ctx.moveTo(-12, topY + 6);
    ctx.lineTo(12, topY + 6);
    ctx.lineTo(7, topY);
    ctx.lineTo(-7, topY);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = 'rgba(251, 191, 36, 0.85)';
    ctx.fillRect(-8, topY + 6, 16, 20);
    ctx.fillStyle = 'rgba(254, 243, 199, 0.9)';
    ctx.fillRect(-4, topY + 10, 8, 12);

    ctx.strokeStyle = FORGE_PALETTE.ironDark;
    ctx.lineWidth = 2;
    ctx.strokeRect(-9, topY + 6, 18, 20);
    ctx.fillStyle = FORGE_PALETTE.ironDark;
    ctx.fillRect(-10, topY + 26, 20, 4);

    ctx.restore();
  }

  public renderWindShieldAssembly(
    ctx: CanvasRenderingContext2D,
    shieldPositionPct: number,
    effectiveClosedPct: number,
    gustActive: boolean,
  ): void {
    // Placement: x: 424, y: 278, w: 90, h: 166
    const x = 424;
    const y = 278;
    const w = 90;
    const h = 166;
    ctx.save();

    // Heavy iron vertical track rails
    ctx.fillStyle = FORGE_PALETTE.ironDark;
    ctx.fillRect(x + 8, y + 10, 10, h - 18);
    ctx.fillRect(x + w - 18, y + 10, 10, h - 18);
    ctx.fillStyle = FORGE_PALETTE.frostSlate;
    ctx.fillRect(x + 6, y + 8, w - 12, 8);

    // Aperture opening behind slats
    ctx.fillStyle = '#0B131E';
    ctx.fillRect(x + 18, y + 18, w - 36, h - 32);

    // Moving Wind Shield shutter plate & bronze louvres
    const travelMax = h - 54;
    const closedFrac = clamp(shieldPositionPct / 100, 0, 1);
    const shutterHeight = Math.round(18 + closedFrac * travelMax);

    const plateGrad = ctx.createLinearGradient(x + 18, y + 18, x + w - 18, y + 18 + shutterHeight);
    plateGrad.addColorStop(0, FORGE_PALETTE.ironMid);
    plateGrad.addColorStop(0.5, FORGE_PALETTE.weatheredIron);
    plateGrad.addColorStop(1, FORGE_PALETTE.ironDark);
    ctx.fillStyle = plateGrad;
    ctx.fillRect(x + 18, y + 18, w - 36, shutterHeight);

    // Horizontal bronze shutter slats
    ctx.strokeStyle = FORGE_PALETTE.copper;
    ctx.lineWidth = 1.5;
    for (let sy = y + 26; sy < y + 16 + shutterHeight; sy += 12) {
      ctx.beginPath();
      ctx.moveTo(x + 20, sy);
      ctx.lineTo(x + w - 20, sy);
      ctx.stroke();
    }

    // Bottom handle bar showing effective ventilation clearance
    ctx.fillStyle = gustActive ? FORGE_PALETTE.iceHighlight : FORGE_PALETTE.copperBright;
    ctx.fillRect(x + 16, y + 16 + shutterHeight, w - 32, 6);

    // Side control crank wheel
    const wheelCx = x + w - 10;
    const wheelCy = y + h * 0.55;
    ctx.strokeStyle = FORGE_PALETTE.copper;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(wheelCx, wheelCy, 11, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = FORGE_PALETTE.bronzeLight;
    ctx.beginPath();
    ctx.arc(wheelCx, wheelCy, 3.5, 0, Math.PI * 2);
    ctx.fill();

    // Small engraved shield gauge tag
    ctx.fillStyle = 'rgba(13, 21, 33, 0.9)';
    ctx.fillRect(x + 18, y + h - 22, w - 36, 16);
    ctx.strokeStyle = FORGE_PALETTE.frostSlate;
    ctx.lineWidth = 1;
    ctx.strokeRect(x + 18, y + h - 22, w - 36, 16);
    ctx.fillStyle = '#E2E8F0';
    ctx.font = '600 10px "JetBrains Mono", monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(`${Math.round(effectiveClosedPct)}%`, x + w * 0.5, y + h - 14);

    ctx.restore();
  }

  public renderMountainWeatherStation(
    ctx: CanvasRenderingContext2D,
    windDirectionDeg: number,
    windIntensityPct: number,
    gustActive: boolean,
    elapsedTime: number,
    reducedMotion: boolean,
  ): void {
    // Placement: x: 1076, y: 318, w: 126, h: 178
    const x = 1076;
    const y = 318;
    const w = 126;
    const h = 178;
    const cx = x + w * 0.5;
    ctx.save();

    // Stone pedestal base & copper-clad timber post
    ctx.fillStyle = FORGE_PALETTE.mountainStone;
    ctx.fillRect(cx - 28, y + h - 22, 56, 22);
    ctx.strokeStyle = FORGE_PALETTE.frostSlate;
    ctx.lineWidth = 1.5;
    ctx.strokeRect(cx - 28, y + h - 22, 56, 22);

    ctx.fillStyle = FORGE_PALETTE.pineTimberDark;
    ctx.fillRect(cx - 8, y + 38, 16, h - 60);
    ctx.fillStyle = FORGE_PALETTE.copper;
    ctx.fillRect(cx - 10, y + 66, 20, 7);
    ctx.fillRect(cx - 10, y + 128, 20, 7);

    // Spinning 3-cup anemometer assembly on upper arm
    const spinSpeed = reducedMotion ? 0 : 1.2 + (clamp(windIntensityPct, 0, 100) / 100) * (gustActive ? 10 : 6.5);
    const phase = elapsedTime * spinSpeed;
    const cupY = y + 36;
    ctx.strokeStyle = FORGE_PALETTE.bronzeLight;
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(cx - 28, cupY);
    ctx.lineTo(cx + 28, cupY);
    ctx.stroke();

    const cupOffset = Math.sin(phase) * 24;
    ctx.fillStyle = FORGE_PALETTE.copperBright;
    ctx.beginPath();
    ctx.arc(cx + cupOffset, cupY, 5.5, 0, Math.PI * 2);
    ctx.arc(cx - cupOffset, cupY, 5.5, 0, Math.PI * 2);
    ctx.fill();

    // Rotating brass wind vane arrow at mast top
    const vaneY = y + 16;
    const vaneScaleX = Math.cos(((windDirectionDeg - 90) * Math.PI) / 180);
    const arrowHalf = 26 * (0.38 + Math.abs(vaneScaleX) * 0.62);
    const arrowDir = vaneScaleX >= 0 ? 1 : -1;

    ctx.strokeStyle = FORGE_PALETTE.amberGlow;
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(cx - arrowHalf * arrowDir, vaneY);
    ctx.lineTo(cx + arrowHalf * arrowDir, vaneY);
    ctx.stroke();

    // Arrowhead
    ctx.fillStyle = gustActive ? FORGE_PALETTE.iceHighlight : FORGE_PALETTE.amberGlow;
    ctx.beginPath();
    ctx.moveTo(cx + (arrowHalf + 6) * arrowDir, vaneY);
    ctx.lineTo(cx + (arrowHalf - 3) * arrowDir, vaneY - 5);
    ctx.lineTo(cx + (arrowHalf - 3) * arrowDir, vaneY + 5);
    ctx.closePath();
    ctx.fill();

    // Brass telemetry instrument housing (thermometer + wind speed dial; NO elevation/kPa display)
    const boxW = 86;
    const boxH = 54;
    const boxX = cx - boxW * 0.5;
    const boxY = y + 76;
    ctx.fillStyle = '#0F1726';
    ctx.fillRect(boxX, boxY, boxW, boxH);
    ctx.strokeStyle = gustActive ? FORGE_PALETTE.iceHighlight : FORGE_PALETTE.copper;
    ctx.lineWidth = 2;
    ctx.strokeRect(boxX, boxY, boxW, boxH);

    // Cold blue mercury thermometer column on left of dial box
    ctx.fillStyle = '#1E293B';
    ctx.fillRect(boxX + 9, boxY + 9, 8, 36);
    ctx.fillStyle = FORGE_PALETTE.iceHighlight;
    ctx.fillRect(boxX + 11, boxY + 26, 4, 17);

    ctx.fillStyle = '#BAE6FD';
    ctx.font = '600 10px "JetBrains Mono", monospace';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText('-10°C', boxX + 24, boxY + 20);
    ctx.fillStyle = gustActive ? '#FCD34D' : '#E2E8F0';
    ctx.fillText(`${Math.round(windIntensityPct)}% WND`, boxX + 24, boxY + 37);

    ctx.restore();
  }

  public renderForegroundDecorations(ctx: CanvasRenderingContext2D): void {
    ctx.save();

    // Dark timber/frost corner vignettes
    ctx.fillStyle = 'rgba(7, 11, 18, 0.94)';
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

    // Foreground floor frost-trimmed iron ledge
    ctx.fillStyle = FORGE_PALETTE.ironDark;
    ctx.fillRect(0, 706, LOGICAL_WIDTH, 14);
    ctx.fillStyle = 'rgba(147, 197, 253, 0.25)';
    ctx.fillRect(0, 706, LOGICAL_WIDTH, 2);

    ctx.restore();
  }
}
