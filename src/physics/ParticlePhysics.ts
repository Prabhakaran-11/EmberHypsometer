import { EmberParticle } from '../objects/EmberParticle';
import { AtmosphericParticle } from '../objects/EnvironmentalParticles';

export interface EmberPhysicsConfig {
  buoyancy: number;
  drag: number;
  turbulenceAmplitude: number;
}

const DEFAULT_CONFIG: EmberPhysicsConfig = {
  buoyancy: 38,
  drag: 0.55,
  turbulenceAmplitude: 18,
};

export class ParticlePhysics {
  private readonly config: EmberPhysicsConfig;

  constructor(config: Partial<EmberPhysicsConfig> = {}) {
    this.config = { ...DEFAULT_CONFIG, ...config };
  }

  public updateEmbers(embers: EmberParticle[], dt: number, elapsedTime: number): void {
    for (let i = 0; i < embers.length; i++) {
      const ember = embers[i];
      if (!ember.active) continue;

      ember.age += dt;
      if (ember.age >= ember.lifetime) {
        ember.active = false;
        continue;
      }

      const sway = Math.sin(elapsedTime * ember.swayFrequency + ember.swayPhase) * this.config.turbulenceAmplitude;
      ember.vx += (sway - ember.vx * this.config.drag) * dt;
      ember.vy -= this.config.buoyancy * dt;
      ember.vy *= Math.max(0, 1 - this.config.drag * 0.35 * dt);

      ember.x += ember.vx * dt;
      ember.y += ember.vy * dt;
    }
  }

  public updateAtmospheric(
    particles: AtmosphericParticle[],
    dt: number,
    elapsedTime: number,
    reducedMotion: boolean,
  ): void {
    const motionFactor = reducedMotion ? 0.35 : 1;

    for (let i = 0; i < particles.length; i++) {
      const p = particles[i];
      if (!p.active) continue;

      p.age += dt;
      if (p.age >= p.lifetime) {
        p.active = false;
        continue;
      }

      if (p.kind === 'spark') {
        p.vy += 125 * dt; // Gravity arc after initial forge snap
        p.vx *= Math.max(0, 1 - 1.1 * dt);
        p.x += p.vx * dt * motionFactor;
        p.y += p.vy * dt * motionFactor;
      } else if (p.kind === 'dust') {
        const driftX = Math.sin(elapsedTime * 0.7 + p.phase) * 7;
        const driftY = Math.cos(elapsedTime * 0.55 + p.phase) * 4;
        p.x += (p.vx + driftX) * dt * motionFactor;
        p.y += (p.vy + driftY) * dt * motionFactor;
      } else if (p.kind === 'snow') {
        const swirlX = Math.sin(elapsedTime * 1.9 + p.phase) * 18;
        p.x += (p.vx + swirlX) * dt * motionFactor;
        p.y += p.vy * dt * motionFactor;
      } else if (p.kind === 'wind_streak') {
        p.x += p.vx * dt * motionFactor;
        p.y += p.vy * dt * motionFactor;
      } else {
        // Ash flakes drifting slowly downward with light flutter
        const flutter = Math.sin(elapsedTime * 1.4 + p.phase) * 14;
        p.x += (p.vx + flutter) * dt * motionFactor;
        p.y += p.vy * dt * motionFactor;
      }
    }
  }
}
