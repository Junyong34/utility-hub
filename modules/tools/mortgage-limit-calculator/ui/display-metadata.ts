import type { DefenseFundZone } from '../../../housing-region/public.ts';
import type { DsrRateType } from '../../dsr-calculator/public.ts';
import type {
  MortgageIncomeCriterion,
  MortgageLimitRepaymentMethod,
  MortgageLoanPreset,
} from '../public.ts';

export const LOAN_PRESET_OPTIONS: Array<{
  value: MortgageLoanPreset;
  label: string;
}> = [
  { value: 'bank', label: '은행권 일반 주담대' },
  { value: 'policy', label: '정책대출 (LTV 80% · DTI 60%)' },
];

export const INCOME_CRITERION_OPTIONS: Array<{
  value: MortgageIncomeCriterion;
  label: string;
}> = [
  { value: 'dsr', label: '스트레스 DSR (은행권)' },
  { value: 'dti', label: 'DTI 기준 (정책대출)' },
];

export const RATE_TYPE_OPTIONS: Array<{
  value: DsrRateType;
  label: string;
}> = [
  { value: 'variable', label: '변동형' },
  { value: 'mixed', label: '혼합형' },
  { value: 'periodic', label: '주기형' },
  { value: 'fixed', label: '고정형' },
];

export const REPAYMENT_METHOD_OPTIONS: Array<{
  value: MortgageLimitRepaymentMethod;
  label: string;
}> = [
  { value: 'equal-payment', label: '원리금균등' },
  { value: 'equal-principal', label: '원금균등' },
];

export const HOUSE_COUNT_OPTIONS: Array<{
  value: '0' | '1' | '2';
  label: string;
}> = [
  { value: '0', label: '무주택 (0채)' },
  { value: '1', label: '1주택' },
  { value: '2', label: '2주택 이상' },
];

export const DEFENSE_FUND_ZONE_LABELS: Record<DefenseFundZone, string> = {
  seoul: '서울특별시 (5,500만 원)',
  overconcentration: '과밀억제권역·세종·용인·화성·김포 (4,800만 원)',
  metro: '광역시·안산·광주·파주·이천·평택 (2,800만 원)',
  other: '그 밖의 지역 (2,500만 원)',
};

export const currencyFormatter = new Intl.NumberFormat('ko-KR', {
  style: 'currency',
  currency: 'KRW',
  maximumFractionDigits: 0,
});
