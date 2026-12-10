import { clamp } from '../utils/math';
import { CharcoalInventory } from './CharcoalInventory';
import { FuelSystem, FuelTransferOutcome } from './FuelSystem';
import { FurnaceOperatingState } from './FurnaceState';
import { DEFAULT_HEAT_CONFIG, HeatSystemConfig } from './HeatConfiguration';
import { ThermalSimulation } from './ThermalSimulation';

export interface FurnaceActionResult {
  ok: boolean;
  reason?: string;
}

export interface FurnaceStepEvents {
  fuelConsumed: number;
  fuelDepletedNow: boolean;
  enteredOverheating: boolean;
  exitedOverheating: boolean;
  stateChanged: boolean;
  previousState: FurnaceOperatingState;
  currentState: FurnaceOperatingState;
}

export class FurnaceController {
  private readonly config: HeatSystemConfig;
  private readonly fuelSystem: FuelSystem;
  private readonly thermal: ThermalSimulation;

  private isLit = false;
  private ignitingRemaining = 0;
  private operatingState: FurnaceOperatingState = 'cold';
  private fuelDepletedNoticeRemaining = 0;

  constructor(
    fuelSystem: FuelSystem,
    thermal: ThermalSimulation,
    config: HeatSystemConfig = DEFAULT_HEAT_CONFIG,
  ) {
    this.fuelSystem = fuelSystem;
    this.thermal = thermal;
    this.config = config;
  }

  public isActive(): boolean {
    return this.isLit;
  }

  public getOperatingState(): FurnaceOperatingState {
    return this.operatingState;
  }

  public getTemperatureC(): number {
    return this.thermal.getTemperatureC();
  }

  public getNormalizedHeat(): number {
    return this.thermal.getNormalizedHeat();
  }

  public getHeatBand() {
    return this.thermal.getHeatBand();
  }

  public isOverheating(): boolean {
    return this.thermal.isOverheating();
  }

  public canLoadCharcoal(inventory: CharcoalInventory): { allowed: boolean; reason?: string } {
    if (inventory.isEmpty()) {
      return { allowed: false, reason: 'No charcoal in inventory — collect from Charcoal Storage.' };
    }
    if (this.fuelSystem.isFurnaceFull()) {
      return {
        allowed: false,
        reason: `Furnace hopper is full (${this.fuelSystem.getFurnaceCapacity()} units max).`,
      };
    }
    return { allowed: true };
  }

  public loadCharcoal(inventory: CharcoalInventory): {
    transfer: FuelTransferOutcome;
    message: string;
  } {
    const check = this.canLoadCharcoal(inventory);
    if (!check.allowed) {
      return {
        transfer: {
          transferred: 0,
          reason: inventory.isEmpty() ? 'inventory_empty' : 'furnace_full',
        },
        message: check.reason!,
      };
    }

    const transfer = this.fuelSystem.loadIntoFurnace(inventory);
    if (transfer.transferred > 0) {
      if (this.operatingState === 'fuel_depleted') {
        this.fuelDepletedNoticeRemaining = 0;
        this.operatingState =
          this.thermal.getTemperatureC() > this.config.ambientTemperatureC + 1.5 ? 'cooling' : 'cold';
      }
      const rounded = Math.round(transfer.transferred * 10) / 10;
      const fuelNow = Math.round(this.fuelSystem.getFurnaceFuel() * 10) / 10;
      return {
        transfer,
        message: `Loaded ${rounded} charcoal into Cinder Hearth (${fuelNow}/${this.fuelSystem.getFurnaceCapacity()}).`,
      };
    }

    return {
      transfer,
      message: 'Unable to load charcoal into the furnace.',
    };
  }

  public canIgnite(): { allowed: boolean; reason?: string } {
    if (this.isLit) {
      return { allowed: false, reason: 'Furnace is already lit.' };
    }
    if (!this.fuelSystem.hasEnoughToIgnite()) {
      return {
        allowed: false,
        reason: `Insufficient fuel (minimum ${this.config.minIgnitionFuel} units required to ignite).`,
      };
    }
    return { allowed: true };
  }

  public ignite(): FurnaceActionResult {
    const check = this.canIgnite();
    if (!check.allowed) {
      return { ok: false, reason: check.reason };
    }
    this.isLit = true;
    this.ignitingRemaining = this.config.ignitionDurationSeconds;
    this.fuelDepletedNoticeRemaining = 0;
    this.operatingState = 'igniting';
    return { ok: true };
  }

  public canExtinguish(): { allowed: boolean; reason?: string } {
    if (!this.isLit) {
      return { allowed: false, reason: 'Furnace is already unlit.' };
    }
    return { allowed: true };
  }

  public extinguish(): FurnaceActionResult {
    const check = this.canExtinguish();
    if (!check.allowed) {
      return { ok: false, reason: check.reason };
    }
    this.isLit = false;
    this.ignitingRemaining = 0;
    this.operatingState =
      this.thermal.getTemperatureC() > this.config.ambientTemperatureC + 1.5 ? 'cooling' : 'cold';
    return { ok: true };
  }

  public getCurrentFuelRatePerSec(fuelConsumptionMultiplier = 1): number {
    if (!this.isLit || this.fuelSystem.isFurnaceEmpty()) {
      return 0;
    }
    const burnBase = this.ignitingRemaining > 0 ? 0.6 : 1.0;
    const mult = Number.isFinite(fuelConsumptionMultiplier)
      ? clamp(fuelConsumptionMultiplier, 0.1, 3.0)
      : 1.0;
    return this.config.fuelBurnRatePerSec * burnBase * mult;
  }

  public step(
    dt: number,
    options?: {
      combustionEfficiency?: number;
      fuelConsumptionMultiplier?: number;
      flueCoolingMultiplier?: number;
      environmentalHeatLossMultiplier?: number;
    },
  ): FurnaceStepEvents {
    const safeDt = Math.max(0, dt);
    const prevState = this.operatingState;
    const wasOverheating = prevState === 'overheating';
    const fuelMult =
      options?.fuelConsumptionMultiplier !== undefined &&
      Number.isFinite(options.fuelConsumptionMultiplier)
        ? clamp(options.fuelConsumptionMultiplier, 0.1, 3.0)
        : 1.0;

    let fuelConsumed = 0;
    let fuelDepletedNow = false;
    if (this.isLit) {
      if (this.ignitingRemaining > 0) {
        this.ignitingRemaining = Math.max(0, this.ignitingRemaining - safeDt);
      }

      const burnMultiplier = (this.ignitingRemaining > 0 ? 0.6 : 1.0) * fuelMult;
      const consumeRes = this.fuelSystem.consumeFuel(safeDt, burnMultiplier);
      fuelConsumed = consumeRes.consumed;
      if (consumeRes.depletedNow || this.fuelSystem.isFurnaceEmpty()) {
        this.isLit = false;
        this.ignitingRemaining = 0;
        fuelDepletedNow = consumeRes.depletedNow;
        if (fuelDepletedNow) {
          this.fuelDepletedNoticeRemaining = 12;
        }
      }
    } else if (this.fuelDepletedNoticeRemaining > 0) {
      this.fuelDepletedNoticeRemaining = Math.max(0, this.fuelDepletedNoticeRemaining - safeDt);
    }

    const thermalOut = this.thermal.step({
      dt: safeDt,
      isBurning: this.isLit,
      isIgniting: this.ignitingRemaining > 0,
      fuelRatio: this.fuelSystem.getFurnaceFuelRatio(),
      combustionEfficiency: options?.combustionEfficiency,
      flueCoolingMultiplier: options?.flueCoolingMultiplier,
      environmentalHeatLossMultiplier: options?.environmentalHeatLossMultiplier,
    });

    const nextState = this.resolveOperatingState(thermalOut.temperatureC, thermalOut.netRateCPerSec);
    this.operatingState = nextState;

    const enteredOverheating = !wasOverheating && nextState === 'overheating';
    const exitedOverheating = wasOverheating && nextState !== 'overheating';

    return {
      fuelConsumed,
      fuelDepletedNow,
      enteredOverheating,
      exitedOverheating,
      stateChanged: prevState !== nextState,
      previousState: prevState,
      currentState: nextState,
    };
  }

  private resolveOperatingState(
    temperatureC: number,
    netRateCPerSec: number,
  ): FurnaceOperatingState {
    const isAboveAmbient = temperatureC > this.config.ambientTemperatureC + 1.5;

    if (this.isLit) {
      if (temperatureC > this.config.optimalHeatMaxC) {
        return 'overheating';
      }
      if (this.ignitingRemaining > 0) {
        return 'igniting';
      }
      if (
        temperatureC >= this.config.highHeatMaxC ||
        (temperatureC >= this.config.moderateHeatMaxC && Math.abs(netRateCPerSec) < 4)
      ) {
        return 'stable';
      }
      return 'heating';
    }

    if (this.fuelDepletedNoticeRemaining > 0 && this.fuelSystem.isFurnaceEmpty()) {
      return 'fuel_depleted';
    }

    if (isAboveAmbient) {
      return 'cooling';
    }

    return 'cold';
  }

  public reset(): void {
    this.isLit = false;
    this.ignitingRemaining = 0;
    this.fuelDepletedNoticeRemaining = 0;
    this.operatingState = 'cold';
  }

  public restore(
    isLit: boolean,
    operatingState: FurnaceOperatingState,
    temperatureC: number,
  ): void {
    this.thermal.restore(temperatureC);
    const hasFuel = this.fuelSystem.getFurnaceFuel() > 0;
    this.isLit = Boolean(isLit && hasFuel);
    this.ignitingRemaining = this.isLit && operatingState === 'igniting' ? 0.8 : 0;
    this.fuelDepletedNoticeRemaining =
      !this.isLit && operatingState === 'fuel_depleted' && !hasFuel ? 8 : 0;
    const clampedTemp = clamp(
      this.thermal.getTemperatureC(),
      this.config.ambientTemperatureC,
      this.config.maxTemperatureC,
    );
    this.operatingState = this.resolveOperatingState(clampedTemp, 0);
  }
}
