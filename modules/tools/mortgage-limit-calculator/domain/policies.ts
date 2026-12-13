import type { HousingRegion } from '../../../housing-region/public.ts';

export type BlockingReason = 'ltv' | 'price-cap' | 'dsr' | 'dti';
export type MortgageIncomeCriterion = 'dsr' | 'dti';
export type MortgageLoanPreset = 'bank' | 'policy';

/**
 * 주택담보대출 한도 계산 기준 값 (확인일 2026-12-11).
 *
 * - 주택구입목적 주담대 총액 상한(수도권·규제지역) 및 규제지역 LTV 40%:
 *   금융위원회 「대출수요 관리 방안 FAQ」(2025-10-15)
 *   https://www.fsc.go.kr/po020201/85518
 * - 은행업감독규정 LTV 및 DTI 40% 기준:
 *   생애최초 70%, 비규제 무주택 70%, 비규제 유주택 60%, 규제지역 무주택 40%, 규제지역 유주택 0%
 * - 정책모기지(디딤돌·보금자리론·신생아 특례 등) 참고용 기본값:
 *   생애최초 등 LTV 80%, DTI 60% (상품별 주택가격·소득·최대 대출한도 요건은 별도)
 * - 스트레스 DSR 기준일별 운영방향은 `dsr-calculator/domain/policies.ts`를 재사용합니다.
 * - 소액임차인 최우선변제(방공제) 금액은 `home-buying-funds-calculator/domain/taxes.ts`를 재사용합니다.
 */
export const MORTGAGE_LIMIT_POLICY = {
  checkedAt: '2026-12-11',
  dtiLimitPercent: 40,
  policyLoanDefaultDtiPercent: 60,
  policyLoanDefaultLtvPercent: 80,
  ltvQuickPresets: [60, 70, 80] as const,
  dtiQuickPresets: [40, 50, 60] as const,
  overdraftAssumedTermMonths: 60,
  overdraftAssumedAnnualRate: 5.0,
  defaultLoanRateFallback: 4.2,
  defaultTermMonths: 360,
  priceCapTiers: [
    {
      maxCollateralValue: 1_500_000_000,
      limit: 600_000_000,
      label: '15억 이하',
    },
    {
      maxCollateralValue: 2_500_000_000,
      limit: 400_000_000,
      label: '15억 초과~25억 이하',
    },
    {
      maxCollateralValue: Number.POSITIVE_INFINITY,
      limit: 200_000_000,
      label: '25억 초과',
    },
  ],
  ltvRatios: {
    firstTime: 0.7,
    regulatedNoHouse: 0.4,
    regulatedMultiHouse: 0,
    nonRegulatedNoHouse: 0.7,
    nonRegulatedMultiHouse: 0.6,
  },
  sources: [
    {
      label: '금융위원회 「대출수요 관리 방안 FAQ」(2025.10.15)',
      url: 'https://www.fsc.go.kr/po020201/85518',
    },
    {
      label: '금융위원회 스트레스 DSR 운영방향',
      url: 'https://www.fsc.go.kr/no010101/88341',
    },
    {
      label: '주택임대차보호법 시행령 제10조(소액임차인 보호)',
      url: 'https://www.law.go.kr/법령/주택임대차보호법시행령',
    },
  ],
} as const;

export function getKstIsoDate(now: Date = new Date()): string {
  const kstMs = now.getTime() + 9 * 60 * 60 * 1000;
  return new Date(kstMs).toISOString().slice(0, 10);
}

export function resolveLtvRatio({
  region,
  ownedHouseCount,
  isFirstTime,
}: {
  region: HousingRegion;
  ownedHouseCount: number;
  isFirstTime: boolean;
}): { ratio: number; label: string } {
  const normalizedHouseCount = Math.max(0, Math.floor(ownedHouseCount));

  if (isFirstTime && normalizedHouseCount === 0) {
    return {
      ratio: MORTGAGE_LIMIT_POLICY.ltvRatios.firstTime,
      label: '생애최초 70%',
    };
  }

  if (region.isRegulated) {
    if (normalizedHouseCount === 0) {
      return {
        ratio: MORTGAGE_LIMIT_POLICY.ltvRatios.regulatedNoHouse,
        label: '규제지역 무주택 40%',
      };
    }

    return {
      ratio: MORTGAGE_LIMIT_POLICY.ltvRatios.regulatedMultiHouse,
      label: '규제지역 유주택 0%',
    };
  }

  if (normalizedHouseCount === 0) {
    return {
      ratio: MORTGAGE_LIMIT_POLICY.ltvRatios.nonRegulatedNoHouse,
      label: '비규제 무주택 70%',
    };
  }

  return {
    ratio: MORTGAGE_LIMIT_POLICY.ltvRatios.nonRegulatedMultiHouse,
    label: '비규제 유주택 60%',
  };
}

export function resolvePriceCapLimit({
  region,
  collateralValue,
}: {
  region: HousingRegion;
  collateralValue: number;
}): number | null {
  if (!region.isCapitalArea && !region.isRegulated) {
    return null;
  }

  const normalizedValue = Math.max(0, Math.round(collateralValue));
  for (const tier of MORTGAGE_LIMIT_POLICY.priceCapTiers) {
    if (normalizedValue <= tier.maxCollateralValue) {
      return tier.limit;
    }
  }

  return 200_000_000;
}

export function getBlockingReasonLabel(
  reason: BlockingReason,
  context: { dtiLimitPercent?: number } = {}
): string {
  const dtiPercent =
    context.dtiLimitPercent ?? MORTGAGE_LIMIT_POLICY.dtiLimitPercent;
  switch (reason) {
    case 'ltv':
      return 'LTV 한도';
    case 'price-cap':
      return '수도권·규제지역 총액 상한';
    case 'dsr':
      return '스트레스 DSR 한도';
    case 'dti':
      return `DTI ${dtiPercent}% 한도`;
  }
}

export function getImprovementTip(
  reason: BlockingReason,
  context: { ltvRatio?: number; dtiLimitPercent?: number } = {}
): string {
  const dtiPercent =
    context.dtiLimitPercent ?? MORTGAGE_LIMIT_POLICY.dtiLimitPercent;
  switch (reason) {
    case 'ltv':
      if (context.ltvRatio === 0) {
        return '규제지역 유주택자는 신규 주택구입 주담대 LTV가 0%로 제한돼요. 기존 주택 처분 조건부 등 은행별 예외 가능 여부를 확인해 보세요.';
      }
      return '담보 인정 비율(LTV)이 한도를 막고 있어요. 선순위 채권을 줄이거나 생애최초·정책대출(LTV 80% 등) 해당 여부를 확인해 보세요.';
    case 'price-cap':
      return '수도권·규제지역 주택가격 구간 총액 상한에 걸렸어요. 이 상한은 소득이나 만기를 늘려도 올라가지 않으니 자기자금 비중을 늘리거나 정책대출 해당 여부를 확인해 보세요.';
    case 'dsr':
      return '소득 대비 원리금(DSR)이 한도를 막고 있어요. 기존 신용대출·마이너스통장 한도를 줄이거나 만기를 늘리고 고정·주기형 금리 또는 DTI 적용 정책대출을 검토해 보세요.';
    case 'dti':
      return `DTI ${dtiPercent}% 기준이 한도를 막고 있어요. 상환 기간을 늘리거나 금리가 낮은 상품을 적용하면 한도가 올라갈 수 있어요.`;
  }
}
