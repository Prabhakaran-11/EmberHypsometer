import { createGearInstance, GearInstance } from './Gear';
import {
  GearType,
  INITIAL_PUZZLE_GEARS,
  InitialInventoryGearDef,
} from './MechanicalConfiguration';

/**
 * Conservation-enforced inventory of physical gear wheels.
 * Prevents gear duplication and invalid inventory mutations.
 */
export class GearInventory {
  private readonly catalog: Map<string, GearInstance> = new Map();
  private readonly availableIds: Set<string> = new Set();
  private readonly initialDefs: readonly InitialInventoryGearDef[];

  constructor(defs: readonly InitialInventoryGearDef[] = INITIAL_PUZZLE_GEARS) {
    this.initialDefs = defs;
    this.reset();
  }

  public getAllGears(): GearInstance[] {
    return Array.from(this.catalog.values());
  }

  public getAvailableGears(): GearInstance[] {
    const result: GearInstance[] = [];
    for (const id of this.availableIds) {
      const gear = this.catalog.get(id);
      if (gear) result.push(gear);
    }
    return result;
  }

  public getAvailableIds(): string[] {
    return Array.from(this.availableIds);
  }

  public getGearById(gearId: string | null): GearInstance | null {
    if (!gearId) return null;
    return this.catalog.get(gearId) ?? null;
  }

  public isAvailable(gearId: string): boolean {
    return this.availableIds.has(gearId);
  }

  public takeGear(gearId: string): GearInstance | null {
    if (!this.availableIds.has(gearId)) {
      return null;
    }
    const gear = this.catalog.get(gearId) ?? null;
    if (!gear) return null;
    this.availableIds.delete(gearId);
    return gear;
  }

  public returnGear(gearId: string): boolean {
    if (!this.catalog.has(gearId)) {
      return false;
    }
    if (this.availableIds.has(gearId)) {
      return false;
    }
    this.availableIds.add(gearId);
    return true;
  }

  public getCountByType(type: GearType): number {
    let count = 0;
    for (const id of this.availableIds) {
      const gear = this.catalog.get(id);
      if (gear && gear.type === type) count++;
    }
    return count;
  }

  public getTotalGearCount(): number {
    return this.catalog.size;
  }

  public reset(): void {
    this.catalog.clear();
    this.availableIds.clear();
    for (const def of this.initialDefs) {
      this.catalog.set(def.id, createGearInstance(def.id, def.type));
      if (def.initialSlotId === null) {
        this.availableIds.add(def.id);
      }
    }
  }

  public restore(installedGearIds: ReadonlySet<string>): boolean {
    const seen = new Set<string>();
    for (const gearId of installedGearIds) {
      if (!this.catalog.has(gearId) || seen.has(gearId)) {
        return false;
      }
      seen.add(gearId);
    }
    this.availableIds.clear();
    for (const gearId of this.catalog.keys()) {
      if (!seen.has(gearId)) {
        this.availableIds.add(gearId);
      }
    }
    return true;
  }
}
