import { clamp } from '../utils/math';
import {
  BarometricHeatTransferTarget,
  FurnaceOperatingState,
  getFurnaceStateLabel,
  ReadOnlyThermalTelemetry,
} from './FurnaceState';
import {
  DEFAULT_HEAT_CONFIG,
  getHeatBandLabel,
  HeatBand,
  HeatSystemConfig,
} from './HeatConfiguration';
import { ResourceManager } from './ResourceManager';

export type TutorialObjectiveId =
  | 'approach-charcoal-storage'
  | 'collect-charcoal'
  | 'approach-cinder-hearth'
  | 'load-charcoal'
  | 'ignite-furnace'
  | 'reach-target-temperature'
  | 'maintain-target-temperature';

export interface TutorialObjectiveSpec {
  readonly id: TutorialObjectiveId;
  readonly order: number;
  readonly title: string;
  readonly hint: string;
}

export const FOOTHILL_TUTORIAL_OBJECTIVES: readonly TutorialObjectiveSpec[] = [
  {
    id: 'approach-charcoal-storage',
    order: 1,
    title: 'Approach the Charcoal Storage',
    hint: 'Walk to the oak Charcoal Storage bunker beside the hearth.',
  },
  {
    id: 'collect-charcoal',
    order: 2,
    title: 'Collect charcoal',
    hint: 'Press E at Charcoal Storage to gather charcoal charges.',
  },
  {
    id: 'approach-cinder-hearth',
    order: 3,
    title: 'Approach the Cinder Hearth',
    hint: 'Step up to the stone Cinder Hearth furnace on the left.',
  },
  {
    id: 'load-charcoal',
    order: 4,
    title: 'Load charcoal into the furnace',
    hint: 'Press E to open Furnace Controls and click Load Charcoal.',
  },
  {
    id: 'ignite-furnace',
    order: 5,
    title: 'Ignite the furnace',
    hint: 'Click Ignite Furnace to start hearth combustion.',
  },
  {
    id: 'reach-target-temperature',
    order: 6,
    title: 'Reach 850°C furnace temperature',
    hint: 'Feed sufficient charcoal until hearth heat reaches 850°C.',
  },
  {
    id: 'maintain-target-temperature',
    order: 7,
    title: 'Maintain 850°C for 10 seconds',
    hint: 'Keep hearth temperature at or above 850°C for 10.0 seconds.',
  },
];

export type HeatWarningSeverity = 'info' | 'warning' | 'critical' | 'success';

export interface HeatNotification {
  code: string;
  severity: HeatWarningSeverity;
  message: string;
}

export interface HeatSystemSnapshot {
  temperatureC: number;
  ambientTemperatureC: number;
  maxTemperatureC: number;
  targetTemperatureC: number;
  normalizedHeat: number;
  heatBand: HeatBand;
  heatBandLabel: string;
  operatingState: FurnaceOperatingState;
  operatingStateLabel: string;
  isLit: boolean;
  isOverheating: boolean;
  furnaceFuel: number;
  furnaceFuelCapacity: number;
  playerCharcoal: number;
  playerCharcoalCapacity: number;
  storageCharcoal: number;
  storageCharcoalCapacity: number;
  thermalEfficiency: number;
  netHeatRateCPerSec: number;
  canLoadCharcoal: boolean;
  loadDisabledReason: string | null;
  canIgnite: boolean;
  igniteDisabledReason: string | null;
  canExtinguish: boolean;
  extinguishDisabledReason: string | null;
  objectiveIndex: number;
  totalObjectives: number;
  currentObjectiveTitle: string;
  currentObjectiveHint: string;
  targetHoldSeconds: number;
  targetHoldDurationSeconds: number;
  tutorialCompleted: boolean;
  completedObjectiveIds: string[];
  activeWarning: HeatNotification | null;
}

export interface HeatStepEvents {
  fuelDepletedNow: boolean;
  enteredOverheating: boolean;
  objectiveCompleted: TutorialObjectiveSpec | null;
  tutorialJustCompleted: boolean;
  warning: HeatNotification | null;
}

export class HeatSystem {
  public readonly config: HeatSystemConfig;
  public readonly resources: ResourceManager;

  private currentObjectiveIndex = 0;
  private completedObjectiveIds: Set<string> = new Set();
  private targetHoldSeconds = 0;
  private tutorialCompleted = false;
  private belowTargetWarned = false;
  private reachedTargetWarned = false;
  private activeWarning: HeatNotification | null = null;
  private warningTimer = 0;
  private lastWarningCode: string | null = null;
  private warningCooldown = 0;

  constructor(config: HeatSystemConfig = DEFAULT_HEAT_CONFIG) {
    this.config = config;
    this.resources = new ResourceManager(config);
  }

  public getSnapshot(): HeatSystemSnapshot {
    const temp = Math.round(this.resources.thermal.getTemperatureC() * 10) / 10;
    const band = this.resources.thermal.getHeatBand();
    const state = this.resources.furnace.getOperatingState();
    const loadCheck = this.resources.furnace.canLoadCharcoal(this.resources.inventory);
    const igniteCheck = this.resources.furnace.canIgnite();
    const extinguishCheck = this.resources.furnace.canExtinguish();
    const currentSpec =
      FOOTHILL_TUTORIAL_OBJECTIVES[
        Math.min(this.currentObjectiveIndex, FOOTHILL_TUTORIAL_OBJECTIVES.length - 1)
      ];

    return {
      temperatureC: temp,
      ambientTemperatureC: this.config.ambientTemperatureC,
      maxTemperatureC: this.config.maxTemperatureC,
      targetTemperatureC: this.config.targetTutorialTemperatureC,
      normalizedHeat: this.resources.thermal.getNormalizedHeat(),
      heatBand: band,
      heatBandLabel: getHeatBandLabel(band),
      operatingState: state,
      operatingStateLabel: getFurnaceStateLabel(state),
      isLit: this.resources.furnace.isActive(),
      isOverheating: this.resources.furnace.isOverheating(),
      furnaceFuel: Math.round(this.resources.fuelSystem.getFurnaceFuel() * 10) / 10,
      furnaceFuelCapacity: this.config.furnaceFuelCapacity,
      playerCharcoal: Math.floor(this.resources.inventory.getAmount()),
      playerCharcoalCapacity: this.config.playerInventoryCapacity,
      storageCharcoal: Math.floor(this.resources.fuelSystem.getStorageSupply()),
      storageCharcoalCapacity: this.config.charcoalStorageCapacity,
      thermalEfficiency: this.resources.thermal.getThermalEfficiency(),
      netHeatRateCPerSec: Math.round(this.resources.thermal.getLastNetRateCPerSec() * 10) / 10,
      canLoadCharcoal: loadCheck.allowed,
      loadDisabledReason: loadCheck.reason ?? null,
      canIgnite: igniteCheck.allowed,
      igniteDisabledReason: igniteCheck.reason ?? null,
      canExtinguish: extinguishCheck.allowed,
      extinguishDisabledReason: extinguishCheck.reason ?? null,
      objectiveIndex: this.currentObjectiveIndex,
      totalObjectives: FOOTHILL_TUTORIAL_OBJECTIVES.length,
      currentObjectiveTitle: this.tutorialCompleted
        ? 'Tutorial Complete — Hearth Calibrated'
        : currentSpec.title,
      currentObjectiveHint: this.tutorialCompleted
        ? `Target ${this.config.targetTutorialTemperatureC}°C held for ${this.config.targetHoldDurationSeconds}s. Barometric calibration arrives in later phases.`
        : currentSpec.hint,
      targetHoldSeconds: Math.round(this.targetHoldSeconds * 10) / 10,
      targetHoldDurationSeconds: this.config.targetHoldDurationSeconds,
      tutorialCompleted: this.tutorialCompleted,
      completedObjectiveIds: Array.from(this.completedObjectiveIds),
      activeWarning: this.activeWarning ? { ...this.activeWarning } : null,
    };
  }

  public getReadOnlyTelemetry(): ReadOnlyThermalTelemetry {
    return {
      temperatureC: this.resources.thermal.getTemperatureC(),
      ambientTemperatureC: this.config.ambientTemperatureC,
      maxTemperatureC: this.config.maxTemperatureC,
      normalizedHeat: this.resources.thermal.getNormalizedHeat(),
      heatBand: this.resources.thermal.getHeatBand(),
      operatingState: this.resources.furnace.getOperatingState(),
      isLit: this.resources.furnace.isActive(),
      isOverheating: this.resources.furnace.isOverheating(),
      furnaceFuel: this.resources.fuelSystem.getFurnaceFuel(),
      furnaceFuelCapacity: this.config.furnaceFuelCapacity,
      playerCharcoal: this.resources.inventory.getAmount(),
      playerCharcoalCapacity: this.config.playerInventoryCapacity,
      storageCharcoal: this.resources.fuelSystem.getStorageSupply(),
      storageCharcoalCapacity: this.config.charcoalStorageCapacity,
      thermalEfficiency: this.resources.thermal.getThermalEfficiency(),
      netHeatRateCPerSec: this.resources.thermal.getLastNetRateCPerSec(),
    };
  }

  /**
   * Read-only thermal transfer estimation prepared for Phase 7+ barometric
   * tube coupling (unused for water boiling in Phase 6).
   */
  public computeBarometricHeatTransfer(
    manifoldConduitEfficiency = 0.72,
  ): BarometricHeatTransferTarget {
    const temp = this.resources.thermal.getTemperatureC();
    const deltaAboveAmbient = Math.max(0, temp - this.config.ambientTemperatureC);
    const eff = clamp(manifoldConduitEfficiency, 0, 1);
    const receivedThermalWatts = deltaAboveAmbient * eff * this.resources.thermal.getThermalEfficiency();
    return {
      manifoldConduitEfficiency: eff,
      ambientLossC: deltaAboveAmbient * (1 - eff),
      receivedThermalWatts: Math.round(receivedThermalWatts * 10) / 10,
      equilibriumReady:
        this.resources.furnace.isActive() && temp >= this.config.highHeatMaxC && !this.resources.furnace.isOverheating(),
    };
  }

  private emitWarning(
    code: string,
    severity: HeatWarningSeverity,
    message: string,
    duration = 3.8,
  ): HeatNotification | null {
    if (this.lastWarningCode === code && this.warningCooldown > 0) {
      return null;
    }
    const note: HeatNotification = { code, severity, message };
    this.activeWarning = note;
    this.warningTimer = duration;
    this.lastWarningCode = code;
    this.warningCooldown = 2.0;
    return note;
  }

  public collectCharcoal(): {
    collected: number;
    message: string;
    warning: HeatNotification | null;
    objectiveCompleted: TutorialObjectiveSpec | null;
  } {
    const outcome = this.resources.collectCharcoal();
    let warning: HeatNotification | null = null;

    if (outcome.transfer.reason === 'storage_empty') {
      warning = this.emitWarning('storage_empty', 'warning', outcome.message);
    } else if (outcome.transfer.reason === 'inventory_full') {
      warning = this.emitWarning('inventory_full', 'warning', outcome.message);
    }

    const obj = this.evaluateObjectives([]);
    return {
      collected: outcome.transfer.transferred,
      message: outcome.message,
      warning,
      objectiveCompleted: obj.objectiveCompleted,
    };
  }

  public loadCharcoal(): {
    loaded: number;
    message: string;
    warning: HeatNotification | null;
    objectiveCompleted: TutorialObjectiveSpec | null;
  } {
    const outcome = this.resources.loadFurnaceFromInventory();
    let warning: HeatNotification | null = null;

    if (outcome.transfer.reason === 'inventory_empty') {
      warning = this.emitWarning('insufficient_charcoal', 'warning', outcome.message);
    } else if (outcome.transfer.reason === 'furnace_full') {
      warning = this.emitWarning('furnace_full', 'warning', outcome.message);
    }

    const obj = this.evaluateObjectives([]);
    return {
      loaded: outcome.transfer.transferred,
      message: outcome.message,
      warning,
      objectiveCompleted: obj.objectiveCompleted,
    };
  }

  public igniteFurnace(): {
    ok: boolean;
    message: string;
    warning: HeatNotification | null;
    objectiveCompleted: TutorialObjectiveSpec | null;
  } {
    const res = this.resources.igniteFurnace();
    let warning: HeatNotification | null = null;
    if (!res.ok) {
      warning = this.emitWarning(
        'insufficient_fuel',
        'warning',
        res.reason ?? 'Insufficient fuel to ignite Cinder Hearth.',
      );
      return {
        ok: false,
        message: res.reason ?? 'Unable to ignite Cinder Hearth.',
        warning,
        objectiveCompleted: null,
      };
    }

    const obj = this.evaluateObjectives([]);
    return {
      ok: true,
      message: 'Cinder Hearth ignited — embers building heat.',
      warning,
      objectiveCompleted: obj.objectiveCompleted,
    };
  }

  public extinguishFurnace(): {
    ok: boolean;
    message: string;
  } {
    const res = this.resources.extinguishFurnace();
    if (!res.ok) {
      return { ok: false, message: res.reason ?? 'Furnace is not lit.' };
    }
    return { ok: true, message: 'Cinder Hearth extinguished — chamber cooling gradually.' };
  }

  public step(dt: number, nearbyStationIds: readonly string[]): HeatStepEvents {
    const safeDt = Math.max(0, dt);

    if (this.warningTimer > 0) {
      this.warningTimer = Math.max(0, this.warningTimer - safeDt);
      if (this.warningTimer === 0) {
        this.activeWarning = null;
      }
    }
    if (this.warningCooldown > 0) {
      this.warningCooldown = Math.max(0, this.warningCooldown - safeDt);
    }

    const furnaceEvents = this.resources.furnace.step(safeDt);
    const temp = this.resources.thermal.getTemperatureC();
    let warning: HeatNotification | null = null;

    if (furnaceEvents.fuelDepletedNow) {
      warning = this.emitWarning(
        'fuel_depleted',
        'critical',
        'Furnace fuel depleted — load more charcoal from storage and re-ignite.',
        5.0,
      );
    } else if (furnaceEvents.enteredOverheating) {
      warning = this.emitWarning(
        'overheating',
        'critical',
        `Furnace overheating (> ${this.config.optimalHeatMaxC}°C) — extinguish or manage charcoal feed.`,
        5.0,
      );
    }

    // Target temperature progress & contextual temperature warnings
    const isTargetStep =
      !this.tutorialCompleted &&
      (this.currentObjectiveIndex === 5 || this.currentObjectiveIndex === 6);

    if (temp >= this.config.targetTutorialTemperatureC) {
      if (!this.reachedTargetWarned && isTargetStep) {
        this.reachedTargetWarned = true;
        this.belowTargetWarned = false;
        warning =
          warning ??
          this.emitWarning(
            'target_reached',
            'success',
            `Target ${this.config.targetTutorialTemperatureC}°C reached — hold temperature for ${this.config.targetHoldDurationSeconds}s.`,
            4.0,
          );
      }
      if (this.currentObjectiveIndex === 6 && !this.tutorialCompleted) {
        this.targetHoldSeconds = Math.min(
          this.config.targetHoldDurationSeconds,
          this.targetHoldSeconds + safeDt,
        );
      }
    } else {
      if (this.currentObjectiveIndex === 6 && !this.tutorialCompleted) {
        if (this.targetHoldSeconds > 0) {
          this.targetHoldSeconds = Math.max(0, this.targetHoldSeconds - safeDt * 0.4);
          if (!this.belowTargetWarned) {
            this.belowTargetWarned = true;
            this.reachedTargetWarned = false;
            warning =
              warning ??
              this.emitWarning(
                'below_target',
                'warning',
                `Temperature dropped below ${this.config.targetTutorialTemperatureC}°C — stoke or reload charcoal.`,
                4.2,
              );
          }
        }
      }
    }

    const objResult = this.evaluateObjectives(nearbyStationIds);
    return {
      fuelDepletedNow: furnaceEvents.fuelDepletedNow,
      enteredOverheating: furnaceEvents.enteredOverheating,
      objectiveCompleted: objResult.objectiveCompleted,
      tutorialJustCompleted: objResult.tutorialJustCompleted,
      warning,
    };
  }

  public evaluateObjectives(nearbyStationIds: readonly string[]): {
    objectiveCompleted: TutorialObjectiveSpec | null;
    tutorialJustCompleted: boolean;
  } {
    if (this.tutorialCompleted) {
      return { objectiveCompleted: null, tutorialJustCompleted: false };
    }

    let lastCompleted: TutorialObjectiveSpec | null = null;
    let guard = 0;

    while (!this.tutorialCompleted && guard < FOOTHILL_TUTORIAL_OBJECTIVES.length) {
      guard++;
      const current = FOOTHILL_TUTORIAL_OBJECTIVES[this.currentObjectiveIndex];
      if (!current) break;

      if (!this.isObjectiveConditionMet(current.id, nearbyStationIds)) {
        break;
      }

      this.completedObjectiveIds.add(current.id);
      lastCompleted = current;

      if (this.currentObjectiveIndex < FOOTHILL_TUTORIAL_OBJECTIVES.length - 1) {
        this.currentObjectiveIndex += 1;
      } else {
        this.tutorialCompleted = true;
        return {
          objectiveCompleted: lastCompleted,
          tutorialJustCompleted: true,
        };
      }
    }

    return {
      objectiveCompleted: lastCompleted,
      tutorialJustCompleted: false,
    };
  }

  private isObjectiveConditionMet(
    id: TutorialObjectiveId,
    nearbyStationIds: readonly string[],
  ): boolean {
    const inv = this.resources.inventory.getAmount();
    const fuel = this.resources.fuelSystem.getFurnaceFuel();
    const temp = this.resources.thermal.getTemperatureC();
    const isLit = this.resources.furnace.isActive();

    switch (id) {
      case 'approach-charcoal-storage':
        return (
          nearbyStationIds.includes('charcoal-storage') || inv > 0 || fuel > 0
        );
      case 'collect-charcoal':
        return inv > 0 || fuel > 0;
      case 'approach-cinder-hearth':
        return nearbyStationIds.includes('cinder-hearth') || fuel > 0 || isLit;
      case 'load-charcoal':
        return fuel > 0 || isLit;
      case 'ignite-furnace':
        return isLit;
      case 'reach-target-temperature':
        return temp >= this.config.targetTutorialTemperatureC;
      case 'maintain-target-temperature':
        return this.targetHoldSeconds >= this.config.targetHoldDurationSeconds - 1e-4;
    }
  }

  public reset(): void {
    this.resources.reset();
    this.currentObjectiveIndex = 0;
    this.completedObjectiveIds.clear();
    this.targetHoldSeconds = 0;
    this.tutorialCompleted = false;
    this.belowTargetWarned = false;
    this.reachedTargetWarned = false;
    this.activeWarning = null;
    this.warningTimer = 0;
    this.lastWarningCode = null;
    this.warningCooldown = 0;
  }

  public restore(saved: {
    playerCharcoal: number;
    storageCharcoal: number;
    furnaceFuel: number;
    furnaceTemperatureC: number;
    isLit: boolean;
    operatingState: FurnaceOperatingState;
    currentObjectiveIndex: number;
    completedObjectiveIds: string[];
    targetHoldSeconds: number;
    tutorialCompleted: boolean;
  }): void {
    this.resources.restore(saved);
    this.completedObjectiveIds = new Set(
      saved.completedObjectiveIds.filter((id) =>
        FOOTHILL_TUTORIAL_OBJECTIVES.some((spec) => spec.id === id),
      ),
    );
    this.tutorialCompleted = Boolean(saved.tutorialCompleted);
    this.currentObjectiveIndex = this.tutorialCompleted
      ? FOOTHILL_TUTORIAL_OBJECTIVES.length - 1
      : clamp(
          Math.floor(saved.currentObjectiveIndex),
          0,
          FOOTHILL_TUTORIAL_OBJECTIVES.length - 1,
        );
    this.targetHoldSeconds = Number.isFinite(saved.targetHoldSeconds)
      ? clamp(saved.targetHoldSeconds, 0, this.config.targetHoldDurationSeconds)
      : 0;
    this.belowTargetWarned = false;
    this.reachedTargetWarned =
      this.resources.thermal.getTemperatureC() >= this.config.targetTutorialTemperatureC;
    this.activeWarning = null;
    this.warningTimer = 0;
    this.lastWarningCode = null;
    this.warningCooldown = 0;
  }
}
