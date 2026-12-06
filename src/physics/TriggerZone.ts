import { aabbIntersects, BoundingBox } from './BoundingBox';

export interface TriggerZone {
  readonly id: string;
  readonly label: string;
  readonly bounds: BoundingBox;
  readonly category: 'trigger_zone';
  enabled: boolean;
}

export interface TriggerTransitionEvents {
  activeIds: string[];
  enteredIds: string[];
  exitedIds: string[];
}

export class TriggerTracker {
  private readonly activeSet: Set<string> = new Set();
  private readonly activeIdsBuffer: string[] = [];
  private readonly enteredIdsBuffer: string[] = [];
  private readonly exitedIdsBuffer: string[] = [];

  public evaluate(
    playerBounds: BoundingBox,
    zones: readonly TriggerZone[],
  ): TriggerTransitionEvents {
    this.activeIdsBuffer.length = 0;
    this.enteredIdsBuffer.length = 0;
    this.exitedIdsBuffer.length = 0;

    for (let i = 0; i < zones.length; i++) {
      const zone = zones[i];
      if (!zone.enabled) {
        if (this.activeSet.has(zone.id)) {
          this.activeSet.delete(zone.id);
          this.exitedIdsBuffer.push(zone.id);
        }
        continue;
      }

      const overlapping = aabbIntersects(playerBounds, zone.bounds);
      if (overlapping) {
        this.activeIdsBuffer.push(zone.id);
        if (!this.activeSet.has(zone.id)) {
          this.activeSet.add(zone.id);
          this.enteredIdsBuffer.push(zone.id);
        }
      } else if (this.activeSet.has(zone.id)) {
        this.activeSet.delete(zone.id);
        this.exitedIdsBuffer.push(zone.id);
      }
    }

    return {
      activeIds: this.activeIdsBuffer,
      enteredIds: this.enteredIdsBuffer,
      exitedIds: this.exitedIdsBuffer,
    };
  }

  public getActiveIds(): readonly string[] {
    return Array.from(this.activeSet);
  }

  public reset(): void {
    this.activeSet.clear();
    this.activeIdsBuffer.length = 0;
    this.enteredIdsBuffer.length = 0;
    this.exitedIdsBuffer.length = 0;
  }
}
