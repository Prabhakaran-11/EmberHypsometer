import { clamp } from '../utils/math';
import {
  EnvironmentalProfileConfig,
  EnvironmentalWarningLevel,
  FOOTHILL_ENVIRONMENT_PROFILE,
} from './EnvironmentConfiguration';
import {
  EnvironmentStateSnapshot,
  getWindDirectionLabel,
  PersistedEnvironmentState,
} from './EnvironmentState';
import { WindShieldController } from './WindShieldController';
import { WindSimulation, WindStepResult } from './WindSimulation';

export interface EnvironmentStepEvents {
  readonly gustStartedNow: boolean;
  readonly gustEndedNow: boolean;
  readonly warningLevelChanged: boolean;
  readonly snapshot: EnvironmentStateSnapshot;
}

export class EnvironmentController {
  private config: EnvironmentalProfileConfig;
  private wind: WindSimulation;
  private windShield: WindShieldController;
  private weatherStationInspected = false;
  private windShieldInspected = false;
  private lastWarningLevel: EnvironmentalWarningLevel = 'nominal';

  constructor(config: EnvironmentalProfileConfig = FOOTHILL_ENVIRONMENT_PROFILE) {
    this.config = config;
    this.wind = new WindSimulation(config);
    this.windShield = new WindShieldController(config);
  }

  public setProfile(config: EnvironmentalProfileConfig): void {
    this.config = config;
    this.wind = new WindSimulation(config);
    this.windShield = new WindShieldController(config);
    this.weatherStationInspected = false;
    this.windShieldInspected = false;
    this.lastWarningLevel = 'nominal';
  }

  public getProfile(): EnvironmentalProfileConfig {
    return this.config;
  }

  public markWeatherStationInspected(): boolean {
    const changed = !this.weatherStationInspected;
    this.weatherStationInspected = true;
    return changed;
  }

  public markWindShieldInspected(): boolean {
    const changed = !this.windShieldInspected;
    this.windShieldInspected = true;
    return changed;
  }

  public setWindShieldPositionPct(nextPct: number): { changed: boolean; positionPct: number } {
    this.windShieldInspected = true;
    return this.windShield.setPositionPct(nextPct);
  }

  public step(dt: number): EnvironmentStepEvents {
    const windResult = this.wind.step(dt);
    const snapshot = this.buildSnapshot(windResult);
    const warningLevelChanged = snapshot.warningLevel !== this.lastWarningLevel;
    this.lastWarningLevel = snapshot.warningLevel;

    return {
      gustStartedNow: windResult.gustStartedNow,
      gustEndedNow: windResult.gustEndedNow,
      warningLevelChanged,
      snapshot,
    };
  }

  public getSnapshot(): EnvironmentStateSnapshot {
    return this.buildSnapshot(this.wind.getCurrentResult());
  }

  private buildSnapshot(windRes: WindStepResult): EnvironmentStateSnapshot {
    const shieldPct = this.windShield.getPositionPct();
    const exposureRatio = this.windShield.getEffectiveExposureRatio();
    const exposurePct = Math.round(exposureRatio * 100);

    if (!this.config.isAlpineExposed) {
      return {
        levelId: this.config.levelId,
        profileName: this.config.profileName,
        isAlpineExposed: false,
        ambientTemperatureC: this.config.ambientTemperatureC,
        windSpeedMps: 0,
        windIntensityPct: 0,
        windDirection: 'W',
        windDirectionLabel: 'Sheltered Masonry Bay',
        gustActive: false,
        gustRemainingSeconds: 0,
        gustDurationSeconds: 0,
        timeUntilNextGustSeconds: 0,
        windShieldPositionPct: 100,
        windShieldAdjusted: true,
        effectiveWindExposureRatio: 0,
        effectiveWindExposurePct: 0,
        minVentilationPct: 100,
        environmentalHeatLossMultiplier: this.config.baseHeatLossMultiplier,
        windDraftPerturbationPct: 0,
        snowfallIntensity: 0,
        snowfallLabel: 'Clear Valley Air',
        warningLevel: 'nominal',
        warningLabel: 'Nominal Valley Conditions',
        warningMessage: null,
        weatherStationInspected: this.weatherStationInspected,
        windShieldInspected: this.windShieldInspected,
        simulationElapsedSeconds: this.wind.getElapsedSeconds(),
      };
    }

    const windNorm = clamp(windRes.windIntensityPct / 100, 0, 1);
    const gustBonus = this.config.maxGustHeatLossBonus * windNorm * exposureRatio;
    const environmentalHeatLossMultiplier = clamp(
      this.config.baseHeatLossMultiplier + gustBonus,
      this.config.baseHeatLossMultiplier,
      this.config.maxEffectiveHeatLossMultiplier,
    );

    // Bounded positive/negative draft ripple proportional to unshielded wind
    const windDraftPerturbationPct =
      Math.sin(this.wind.getElapsedSeconds() * 1.45) *
      this.config.maxWindDraftPerturbationPct *
      windNorm *
      exposureRatio;

    let warningLevel: EnvironmentalWarningLevel = 'nominal';
    let warningLabel = 'Protected Hearth';
    let warningMessage: string | null = null;

    if (windRes.gustActive && exposureRatio >= 0.45) {
      warningLevel = 'warning';
      warningLabel = 'High Wind Chill Warning';
      warningMessage = `Mountain gust (${windRes.windSpeedMps.toFixed(1)} m/s) stripping unshielded hearth heat (${environmentalHeatLossMultiplier.toFixed(2)}× loss). Raise the Wind Shield!`;
    } else if (exposureRatio >= 0.55 || windRes.gustActive) {
      warningLevel = 'advisory';
      warningLabel = windRes.gustActive ? 'Ridge Gust Active' : 'Low Wind Protection';
      warningMessage = windRes.gustActive
        ? `Ridge gust active (${windRes.windSpeedMps.toFixed(1)} m/s) — shutter holding exposure at ${exposurePct}%.`
        : `Wind shield at ${shieldPct}% leaves ${exposurePct}% crosswind exposure — consider raising shield before ignition.`;
    }

    const snowfallLabel =
      windRes.snowfallIntensity >= 0.75
        ? 'Driving Ridge Snow'
        : windRes.snowfallIntensity >= 0.52
          ? 'Moderate Alpine Flurry'
          : 'Light High-Ridge Drift';

    return {
      levelId: this.config.levelId,
      profileName: this.config.profileName,
      isAlpineExposed: true,
      ambientTemperatureC: this.config.ambientTemperatureC,
      windSpeedMps: windRes.windSpeedMps,
      windIntensityPct: windRes.windIntensityPct,
      windDirection: windRes.windDirection,
      windDirectionLabel: getWindDirectionLabel(windRes.windDirection),
      gustActive: windRes.gustActive,
      gustRemainingSeconds: windRes.gustRemainingSeconds,
      gustDurationSeconds: windRes.gustDurationSeconds,
      timeUntilNextGustSeconds: windRes.timeUntilNextGustSeconds,
      windShieldPositionPct: shieldPct,
      windShieldAdjusted: this.windShield.hasBeenAdjusted(),
      effectiveWindExposureRatio: exposureRatio,
      effectiveWindExposurePct: exposurePct,
      minVentilationPct: Math.round(this.config.minVentilationExposureFloor * 100),
      environmentalHeatLossMultiplier,
      windDraftPerturbationPct,
      snowfallIntensity: windRes.snowfallIntensity,
      snowfallLabel,
      warningLevel,
      warningLabel,
      warningMessage,
      weatherStationInspected: this.weatherStationInspected,
      windShieldInspected: this.windShieldInspected,
      simulationElapsedSeconds: this.wind.getElapsedSeconds(),
    };
  }

  public serialize(): PersistedEnvironmentState {
    const cur = this.wind.getCurrentResult();
    return {
      seedState: this.wind.getSeedState(),
      simulationElapsedSeconds: this.wind.getElapsedSeconds(),
      windSpeedMps: cur.windSpeedMps,
      targetWindSpeedMps: this.wind.getTargetBaseWindSpeedMps(),
      windDirection: cur.windDirection,
      gustActive: cur.gustActive,
      gustRemainingSeconds: cur.gustRemainingSeconds,
      gustDurationSeconds: cur.gustDurationSeconds,
      timeUntilNextGustSeconds: cur.timeUntilNextGustSeconds,
      gustBonusMps: this.wind.getGustBonusMps(),
      snowfallIntensity: cur.snowfallIntensity,
      windShieldPositionPct: this.windShield.getPositionPct(),
      windShieldAdjusted: this.windShield.hasBeenAdjusted(),
      weatherStationInspected: this.weatherStationInspected,
      windShieldInspected: this.windShieldInspected,
    };
  }

  public restore(saved?: PersistedEnvironmentState): void {
    if (!saved) {
      this.reset();
      return;
    }
    this.wind.restore({
      seedState: saved.seedState,
      elapsedSeconds: saved.simulationElapsedSeconds,
      windSpeedMps: saved.windSpeedMps,
      targetWindSpeedMps: saved.targetWindSpeedMps,
      windDirection: saved.windDirection,
      gustActive: saved.gustActive,
      gustRemainingSeconds: saved.gustRemainingSeconds,
      gustDurationSeconds: saved.gustDurationSeconds,
      timeUntilNextGustSeconds: saved.timeUntilNextGustSeconds,
      gustBonusMps: saved.gustBonusMps,
      snowfallIntensity: saved.snowfallIntensity,
    });
    this.windShield.restore(saved.windShieldPositionPct, saved.windShieldAdjusted);
    this.weatherStationInspected = Boolean(saved.weatherStationInspected);
    this.windShieldInspected = Boolean(saved.windShieldInspected);
    this.lastWarningLevel = this.getSnapshot().warningLevel;
  }

  public reset(): void {
    this.wind.reset();
    this.windShield.reset();
    this.weatherStationInspected = false;
    this.windShieldInspected = false;
    this.lastWarningLevel = 'nominal';
  }
}
