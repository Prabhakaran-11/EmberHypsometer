import { FORGE_PALETTE } from '../assets/ForgePalette';
import { hexToRgba } from '../utils/color';
import { LOGICAL_HEIGHT, LOGICAL_WIDTH } from '../utils/constants';

export class LightingRenderer {
  public renderHearthLighting(
    ctx: CanvasRenderingContext2D,
    hearthX: number,
    hearthY: number,
    intensity: number,
  ): void {
    ctx.save();
    ctx.globalCompositeOperation = 'screen';

    // 1. Primary warm furnace bloom spilling across stone wall, charcoal bunker, and workbench
    const primaryRadius = 590;
    const primary = ctx.createRadialGradient(hearthX, hearthY, 20, hearthX, hearthY, primaryRadius);
    primary.addColorStop(0, hexToRgba(FORGE_PALETTE.glowingAmber, 0.36 * intensity));
    primary.addColorStop(0.32, hexToRgba(FORGE_PALETTE.burntOrange, 0.22 * intensity));
    primary.addColorStop(0.68, hexToRgba(FORGE_PALETTE.copper, 0.08 * intensity));
    primary.addColorStop(1, 'rgba(217, 91, 22, 0)');

    ctx.fillStyle = primary;
    ctx.fillRect(0, 0, LOGICAL_WIDTH, LOGICAL_HEIGHT);

    // 2. Floor reflection bounce pool in front of hearth & charcoal bin
    const floorLight = ctx.createRadialGradient(hearthX + 55, 622, 18, hearthX + 55, 622, 340);
    floorLight.addColorStop(0, hexToRgba(FORGE_PALETTE.burntOrange, 0.3 * intensity));
    floorLight.addColorStop(0.55, hexToRgba(FORGE_PALETTE.copper, 0.1 * intensity));
    floorLight.addColorStop(1, 'rgba(217, 91, 22, 0)');

    ctx.fillStyle = floorLight;
    ctx.fillRect(0, 515, LOGICAL_WIDTH, LOGICAL_HEIGHT - 515);

    // 3. Localized subtle lighting pools over key equipment so stations remain legible even when cold
    const drawLocalPool = (lx: number, ly: number, radius: number, color: string, alpha: number): void => {
      const g = ctx.createRadialGradient(lx, ly, 8, lx, ly, radius);
      g.addColorStop(0, hexToRgba(color, alpha));
      g.addColorStop(1, 'rgba(0, 0, 0, 0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(lx, ly, radius, 0, Math.PI * 2);
      ctx.fill();
    };

    const taskAlpha = Math.max(0.055, 0.14 * intensity);
    // Hypsometer & Workbench warm task pool
    drawLocalPool(730, 385, 195, FORGE_PALETTE.amberGlow, taskAlpha);
    // Barometric tubes & gauge warm rim glow
    drawLocalPool(645, 255, 160, FORGE_PALETTE.copperBright, Math.max(0.05, 0.12 * intensity));
    // Coupled gear train subtle cool-slate + copper rim reflection
    drawLocalPool(1070, 390, 175, FORGE_PALETTE.bronzeLight, 0.1);

    ctx.restore();
  }

  public renderVolumetricLightShafts(
    ctx: CanvasRenderingContext2D,
    elapsedTime: number,
    reducedMotion: boolean,
  ): void {
    ctx.save();
    ctx.globalCompositeOperation = 'screen';

    // Subtle twilight light shaft slanting down from the high arched casement window
    const shimmer = reducedMotion ? 1 : 0.92 + Math.sin(elapsedTime * 0.7) * 0.08;
    const shaftGrad = ctx.createLinearGradient(1040, 100, 760, 560);
    shaftGrad.addColorStop(0, `rgba(148, 175, 205, ${(0.09 * shimmer).toFixed(3)})`);
    shaftGrad.addColorStop(0.6, `rgba(130, 150, 175, ${(0.035 * shimmer).toFixed(3)})`);
    shaftGrad.addColorStop(1, 'rgba(130, 150, 175, 0)');

    ctx.fillStyle = shaftGrad;
    ctx.beginPath();
    ctx.moveTo(968, 96);
    ctx.lineTo(1132, 96);
    ctx.lineTo(890, 580);
    ctx.lineTo(690, 580);
    ctx.closePath();
    ctx.fill();

    ctx.restore();
  }

  public renderAtmosphereAndVignette(
    ctx: CanvasRenderingContext2D,
    scrimAlpha = 0,
  ): void {
    ctx.save();

    // Soft dark corners & edge vignette preserving central forge readability
    const vignette = ctx.createRadialGradient(
      LOGICAL_WIDTH * 0.48,
      LOGICAL_HEIGHT * 0.48,
      LOGICAL_WIDTH * 0.28,
      LOGICAL_WIDTH * 0.5,
      LOGICAL_HEIGHT * 0.5,
      LOGICAL_WIDTH * 0.72,
    );
    vignette.addColorStop(0, 'rgba(9, 8, 7, 0)');
    vignette.addColorStop(0.75, 'rgba(9, 8, 7, 0.34)');
    vignette.addColorStop(1, 'rgba(6, 5, 5, 0.76)');

    ctx.fillStyle = vignette;
    ctx.fillRect(0, 0, LOGICAL_WIDTH, LOGICAL_HEIGHT);

    if (scrimAlpha > 0) {
      ctx.fillStyle = `rgba(9, 8, 7, ${scrimAlpha})`;
      ctx.fillRect(0, 0, LOGICAL_WIDTH, LOGICAL_HEIGHT);
    }

    ctx.restore();
  }

  public renderAlpineRidgeLighting(
    ctx: CanvasRenderingContext2D,
    hearthX: number,
    hearthY: number,
    hearthIntensity: number,
    elapsedTime: number,
    reducedMotion: boolean,
    windIntensityPct: number,
    gustActive: boolean,
  ): void {
    ctx.save();
    ctx.globalCompositeOperation = 'screen';

    // 1. Cold alpine moonlight / twilight glow pouring through frost-covered windows
    const drawColdWindowLight = (wx: number, wy: number, radius: number, alpha: number): void => {
      const grad = ctx.createRadialGradient(wx, wy, 14, wx, wy, radius);
      grad.addColorStop(0, hexToRgba(FORGE_PALETTE.lanternColdBlue, alpha));
      grad.addColorStop(0.5, hexToRgba(FORGE_PALETTE.glacierBlue, alpha * 0.45));
      grad.addColorStop(1, 'rgba(30, 58, 95, 0)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(wx, wy, radius, 0, Math.PI * 2);
      ctx.fill();
    };

    const gustFlicker = reducedMotion ? 1 : 0.92 + Math.sin(elapsedTime * (gustActive ? 5.2 : 1.8)) * 0.08;
    drawColdWindowLight(170, 140, 320, 0.2 * gustFlicker);
    drawColdWindowLight(1018, 140, 360, 0.24 * gustFlicker);

    // 2. Diagonal cold blue shafts from the two high mountain windows
    const leftShaft = ctx.createLinearGradient(165, 80, 380, 560);
    leftShaft.addColorStop(0, 'rgba(147, 197, 253, 0.10)');
    leftShaft.addColorStop(0.7, 'rgba(96, 165, 250, 0.03)');
    leftShaft.addColorStop(1, 'rgba(96, 165, 250, 0)');
    ctx.fillStyle = leftShaft;
    ctx.beginPath();
    ctx.moveTo(96, 78);
    ctx.lineTo(244, 78);
    ctx.lineTo(420, 595);
    ctx.lineTo(185, 595);
    ctx.closePath();
    ctx.fill();

    const rightShaft = ctx.createLinearGradient(1020, 80, 800, 560);
    rightShaft.addColorStop(0, 'rgba(147, 197, 253, 0.12)');
    rightShaft.addColorStop(0.7, 'rgba(96, 165, 250, 0.035)');
    rightShaft.addColorStop(1, 'rgba(96, 165, 250, 0)');
    ctx.fillStyle = rightShaft;
    ctx.beginPath();
    ctx.moveTo(924, 78);
    rightShaft && ctx.lineTo(1114, 78);
    ctx.lineTo(955, 595);
    ctx.lineTo(745, 595);
    ctx.closePath();
    ctx.fill();

    // 3. Warm orange hearth bloom & floor bounce contrasting the cold blue atmosphere
    const primary = ctx.createRadialGradient(hearthX, hearthY, 18, hearthX, hearthY, 540);
    primary.addColorStop(0, hexToRgba(FORGE_PALETTE.glowingAmber, 0.38 * hearthIntensity));
    primary.addColorStop(0.32, hexToRgba(FORGE_PALETTE.burntOrange, 0.23 * hearthIntensity));
    primary.addColorStop(0.7, hexToRgba(FORGE_PALETTE.copper, 0.075 * hearthIntensity));
    primary.addColorStop(1, 'rgba(217, 91, 22, 0)');
    ctx.fillStyle = primary;
    ctx.fillRect(0, 0, LOGICAL_WIDTH, LOGICAL_HEIGHT);

    const floorLight = ctx.createRadialGradient(hearthX + 42, 622, 18, hearthX + 42, 622, 320);
    floorLight.addColorStop(0, hexToRgba(FORGE_PALETTE.burntOrange, 0.28 * hearthIntensity));
    floorLight.addColorStop(0.55, hexToRgba(FORGE_PALETTE.copper, 0.09 * hearthIntensity));
    floorLight.addColorStop(1, 'rgba(217, 91, 22, 0)');
    ctx.fillStyle = floorLight;
    ctx.fillRect(0, 515, LOGICAL_WIDTH, LOGICAL_HEIGHT - 515);

    // 4. Swaying hanging lantern warm/cool pools + instrument task pools
    const windRatio = Math.max(0, Math.min(1, windIntensityPct / 100));
    const swayOffsetA = reducedMotion ? 0 : Math.sin(elapsedTime * (1.8 + windRatio * 2.5)) * (8 + windRatio * 14);
    const swayOffsetB = reducedMotion ? 0 : Math.sin(elapsedTime * (2.1 + windRatio * 2.4) + 1.3) * (8 + windRatio * 14);

    const drawPool = (lx: number, ly: number, radius: number, color: string, alpha: number): void => {
      const g = ctx.createRadialGradient(lx, ly, 6, lx, ly, radius);
      g.addColorStop(0, hexToRgba(color, alpha));
      g.addColorStop(1, 'rgba(0, 0, 0, 0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(lx, ly, radius, 0, Math.PI * 2);
      ctx.fill();
    };

    drawPool(522 + swayOffsetA, 152, 165, FORGE_PALETTE.amberGlow, 0.22);
    drawPool(865 + swayOffsetB, 156, 165, FORGE_PALETTE.amberGlow, 0.2);
    drawPool(835, 385, 185, FORGE_PALETTE.amberGlow, Math.max(0.06, 0.14 * hearthIntensity));
    drawPool(1139, 395, 165, FORGE_PALETTE.iceHighlight, 0.14);

    ctx.restore();
  }

  public renderAlpineVignette(ctx: CanvasRenderingContext2D, scrimAlpha = 0): void {
    ctx.save();
    const vignette = ctx.createRadialGradient(
      LOGICAL_WIDTH * 0.48,
      LOGICAL_HEIGHT * 0.48,
      LOGICAL_WIDTH * 0.29,
      LOGICAL_WIDTH * 0.5,
      LOGICAL_HEIGHT * 0.5,
      LOGICAL_WIDTH * 0.74,
    );
    vignette.addColorStop(0, 'rgba(7, 13, 24, 0)');
    vignette.addColorStop(0.75, 'rgba(7, 13, 24, 0.34)');
    vignette.addColorStop(1, 'rgba(5, 9, 17, 0.78)');

    ctx.fillStyle = vignette;
    ctx.fillRect(0, 0, LOGICAL_WIDTH, LOGICAL_HEIGHT);

    if (scrimAlpha > 0) {
      ctx.fillStyle = `rgba(6, 10, 18, ${scrimAlpha})`;
      ctx.fillRect(0, 0, LOGICAL_WIDTH, LOGICAL_HEIGHT);
    }
    ctx.restore();
  }
}
