import { EmberParticle } from '../objects/EmberParticle';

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

      // Thermal draft upward acceleration + sinusoidal forge draft turbulence
      const sway = Math.sin(elapsedTime * ember.swayFrequency + ember.swayPhase) * this.config.turbulenceAmplitude;
      ember.vx += (sway - ember.vx * this.config.drag) * dt;
      ember.vy -= this.config.buoyancy * dt;
      ember.vy *= Math.max(0, 1 - this.config.drag * 0.35 * dt);

      ember.x += ember.vx * dt;
      ember.y += ember.vy * dt;
    }
  }
}
