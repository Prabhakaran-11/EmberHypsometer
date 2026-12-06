import { FORGE_PALETTE } from '../assets/ForgePalette';
import { hexToRgba, lerpHexColor } from '../utils/color';
import { clamp, randomRange } from '../utils/math';
import { ParticleDensity } from '../utils/storage';

export interface EmberParticle {
  active: boolean;
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  age: number;
  lifetime: number;
  swayPhase: number;
  swayFrequency: number;
  brightness: number;
}

export class EmberPool {
  public readonly particles: EmberParticle[] = [];

  constructor(capacity = 84) {
    for (let i = 0; i < capacity; i++) {
      this.particles.push({
        active: false,
        x: 0,
        y: 0,
        vx: 0,
        vy: 0,
        size: 2,
        age: 0,
        lifetime: 3,
        swayPhase: 0,
        swayFrequency: 1.5,
        brightness: 1,
      });
    }
  }

  public spawn(x: number, y: number, boost = 1): boolean {
    for (let i = 0; i < this.particles.length; i++) {
      const p = this.particles[i];
      if (!p.active) {
        p.active = true;
        p.x = x;
        p.y = y;
        p.vx = randomRange(-18, 22) * boost;
        p.vy = randomRange(-48, -22) * boost;
        p.size = randomRange(1.4, 3.3);
        p.age = 0;
        p.lifetime = randomRange(2.4, 5.2);
        p.swayPhase = randomRange(0, Math.PI * 2);
        p.swayFrequency = randomRange(1.2, 2.8);
        p.brightness = randomRange(0.65, 1);
        return true;
      }
    }
    return false;
  }

  public render(ctx: CanvasRenderingContext2D, density: ParticleDensity): void {
    const stride = density === 'low' ? 3 : density === 'medium' ? 2 : 1;
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';

    for (let i = 0; i < this.particles.length; i += stride) {
      const p = this.particles[i];
      if (!p.active) continue;

      const lifeRatio = clamp(p.age / p.lifetime, 0, 1);
      const fadeIn = clamp(lifeRatio * 5, 0, 1);
      const fadeOut = 1 - Math.pow(lifeRatio, 1.8);
      const alpha = fadeIn * fadeOut * p.brightness;
      if (alpha <= 0.02) continue;

      const coreColor = lerpHexColor(FORGE_PALETTE.hearthWhite, FORGE_PALETTE.burntOrange, lifeRatio);

      const haloRadius = p.size * 3.4;
      const halo = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, haloRadius);
      halo.addColorStop(0, hexToRgba(FORGE_PALETTE.amberGlow, alpha * 0.55));
      halo.addColorStop(0.5, hexToRgba(FORGE_PALETTE.burntOrange, alpha * 0.2));
      halo.addColorStop(1, 'rgba(217, 91, 22, 0)');
      ctx.fillStyle = halo;
      ctx.beginPath();
      ctx.arc(p.x, p.y, haloRadius, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = coreColor;
      ctx.globalAlpha = clamp(alpha, 0, 1);
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size * (1 - lifeRatio * 0.35), 0, Math.PI * 2);
      ctx.fill();
      ctx.globalAlpha = 1;
    }

    ctx.restore();
  }

  public clear(): void {
    for (let i = 0; i < this.particles.length; i++) {
      this.particles[i].active = false;
    }
  }
}
