import { clamp } from '../utils/math';

/**
 * Antoine equation constants for pure liquid water (1°C to 100°C):
 *   log10(P_mmHg) = A - B / (C + T_C)
 *   => T_bp(°C) = B / (A - log10(P_mmHg)) - C
 *
 * Validated reference outputs:
 * - 101.325 kPa -> ~100.0°C (99.997°C)
 * - 93.65 kPa   -> ~97.8°C  (97.81°C, Foothill Forge baseline)
 * - 90 kPa      -> ~96.7°C  (96.71°C)
 * - 80 kPa      -> ~93.5°C  (93.50°C)
 * - 70 kPa      -> ~90.0°C  (89.95°C)
 * - 60 kPa      -> ~86.0°C  (85.94°C)
 */
export const ANTOINE_A = 8.07131;
export const ANTOINE_B = 1730.63;
export const ANTOINE_C = 233.426;
export const KPA_TO_MMHG = 7.500616827;
export const MMHG_TO_KPA = 0.133322;

/**
 * Inverse Antoine equation for pure water:
 *   P_mmHg = 10^(A - B / (C + T))
 */
export function calculateVaporPressureMmHg(tempC: number): number {
  const safeTempC = clamp(Number.isFinite(tempC) ? tempC : 100, 1, 130);
  const exponent = ANTOINE_A - ANTOINE_B / (ANTOINE_C + safeTempC);
  return Math.pow(10, exponent);
}

/**
 * Vapor pressure in kilopascals:
 *   P_kPa = P_mmHg * 0.133322
 */
export function calculateVaporPressureKpa(tempC: number): number {
  return calculateVaporPressureMmHg(tempC) * MMHG_TO_KPA;
}

export class BoilingPointModel {
  public calculateBoilingPointC(pressureKpa: number): number {
    const safeKpa = clamp(
      Number.isFinite(pressureKpa) ? pressureKpa : 101.325,
      10,
      200,
    );
    const pressureMmHg = safeKpa * KPA_TO_MMHG;
    const denom = Math.max(0.5, ANTOINE_A - Math.log10(pressureMmHg));
    const boilingC = ANTOINE_B / denom - ANTOINE_C;
    return clamp(boilingC, 40, 125);
  }

  public calculateVaporPressureMmHg(tempC: number): number {
    return calculateVaporPressureMmHg(tempC);
  }

  public calculateVaporPressureKpa(tempC: number): number {
    return calculateVaporPressureKpa(tempC);
  }

  public getPressureRatioToSeaLevel(pressureKpa: number): number {
    return clamp(pressureKpa / 101.325, 0.3, 1.3);
  }
}
