import type {
  BankDisclosedRate,
  BankDisclosureTable,
  DataSource,
  IsoDate,
  IsoMonth,
  MortgageRateType,
  RepaymentType,
} from './contract.ts';
import { compareBanks } from './bank-groups.ts';
import { resolveDisclosureFreshness } from './freshness.ts';

function disclosureKey(rate: BankDisclosedRate): string {
  return `${rate.bankCode}|${rate.repaymentType}|${rate.rateType}|${rate.disclosureMonth}`;
}

/**
 * 은행·상환방식·금리 유형·공시월이 같은 공시는 하나만 남긴다.
 * 나중에 들어온 공시(정정 공시·재수집)가 이긴다.
 */
export function upsertDisclosures(
  existing: readonly BankDisclosedRate[],
  incoming: readonly BankDisclosedRate[] = []
): BankDisclosedRate[] {
  const byKey = new Map<string, BankDisclosedRate>();

  for (const rate of [...existing, ...incoming]) {
    byKey.set(disclosureKey(rate), rate);
  }

  return [...byKey.values()];
}

const RATE_TYPE_ORDER: Record<MortgageRateType, number> = {
  fixed: 0,
  variable: 1,
};

const REPAYMENT_TYPE_ORDER: Record<RepaymentType, number> = {
  installment: 0,
  bullet: 1,
};

/**
 * 은행 묶음 순 → 상환방식(분할, 만기일시) 순 → 금리 유형(고정, 변동) 순 → 최근 공시월 순.
 * 금리 값으로는 정렬하지 않는다(순위·추천 금지).
 */
export function sortDisclosuresByBank(
  rates: readonly BankDisclosedRate[]
): BankDisclosedRate[] {
  return [...rates].sort(
    (a, b) =>
      compareBanks(a, b) ||
      REPAYMENT_TYPE_ORDER[a.repaymentType] -
        REPAYMENT_TYPE_ORDER[b.repaymentType] ||
      RATE_TYPE_ORDER[a.rateType] - RATE_TYPE_ORDER[b.rateType] ||
      b.disclosureMonth.localeCompare(a.disclosureMonth)
  );
}

/** 은행별 최신 공시월만 남긴다. */
function keepLatestMonthPerBank(
  rates: readonly BankDisclosedRate[]
): BankDisclosedRate[] {
  const latestByBank = new Map<string, IsoMonth>();

  for (const rate of rates) {
    const current = latestByBank.get(rate.bankCode);
    if (!current || rate.disclosureMonth > current) {
      latestByBank.set(rate.bankCode, rate.disclosureMonth);
    }
  }

  return rates.filter(
    rate => latestByBank.get(rate.bankCode) === rate.disclosureMonth
  );
}

export function deriveBankDisclosureTable(
  rates: readonly BankDisclosedRate[],
  source: DataSource,
  today: IsoDate,
  basis: string
): BankDisclosureTable {
  const rows = sortDisclosuresByBank(
    keepLatestMonthPerBank(upsertDisclosures(rates))
  );
  const latestDisclosureMonth = rows.reduce<IsoMonth | null>(
    (latest, row) =>
      latest === null || row.disclosureMonth > latest
        ? row.disclosureMonth
        : latest,
    null
  );

  return {
    rows,
    latestDisclosureMonth,
    freshness: resolveDisclosureFreshness(latestDisclosureMonth, today),
    source,
    basis,
  };
}
