import {
  CAPITAL_GAINS_TAX_POLICY,
  calculateCapitalGainsTax,
} from '../../capital-gains-tax-calculator/public.ts';
import {
  HOLDING_TAX_POLICY,
  calculateHoldingTax,
} from '../../holding-tax-calculator/public.ts';
import {
  BROKERAGE_GENERAL_VAT_RATE,
  calculateBrokerageFee,
  calculateHomeBuyingFunds,
  sumHomeAcquisitionCosts,
  type BrokerageFeeInput,
} from '../../home-buying-funds-calculator/public.ts';
import { evaluateHugGuarantee } from '../../jeonse-guarantee-calculator/public.ts';
import {
  calculateLoan,
  type MonthlyScheduleItem,
} from '../../loan-calculator/public.ts';
import {
  resolveLtvRatio,
  resolvePriceCapLimit,
} from '../../mortgage-limit-calculator/public.ts';
import {
  BREAK_EVEN_RANGE,
  JEONSE_LOAN_LIMIT_RATIO,
  MORTGAGE_TERM_MONTHS,
  RENEWAL_YEARS,
  REPAIR_GROWTH_PERCENT,
  TAX_BASIS_YEAR,
  type ComparisonAssumptions,
} from './assumptions.ts';

const LOAN_STEP_WON = 100_000;

/** 규제지역, 규제지역이 아닌 수도권, 그 밖의 지역 */
export type LoanArea = 'regulated' | 'capital' | 'local';

export interface JeonseVsPurchaseInput {
  priceWon: number;
  /** 같은 집이나 비슷한 집의 전세 보증금 */
  depositWon: number;
  cashWon: number;
  area: LoanArea;
  isFirstTime: boolean;
  mortgageRatePercent: number;
  assumptions: ComparisonAssumptions;
}

export interface FundingSide {
  /** 살 때 또는 전세로 들어갈 때 드는 비용 */
  entryCostWon: number;
  loanWon: number;
  loanLimitWon: number;
  /** 한도까지 빌려도 모자라는 현금 */
  shortageWon: number;
  /** 첫 달에 내는 원리금 또는 이자 */
  monthlyPaymentWon: number;
}

export interface FundingPlan {
  kind: 'ready' | 'cash-shortage';
  purchase: FundingSide;
  jeonse: FundingSide;
}

/** 항목을 더하면 비용이 된다. 받은 저축 이자와 집값 상승분은 음수다. */
export interface PurchaseCostItems {
  acquisitionWon: number;
  interestWon: number;
  holdingTaxWon: number;
  repairWon: number;
  saleBrokerageWon: number;
  capitalGainsTaxWon: number;
  savingsInterestWon: number;
  priceChangeWon: number;
}

export interface JeonseCostItems {
  brokerageWon: number;
  interestWon: number;
  guaranteeWon: number;
  savingsInterestWon: number;
}

interface CostSide<Items> {
  /** 넣은 돈에서 돌려받는 돈을 뺀 금액 */
  costWon: number;
  /** 대출을 갚고 나올 때 손에 남는 돈. 모아 둔 저축을 포함한다. */
  returnedWon: number;
  items: Items;
}

export interface CostRow {
  year: number;
  salePriceWon: number;
  depositWon: number;
  /** 처음 현금과 그 뒤 매달 넣은 돈. 전세와 매매가 같다. */
  paidWon: number;
  purchase: CostSide<PurchaseCostItems>;
  jeonse: CostSide<JeonseCostItems>;
  /** 양도세가 바뀔 예정인 가격이라 계산에서 뺐는지 */
  isGainsTaxExcluded: boolean;
  /** 보증 가입 조건을 벗어나 보증료를 넣지 못한 기간이 있었는지 */
  isGuaranteeFeeMissing: boolean;
}

export type BreakEvenRate =
  | {
      kind: 'solved';
      ratePercent: number;
      /** 양도세를 빼고 구해 실제로는 더 높을 수 있는지 */
      isLowerBound: boolean;
    }
  | { kind: 'below-range' | 'above-range' };

function brokerageWithVat(input: BrokerageFeeInput): number {
  return Math.floor(
    calculateBrokerageFee(input).fee * (1 + BROKERAGE_GENERAL_VAT_RATE)
  );
}

function roundUpToLoanStep(amount: number): number {
  return Math.ceil(Math.max(0, amount) / LOAN_STEP_WON) * LOAN_STEP_WON;
}

/** 전용 85㎡ 이하 집을 무주택자가 사는 경우. 이사와 인테리어 비용은 뺀다. */
function acquisitionCosts(input: JeonseVsPurchaseInput, loanWon: number) {
  const { priceWon, area, isFirstTime, assumptions } = input;
  const { breakdown } = calculateHomeBuyingFunds({
    purchaseType: 'resale',
    salePrice: priceWon,
    loanAmount: loanWon,
    currentCash: 0,
    downPaymentRatio: 10,
    hasDefenseFund: false,
    hasDownPaymentPaid: false,
    isAdjustedArea: area === 'regulated',
    houseCount: 0,
    isOver85m2: false,
    isFirstTime,
    acquisitionTaxReliefType: isFirstTime ? 'first-time' : 'none',
    isTempTwoHouse: false,
    standardPrice: Math.round(
      (priceWon * assumptions.assessedPricePercent) / 100
    ),
    regionalType: area === 'local' ? 'other' : 'overconcentration',
    brokerageFeePreset: 'auto',
    lawyerFeePreset: 'auto',
    cleaningFeePreset: 'none',
    movingFeePreset: 'manual',
    manualMovingFee: 0,
    interiorFeePreset: 'none',
    contingencyRatio: 0,
  });
  const loanStampTax =
    breakdown.find(({ id }) => id === 'stamp-tax')?.amount ?? 0;
  return sumHomeAcquisitionCosts(breakdown) + loanStampTax;
}

function mortgageLimit({ priceWon, area, isFirstTime }: JeonseVsPurchaseInput) {
  const region = {
    isRegulated: area === 'regulated',
    isTaxAdjusted: area === 'regulated',
    isCapitalArea: area !== 'local',
    defenseFundZone: 'other',
    asOf: '',
  } as const;
  const { ratio } = resolveLtvRatio({
    region,
    ownedHouseCount: 0,
    isFirstTime,
  });
  return Math.min(
    // 0.7 같은 비율의 부동소수점 오차로 한 단위가 깎이지 않게 원 단위로 먼저 맞춘다.
    Math.round(priceWon * ratio),
    resolvePriceCapLimit({ region, collateralValue: priceWon }) ?? Infinity
  );
}

/** 대출 인지세가 대출액에 따라 달라져 필요한 대출이 바뀌지 않을 때까지 맞춘다. */
function mortgageNeeded(input: JeonseVsPurchaseInput): number {
  let loanWon = 0;
  for (let attempt = 0; attempt < 10; attempt += 1) {
    const next = roundUpToLoanStep(
      input.priceWon + acquisitionCosts(input, loanWon) - input.cashWon
    );
    if (next === loanWon) break;
    loanWon = next;
  }
  return loanWon;
}

/** 가진 현금을 먼저 쓰고 모자란 만큼만 빌릴 때의 대출과 부족한 현금. */
export function planFunding(input: JeonseVsPurchaseInput): FundingPlan {
  const { priceWon, depositWon, cashWon, assumptions } = input;
  const loanLimitWon = mortgageLimit(input);
  const loanWon = Math.min(mortgageNeeded(input), loanLimitWon);
  const entryCostWon = acquisitionCosts(input, loanWon);

  const jeonseBrokerage = brokerageWithVat({
    dealType: 'jeonse',
    amount: depositWon,
  });
  const jeonseLimitWon = Math.round(depositWon * JEONSE_LOAN_LIMIT_RATIO);
  const jeonseLoanWon = Math.min(
    roundUpToLoanStep(depositWon + jeonseBrokerage - cashWon),
    jeonseLimitWon
  );

  const purchase = {
    entryCostWon,
    loanWon,
    loanLimitWon,
    shortageWon: Math.max(0, priceWon + entryCostWon - cashWon - loanWon),
    monthlyPaymentWon:
      loanWon > 0
        ? calculateLoan(
            loanWon,
            input.mortgageRatePercent,
            MORTGAGE_TERM_MONTHS
          ).monthlyPayment
        : 0,
  };
  const jeonse = {
    entryCostWon: jeonseBrokerage,
    loanWon: jeonseLoanWon,
    loanLimitWon: jeonseLimitWon,
    shortageWon: Math.max(
      0,
      depositWon + jeonseBrokerage - cashWon - jeonseLoanWon
    ),
    monthlyPaymentWon: monthlyInterest(
      jeonseLoanWon,
      assumptions.jeonseLoanRatePercent
    ),
  };
  return {
    kind:
      purchase.shortageWon > 0 || jeonse.shortageWon > 0
        ? 'cash-shortage'
        : 'ready',
    purchase,
    jeonse,
  };
}

function monthlyInterest(loanWon: number, annualRatePercent: number): number {
  return (loanWon * annualRatePercent) / 100 / 12;
}

/** 1세대 1주택, 만 60세 미만 기준 한 해 재산세와 종합부동산세. */
function yearlyHoldingTax(
  assessedWon: number,
  previousAssessedWon: number | undefined,
  holdingYears: number
): number {
  const result = calculateHoldingTax({
    assessmentDate: HOLDING_TAX_POLICY.assessmentDate,
    property: {
      singleHousehold: true,
      age: 40,
      holdingYears,
      units: [
        {
          price: assessedWon,
          share: 100,
          urban: true,
          previousPrice: previousAssessedWon,
        },
      ],
    },
  });
  if (result.kind !== 'calculated')
    throw new Error('보유세 계산 기준을 확인해 주세요.');
  return result.total;
}

function capitalGainsTax(
  input: JeonseVsPurchaseInput,
  salePriceWon: number,
  years: number,
  expensesWon: number
): number {
  const isRegulated = input.area === 'regulated';
  const result = calculateCapitalGainsTax({
    type: 'ordinary',
    bought: `${TAX_BASIS_YEAR - years}-06-30`,
    sold: `${TAX_BASIS_YEAR}-06-30`,
    purchase: input.priceWon,
    price: salePriceWon,
    expenses: expensesWon,
    residence: years,
    homes: 1,
    regulatedAtPurchase: isRegulated,
    regulatedAtSale: isRegulated,
    exception: 'none',
  });
  if (result.kind !== 'calculated')
    throw new Error('양도소득세 계산 기준을 확인해 주세요.');
  return result.total;
}

/** 아파트, 선순위 대출이 없는 2년 계약 기준 한 해 보증료. 가입 조건을 벗어나면 null. */
function yearlyGuaranteeFee(
  depositWon: number,
  marketPriceWon: number,
  area: LoanArea,
  isRenewal: boolean
): number | null {
  const result = evaluateHugGuarantee({
    // 규제지역은 모두 수도권에 있어 수도권 한도를 쓴다.
    isCapitalArea: area !== 'local',
    housingType: 'apartment',
    valuation: { kind: 'market', amount: marketPriceWon },
    deposit: depositWon,
    monthlyRent: 0,
    seniorLien: 0,
    priorityTenantDeposits: null,
    additionalTenantDeposits: null,
    otherContractsVerified: true,
    contract: isRenewal
      ? { kind: 'renewal-increase' }
      : {
          kind: 'new',
          balanceDate: '2027-01-01',
          moveInDate: '2027-01-01',
          signedDate: '2026-12-01',
        },
    startDate: '2027-01-01',
    endDate: '2028-12-31',
    applicationDate: '2027-01-02',
    socialDiscount: 'none',
  });
  return result.kind === 'evaluated' && result.fee?.kind === 'estimated'
    ? result.fee.amount / RENEWAL_YEARS
    : null;
}

function simulate(
  input: JeonseVsPurchaseInput,
  plan: FundingPlan,
  schedule: readonly MonthlyScheduleItem[],
  priceGrowthPercent: number,
  years: number
): CostRow[] {
  const { priceWon, cashWon, area, assumptions } = input;
  const monthlySavingsRate =
    (1 + assumptions.savingsRatePercent / 100) ** (1 / 12) - 1;
  const priceAt = (year: number) =>
    Math.round(priceWon * (1 + priceGrowthPercent / 100) ** year);
  const assessedAt = (year: number) =>
    Math.round((priceAt(year) * assumptions.assessedPricePercent) / 100);

  const purchase = {
    savingsWon:
      cashWon + plan.purchase.loanWon - priceWon - plan.purchase.entryCostWon,
    loanWon: plan.purchase.loanWon,
    interestWon: 0,
    holdingTaxWon: 0,
    repairWon: 0,
    savingsInterestWon: 0,
  };
  const jeonse = {
    savingsWon:
      cashWon +
      plan.jeonse.loanWon -
      input.depositWon -
      plan.jeonse.entryCostWon,
    loanWon: plan.jeonse.loanWon,
    depositWon: input.depositWon,
    interestWon: 0,
    guaranteeWon: 0,
    savingsInterestWon: 0,
  };
  let paidWon = cashWon;
  let guaranteeFee = yearlyGuaranteeFee(
    jeonse.depositWon,
    priceWon,
    area,
    false
  );
  let isGuaranteeFeeMissing = guaranteeFee === null;
  const rows: CostRow[] = [];

  for (let year = 1; year <= years; year += 1) {
    if (year > 1 && (year - 1) % RENEWAL_YEARS === 0) {
      const nextDeposit = Math.round(
        jeonse.depositWon * (1 + assumptions.depositGrowthPercent / 100)
      );
      const increase = nextDeposit - jeonse.depositWon;
      const fromSavings = Math.min(increase, Math.max(0, jeonse.savingsWon));
      jeonse.depositWon = nextDeposit;
      jeonse.savingsWon -= fromSavings;
      jeonse.loanWon += increase - fromSavings;
      guaranteeFee = yearlyGuaranteeFee(
        nextDeposit,
        priceAt(year - 1),
        area,
        true
      );
      isGuaranteeFeeMissing ||= guaranteeFee === null;
    }

    const holdingTax = yearlyHoldingTax(
      assessedAt(year - 1),
      year > 1 ? assessedAt(year - 2) : undefined,
      year - 1
    );
    const repair =
      ((priceWon * assumptions.repairPercent) / 100) *
      (1 + REPAIR_GROWTH_PERCENT / 100) ** (year - 1);

    for (let month = 0; month < 12; month += 1) {
      const payment = schedule[(year - 1) * 12 + month];
      const mortgageInterest = payment?.interest ?? 0;
      // 원 단위 반올림 차이가 쌓이지 않도록 갚은 원금은 잔액의 차이로 센다.
      const principal = payment
        ? purchase.loanWon - payment.remainingBalance
        : 0;
      const jeonseInterest = monthlyInterest(
        jeonse.loanWon,
        assumptions.jeonseLoanRatePercent
      );
      const monthlyGuarantee = (guaranteeFee ?? 0) / 12;
      const purchaseOut =
        mortgageInterest + principal + (holdingTax + repair) / 12;
      const jeonseOut = jeonseInterest + monthlyGuarantee;
      // 매달 같은 돈을 쓰고, 덜 드는 쪽은 차액을 저축한다.
      const budget = Math.max(purchaseOut, jeonseOut);
      const purchaseGain = purchase.savingsWon * monthlySavingsRate;
      const jeonseGain = jeonse.savingsWon * monthlySavingsRate;

      paidWon += budget;
      purchase.savingsWon += purchaseGain + budget - purchaseOut;
      purchase.savingsInterestWon += purchaseGain;
      purchase.interestWon += mortgageInterest;
      purchase.holdingTaxWon += holdingTax / 12;
      purchase.repairWon += repair / 12;
      purchase.loanWon -= principal;
      jeonse.savingsWon += jeonseGain + budget - jeonseOut;
      jeonse.savingsInterestWon += jeonseGain;
      jeonse.interestWon += jeonseInterest;
      jeonse.guaranteeWon += monthlyGuarantee;
    }

    const salePriceWon = priceAt(year);
    const saleBrokerageWon = brokerageWithVat({
      dealType: 'sale',
      amount: salePriceWon,
    });
    const isGainsTaxExcluded =
      salePriceWon > CAPITAL_GAINS_TAX_POLICY.exemption;
    const capitalGainsTaxWon = isGainsTaxExcluded
      ? 0
      : capitalGainsTax(
          input,
          salePriceWon,
          year,
          plan.purchase.entryCostWon + saleBrokerageWon
        );
    const purchaseReturned =
      salePriceWon -
      saleBrokerageWon -
      capitalGainsTaxWon -
      purchase.loanWon +
      purchase.savingsWon;
    const jeonseReturned =
      jeonse.depositWon - jeonse.loanWon + jeonse.savingsWon;

    rows.push({
      year,
      salePriceWon,
      depositWon: jeonse.depositWon,
      paidWon,
      purchase: {
        costWon: paidWon - purchaseReturned,
        returnedWon: purchaseReturned,
        items: {
          acquisitionWon: plan.purchase.entryCostWon,
          interestWon: purchase.interestWon,
          holdingTaxWon: purchase.holdingTaxWon,
          repairWon: purchase.repairWon,
          saleBrokerageWon,
          capitalGainsTaxWon,
          savingsInterestWon: -purchase.savingsInterestWon,
          priceChangeWon: priceWon - salePriceWon,
        },
      },
      jeonse: {
        costWon: paidWon - jeonseReturned,
        returnedWon: jeonseReturned,
        items: {
          brokerageWon: plan.jeonse.entryCostWon,
          interestWon: jeonse.interestWon,
          guaranteeWon: jeonse.guaranteeWon,
          savingsInterestWon: -jeonse.savingsInterestWon,
        },
      },
      isGainsTaxExcluded,
      isGuaranteeFeeMissing,
    });
  }
  return rows;
}

/** 대출 조건은 집값 상승률과 무관해 한 번만 계산해 둔다. */
function prepare(input: JeonseVsPurchaseInput) {
  const plan = planFunding(input);
  const schedule =
    plan.purchase.loanWon > 0
      ? (calculateLoan(
          plan.purchase.loanWon,
          input.mortgageRatePercent,
          MORTGAGE_TERM_MONTHS,
          'equal-payment',
          true
        ).schedule ?? [])
      : [];
  return (priceGrowthPercent: number, years: number) =>
    simulate(input, plan, schedule, priceGrowthPercent, years);
}

/** 해마다 그해 말에 집을 팔거나 전세를 끝낸다고 볼 때 그동안 든 비용. */
export function compareCosts(
  input: JeonseVsPurchaseInput,
  priceGrowthPercent: number,
  years: number
): CostRow[] {
  return prepare(input)(priceGrowthPercent, years);
}

/** 정한 기간을 살 때 전세와 매매 비용이 같아지는 집값의 연 상승률. */
export function findBreakEvenRate(
  input: JeonseVsPurchaseInput,
  years: number
): BreakEvenRate {
  const run = prepare(input);
  const exitAt = (rate: number) => run(rate, years)[years - 1];
  const purchaseCostsLess = ({ purchase, jeonse }: CostRow) =>
    purchase.costWon <= jeonse.costWon;

  let low: number = BREAK_EVEN_RANGE.min;
  let high: number = BREAK_EVEN_RANGE.max;
  if (purchaseCostsLess(exitAt(low))) return { kind: 'below-range' };
  if (!purchaseCostsLess(exitAt(high))) return { kind: 'above-range' };
  while (high - low > 1e-9) {
    const middle = (low + high) / 2;
    if (purchaseCostsLess(exitAt(middle))) high = middle;
    else low = middle;
  }
  return {
    kind: 'solved',
    ratePercent: high,
    isLowerBound: exitAt(high).isGainsTaxExcluded,
  };
}
