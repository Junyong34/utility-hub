import { compareSalesDeterministic } from './area-groups.ts';
import type {
  ApartmentSaleRecord,
  ApartmentSalesCoverageState,
} from './contract.ts';

export type PriceDisplayMode =
  | 'empty'
  | 'list-only'
  | 'range-and-list'
  | 'chart-range-and-list';

export interface ApartmentPriceSummary {
  displayMode: PriceDisplayMode;
  totalCount: number;
  latestSale: ApartmentSaleRecord | null;
  minPriceWon: number | null;
  maxPriceWon: number | null;
  isSinglePrice: boolean;
  latestPositionRatio: number | null;
  sameDayCount: number;
  sameDayMinPriceWon: number | null;
  sameDayMaxPriceWon: number | null;
  canConfirm12mRange: boolean;
  hasMoreTrades: boolean;
  initialVisibleCount: number;
}

export function buildPriceSummary(
  records: readonly ApartmentSaleRecord[],
  coverageState: ApartmentSalesCoverageState = 'complete',
  hasCompleteBaseline: boolean = coverageState === 'complete'
): ApartmentPriceSummary {
  const activeRecords = records
    .filter(record => record.status !== 'cancelled')
    .sort(compareSalesDeterministic);

  const totalCount = activeRecords.length;
  const canConfirm12mRange =
    coverageState === 'complete' || hasCompleteBaseline;

  if (totalCount === 0) {
    return {
      displayMode: 'empty',
      totalCount: 0,
      latestSale: null,
      minPriceWon: null,
      maxPriceWon: null,
      isSinglePrice: false,
      latestPositionRatio: null,
      sameDayCount: 0,
      sameDayMinPriceWon: null,
      sameDayMaxPriceWon: null,
      canConfirm12mRange,
      hasMoreTrades: false,
      initialVisibleCount: 5,
    };
  }

  const latestSale = activeRecords[0];
  const prices = activeRecords.map(r => r.priceWon);
  const minPriceWon = Math.min(...prices);
  const maxPriceWon = Math.max(...prices);
  const isSinglePrice = minPriceWon === maxPriceWon;

  const latestPositionRatio = isSinglePrice
    ? 0.5
    : (latestSale.priceWon - minPriceWon) / (maxPriceWon - minPriceWon);

  const sameDaySales = activeRecords.filter(
    r => r.contractDate === latestSale.contractDate
  );
  const sameDayPrices = sameDaySales.map(r => r.priceWon);

  let displayMode: PriceDisplayMode = 'list-only';
  if (totalCount >= 5) {
    displayMode = 'chart-range-and-list';
  } else if (totalCount >= 3) {
    displayMode = 'range-and-list';
  }

  return {
    displayMode,
    totalCount,
    latestSale,
    minPriceWon,
    maxPriceWon,
    isSinglePrice,
    latestPositionRatio,
    sameDayCount: sameDaySales.length,
    sameDayMinPriceWon:
      sameDayPrices.length > 0 ? Math.min(...sameDayPrices) : null,
    sameDayMaxPriceWon:
      sameDayPrices.length > 0 ? Math.max(...sameDayPrices) : null,
    canConfirm12mRange,
    hasMoreTrades: totalCount > 5,
    initialVisibleCount: 5,
  };
}

/**
 * K-apt 시설 문자열(`초등학교(탑산초) 중학교(성재중)`)을 괄호 단위 칩으로 분리한다.
 */
export function splitFacilityChips(rawName: string): string[] {
  const trimmed = rawName.trim();
  if (!trimmed) return [];

  const tokens = trimmed.match(/[^\s()]+\([^)]+\)/g);
  if (tokens && tokens.length > 0) {
    return tokens.map(token => token.trim()).filter(Boolean);
  }

  return [trimmed];
}

const PYEONG_SQM = 3.3058;

/** 만원 단위로 반올림해 `4억 3,833만`, `8억`, `191만` 형태로 짧게 표시한다. */
export function formatCompactKoreanWon(amountWon: number): string {
  if (!Number.isFinite(amountWon) || amountWon === 0) {
    return '0원';
  }
  if (amountWon < 0) {
    return `-${formatCompactKoreanWon(-amountWon)}`;
  }
  if (amountWon < 10_000) {
    return `${Math.round(amountWon).toLocaleString('ko-KR')}원`;
  }

  const totalMan = Math.round(amountWon / 10_000);
  const eok = Math.floor(totalMan / 10_000);
  const man = totalMan % 10_000;

  if (eok > 0 && man > 0) {
    return `${eok.toLocaleString('ko-KR')}억 ${man.toLocaleString('ko-KR')}만`;
  }
  if (eok > 0) {
    return `${eok.toLocaleString('ko-KR')}억`;
  }
  return `${man.toLocaleString('ko-KR')}만`;
}

/** `2026-12-14` 계약일을 `26.12.14` 짧은 표기로 변환한다. */
export function formatShortContractDate(contractDate: string): string {
  const match = contractDate.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!match) {
    return contractDate;
  }
  return `${match[1].slice(-2)}.${match[2]}.${match[3]}`;
}

/** 전용면적 기준 3.3㎡(평)당 가격을 만원 단위 정수로 계산한다. */
export function computePricePerPyeongManWon(
  priceWon: number,
  exclusiveAreaM2: number
): number | null {
  if (
    !Number.isFinite(priceWon) ||
    !Number.isFinite(exclusiveAreaM2) ||
    priceWon <= 0 ||
    exclusiveAreaM2 <= 0
  ) {
    return null;
  }
  const pyeong = exclusiveAreaM2 / PYEONG_SQM;
  return Math.round(priceWon / pyeong / 10_000);
}

/** 직거래 여부를 판별한다. */
export function isDirectDeal(dealingType?: string): boolean {
  return Boolean(dealingType && dealingType.includes('직거래'));
}
