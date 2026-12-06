import { EmberParticle } from '../objects/EmberParticle';
import { ParticlePhysics } from './ParticlePhysics';

export class PhysicsWorld {
  private readonly particlePhysics: ParticlePhysics;
  private elapsedTime = 0;

  constructor() {
    this.particlePhysics = new ParticlePhysics();
  }

  public step(dt: number, embers: EmberParticle[]): void {
    this.elapsedTime += dt;
    this.particlePhysics.updateEmbers(embers, dt, this.elapsedTime);
  }

  public getElapsedTime(): number {
    return this.elapsedTime;
  }

  public reset(): void {
    this.elapsedTime = 0;
  }
}
