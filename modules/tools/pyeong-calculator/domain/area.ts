/**
 * ㎡ ↔ 평 환산 규칙.
 *
 * - 1평 = 3.3058㎡ 기준
 * - 결과는 소수 첫째 자리에서 반올림한다.
 */
export const SQUARE_METERS_PER_PYEONG = 3.3058;

/** 입력으로 받는 면적의 상한. 오타로 생긴 비현실적인 값을 걸러낸다. */
export const MAX_AREA_INPUT = 100_000;

export type AreaUnit = 'sqm' | 'pyeong';

export const AREA_UNITS = [
  'sqm',
  'pyeong',
] as const satisfies readonly AreaUnit[];

export interface AreaConversion {
  unit: AreaUnit;
  /** 사용자가 입력한 값 (입력 단위 기준, 반올림 전) */
  input: number;
  /** ㎡ 환산값 (소수 첫째 자리 반올림) */
  squareMeters: number;
  /** 평 환산값 (소수 첫째 자리 반올림) */
  pyeong: number;
}

export interface SupplyAreaComparison {
  exclusiveSquareMeters: number;
  exclusivePyeong: number;
  supplySquareMeters: number;
  supplyPyeong: number;
  /** 주거공용면적 = 공급면적 − 전용면적 */
  commonSquareMeters: number;
  /** 전용률(%) = 전용면적 ÷ 공급면적 × 100 */
  exclusiveRatioPercent: number;
}

export type SupplyAreaComparisonResult =
  | { ok: true; comparison: SupplyAreaComparison }
  | { ok: false; reason: 'supply-smaller-than-exclusive' };

export function roundToOneDecimal(value: number): number {
  const rounded = Math.round((Math.abs(value) + Number.EPSILON) * 10) / 10;
  return value < 0 ? -rounded : rounded;
}

export function squareMetersToPyeong(squareMeters: number): number {
  return roundToOneDecimal(squareMeters / SQUARE_METERS_PER_PYEONG);
}

export function pyeongToSquareMeters(pyeong: number): number {
  return roundToOneDecimal(pyeong * SQUARE_METERS_PER_PYEONG);
}

/**
 * 사용자가 입력한 면적 문자열을 숫자로 바꾼다.
 * 쉼표·공백·단위 표기는 무시하고, 0 이하이거나 상한을 넘으면 null을 돌려준다.
 */
export function parseAreaInput(raw: string | null | undefined): number | null {
  if (raw === null || raw === undefined) {
    return null;
  }

  const normalized = raw.replace(/[,\s]/g, '').replace(/(㎡|m2|평)$/i, '');

  if (!/^\d+(\.\d+)?$|^\d+\.$|^\.\d+$/.test(normalized)) {
    return null;
  }

  const value = Number.parseFloat(normalized);

  if (!Number.isFinite(value) || value <= 0 || value > MAX_AREA_INPUT) {
    return null;
  }

  return value;
}

/** 입력 단위 기준 값을 반올림 전 ㎡ 값으로 바꾼다. */
export function toExactSquareMeters(value: number, unit: AreaUnit): number {
  return unit === 'sqm' ? value : value * SQUARE_METERS_PER_PYEONG;
}

export function convertArea(value: number, unit: AreaUnit): AreaConversion {
  return {
    unit,
    input: value,
    squareMeters: roundToOneDecimal(toExactSquareMeters(value, unit)),
    pyeong:
      unit === 'pyeong'
        ? roundToOneDecimal(value)
        : squareMetersToPyeong(value),
  };
}

/** 문자열 입력을 바로 환산한다. 입력이 올바르지 않으면 null. */
export function convertAreaInput(
  raw: string | null | undefined,
  unit: AreaUnit
): AreaConversion | null {
  const value = parseAreaInput(raw);
  return value === null ? null : convertArea(value, unit);
}

/**
 * 전용면적과 공급면적을 평 단위로 나란히 보여주기 위한 계산.
 * 공급면적은 전용면적에 주거공용면적을 더한 값이므로 전용면적보다 작을 수 없다.
 */
export function compareSupplyArea(input: {
  exclusiveSquareMeters: number;
  supplySquareMeters: number;
}): SupplyAreaComparisonResult {
  const { exclusiveSquareMeters, supplySquareMeters } = input;

  if (supplySquareMeters < exclusiveSquareMeters) {
    return { ok: false, reason: 'supply-smaller-than-exclusive' };
  }

  return {
    ok: true,
    comparison: {
      exclusiveSquareMeters: roundToOneDecimal(exclusiveSquareMeters),
      exclusivePyeong: squareMetersToPyeong(exclusiveSquareMeters),
      supplySquareMeters: roundToOneDecimal(supplySquareMeters),
      supplyPyeong: squareMetersToPyeong(supplySquareMeters),
      commonSquareMeters: roundToOneDecimal(
        supplySquareMeters - exclusiveSquareMeters
      ),
      exclusiveRatioPercent: roundToOneDecimal(
        (exclusiveSquareMeters / supplySquareMeters) * 100
      ),
    },
  };
}

const ONE_DECIMAL_FORMATTER = new Intl.NumberFormat('ko-KR', {
  minimumFractionDigits: 1,
  maximumFractionDigits: 1,
});

const INPUT_ECHO_FORMATTER = new Intl.NumberFormat('ko-KR', {
  maximumFractionDigits: 2,
});

/** 환산 결과 표기: 항상 소수 첫째 자리까지 (예: 25.4, 1,234.0) */
export function formatAreaResult(value: number): string {
  return ONE_DECIMAL_FORMATTER.format(value);
}

/** 사용자가 입력한 값을 다시 보여줄 때의 표기 (예: 84, 84.25) */
export function formatAreaInputEcho(value: number): string {
  return INPUT_ECHO_FORMATTER.format(value);
}
