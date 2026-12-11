import type {
  DsrPolicyPreset,
  DsrPolicySelection,
  DsrPolicyVersion,
} from './types.ts';

/**
 * 금융위원회 원문으로 확인한 스트레스 금리와 시행 기간입니다. (확인일 2026-12-11)
 * - 2025-h2: 수도권·규제지역 주담대 하한 3.0%는 2025-10-16 시행이므로 그날부터 유효합니다.
 *   2025-07-01~2025-10-15에는 수도권 하한이 1.5%여서 이 프리셋에 해당하지 않습니다.
 *   https://www.fsc.go.kr/no010101/85432 , https://www.fsc.go.kr/no010101/84617
 * - 2026-h1: https://www.fsc.go.kr/no010101/85824
 * - 2026-h2: 행정지도 변경시행(유효기간 2026-07-01~2026-12-31)
 *   https://better.fsc.go.kr/fsc_new/status/adminMap/OpertnDetail.do?muNo=145&postNo=4215&stNo=11
 *   적용 금리는 2026-12-10 발표문의 '현행' 표 기준 https://www.fsc.go.kr/no010101/88341
 *   은행권 DSR 40% 유지는 2026-08-13 금융 종합대책 https://www.fsc.go.kr/no010101/87517
 * - 2027년 상반기는 지방 2단계 유지만 발표됐고 스트레스 금리는 2026년 12월 말 고시 예정이라 넣지 않았습니다.
 */
export const DSR_POLICY_PRESETS: Record<DsrPolicyVersion, DsrPolicyPreset> = {
  '2025-h2': {
    version: '2025-h2',
    label: '2025년 하반기 정책',
    effectiveFrom: '2025-10-16',
    effectiveTo: '2025-12-31',
    regulatoryLimit: 40,
    generalStressRateFloor: 1.5,
    capitalMortgageStressRateFloor: 3,
    creditThreshold: 100_000_000,
    defaultStageFactor: 1,
    localMortgageStageFactor: 0.5,
    localMortgageNote:
      '지방 주담대는 2026년 상반기에도 2단계 수준을 유지합니다.',
  },
  '2026-h1': {
    version: '2026-h1',
    label: '2026년 상반기 정책',
    effectiveFrom: '2026-01-01',
    effectiveTo: '2026-06-30',
    regulatoryLimit: 40,
    generalStressRateFloor: 1.5,
    capitalMortgageStressRateFloor: 3,
    creditThreshold: 100_000_000,
    defaultStageFactor: 1,
    localMortgageStageFactor: 0.5,
    localMortgageNote:
      '지방 주담대는 2026년 상반기에도 2단계 수준을 유지합니다.',
  },
  '2026-h2': {
    version: '2026-h2',
    label: '2026년 하반기 정책',
    effectiveFrom: '2026-07-01',
    effectiveTo: '2026-12-31',
    regulatoryLimit: 40,
    generalStressRateFloor: 1.5,
    capitalMortgageStressRateFloor: 3,
    creditThreshold: 100_000_000,
    defaultStageFactor: 1,
    localMortgageStageFactor: 0.5,
    localMortgageNote:
      '지방 주담대는 2026년 하반기에도 2단계 수준을 유지합니다.',
  },
};

export function getDsrPolicyPreset(version: DsrPolicyVersion): DsrPolicyPreset {
  return DSR_POLICY_PRESETS[version];
}

export function getDsrPolicyVersions(): DsrPolicyVersion[] {
  return Object.keys(DSR_POLICY_PRESETS) as DsrPolicyVersion[];
}

function assertIsoDate(date: string): void {
  const parsed = new Date(`${date}T00:00:00Z`);

  if (
    !/^\d{4}-\d{2}-\d{2}$/.test(date) ||
    Number.isNaN(parsed.getTime()) ||
    parsed.toISOString().slice(0, 10) !== date
  ) {
    throw new RangeError(`YYYY-MM-DD 형식의 날짜가 아닙니다: ${date}`);
  }
}

export function getKstIsoDate(now: Date = new Date()): string {
  const kstMs = now.getTime() + 9 * 60 * 60 * 1000;
  return new Date(kstMs).toISOString().slice(0, 10);
}

/**
 * 한국 날짜(YYYY-MM-DD)에 시행 중인 정책을 고릅니다.
 * 해당 날짜의 정책이 없으면 그 전에 시행된 가장 최근 정책을, 그것도 없으면 가장 이른 정책을
 * `isOutdated: true`와 함께 반환합니다. 시각을 받지 않아 시간대에 따라 하루가 밀리지 않습니다.
 */
export function getDsrPolicyFor(date: string): DsrPolicySelection {
  assertIsoDate(date);

  const presets = Object.values(DSR_POLICY_PRESETS).sort((a, b) =>
    a.effectiveFrom.localeCompare(b.effectiveFrom)
  );
  const preset =
    presets.findLast(({ effectiveFrom }) => effectiveFrom <= date) ??
    presets[0];
  const { effectiveFrom, effectiveTo } = preset;

  return {
    preset,
    isOutdated: date < effectiveFrom || date > effectiveTo,
    effectiveFrom,
    effectiveTo,
  };
}
