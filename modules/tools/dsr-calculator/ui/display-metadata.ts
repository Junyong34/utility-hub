import { DSR_POLICY_PERIODS, describeDsrPolicy } from '../public.ts';
import type {
  DsrLoanInput,
  DsrLoanType,
  DsrRateType,
  DsrRegionType,
} from '../public.ts';

export const currencyFormatter = new Intl.NumberFormat('ko-KR', {
  style: 'currency',
  currency: 'KRW',
  maximumFractionDigits: 0,
});

export const DSR_POLICY_OPTIONS = [...DSR_POLICY_PERIODS]
  .reverse()
  .map(preset => ({
    value: preset.version,
    label: preset.label,
    summary: `${preset.effectiveFrom} ~ ${preset.effectiveTo} · ${describeDsrPolicy(preset)}`,
    references: preset.sources.map(({ label, url }) => ({ label, href: url })),
  }));

export const DSR_DEFINITION_REFERENCE = {
  label: '한국은행 DSR 정의 보기',
  href: 'https://www.bok.or.kr/portal/ecEdu/ecWordDicary/search.do?menuNo=200688&query=%EC%B4%9D%EB%B6%80%EC%B1%84%EC%9B%90%EB%A6%AC%EA%B8%88%EC%83%81%ED%99%98%EB%B9%84%EC%9C%A8%28DSR%29&ecWordSn=570',
} as const;

export const LOAN_TYPE_OPTIONS: Array<{
  value: DsrLoanType;
  label: string;
}> = [
  { value: 'mortgage', label: '주택담보대출' },
  { value: 'credit', label: '신용대출' },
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

export const REGION_TYPE_OPTIONS: Array<{
  value: Exclude<DsrRegionType, 'none'>;
  label: string;
}> = [
  { value: 'capital', label: '수도권·규제지역' },
  { value: 'local', label: '지방' },
];

export const REPAYMENT_METHOD_OPTIONS: Array<{
  value: DsrLoanInput['repaymentMethod'];
  label: string;
}> = [
  { value: 'equal-payment', label: '원리금균등' },
  { value: 'equal-principal', label: '원금균등' },
  { value: 'lump-sum', label: '만기일시' },
];
