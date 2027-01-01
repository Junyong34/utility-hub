import { calculateProgressiveTax } from '../../../../shared/domain/progressive-tax.ts';
import { getTaxFilingDeadline } from '../../../../shared/domain/tax-filing.ts';
import {
  GIFT_TAX_BRACKETS,
  GIFT_TAX_POLICY,
} from '../../gift-tax-calculator/public.ts';
import { INHERITANCE_TAX_POLICY as policy } from './policies.ts';

interface InheritanceInput {
  date: string;
  scope: string;
  children: number;
  spouse: string;
  spouseAmount: number;
  estate: number;
  debt: number;
  funeral: number;
  burial: number;
  netFinancial: number;
  home: string;
  homeAmount: number;
  gift: string;
  giftAmount: number;
  giftDeducted: number;
  giftTax: number;
}

function unsupported(reason: string) {
  return { kind: 'unsupported' as const, reason };
}

// 제56조가 제26조의 세율표를 그대로 적용한다.
function taxFor(base: number) {
  return base < policy.minimumBase
    ? 0
    : Math.floor(calculateProgressiveTax(base, GIFT_TAX_BRACKETS));
}

export function calculateInheritanceTax(input: InheritanceInput) {
  const {
    date,
    scope,
    children,
    spouse,
    spouseAmount,
    estate,
    debt,
    funeral,
    burial,
    netFinancial,
    home,
    homeAmount,
    gift,
    giftAmount,
    giftDeducted,
    giftTax,
  } = input;
  const deadline = getTaxFilingDeadline(date, 6);
  if (!deadline || date < policy.from || date > policy.through)
    return unsupported(
      '아직 지원하지 않는 기간이거나 잘못된 날짜예요. 2026~2027년 상속개시일을 입력하세요.'
    );
  if (scope !== 'ordinary')
    return unsupported(
      '국내 거주자의 일반 상속만 계산해요. 특례와 해외 재산 등은 세무 전문가에게 확인하세요.'
    );
  if (spouse === 'sole')
    return unsupported(
      '배우자 단독 상속은 일괄공제 적용 여부를 별도로 확인해야 해요.'
    );
  if (
    !['joint', 'none'].includes(spouse) ||
    !Number.isSafeInteger(children) ||
    children < 1 ||
    children > 99
  )
    return unsupported(
      '배우자 유무와 상속받는 자녀 수를 확인하세요. 자녀가 있는 경우만 계산해요.'
    );
  const amounts = [
    estate,
    debt,
    funeral,
    burial,
    netFinancial,
    spouseAmount,
    homeAmount,
    giftAmount,
    giftDeducted,
    giftTax,
  ];
  if (amounts.some(n => !Number.isSafeInteger(n) || n < 0 || n > MAX_AMOUNT))
    return unsupported('금액은 0원부터 100조원까지 정수로 입력하세요.');
  const joint = spouse === 'joint';
  const net = estate - debt;
  if ((!joint && spouseAmount > 0) || spouseAmount > Math.max(0, net))
    return unsupported(
      '배우자 실제 상속액은 채무와 공과금을 뺀 재산 이내로 입력하세요.'
    );
  if (joint && spouseAmount === net && net > 0)
    return unsupported(
      '배우자 단독 상속은 지원하지 않아요. 자녀에게 돌아가는 순재산을 확인하세요.'
    );
  if (
    !['eligible', 'none'].includes(home) ||
    (home === 'eligible' ? homeAmount === 0 : homeAmount !== 0)
  )
    return unsupported(
      '동거주택 공제 요건과 자녀가 상속받는 주택 순가액을 확인하세요.'
    );
  if (
    netFinancial + homeAmount > estate ||
    homeAmount > Math.max(0, net - spouseAmount)
  )
    return unsupported(
      '순금융재산과 동거주택 가액은 총액에 포함돼야 해요. 자녀가 받는 순재산도 확인하세요.'
    );
  if (
    !['none', 'single', 'exempt'].includes(gift) ||
    (gift === 'none' ? giftAmount !== 0 : giftAmount === 0)
  )
    return unsupported('10년 이내 사전증여 금액과 공제 내역을 확인하세요.');
  if (gift === 'single' && (joint || children !== 1))
    return unsupported(
      '공동상속은 증여세액 공제 한도를 상속인별로 나눠야 하므로 계산하지 않아요.'
    );
  if (gift === 'single' ? giftDeducted >= giftAmount : giftDeducted !== 0)
    return unsupported(
      '사전증여 공제액을 확인하세요. 전액 공제라면 해당 항목을 선택하세요.'
    );

  const funeralDeduction =
    Math.min(policy.funeralMaximum, Math.max(policy.funeralMinimum, funeral)) +
    Math.min(policy.burialMaximum, burial);
  const assessed = Math.max(0, net - funeralDeduction) + giftAmount;
  const giftBase = gift === 'single' ? giftAmount - giftDeducted : 0;
  const maximumGiftDeduction =
    children * (GIFT_TAX_POLICY.basic.parent + GIFT_TAX_POLICY.specialLimit) +
    (joint ? GIFT_TAX_POLICY.basic.spouse : 0);
  if (
    giftAmount - giftBase > maximumGiftDeduction ||
    giftTax !== taxFor(giftBase)
  )
    return unsupported(
      '당시 신고서의 증여재산공제액과 증여세 산출세액을 확인하세요. 일반 세율로 계산된 증여만 지원해요.'
    );
  const limit =
    assessed - (assessed > policy.giftAdjustmentThreshold ? giftBase : 0);
  const personal = Math.max(
    policy.lumpSum,
    policy.basic + children * policy.perChild
  );
  const financialDeduction = Math.min(
    netFinancial,
    policy.financialMaximum,
    Math.max(
      policy.financialMinimum,
      Math.floor(netFinancial * policy.financialRate)
    )
  );
  const homeDeduction = Math.min(policy.homeMaximum, homeAmount);
  // 제19조. 장례비는 법정지분 산정에서 차감하지 않는다. 배우자 사전증여 과세표준이 있는 경우는 위에서 제외한다.
  const shareLimit = joint
    ? Math.max(
        0,
        Math.floor(
          ((net + giftAmount) * policy.spouseWeight) /
            (children + policy.spouseWeight)
        )
      )
    : 0;
  function assess(amount: number) {
    const spouseDeduction = !joint
      ? 0
      : amount < policy.spouseMinimum
        ? policy.spouseMinimum
        : Math.min(amount, shareLimit, policy.spouseMaximum);
    const deductions = Math.min(
      limit,
      personal + financialDeduction + homeDeduction + spouseDeduction
    );
    const taxable = assessed - deductions;
    const tax = taxFor(taxable);
    // 단독 자녀의 일반 증여 1회만 지원. 상속세 과세표준은 제24조에 따라 증여 과세표준 이상이다.
    const giftCredit =
      assessed > policy.giftAdjustmentThreshold && taxable > 0
        ? Math.min(
            giftTax,
            Number((BigInt(tax) * BigInt(giftBase)) / BigInt(taxable))
          )
        : 0;
    const filingCredit = Math.floor(
      ((tax - giftCredit) * policy.filingPercent) / 100
    );
    const due = Math.floor((tax - giftCredit - filingCredit) / 10) * 10;
    return {
      spouseDeduction,
      deductions,
      taxable,
      tax,
      giftCredit,
      filingCredit,
      due,
    };
  }
  const maximum = Math.min(shareLimit, policy.spouseMaximum, net - homeAmount);
  const comparison = joint
    ? [...new Set([0, Math.max(0, maximum)])]
        .filter(amount => amount !== spouseAmount && amount < net)
        .map(amount => ({ amount, due: assess(amount).due }))
    : [];
  return {
    kind: 'estimated' as const,
    deadline,
    funeralDeduction,
    assessed,
    limit,
    personal,
    financialDeduction,
    homeDeduction,
    shareLimit,
    comparison,
    spouseAmount,
    joint,
    ...assess(spouseAmount),
  };
}
export const MAX_AMOUNT = 100_000_000_000_000;
export type InheritanceReport = ReturnType<typeof calculateInheritanceTax>;
