import { clamp } from '../utils/math';
import { EquipmentConditionSnapshot } from './EquipmentConditionController';

export interface MountainWindStabilityStatus {
  readonly active: boolean;
  readonly furnaceInWindow: boolean;
  readonly airflowInWindow: boolean;
  readonly transmissionOperational: boolean;
  readonly conditionBelowCritical: boolean;
  readonly allCriteriaMet: boolean;
  readonly holdSeconds: number;
  readonly holdDurationSeconds: number;
  readonly challengeCompleted: boolean;
  readonly blockingReason: string | null;
}

/**
 * Validates Level 2 combined challenge: "Against the Mountain Wind".
 * Requires 30 consecutive seconds holding:
 * - Furnace 850-950 C (lit & not overheating)
 * - Effective airflow 60-80%
 * - Automatic gear-driven bellows engaged & operational
 * - Equipment condition below Critical stress
 */
export class MountainStabilityValidator {
  public readonly requiredHoldSeconds = 30;
  private holdSeconds = 0;
  private challengeCompleted = false;
  private lastStatus: MountainWindStabilityStatus = {
    active: false,
    furnaceInWindow: false,
    airflowInWindow: false,
    transmissionOperational: false,
    conditionBelowCritical: true,
    allCriteriaMet: false,
    holdSeconds: 0,
    holdDurationSeconds: 30,
    challengeCompleted: false,
    blockingReason: null,
  };

  public getHoldSeconds(): number {
    return this.holdSeconds;
  }

  public isCompleted(): boolean {
    return this.challengeCompleted;
  }

  public getStatus(): MountainWindStabilityStatus {
    return this.lastStatus;
  }

  public step(params: {
    dt: number;
    enabled: boolean;
    trackHold: boolean;
    furnaceTempC: number;
    furnaceLit: boolean;
    furnaceOverheating: boolean;
    effectiveAirflowPct: number;
    transmissionEngagedAndRunning: boolean;
    conditionSnap: EquipmentConditionSnapshot;
  }): { justCompleted: boolean; status: MountainWindStabilityStatus } {
    const safeDt = Math.max(0, params.dt);

    if (!params.enabled) {
      this.holdSeconds = 0;
      this.challengeCompleted = false;
      this.lastStatus = {
        active: false,
        furnaceInWindow: false,
        airflowInWindow: false,
        transmissionOperational: false,
        conditionBelowCritical: true,
        allCriteriaMet: false,
        holdSeconds: 0,
        holdDurationSeconds: this.requiredHoldSeconds,
        challengeCompleted: false,
        blockingReason: null,
      };
      return { justCompleted: false, status: this.lastStatus };
    }

    const furnaceInWindow =
      params.furnaceLit &&
      !params.furnaceOverheating &&
      params.furnaceTempC >= 850 &&
      params.furnaceTempC <= 950;
    const airflowInWindow =
      params.effectiveAirflowPct >= 60 && params.effectiveAirflowPct <= 80;
    const transmissionOperational = params.transmissionEngagedAndRunning;
    const conditionBelowCritical = params.conditionSnap.isBelowCritical;

    const allCriteriaMet =
      furnaceInWindow &&
      airflowInWindow &&
      transmissionOperational &&
      conditionBelowCritical;

    let blockingReason: string | null = null;
    if (!transmissionOperational) {
      blockingReason = 'Engage operational gear transmission to drive automatic bellows.';
    } else if (!conditionBelowCritical) {
      blockingReason = `Equipment condition ${params.conditionSnap.condition} — reduce stress below Critical.`;
    } else if (!airflowInWindow) {
      blockingReason = `Airflow ${Math.round(params.effectiveAirflowPct)}% outside 60–80% Optimal zone.`;
    } else if (!furnaceInWindow) {
      blockingReason = !params.furnaceLit
        ? 'Ignite Cinder Hearth to build 850–950°C stability.'
        : `Furnace at ${Math.round(params.furnaceTempC)}°C — hold within 850–950°C.`;
    }

    let justCompleted = false;
    if (this.challengeCompleted) {
      this.holdSeconds = this.requiredHoldSeconds;
    } else if (params.trackHold) {
      if (allCriteriaMet) {
        this.holdSeconds = Math.min(this.requiredHoldSeconds, this.holdSeconds + safeDt);
        if (this.holdSeconds >= this.requiredHoldSeconds - 1e-4) {
          this.challengeCompleted = true;
          justCompleted = true;
        }
      } else {
        this.holdSeconds = 0;
      }
    }

    this.lastStatus = {
      active: params.trackHold,
      furnaceInWindow,
      airflowInWindow,
      transmissionOperational,
      conditionBelowCritical,
      allCriteriaMet,
      holdSeconds: Math.round(this.holdSeconds * 10) / 10,
      holdDurationSeconds: this.requiredHoldSeconds,
      challengeCompleted: this.challengeCompleted,
      blockingReason,
    };

    return { justCompleted, status: this.lastStatus };
  }

  public reset(): void {
    this.holdSeconds = 0;
    this.challengeCompleted = false;
  }

  public restore(params: {
    holdSeconds?: number;
    challengeCompleted?: boolean;
  }): void {
    this.challengeCompleted = Boolean(params.challengeCompleted);
    this.holdSeconds = this.challengeCompleted
      ? this.requiredHoldSeconds
      : typeof params.holdSeconds === 'number' && Number.isFinite(params.holdSeconds)
        ? clamp(params.holdSeconds, 0, this.requiredHoldSeconds)
        : 0;
  }
}
