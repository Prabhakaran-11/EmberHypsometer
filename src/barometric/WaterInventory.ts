import { clamp } from '../utils/math';
import {
  BAROMETRIC_TUBE_DESCRIPTORS,
  BarometricSystemConfig,
  DEFAULT_BAROMETRIC_CONFIG,
  TubeId,
} from './BarometricConfiguration';

export interface RefillOutcome {
  readonly ok: boolean;
  readonly addedMl: number;
  readonly reason: string;
}

/**
 * Water resource manager enforcing strict conservation across the central
 * water reservoir, all three barometric glass tubes, and cumulative evaporation:
 *   reservoirMl + sum(tubeWaterMl) + totalEvaporatedMl === initialTotalWaterMl
 * Prevents negative volumes and reservoir duplication.
 */
export class WaterInventory {
  private readonly config: BarometricSystemConfig;
  private reservoirMl: number;
  private readonly tubeWaterMl: Record<TubeId, number>;
  private totalEvaporatedMl = 0;

  constructor(config: BarometricSystemConfig = DEFAULT_BAROMETRIC_CONFIG) {
    this.config = config;
    this.reservoirMl = config.initialReservoirMl;
    this.tubeWaterMl = {
      'tube-left': config.initialTubeWaterMl,
      'tube-center': config.initialTubeWaterMl,
      'tube-right': config.initialTubeWaterMl,
    };
  }

  public getReservoirMl(): number {
    return this.reservoirMl;
  }

  public getTubeWaterMl(tubeId: TubeId): number {
    return this.tubeWaterMl[tubeId];
  }

  public getTotalEvaporatedMl(): number {
    return this.totalEvaporatedMl;
  }

  public getTotalContainedMl(): number {
    return (
      this.reservoirMl +
      this.tubeWaterMl['tube-left'] +
      this.tubeWaterMl['tube-center'] +
      this.tubeWaterMl['tube-right']
    );
  }

  public getInitialSystemTotalMl(): number {
    return (
      this.config.initialReservoirMl +
      BAROMETRIC_TUBE_DESCRIPTORS.length * this.config.initialTubeWaterMl
    );
  }

  public canRefill(tubeId: TubeId): { allowed: boolean; reason?: string } {
    const current = this.tubeWaterMl[tubeId];
    if (current >= this.config.maxTubeCapacityMl - 0.01) {
      return { allowed: false, reason: 'Tube at 500 mL maximum capacity.' };
    }
    if (this.reservoirMl <= 0.01) {
      return { allowed: false, reason: 'Water reservoir is depleted (0 mL remaining).' };
    }
    return { allowed: true };
  }

  public refillTube(tubeId: TubeId, requestedMl: number = this.config.refillBatchMl): RefillOutcome {
    const guard = this.canRefill(tubeId);
    if (!guard.allowed) {
      return {
        ok: false,
        addedMl: 0,
        reason: guard.reason ?? 'Cannot refill tube.',
      };
    }

    const current = this.tubeWaterMl[tubeId];
    const headroom = Math.max(0, this.config.maxTubeCapacityMl - current);
    const safeRequest = Math.max(0, Number.isFinite(requestedMl) ? requestedMl : 0);
    const actualTransfer = Math.min(safeRequest, headroom, this.reservoirMl);

    if (actualTransfer <= 0.001) {
      return {
        ok: false,
        addedMl: 0,
        reason: 'Insufficient reservoir water or tube capacity.',
      };
    }

    this.reservoirMl = Math.max(0, this.reservoirMl - actualTransfer);
    this.tubeWaterMl[tubeId] = clamp(
      current + actualTransfer,
      0,
      this.config.maxTubeCapacityMl,
    );

    return {
      ok: true,
      addedMl: Math.round(actualTransfer * 10) / 10,
      reason: `Added ${Math.round(actualTransfer)} mL from reservoir.`,
    };
  }

  /**
   * Consumes evaporated water from a single boiling tube cleanly,
   * never dropping below 0 mL and tracking cumulative vapor loss.
   */
  public consumeEvaporation(tubeId: TubeId, amountMl: number): number {
    if (!Number.isFinite(amountMl) || amountMl <= 0) {
      return 0;
    }
    const current = this.tubeWaterMl[tubeId];
    const actual = Math.min(current, amountMl);
    this.tubeWaterMl[tubeId] = Math.max(0, current - actual);
    this.totalEvaporatedMl += actual;
    return actual;
  }

  public restore(
    reservoirMl: number,
    tubeLevels: Partial<Record<TubeId, number>>,
    totalEvaporatedMl?: number,
  ): void {
    const maxSystemTotal = this.getInitialSystemTotalMl();
    let remainingBudget = maxSystemTotal;

    const cleanReservoir = clamp(
      Number.isFinite(reservoirMl) ? reservoirMl : this.config.initialReservoirMl,
      0,
      Math.min(this.config.initialReservoirMl, remainingBudget),
    );
    this.reservoirMl = cleanReservoir;
    remainingBudget -= cleanReservoir;

    for (const desc of BAROMETRIC_TUBE_DESCRIPTORS) {
      const raw = tubeLevels[desc.id];
      const target =
        typeof raw === 'number' && Number.isFinite(raw)
          ? raw
          : this.config.initialTubeWaterMl;
      const cleanTube = clamp(
        target,
        0,
        Math.min(this.config.maxTubeCapacityMl, remainingBudget),
      );
      this.tubeWaterMl[desc.id] = cleanTube;
      remainingBudget -= cleanTube;
    }

    const accounted = this.getTotalContainedMl();
    this.totalEvaporatedMl =
      typeof totalEvaporatedMl === 'number' && Number.isFinite(totalEvaporatedMl)
        ? clamp(totalEvaporatedMl, 0, Math.max(0, maxSystemTotal - accounted))
        : Math.max(0, maxSystemTotal - accounted);
  }

  public reset(): void {
    this.reservoirMl = this.config.initialReservoirMl;
    this.tubeWaterMl['tube-left'] = this.config.initialTubeWaterMl;
    this.tubeWaterMl['tube-center'] = this.config.initialTubeWaterMl;
    this.tubeWaterMl['tube-right'] = this.config.initialTubeWaterMl;
    this.totalEvaporatedMl = 0;
  }
}
