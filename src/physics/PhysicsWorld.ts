import { EmberParticle } from '../objects/EmberParticle';
import { AtmosphericParticle } from '../objects/EnvironmentalParticles';
import { ParticlePhysics } from './ParticlePhysics';

export class PhysicsWorld {
  private readonly particlePhysics: ParticlePhysics;
  private elapsedTime = 0;

  constructor() {
    this.particlePhysics = new ParticlePhysics();
  }

  public step(
    dt: number,
    embers: EmberParticle[],
    atmospheric: AtmosphericParticle[] = [],
    reducedMotion = false,
  ): void {
    this.elapsedTime += dt;
    this.particlePhysics.updateEmbers(embers, dt, this.elapsedTime);
    if (atmospheric.length > 0) {
      this.particlePhysics.updateAtmospheric(atmospheric, dt, this.elapsedTime, reducedMotion);
    }
  }

  public getElapsedTime(): number {
    return this.elapsedTime;
  }

  public reset(): void {
    this.elapsedTime = 0;
  }
}
