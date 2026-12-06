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
}
