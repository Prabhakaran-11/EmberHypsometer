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

    // Primary warm furnace bloom spilling across stone wall, floor, and workbench
    const primaryRadius = 560;
    const primary = ctx.createRadialGradient(hearthX, hearthY, 22, hearthX, hearthY, primaryRadius);
    primary.addColorStop(0, hexToRgba(FORGE_PALETTE.amberGlow, 0.34 * intensity));
    primary.addColorStop(0.35, hexToRgba(FORGE_PALETTE.burntOrange, 0.2 * intensity));
    primary.addColorStop(0.7, hexToRgba(FORGE_PALETTE.copper, 0.07 * intensity));
    primary.addColorStop(1, 'rgba(217, 91, 22, 0)');

    ctx.fillStyle = primary;
    ctx.fillRect(0, 0, LOGICAL_WIDTH, LOGICAL_HEIGHT);

    // Floor bounce reflection pool in front of hearth
    const floorLight = ctx.createRadialGradient(hearthX + 45, 620, 18, hearthX + 45, 620, 320);
    floorLight.addColorStop(0, hexToRgba(FORGE_PALETTE.burntOrange, 0.28 * intensity));
    floorLight.addColorStop(0.55, hexToRgba(FORGE_PALETTE.copper, 0.09 * intensity));
    floorLight.addColorStop(1, 'rgba(217, 91, 22, 0)');

    ctx.fillStyle = floorLight;
    ctx.fillRect(0, 520, LOGICAL_WIDTH, LOGICAL_HEIGHT - 520);

    ctx.restore();
  }

  public renderAtmosphereAndVignette(
    ctx: CanvasRenderingContext2D,
    scrimAlpha = 0,
  ): void {
    ctx.save();

    // Edge vignette to keep focal depth centered on the workshop
    const vignette = ctx.createRadialGradient(
      LOGICAL_WIDTH * 0.5,
      LOGICAL_HEIGHT * 0.48,
      LOGICAL_WIDTH * 0.26,
      LOGICAL_WIDTH * 0.5,
      LOGICAL_HEIGHT * 0.5,
      LOGICAL_WIDTH * 0.68,
    );
    vignette.addColorStop(0, 'rgba(9, 8, 7, 0)');
    vignette.addColorStop(0.72, 'rgba(9, 8, 7, 0.36)');
    vignette.addColorStop(1, 'rgba(6, 5, 5, 0.78)');

    ctx.fillStyle = vignette;
    ctx.fillRect(0, 0, LOGICAL_WIDTH, LOGICAL_HEIGHT);

    if (scrimAlpha > 0) {
      ctx.fillStyle = `rgba(9, 8, 7, ${scrimAlpha})`;
      ctx.fillRect(0, 0, LOGICAL_WIDTH, LOGICAL_HEIGHT);
    }

    ctx.restore();
  }
}
