import type { HousingRegion } from '../../../housing-region/public.ts';

export type BlockingReason = 'ltv' | 'price-cap' | 'dsr' | 'dti';
export type MortgageIncomeCriterion = 'dsr' | 'dti';
export type MortgageLoanPreset = 'bank' | 'policy';

/**
 * 주택담보대출 한도 계산 기준 값 (확인일 2027-01-01).
 *
 * - 주택구입목적 주담대 총액 상한(수도권·규제지역) 및 규제지역 LTV 40%:
 *   금융위원회 「대출수요 관리 방안 FAQ」(2025-10-15)
 *   https://www.fsc.go.kr/po020201/85518
 * - 은행업감독규정 LTV 및 DTI 40% 기준:
 *   비규제 무주택 70%, 규제지역 무주택 40%, 지방 비규제 유주택 60%
 * - 수도권·규제지역 추가 구입 0%, 생애최초 70%(지방 비규제는 종전 80% 유지):
 *   금융위원회 「가계부채 관리 강화 방안」(2025-06-27) https://www.fsc.go.kr/no010101/84824
 * - 생애최초 80%의 대출한도 6억 원: 금융위원회(2022-07-20) https://www.fsc.go.kr/no010101/78134
 * - 2027년 시행 변경 발표는 없었다. 2026-12-31 보도도 같은 기준을 현행으로 적었다.
 *   https://biz.heraldcorp.com/article/10985659
 * - 정책모기지(디딤돌·보금자리론·신생아 특례 등) 참고용 기본값:
 *   LTV 70%, 생애최초는 수도권·규제지역 70%·그 밖 80%, DTI 60%
 *   (상품별 주택가격·소득·최대 대출한도 요건은 별도)
 *   https://housing.seoul.go.kr/site/main/content/sh01_070300
 *   보금자리론은 규제지역에서 생애최초가 아니면 60%까지 낮아질 수 있어 화면에서 안내한다.
 *   https://www.hankyung.com/article/202510298797i
 * - 스트레스 DSR 기준일별 운영방향은 `dsr-calculator/domain/policies.ts`를 재사용합니다.
 * - 소액임차인 최우선변제(방공제) 금액은 `home-buying-funds-calculator/domain/taxes.ts`를 재사용합니다.
 */
export const MORTGAGE_POLICY_PERIODS = [
  {
    // 새 시행일의 행을 뒤에 추가한다. 다음 시행일 전날까지 이전 기준을 적용한다.
    checkedAt: '2027-01-01',
    effectiveFrom: '2025-10-16',
    reviewBy: '2027-06-30',
    dtiLimitPercent: 40,
    policyLoanDefaultDtiPercent: 60,
    policyLoanLtvRatios: { general: 0.7, firstTime: 0.7, localFirstTime: 0.8 },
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
      localFirstTime: 0.8,
      regulatedNoHouse: 0.4,
      nonRegulatedNoHouse: 0.7,
      restrictedMultiHouse: 0,
      localMultiHouse: 0.6,
    },
    /** 지방 생애최초 LTV 80%에 붙는 대출한도. 일반 무주택 70%가 더 크면 그쪽을 쓴다. */
    localFirstTimeMaxLoan: 600_000_000,
    sources: [
      {
        label: '금융위원회 「대출수요 관리 방안 FAQ」(2025.10.15)',
        url: 'https://www.fsc.go.kr/po020201/85518',
      },
      {
        label: '금융위원회 「가계부채 관리 강화 방안」(2025.6.27)',
        url: 'https://www.fsc.go.kr/no010101/84824',
      },
      {
        label: '금융위원회 생애최초 LTV 80%·한도 6억 원(2022.7.20)',
        url: 'https://www.fsc.go.kr/no010101/78134',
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
  },
] as const;

export const MORTGAGE_LIMIT_POLICY =
  MORTGAGE_POLICY_PERIODS[MORTGAGE_POLICY_PERIODS.length - 1];
export type MortgagePolicy = (typeof MORTGAGE_POLICY_PERIODS)[number];

export function getMortgagePolicyFor(date: string): MortgagePolicy | null {
  return (
    MORTGAGE_POLICY_PERIODS.findLast(policy => policy.effectiveFrom <= date) ??
    null
  );
}

export function getKstIsoDate(now: Date = new Date()): string {
  const kstMs = now.getTime() + 9 * 60 * 60 * 1000;
  return new Date(kstMs).toISOString().slice(0, 10);
}

/** 수도권이거나 규제지역이면 유주택 추가 구입과 생애최초에 강화된 비율을 적용한다. */
function isRestrictedArea(region: HousingRegion) {
  return region.isCapitalArea || region.isRegulated;
}

function percentOf(ratio: number) {
  return `${Math.round(ratio * 100)}%`;
}

function ltvAmount(collateralValue: number, ratio: number) {
  // 0.7 같은 비율의 부동소수점 오차로 1원이 깎이지 않게 정수 비율로 계산한다.
  return Math.floor((collateralValue * Math.round(ratio * 100)) / 100);
}

/** 정책대출 가정의 담보 비율. 상품별 최대 대출금은 반영하지 않는다. */
function resolvePolicyLoanLtv(
  region: HousingRegion,
  policy: MortgagePolicy,
  isFirstTime: boolean
) {
  const ratios = policy.policyLoanLtvRatios;
  if (!isFirstTime) return { ratio: ratios.general, label: '정책대출' };
  return {
    ratio: isRestrictedArea(region) ? ratios.firstTime : ratios.localFirstTime,
    label: '정책대출 생애최초',
  };
}

/** 담보 시가에 지역·보유 주택·생애최초 비율을 적용한 금액. 선순위 채권은 빼지 않는다. */
export function resolveLtvLimit({
  region,
  policy = MORTGAGE_LIMIT_POLICY,
  ownedHouseCount,
  isFirstTime,
  collateralValue,
  loanPreset = 'bank',
}: {
  region: HousingRegion;
  policy?: MortgagePolicy;
  ownedHouseCount: number;
  isFirstTime: boolean;
  collateralValue: number;
  loanPreset?: MortgageLoanPreset;
}): { ratio: number; label: string; limit: number } {
  const ratios = policy.ltvRatios;
  const at = (ratio: number, label: string) => ({
    ratio,
    label: `${label} ${percentOf(ratio)}`,
    limit: ltvAmount(collateralValue, ratio),
  });

  if (loanPreset === 'policy') {
    const { ratio, label } = resolvePolicyLoanLtv(
      region,
      policy,
      isFirstTime && Math.floor(ownedHouseCount) <= 0
    );
    return at(ratio, label);
  }

  if (Math.floor(ownedHouseCount) > 0) {
    if (!isRestrictedArea(region))
      return at(ratios.localMultiHouse, '비규제 유주택');
    return at(
      ratios.restrictedMultiHouse,
      region.isRegulated ? '규제지역 유주택' : '수도권 유주택'
    );
  }

  if (isFirstTime && isRestrictedArea(region))
    return at(ratios.firstTime, '생애최초');

  const general = region.isRegulated
    ? at(ratios.regulatedNoHouse, '규제지역 무주택')
    : at(ratios.nonRegulatedNoHouse, '비규제 무주택');
  if (!isFirstTime) return general;

  const firstTime = at(ratios.localFirstTime, '생애최초');
  if (firstTime.limit <= policy.localFirstTimeMaxLoan) return firstTime;
  if (general.limit >= policy.localFirstTimeMaxLoan) return general;
  return {
    ...firstTime,
    label: `${firstTime.label}, 최대 ${policy.localFirstTimeMaxLoan / 100_000_000}억 원`,
    limit: policy.localFirstTimeMaxLoan,
  };
}

export function resolvePriceCapLimit({
  region,
  policy = MORTGAGE_LIMIT_POLICY,
  collateralValue,
}: {
  region: HousingRegion;
  policy?: MortgagePolicy;
  collateralValue: number;
}): number | null {
  if (!region.isCapitalArea && !region.isRegulated) {
    return null;
  }

  const normalizedValue = Math.max(0, Math.round(collateralValue));
  for (const tier of policy.priceCapTiers) {
    if (normalizedValue <= tier.maxCollateralValue) {
      return tier.limit;
    }
  }

  throw new Error('총액 상한 구간을 확인해 주세요.');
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
        return '현재 조건에서 담보 한도가 0원이에요. 기존 주택 처분 조건부 등 은행별 예외 가능 여부를 확인해 보세요.';
      }
      return '담보 인정 비율(LTV)이 한도를 막고 있어요. 선순위 채권을 줄이거나 생애최초·정책대출 해당 여부를 확인해 보세요.';
    case 'price-cap':
      return '수도권·규제지역 주택가격 구간 총액 상한에 걸렸어요. 이 상한은 소득이나 만기를 늘려도 올라가지 않으니 자기자금 비중을 늘리거나 정책대출 해당 여부를 확인해 보세요.';
    case 'dsr':
      return '소득 대비 원리금(DSR)이 한도를 막고 있어요. 기존 신용대출·마이너스통장 한도를 줄이거나 만기를 늘리고 고정·주기형 금리 또는 DTI 적용 정책대출을 검토해 보세요.';
    case 'dti':
      return `DTI ${dtiPercent}% 기준이 한도를 막고 있어요. 상환 기간을 늘리거나 금리가 낮은 상품을 적용하면 한도가 올라갈 수 있어요.`;
  }
}

export function describeLtvRatios(
  policy: MortgagePolicy = MORTGAGE_LIMIT_POLICY
): string {
  const ratios = policy.ltvRatios;
  return `무주택 기준 규제지역 ${percentOf(ratios.regulatedNoHouse)}, 비규제지역 ${percentOf(ratios.nonRegulatedNoHouse)}, 생애최초 수도권·규제지역 ${percentOf(ratios.firstTime)}, 지방 ${percentOf(ratios.localFirstTime)}`;
}
export function describePriceCaps(
  policy: MortgagePolicy = MORTGAGE_LIMIT_POLICY
): string {
  return policy.priceCapTiers
    .map(tier => `${tier.label} ${tier.limit / 100000000}억 원`)
    .join(' · ');
}
