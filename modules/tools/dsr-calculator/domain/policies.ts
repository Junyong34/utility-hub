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
 * - 2027-h1: 2026-12-10 발표문의 2027년 상반기 표. 수도권·규제지역 주담대는 상·하한이 모두 3.0%,
 *   그 외는 하한 1.5%~상한 3.0%입니다. 5년 내 최고 가계대출 금리(2022년 12월 5.64%)와
 *   2026년 11월 금리(5.11%)의 차이가 0.53%p라 그 외 대출은 하한 1.5%를 적용합니다. (확인일 2026-12-30)
 *   https://www.fsc.go.kr/no010101/88341
 */
export const DSR_POLICY_PRESETS = {
  '2025-h2': {
    version: '2025-h2',
    checkedAt: '2026-12-11',
    sources: [
      {
        label: '금융위 3단계 시행방안',
        url: 'https://www.fsc.go.kr/no010101/84617',
      },
      {
        label: '금융위 대출수요 관리',
        url: 'https://www.fsc.go.kr/no010101/85432',
      },
    ],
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
    checkedAt: '2026-12-11',
    sources: [
      {
        label: '금융위 상반기 운영방향',
        url: 'https://www.fsc.go.kr/no010101/85824',
      },
    ],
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
    checkedAt: '2026-12-11',
    sources: [
      {
        label: '금융위 행정지도 변경시행',
        url: 'https://better.fsc.go.kr/fsc_new/status/adminMap/OpertnDetail.do?muNo=145&postNo=4215&stNo=11',
      },
      {
        label: '금융위 스트레스 DSR 운영방향',
        url: 'https://www.fsc.go.kr/no010101/88341',
      },
      {
        label: '금융위 차주단위 DSR',
        url: 'https://www.fsc.go.kr/po040200/78432',
      },
    ],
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
  '2027-h1': {
    version: '2027-h1',
    checkedAt: '2026-12-30',
    sources: [
      {
        label: '금융위 2027년 상반기 운영방향',
        url: 'https://www.fsc.go.kr/no010101/88341',
      },
      {
        label: '은행연합회 스트레스 금리 공시',
        url: 'https://portal.kfb.or.kr/fingoods/stress_loan_overview.php',
      },
      {
        label: '금융위 차주단위 DSR',
        url: 'https://www.fsc.go.kr/po040200/78432',
      },
    ],
    label: '2027년 상반기 정책',
    effectiveFrom: '2027-01-01',
    effectiveTo: '2027-06-30',
    regulatoryLimit: 40,
    generalStressRateFloor: 1.5,
    capitalMortgageStressRateFloor: 3,
    creditThreshold: 100_000_000,
    defaultStageFactor: 1,
    localMortgageStageFactor: 0.5,
    localMortgageNote:
      '지방 주담대는 2027년 상반기에도 2단계 수준을 유지합니다.',
  },
} as const satisfies Record<
  string,
  Omit<DsrPolicyPreset, 'version'> & { version: string }
>;

export const DSR_POLICY_PERIODS: readonly DsrPolicyPreset[] = Object.values(
  DSR_POLICY_PRESETS
).sort((a, b) => a.effectiveFrom.localeCompare(b.effectiveFrom));
export const LATEST_DSR_POLICY =
  DSR_POLICY_PERIODS[DSR_POLICY_PERIODS.length - 1];

export function describeDsrPolicy(preset: DsrPolicyPreset): string {
  return `은행권 DSR ${preset.regulatoryLimit}% 가정 · 변동형 주택담보대출 심사 시 수도권·규제지역 ${preset.capitalMortgageStressRateFloor * preset.defaultStageFactor}%p, 그 외 지역 ${preset.generalStressRateFloor * preset.localMortgageStageFactor}%p 가산`;
}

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

  const presets = DSR_POLICY_PERIODS;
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
