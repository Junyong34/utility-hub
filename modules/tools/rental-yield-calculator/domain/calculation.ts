export interface RentalYieldInput {
  purchasePrice: number;
  acquisitionCosts: number;
  deposit: number;
  monthlyRent: number;
  monthlyOperatingCost: number;
  vacancyPercent: number;
  loanAmount: number;
  loanRatePercent: number;
}

type EquityYield =
  | { kind: 'calculated'; percent: number }
  | { kind: 'unavailable'; reason: string };

export type RentalYieldResult =
  | { kind: 'invalid'; message: string }
  | {
      kind: 'calculated';
      acquisitionTotal: number;
      annualRent: number;
      annualEffectiveRent: number;
      annualOperatingCost: number;
      annualNetIncome: number;
      annualInterest: number;
      annualCashFlow: number;
      equity: number;
      grossYieldPercent: number;
      netYieldPercent: number;
      equityYield: EquityYield;
    };

export function calculateRentalYield(
  input: RentalYieldInput
): RentalYieldResult {
  const {
    purchasePrice,
    acquisitionCosts,
    deposit,
    monthlyRent,
    monthlyOperatingCost,
    vacancyPercent,
    loanAmount,
    loanRatePercent,
  } = input;
  if (
    purchasePrice <= 0 ||
    ![
      purchasePrice,
      acquisitionCosts,
      deposit,
      monthlyRent,
      monthlyOperatingCost,
      loanAmount,
    ].every(value => Number.isSafeInteger(value) && value >= 0)
  ) {
    return {
      kind: 'invalid',
      message: '매매가는 0원보다 커야 하고 금액은 원 단위로 입력해야 해요.',
    };
  }
  if (
    ![vacancyPercent, loanRatePercent].every(
      value => Number.isFinite(value) && value >= 0 && value <= 100
    )
  ) {
    return {
      kind: 'invalid',
      message: '공실률과 대출 금리는 0~100%로 입력해 주세요.',
    };
  }

  const acquisitionTotal = purchasePrice + acquisitionCosts;
  const annualRent = monthlyRent * 12;
  const annualOperatingCost = monthlyOperatingCost * 12;
  if (
    ![acquisitionTotal, annualRent, annualOperatingCost].every(
      Number.isSafeInteger
    )
  ) {
    return {
      kind: 'invalid',
      message: '매입 비용과 월 임대수입·운영비의 입력 범위를 확인해 주세요.',
    };
  }

  const annualEffectiveRent = (annualRent * (100 - vacancyPercent)) / 100;
  const annualNetIncome = annualEffectiveRent - annualOperatingCost;
  const annualInterest = (loanAmount * loanRatePercent) / 100;
  const annualCashFlow = annualNetIncome - annualInterest;
  const equity = acquisitionTotal - deposit - loanAmount;

  return {
    kind: 'calculated',
    acquisitionTotal,
    annualRent,
    annualEffectiveRent,
    annualOperatingCost,
    annualNetIncome,
    annualInterest,
    annualCashFlow,
    equity,
    grossYieldPercent: (annualRent / purchasePrice) * 100,
    netYieldPercent: (annualNetIncome / acquisitionTotal) * 100,
    equityYield:
      equity > 0
        ? { kind: 'calculated', percent: (annualCashFlow / equity) * 100 }
        : {
            kind: 'unavailable',
            reason: '자기자본이 0원 이하라 수익률을 계산할 수 없어요.',
          },
  };
}
