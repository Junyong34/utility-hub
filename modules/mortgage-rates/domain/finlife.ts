import type {
  BankDisclosedRate,
  LoanKind,
  MortgageRateType,
  RepaymentType,
} from './contract.ts';

/** 금융감독원 금융상품통합비교공시 대출 API 응답 중 쓰는 값 */
export interface FinlifeLoanResult {
  baseList: { fin_co_no: string; kor_co_nm: string }[];
  optionList: {
    dcls_month: string;
    fin_co_no: string;
    /** 주택담보대출에만 있다. A = 아파트 */
    mrtg_type?: string;
    /** D = 분할상환, S = 만기일시상환 */
    rpay_type: string;
    /** F = 고정, C = 변동 */
    lend_rate_type: string;
    lend_rate_min: number | null;
    lend_rate_max: number | null;
  }[];
}

export type DisclosedRateRow = Omit<BankDisclosedRate, 'source'>;

/** `bank-disclosures.json`의 형태 */
export type DisclosedRatesByLoan = Record<LoanKind, DisclosedRateRow[]>;

/** 화면에 적는 묶음 기준. 주택담보대출은 아파트 담보 공시만 쓴다. */
export const DISCLOSURE_BASIS: Record<LoanKind, string> = {
  mortgage: '아파트 담보 상품 기준',
  jeonse: '전세자금대출 전체 상품 기준',
};

const REPAYMENT_TYPES: Record<string, RepaymentType | undefined> = {
  D: 'installment',
  S: 'bullet',
};

const RATE_TYPES: Record<string, MortgageRateType | undefined> = {
  F: 'fixed',
  C: 'variable',
};

function toBankName(name: string): string {
  return name.replace('주식회사', '').trim();
}

/**
 * 은행 × 상환방식 × 금리 유형마다 최신 공시월의 상품을 하나로 묶는다.
 * 최저는 상품 중 가장 낮은 값, 최고는 가장 높은 값이다.
 */
export function normalizeFinlifeDisclosures(
  result: FinlifeLoanResult,
  kind: LoanKind
): DisclosedRateRow[] {
  const names = new Map(
    result.baseList.map(base => [base.fin_co_no, toBankName(base.kor_co_nm)])
  );
  const rows = new Map<string, DisclosedRateRow>();

  for (const option of result.optionList) {
    const rateType = RATE_TYPES[option.lend_rate_type];
    const repaymentType = REPAYMENT_TYPES[option.rpay_type];
    const bankName = names.get(option.fin_co_no);
    const { lend_rate_min: minRate, lend_rate_max: maxRate } = option;

    if (!rateType || !repaymentType || !bankName) continue;
    if (minRate === null || maxRate === null) continue;
    if (kind === 'mortgage' && option.mrtg_type !== 'A') continue;

    const disclosureMonth = `${option.dcls_month.slice(0, 4)}-${option.dcls_month.slice(4, 6)}`;
    const key = `${option.fin_co_no}|${repaymentType}|${rateType}`;
    const current = rows.get(key);

    if (current && current.disclosureMonth > disclosureMonth) continue;

    const merged = current?.disclosureMonth === disclosureMonth;
    rows.set(key, {
      bankCode: option.fin_co_no,
      bankName,
      repaymentType,
      rateType,
      minRate: merged ? Math.min(current.minRate, minRate) : minRate,
      maxRate: merged ? Math.max(current.maxRate, maxRate) : maxRate,
      disclosureMonth,
    });
  }

  return [...rows.values()].sort(
    (a, b) =>
      a.bankCode.localeCompare(b.bankCode) ||
      a.repaymentType.localeCompare(b.repaymentType) ||
      a.rateType.localeCompare(b.rateType)
  );
}
