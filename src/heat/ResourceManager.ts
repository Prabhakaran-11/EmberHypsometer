import { AirflowSystemConfig, DEFAULT_AIRFLOW_CONFIG } from './AirflowConfiguration';
import { BellowsCyclePhase } from './AirflowState';
import { AirflowSystem } from './AirflowSystem';
import { CharcoalInventory } from './CharcoalInventory';
import { FuelSystem, FuelTransferOutcome } from './FuelSystem';
import { FurnaceActionResult, FurnaceController } from './FurnaceController';
import { FurnaceOperatingState } from './FurnaceState';
import { DEFAULT_HEAT_CONFIG, HeatSystemConfig } from './HeatConfiguration';
import { ThermalSimulation } from './ThermalSimulation';

export interface CollectionActionOutcome {
  transfer: FuelTransferOutcome;
  message: string;
}

export class ResourceManager {
  public readonly config: HeatSystemConfig;
  public readonly inventory: CharcoalInventory;
  public readonly fuelSystem: FuelSystem;
  public readonly thermal: ThermalSimulation;
  public readonly furnace: FurnaceController;
  public readonly airflow: AirflowSystem;

  constructor(
    config: HeatSystemConfig = DEFAULT_HEAT_CONFIG,
    airflowConfig: AirflowSystemConfig = DEFAULT_AIRFLOW_CONFIG,
  ) {
    this.config = config;
    this.inventory = new CharcoalInventory(
      config.playerInventoryCapacity,
      config.playerInventoryInitial,
    );
    this.fuelSystem = new FuelSystem(config);
    this.thermal = new ThermalSimulation(config);
    this.furnace = new FurnaceController(this.fuelSystem, this.thermal, config);
    this.airflow = new AirflowSystem(airflowConfig);
  }

  public collectCharcoal(): CollectionActionOutcome {
    const transfer = this.fuelSystem.collectFromStorage(this.inventory);
    if (transfer.reason === 'storage_empty') {
      return {
        transfer,
        message: 'Charcoal Storage is empty — no charcoal units remain.',
      };
    }
    if (transfer.reason === 'inventory_full') {
      return {
        transfer,
        message: `Inventory full (${Math.floor(this.inventory.getAmount())}/${this.inventory.getCapacity()} units). Load charcoal into Cinder Hearth first.`,
      };
    }
    return {
      transfer,
      message: `Collected ${transfer.transferred} charcoal (${Math.floor(this.inventory.getAmount())}/${this.inventory.getCapacity()} carried · ${Math.floor(this.fuelSystem.getStorageSupply())} left).`,
    };
  }

  public loadFurnaceFromInventory(): {
    transfer: FuelTransferOutcome;
    message: string;
  } {
    return this.furnace.loadCharcoal(this.inventory);
  }

  public igniteFurnace(): FurnaceActionResult {
    return this.furnace.ignite();
  }

  public extinguishFurnace(): FurnaceActionResult {
    return this.furnace.extinguish();
  }

  public reset(): void {
    this.inventory.restore(this.config.playerInventoryInitial);
    this.fuelSystem.reset();
    this.thermal.reset();
    this.furnace.reset();
    this.airflow.reset();
  }

  public restore(params: {
    playerCharcoal: number;
    storageCharcoal: number;
    furnaceFuel: number;
    furnaceTemperatureC: number;
    isLit: boolean;
    operatingState: FurnaceOperatingState;
    airflowState?: {
      generatedAirflowPct: number;
      draftOpeningPct: number;
      normalizedPressure: number;
      bellowsPhase: BellowsCyclePhase;
      pumpCooldownRemaining: number;
      pumpCount: number;
      draftAdjusted?: boolean;
    };
  }): void {
    this.inventory.restore(params.playerCharcoal);
    this.fuelSystem.restore(params.storageCharcoal, params.furnaceFuel);
    this.furnace.restore(
      params.isLit,
      params.operatingState,
      params.furnaceTemperatureC,
    );
    if (params.airflowState) {
      this.airflow.restore(params.airflowState);
    } else {
      this.airflow.reset();
    }
  }
}
