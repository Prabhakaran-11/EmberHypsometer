import { clamp, randomRange } from '../utils/math';
import { ParticleDensity } from '../utils/storage';

export interface SmokeWisp {
  active: boolean;
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  age: number;
  lifetime: number;
  alpha: number;
  swayPhase: number;
}

export class SmokePool {
  public readonly wisps: SmokeWisp[] = [];

  constructor(capacity = 28) {
    for (let i = 0; i < capacity; i++) {
      this.wisps.push({
        active: false,
        x: 0,
        y: 0,
        vx: 0,
        vy: 0,
        radius: 20,
        age: 0,
        lifetime: 4,
        alpha: 0.1,
        swayPhase: 0,
      });
    }
  }

  public spawn(x: number, y: number): boolean {
    for (let i = 0; i < this.wisps.length; i++) {
      const w = this.wisps[i];
      if (!w.active) {
        w.active = true;
        w.x = x;
        w.y = y;
        w.vx = randomRange(-7, 11);
        w.vy = randomRange(-24, -14);
        w.radius = randomRange(18, 34);
        w.age = 0;
        w.lifetime = randomRange(3.4, 5.8);
        w.alpha = randomRange(0.06, 0.14);
        w.swayPhase = randomRange(0, Math.PI * 2);
        return true;
      }
    }
    return false;
  }

  public update(dt: number, elapsedTime: number, reducedMotion: boolean): void {
    const motionFactor = reducedMotion ? 0.35 : 1;
    for (let i = 0; i < this.wisps.length; i++) {
      const w = this.wisps[i];
      if (!w.active) continue;

      w.age += dt;
      if (w.age >= w.lifetime) {
        w.active = false;
        continue;
      }

      const drift = Math.sin(elapsedTime * 0.9 + w.swayPhase) * 9 * motionFactor;
      w.x += (w.vx + drift) * dt * motionFactor;
      w.y += w.vy * dt * motionFactor;
      w.radius += 7.5 * dt;
    }
  }

  public render(ctx: CanvasRenderingContext2D, density: ParticleDensity): void {
    const stride = density === 'low' ? 3 : density === 'medium' ? 2 : 1;
    ctx.save();

    for (let i = 0; i < this.wisps.length; i += stride) {
      const w = this.wisps[i];
      if (!w.active) continue;

      const t = clamp(w.age / w.lifetime, 0, 1);
      const fadeIn = clamp(t * 3.5, 0, 1);
      const fadeOut = 1 - Math.pow(t, 1.4);
      const alpha = w.alpha * fadeIn * fadeOut;
      if (alpha <= 0.005) continue;

      const grad = ctx.createRadialGradient(w.x, w.y, 2, w.x, w.y, w.radius);
      grad.addColorStop(0, `rgba(110, 92, 78, ${alpha.toFixed(3)})`);
      grad.addColorStop(0.55, `rgba(42, 35, 31, ${(alpha * 0.65).toFixed(3)})`);
      grad.addColorStop(1, 'rgba(13, 12, 11, 0)');

      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(w.x, w.y, w.radius, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.restore();
  }

  public clear(): void {
    for (let i = 0; i < this.wisps.length; i++) {
      this.wisps[i].active = false;
    }
  }
}
