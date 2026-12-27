import {
  addMonths,
  formatISO,
  differenceInYears,
  isValid,
  parseISO,
} from 'date-fns';
import { calculateProgressiveTax } from '../../../../shared/domain/progressive-tax.ts';
import { getTaxFilingDeadline } from '../../../../shared/domain/tax-filing.ts';
import { CAPITAL_GAINS_TAX_POLICY as policy } from './policies.ts';

export const saleTypes = [
  ['ordinary', '일반 매매 · 단독명의'],
  ['temporary', '일시적 2주택'],
  ['rights', '분양권·입주권'],
  ['inherited', '상속·증여받은 주택'],
  ['joint', '공동명의'],
  ['rental', '임대주택 감면'],
  ['debt', '부담부증여의 채무 인수분'],
  ['other', '그 밖의 특례·복수 양도'],
] as const;

export interface CapitalGainsTaxInput {
  type: (typeof saleTypes)[number][0];
  bought: string;
  sold: string;
  purchase: number;
  price: number;
  expenses: number;
  residence: number;
  homes: 1 | 2 | 3;
  regulatedAtPurchase: boolean;
  regulatedAtSale: boolean;
  exception?: 'none' | 'transition' | 'unknown';
  transition?: {
    contract: string;
    extended: boolean;
    proof: 'permit' | 'standard';
  };
}

function unsupported(message: string) {
  return { kind: 'unsupported' as const, message };
}
function validDate(value: string) {
  return /^(?!0000)\d{4}-\d{2}-\d{2}$/.test(value) && isValid(parseISO(value));
}

function longTermRate(
  years: number,
  residence: number,
  qualifies: boolean,
  surcharge: number
) {
  if (years < 3 || surcharge) return 0;
  if (qualifies && residence >= 2) {
    return (
      policy.specialAnnual *
      (Math.min(years, policy.specialMaxYears) +
        Math.min(residence, policy.specialMaxYears))
    );
  }
  return policy.ordinaryAnnual * Math.min(years, policy.ordinaryMaxYears);
}

export function calculateCapitalGainsTax(input: CapitalGainsTaxInput) {
  const {
    type,
    bought,
    sold,
    purchase,
    price,
    expenses,
    residence,
    homes,
    regulatedAtPurchase,
    regulatedAtSale,
    exception,
  } = input;
  if (type !== 'ordinary') {
    const label = saleTypes.find(([value]) => value === type)?.[1] ?? '이 유형';
    return unsupported(
      label +
        ' 거래는 지분이나 취득가액, 특례 요건 등을 별도로 확인해야 해 계산하지 않습니다.'
    );
  }
  if (!validDate(bought) || !validDate(sold) || bought > sold)
    return unsupported('취득일과 양도일의 날짜와 순서를 확인해 주세요.');
  const deadline = getTaxFilingDeadline(sold, 2);
  if (!deadline || sold < policy.from || sold > policy.through)
    return unsupported(
      '아직 지원하지 않는 기간입니다. 2026년과 2027년 양도분만 계산합니다.'
    );
  if (
    ![price, purchase, expenses, purchase + expenses].every(
      Number.isSafeInteger
    ) ||
    price <= 0 ||
    purchase <= 0 ||
    expenses < 0
  )
    return unsupported(
      '취득가액과 양도가액은 양수, 필요경비는 0 이상으로 원 단위 금액을 확인해 주세요.'
    );
  const years = differenceInYears(parseISO(sold), parseISO(bought));
  if (!Number.isInteger(residence) || residence < 0 || residence > years)
    return unsupported(
      '보유 기간 안에서 실제 거주한 햇수를 만 나이처럼 정수로 입력해 주세요.'
    );
  if (
    ![1, 2, 3].includes(homes) ||
    typeof regulatedAtPurchase !== 'boolean' ||
    typeof regulatedAtSale !== 'boolean'
  )
    return unsupported(
      '주택 수와 취득·양도 당시 조정대상지역 여부를 확인해 주세요.'
    );
  const multiple = homes > 1 && regulatedAtSale;
  const awaitingDecree = sold >= policy.awaitingDecree.from;
  if (awaitingDecree && multiple)
    return unsupported(
      '2027년부터 조정대상지역 다주택의 중과율이 낮아질 수 있어요. 어떤 집이 대상인지 정하는 시행령이 아직 나오지 않아 세액을 계산하지 않았어요.'
    );
  if (
    multiple &&
    exception !== 'none' &&
    exception !== 'transition' &&
    !(years >= 2 && sold <= policy.reliefThrough)
  )
    return unsupported(
      '다주택 중과 제외 요건과 경과조치 적용 여부를 확인해 주세요.'
    );
  const transitionApplied = multiple && exception === 'transition';
  if (transitionApplied) {
    const terms = input.transition;
    if (years < 2 || sold <= policy.reliefThrough)
      return unsupported(
        '경과조치는 2년 이상 보유하고 2026년 5월 10일 이후 양도한 주택만 확인하세요.'
      );
    if (
      !terms ||
      !validDate(terms.contract) ||
      terms.contract < bought ||
      terms.contract > sold ||
      typeof terms.extended !== 'boolean' ||
      !['permit', 'standard'].includes(terms.proof)
    )
      return unsupported(
        '실제 매매계약일과 허가·계약 증빙, 경과조치 지역을 확인하세요.'
      );
    if (terms.proof === 'standard' && terms.contract > policy.reliefThrough)
      return unsupported(
        '토지거래허가 대상이 아니라면 2026년 5월 9일까지 정식 계약과 계약금 수령을 확인해야 합니다.'
      );
    // 5월 10일 이후에 정식 계약한 허가 대상도 5월 9일부터 4·6개월이 최종 기한이다.
    const start =
      terms.contract < policy.reliefThrough
        ? terms.contract
        : policy.reliefThrough;
    const months = terms.extended
      ? policy.transitionMonths.extended
      : policy.transitionMonths.standard;
    const lastDay = formatISO(addMonths(parseISO(start), months), {
      representation: 'date',
    });
    if (sold > lastDay)
      return unsupported(
        '입력하신 조건의 경과조치 양도 기한은 ' +
          lastDay +
          '입니다. 기한을 지났으니 다른 중과 예외 여부를 확인하세요.'
      );
  }
  const relief =
    years >= 2 && (sold <= policy.reliefThrough || transitionApplied);
  const surcharge =
    multiple && !relief
      ? homes === 2
        ? policy.twoHomes
        : policy.threeHomes
      : 0;
  const qualifies =
    homes === 1 &&
    years >= 2 &&
    (!regulatedAtPurchase || bought < policy.residenceFrom || residence >= 2);
  const exempt = qualifies && price <= policy.exemption;
  if (
    awaitingDecree &&
    qualifies &&
    !exempt &&
    residence >= policy.awaitingDecree.longResidenceYears &&
    price <= policy.awaitingDecree.longResidenceMaxPrice
  )
    return unsupported(
      '2027년부터 10년 이상 거주한 1세대 1주택을 30억 원 이하에 팔면 기본공제가 250만 원에서 2,500만 원으로 늘 수 있어요. 대상을 정하는 시행령이 아직 나오지 않아 세액을 계산하지 않았어요.'
    );
  const gain = price - purchase - expenses;
  // 국세청 고가주택 계산식에 따라 차익과 장기보유공제액을 각각 안분한다.
  // 중간에 원 단위로 버리지 않고, 마지막 나눗셈에만 정수 나눗셈을 사용한다.
  const portion = qualifies ? Math.max(0, price - policy.exemption) : price;
  const numerator = BigInt(Math.max(0, gain)) * BigInt(portion);
  const assessable = Number(numerator / BigInt(price));
  const deductionRate = exempt
    ? 0
    : longTermRate(years, residence, qualifies, surcharge);
  const deduction = Number(
    (numerator * BigInt(deductionRate)) / (BigInt(price) * BigInt(100))
  );
  const income = assessable - deduction;
  const basic = Math.min(income, policy.basic);
  const taxable = income - basic;
  const shortRate = policy.short[years] ?? 0;
  const progressive =
    calculateProgressiveTax(taxable, policy.brackets) +
    (taxable * surcharge) / 100;
  const shortTax = (taxable * shortRate) / 100;
  // 대상 주택이 확정되지 않아 세액에는 반영하지 않고 안내에만 쓴다.
  const lowerSurcharge =
    surcharge && sold > policy.reliefThrough && progressive > shortTax
      ? {
          rate:
            homes === 2
              ? policy.lowerSurcharge.twoHomes
              : policy.lowerSurcharge.threeHomes,
          dueIn2027: deadline >= policy.lowerSurcharge.filedFrom,
        }
      : null;
  // 2년 미만 주택은 중과와 단기세율로 계산한 금액 중 큰 세액을 쓴다.
  const tax =
    Math.floor(Math.round(Math.max(progressive, shortTax) * 100) / 1000) * 10;
  const local = Math.floor(tax / 100) * 10;
  return {
    kind: 'calculated' as const,
    transitionApplied,
    years,
    gain,
    qualifies,
    exempt,
    assessable,
    deductionRate,
    deduction,
    income,
    basic,
    taxable,
    surcharge,
    lowerSurcharge,
    shortRate,
    tax,
    local,
    total: tax + local,
    deadline: exempt ? null : deadline,
  };
}
export type CapitalGainsTaxResult = ReturnType<typeof calculateCapitalGainsTax>;
