import { clamp } from '../utils/math';
import { CharcoalInventory } from './CharcoalInventory';
import { DEFAULT_HEAT_CONFIG, HeatSystemConfig } from './HeatConfiguration';

export interface FuelTransferOutcome {
  transferred: number;
  reason:
    | 'ok'
    | 'storage_empty'
    | 'inventory_full'
    | 'inventory_empty'
    | 'furnace_full';
}

export class FuelSystem {
  private readonly config: HeatSystemConfig;
  private storageSupply: number;
  private furnaceFuel: number;

  constructor(config: HeatSystemConfig = DEFAULT_HEAT_CONFIG) {
    this.config = config;
    this.storageSupply = clamp(config.charcoalStorageInitial, 0, config.charcoalStorageCapacity);
    this.furnaceFuel = clamp(config.furnaceFuelInitial, 0, config.furnaceFuelCapacity);
  }

  public getStorageSupply(): number {
    return this.storageSupply;
  }

  public getStorageCapacity(): number {
    return this.config.charcoalStorageCapacity;
  }

  public getFurnaceFuel(): number {
    return this.furnaceFuel;
  }

  public getFurnaceCapacity(): number {
    return this.config.furnaceFuelCapacity;
  }

  public getFurnaceFuelRatio(): number {
    if (this.config.furnaceFuelCapacity <= 0) return 0;
    return clamp(this.furnaceFuel / this.config.furnaceFuelCapacity, 0, 1);
  }

  public isStorageEmpty(): boolean {
    return this.storageSupply <= 1e-6;
  }

  public isFurnaceEmpty(): boolean {
    return this.furnaceFuel <= 1e-6;
  }

  public isFurnaceFull(): boolean {
    return this.furnaceFuel >= this.config.furnaceFuelCapacity - 1e-6;
  }

  public hasEnoughToIgnite(): boolean {
    return this.furnaceFuel >= this.config.minIgnitionFuel;
  }

  /**
   * Conserves total charcoal when transferring from storage bin to player inventory.
   */
  public collectFromStorage(
    inventory: CharcoalInventory,
    batchSize: number = this.config.collectBatchSize,
  ): FuelTransferOutcome {
    if (this.isStorageEmpty()) {
      return { transferred: 0, reason: 'storage_empty' };
    }
    if (inventory.isFull()) {
      return { transferred: 0, reason: 'inventory_full' };
    }

    const desired = Math.min(Math.max(0, batchSize), this.storageSupply, inventory.getRemainingSpace());
    if (desired <= 0) {
      return { transferred: 0, reason: 'inventory_full' };
    }

    const addRes = inventory.add(desired);
    this.storageSupply = clamp(
      this.storageSupply - addRes.added,
      0,
      this.config.charcoalStorageCapacity,
    );
    if (this.storageSupply < 1e-6) {
      this.storageSupply = 0;
    }

    return {
      transferred: addRes.added,
      reason: addRes.added > 0 ? 'ok' : 'inventory_full',
    };
  }

  /**
   * Conserves total charcoal when transferring from player inventory into the furnace hopper.
   */
  public loadIntoFurnace(
    inventory: CharcoalInventory,
    batchSize: number = this.config.loadBatchSize,
  ): FuelTransferOutcome {
    if (inventory.isEmpty()) {
      return { transferred: 0, reason: 'inventory_empty' };
    }
    if (this.isFurnaceFull()) {
      return { transferred: 0, reason: 'furnace_full' };
    }

    const furnaceSpace = Math.max(0, this.config.furnaceFuelCapacity - this.furnaceFuel);
    const desired = Math.min(Math.max(0, batchSize), inventory.getAmount(), furnaceSpace);
    if (desired <= 0) {
      return { transferred: 0, reason: 'furnace_full' };
    }

    const remRes = inventory.remove(desired);
    this.furnaceFuel = clamp(
      this.furnaceFuel + remRes.removed,
      0,
      this.config.furnaceFuelCapacity,
    );

    return {
      transferred: remRes.removed,
      reason: remRes.removed > 0 ? 'ok' : 'inventory_empty',
    };
  }

  public consumeFuel(dt: number, multiplier = 1): { consumed: number; depletedNow: boolean } {
    if (dt <= 0 || this.furnaceFuel <= 0) {
      return { consumed: 0, depletedNow: false };
    }
    const burn = Math.max(0, this.config.fuelBurnRatePerSec * multiplier * dt);
    const prev = this.furnaceFuel;
    const consumed = Math.min(prev, burn);
    this.furnaceFuel = Math.max(0, prev - consumed);
    if (this.furnaceFuel < 1e-5) {
      this.furnaceFuel = 0;
    }
    return {
      consumed,
      depletedNow: prev > 0 && this.furnaceFuel === 0,
    };
  }

  public reset(): void {
    this.storageSupply = clamp(
      this.config.charcoalStorageInitial,
      0,
      this.config.charcoalStorageCapacity,
    );
    this.furnaceFuel = clamp(
      this.config.furnaceFuelInitial,
      0,
      this.config.furnaceFuelCapacity,
    );
  }

  public restore(storageSupply: number, furnaceFuel: number): void {
    this.storageSupply = Number.isFinite(storageSupply)
      ? clamp(storageSupply, 0, this.config.charcoalStorageCapacity)
      : this.config.charcoalStorageInitial;
    this.furnaceFuel = Number.isFinite(furnaceFuel)
      ? clamp(furnaceFuel, 0, this.config.furnaceFuelCapacity)
      : this.config.furnaceFuelInitial;
  }
}
