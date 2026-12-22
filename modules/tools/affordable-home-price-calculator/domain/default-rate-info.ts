import {
  formatDisclosureMonth,
  formatRatePercent,
  type DataFreshness,
  type MortgageRateSummary,
  type RateRange,
} from '../../../mortgage-rates/public.ts';

export type DefaultRateSourceKind =
  | 'disclosure-midpoint'
  | 'fallback-assumption';

export interface AffordableDefaultRateInfo {
  /** 폼에 처음 채워 넣는 예상 금리(연 %) */
  defaultRate: number;
  /** 은행 공시 양 끝의 산술 중간값인지, 자료 누락 시 대체 가정값인지 구분 */
  kind: DefaultRateSourceKind;
  sourceName: string;
  disclosureMonth: string | null;
  freshness: DataFreshness;
  isSampleData: boolean;
  range: RateRange | null;
}

/**
 * 주택담보대출 공시 요약에서 기본 예상 금리와 출처·신선도·표본 정보를 추출합니다.
 * 공시 범위가 없거나 자료 상태가 누락(`missing`)이면 대체 가정값으로 표시합니다.
 */
export function resolveAffordableDefaultRateInfo(
  summary: Pick<MortgageRateSummary, 'isSampleData' | 'disclosures'>,
  fallbackRate: number
): AffordableDefaultRateInfo {
  const mortgage = summary.disclosures.items.find(
    item => item.id === 'mortgage'
  );
  const range = mortgage?.range ?? null;
  const disclosureMonth = mortgage?.latestDisclosureMonth ?? null;
  const freshness = summary.disclosures.freshness;
  const sourceName = summary.disclosures.sourceName;

  if (!range || freshness === 'missing') {
    return {
      defaultRate: fallbackRate,
      kind: 'fallback-assumption',
      sourceName,
      disclosureMonth,
      freshness: 'missing',
      isSampleData: summary.isSampleData,
      range: null,
    };
  }

  const midpoint =
    Math.round(((range.minRate + range.maxRate) / 2) * 100) / 100;

  return {
    defaultRate: midpoint,
    kind: 'disclosure-midpoint',
    sourceName,
    disclosureMonth,
    freshness,
    isSampleData: summary.isSampleData,
    range,
  };
}

/**
 * 예상 금리 입력칸 아래에 표시하는 출처·공시월·신선도·표본 안내 문구를 만듭니다.
 */
export function formatAffordableDefaultRateHint(
  info: AffordableDefaultRateInfo
): string {
  if (info.kind === 'fallback-assumption' || !info.range) {
    return `최신 은행 공시 자료가 없어 기본 가정값(${formatRatePercent(info.defaultRate)})을 넣어 두었어요. 상담받은 금리가 있으면 바꿔 주세요.`;
  }

  const monthText = info.disclosureMonth
    ? `${formatDisclosureMonth(info.disclosureMonth)} `
    : '';
  const rangeText = `${formatRatePercent(info.range.minRate)}~${formatRatePercent(info.range.maxRate)}`;

  if (info.isSampleData) {
    return `예시 공시 자료(${monthText}${rangeText}) 양 끝의 산술 중간값이에요. 실제 상담받은 금리가 있으면 바꿔 주세요.`;
  }

  const delayNote = info.freshness === 'delayed' ? '(최신 공시 반영 지연)' : '';
  return `${info.sourceName} ${monthText}공시 범위(${rangeText}) 양 끝의 산술 중간값이에요${delayNote}. 상담받은 금리가 있으면 바꿔 주세요.`;
}
