import { FORGE_PALETTE } from '../assets/ForgePalette';
import { hexToRgba } from '../utils/color';
import { LOGICAL_HEIGHT, LOGICAL_WIDTH } from '../utils/constants';
import { clamp, randomRange } from '../utils/math';
import { ParticleDensity } from '../utils/storage';

export type AtmosphericParticleKind = 'spark' | 'dust' | 'ash';

export interface AtmosphericParticle {
  active: boolean;
  kind: AtmosphericParticleKind;
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  age: number;
  lifetime: number;
  phase: number;
  alpha: number;
}

export class EnvironmentalParticlePool {
  public readonly particles: AtmosphericParticle[] = [];

  constructor(capacity = 110) {
    for (let i = 0; i < capacity; i++) {
      this.particles.push({
        active: false,
        kind: 'dust',
        x: 0,
        y: 0,
        vx: 0,
        vy: 0,
        size: 1.5,
        age: 0,
        lifetime: 4,
        phase: 0,
        alpha: 0.3,
      });
    }
  }

  public spawnSpark(x: number, y: number, boost = 1): boolean {
    const slot = this.acquire();
    if (!slot) return false;
    slot.kind = 'spark';
    slot.x = x;
    slot.y = y;
    slot.vx = randomRange(-55, 68) * boost;
    slot.vy = randomRange(-135, -75) * boost;
    slot.size = randomRange(1.1, 2.2);
    slot.age = 0;
    slot.lifetime = randomRange(0.45, 0.95);
    slot.phase = randomRange(0, Math.PI * 2);
    slot.alpha = randomRange(0.75, 1);
    return true;
  }

  public spawnDust(): boolean {
    const slot = this.acquire();
    if (!slot) return false;
    slot.kind = 'dust';
    slot.x = randomRange(60, LOGICAL_WIDTH - 60);
    slot.y = randomRange(80, LOGICAL_HEIGHT - 120);
    slot.vx = randomRange(-8, 8);
    slot.vy = randomRange(-6, 4);
    slot.size = randomRange(1.0, 2.2);
    slot.age = 0;
    slot.lifetime = randomRange(5.5, 9.5);
    slot.phase = randomRange(0, Math.PI * 2);
    slot.alpha = randomRange(0.14, 0.32);
    return true;
  }

  public spawnAsh(x: number, y: number): boolean {
    const slot = this.acquire();
    if (!slot) return false;
    slot.kind = 'ash';
    slot.x = x;
    slot.y = y;
    slot.vx = randomRange(6, 22);
    slot.vy = randomRange(10, 24);
    slot.size = randomRange(1.4, 2.8);
    slot.age = 0;
    slot.lifetime = randomRange(4.5, 7.8);
    slot.phase = randomRange(0, Math.PI * 2);
    slot.alpha = randomRange(0.22, 0.45);
    return true;
  }

  private acquire(): AtmosphericParticle | null {
    for (let i = 0; i < this.particles.length; i++) {
      if (!this.particles[i].active) {
        this.particles[i].active = true;
        return this.particles[i];
      }
    }
    return null;
  }

  public render(ctx: CanvasRenderingContext2D, density: ParticleDensity): void {
    const stride = density === 'low' ? 3 : density === 'medium' ? 2 : 1;
    ctx.save();

    for (let i = 0; i < this.particles.length; i += stride) {
      const p = this.particles[i];
      if (!p.active) continue;

      const t = clamp(p.age / p.lifetime, 0, 1);
      const fadeIn = clamp(t * 4, 0, 1);
      const fadeOut = 1 - Math.pow(t, 1.6);
      const alpha = p.alpha * fadeIn * fadeOut;
      if (alpha <= 0.01) continue;

      if (p.kind === 'spark') {
        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        ctx.strokeStyle = hexToRgba(FORGE_PALETTE.hearthWhite, alpha);
        ctx.lineWidth = p.size;
        ctx.beginPath();
        ctx.moveTo(p.x, p.y);
        ctx.lineTo(p.x - p.vx * 0.03, p.y - p.vy * 0.03);
        ctx.stroke();

        ctx.fillStyle = hexToRgba(FORGE_PALETTE.amberGlow, alpha * 0.9);
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size * 0.9, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      } else if (p.kind === 'dust') {
        ctx.fillStyle = hexToRgba(FORGE_PALETTE.dustMote, alpha);
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
        ctx.fill();
      } else {
        ctx.fillStyle = hexToRgba(FORGE_PALETTE.ashFlake, alpha);
        ctx.fillRect(p.x - p.size * 0.5, p.y - p.size * 0.35, p.size, p.size * 0.7);
      }
    }

    ctx.restore();
  }

  public clear(): void {
    for (let i = 0; i < this.particles.length; i++) {
      this.particles[i].active = false;
    }
  }
}
