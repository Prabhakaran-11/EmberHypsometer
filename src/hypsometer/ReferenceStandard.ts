import {
  CERTIFIED_REFERENCE_STANDARDS,
  ReferenceStandardId,
  ReferenceStandardSpec,
} from './HypsometerConfiguration';
import { ReferenceVerificationRecord } from './HypsometerState';

/**
 * Maintains the two independent certified calibration baths (0.0°C and 100.0°C)
 * and tracks per-standard verification status across calibration screw adjustments.
 */
export class ReferenceStandardRegistry {
  private readonly specs: Record<ReferenceStandardId, ReferenceStandardSpec>;
  private readonly records: Record<ReferenceStandardId, ReferenceVerificationRecord>;

  constructor() {
    const specA = CERTIFIED_REFERENCE_STANDARDS[0];
    const specB = CERTIFIED_REFERENCE_STANDARDS[1];
    this.specs = {
      'ref-a': specA,
      'ref-b': specB,
    };
    this.records = {
      'ref-a': this.createInitialRecord(specA),
      'ref-b': this.createInitialRecord(specB),
    };
  }

  private createInitialRecord(spec: ReferenceStandardSpec): ReferenceVerificationRecord {
    return {
      id: spec.id,
      shortLabel: spec.shortLabel,
      name: spec.name,
      certifiedTempC: spec.certifiedTempC,
      description: spec.description,
      verified: false,
      invalidated: false,
      verifiedCorrectedTempC: null,
      verifiedErrorC: null,
      verifiedAtOffsetC: null,
      verifiedAtScaleFactor: null,
    };
  }

  public getSpec(id: ReferenceStandardId): ReferenceStandardSpec {
    return this.specs[id];
  }

  public getRecord(id: ReferenceStandardId): ReferenceVerificationRecord {
    return this.records[id];
  }

  public getAllRecords(): ReferenceVerificationRecord[] {
    return [this.records['ref-a'], this.records['ref-b']];
  }

  public isVerified(id: ReferenceStandardId): boolean {
    return this.records[id].verified;
  }

  public areBothVerified(): boolean {
    return this.records['ref-a'].verified && this.records['ref-b'].verified;
  }

  public markVerified(
    id: ReferenceStandardId,
    correctedTempC: number,
    errorC: number,
    offsetC: number,
    scaleFactor: number,
  ): void {
    const spec = this.specs[id];
    this.records[id] = {
      ...this.createInitialRecord(spec),
      verified: true,
      invalidated: false,
      verifiedCorrectedTempC: correctedTempC,
      verifiedErrorC: errorC,
      verifiedAtOffsetC: offsetC,
      verifiedAtScaleFactor: scaleFactor,
    };
  }

  public invalidate(id: ReferenceStandardId): boolean {
    const cur = this.records[id];
    if (!cur.verified && !cur.invalidated) {
      return false;
    }
    const wasVerified = cur.verified;
    this.records[id] = {
      ...this.createInitialRecord(this.specs[id]),
      verified: false,
      invalidated: true,
    };
    return wasVerified;
  }

  public restoreState(params: {
    refAVerified: boolean;
    refBVerified: boolean;
    estimatedOffsetC: number;
    estimatedScaleFactor: number;
  }): void {
    this.reset();
    if (params.refAVerified) {
      this.records['ref-a'] = {
        ...this.records['ref-a'],
        verified: true,
        invalidated: false,
        verifiedCorrectedTempC: this.specs['ref-a'].certifiedTempC,
        verifiedErrorC: 0,
        verifiedAtOffsetC: params.estimatedOffsetC,
        verifiedAtScaleFactor: params.estimatedScaleFactor,
      };
    }
    if (params.refBVerified) {
      this.records['ref-b'] = {
        ...this.records['ref-b'],
        verified: true,
        invalidated: false,
        verifiedCorrectedTempC: this.specs['ref-b'].certifiedTempC,
        verifiedErrorC: 0,
        verifiedAtOffsetC: params.estimatedOffsetC,
        verifiedAtScaleFactor: params.estimatedScaleFactor,
      };
    }
  }

  public reset(): void {
    this.records['ref-a'] = this.createInitialRecord(this.specs['ref-a']);
    this.records['ref-b'] = this.createInitialRecord(this.specs['ref-b']);
  }
}
