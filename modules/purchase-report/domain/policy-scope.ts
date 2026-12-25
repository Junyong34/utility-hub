import { resolveHousingRegion } from '../../housing-region/public.ts';
import {
  getDsrPolicyFor,
  LATEST_DSR_POLICY,
  describeDsrPolicy,
  type DsrPolicyPreset,
} from '../../tools/dsr-calculator/public.ts';
import {
  MORTGAGE_LIMIT_POLICY,
  getMortgagePolicyFor,
  type MortgagePolicy,
  describeLtvRatios,
  describePriceCaps,
} from '../../tools/mortgage-limit-calculator/public.ts';

export type PolicyDomainId = 'dsr' | 'ltv' | 'price-cap' | 'acquisition-tax';
export type DisposalPlan = 'none' | 'dispose-within-deadline' | 'keep';

export interface PolicySourceLink {
  label: string;
  url: string;
}

export interface PolicyRegistryEntry {
  id: PolicyDomainId;
  name: string;
  summary: string;
  sources: readonly PolicySourceLink[];
  effectiveFrom: string;
  /** 법령·행정지도에 명시된 종료일. 내부 검토일과 혼동하지 않도록 미고시 시 null로 둔다. */
  explicitEndDate: string | null;
  verifiedAt: string;
  nextReviewDate: string;
}

function dsrEntry(policy: DsrPolicyPreset): PolicyRegistryEntry {
  return {
    id: 'dsr',
    name: '스트레스 DSR 적용 기준',
    summary: describeDsrPolicy(policy),
    sources: policy.sources,
    effectiveFrom: policy.effectiveFrom,
    explicitEndDate: policy.effectiveTo,
    verifiedAt: policy.checkedAt,
    nextReviewDate: policy.effectiveTo,
  };
}
function mortgageEntries(policy: MortgagePolicy): PolicyRegistryEntry[] {
  return [
    {
      id: 'ltv',
      name: '은행업감독규정 LTV 및 생애최초 기준',
      summary: describeLtvRatios(policy),
      sources: policy.sources,
      effectiveFrom: policy.effectiveFrom,
      explicitEndDate: null,
      verifiedAt: policy.checkedAt,
      nextReviewDate: policy.reviewBy,
    },
    {
      id: 'price-cap',
      name: '수도권·규제지역 주담대 총액 상한',
      summary: describePriceCaps(policy),
      sources: [policy.sources[0]],
      effectiveFrom: policy.effectiveFrom,
      explicitEndDate: null,
      verifiedAt: policy.checkedAt,
      nextReviewDate: policy.reviewBy,
    },
  ];
}
export const PURCHASE_POLICY_REGISTRY: readonly PolicyRegistryEntry[] = [
  dsrEntry(LATEST_DSR_POLICY),
  ...mortgageEntries(MORTGAGE_LIMIT_POLICY),
  {
    id: 'acquisition-tax',
    name: '주택 취득세 및 생애최초·출산가구 감면',
    summary:
      '지방세법 표준세율·조정대상지역 중과 및 지방세특례제한법 감면 한도',
    sources: [
      {
        label: '지방세법 제11조(주택 유상거래 세율)',
        url: 'https://www.law.go.kr/법령/지방세법',
      },
      {
        label: '지방세특례제한법 제36조의3·제36조의4',
        url: 'https://www.law.go.kr/법령/지방세특례제한법',
      },
    ],
    effectiveFrom: '2024-01-01',
    explicitEndDate: null,
    verifiedAt: '2026-12-11',
    nextReviewDate: '2026-12-31',
  },
] as const;

export interface EvaluatePolicyScopeInput {
  applicationDate: string;
  regionCode: string;
  ownedHouseCount: number;
  disposalPlan?: DisposalPlan;
}

export interface PolicyScopeEvaluation {
  applicationDate: string;
  dsrStatus: 'verified' | 'needs-verification';
  dsrEffectiveTo: string;
  dsrNotice: string | null;
  regionSupported: boolean;
  canJudgeMortgageLimit: boolean;
  canShowManualRepayment: boolean;
  mortgageLimitHoldReason: string | null;
  registry: readonly PolicyRegistryEntry[];
}

const ISO_DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/;

function isValidIsoDate(value: string): boolean {
  if (!ISO_DATE_PATTERN.test(value)) {
    return false;
  }

  const parsed = new Date(`${value}T00:00:00Z`);
  return (
    !Number.isNaN(parsed.getTime()) &&
    parsed.toISOString().slice(0, 10) === value
  );
}

export function evaluatePolicyScope({
  applicationDate,
  regionCode,
  ownedHouseCount,
  disposalPlan = 'none',
}: EvaluatePolicyScopeInput): PolicyScopeEvaluation {
  const region = resolveHousingRegion(regionCode);
  const regionSupported = region !== null;
  const normalizedHouseCount = Math.max(0, Math.floor(ownedHouseCount));

  if (!isValidIsoDate(applicationDate)) {
    return {
      applicationDate,
      dsrStatus: 'needs-verification',
      dsrEffectiveTo: LATEST_DSR_POLICY.effectiveTo,
      dsrNotice:
        '신청 예정일 형식을 확인해 주세요. 날짜를 확인하기 전에는 입력한 대출액의 월 상환액만 계산해 보여드려요.',
      regionSupported,
      canJudgeMortgageLimit: false,
      canShowManualRepayment: true,
      mortgageLimitHoldReason:
        '신청 예정일이 확인되지 않아 추정 한도와 충족 판정을 보류했어요.',
      registry: PURCHASE_POLICY_REGISTRY,
    };
  }

  const dsrSelection = getDsrPolicyFor(applicationDate);

  const mortgagePolicy = getMortgagePolicyFor(applicationDate);
  const registry = [
    dsrEntry(dsrSelection.preset),
    ...mortgageEntries(mortgagePolicy ?? MORTGAGE_LIMIT_POLICY),
    ...PURCHASE_POLICY_REGISTRY.filter(item => item.id === 'acquisition-tax'),
  ];
  if (dsrSelection.isOutdated) {
    return {
      applicationDate,
      dsrStatus: 'needs-verification',
      dsrEffectiveTo: dsrSelection.effectiveTo,
      dsrNotice:
        '신청 예정일에 적용할 대출 기준을 확인 중이에요. 입력한 대출액으로 월 상환액을 먼저 볼 수 있어요.',
      regionSupported,
      canJudgeMortgageLimit: false,
      canShowManualRepayment: true,
      mortgageLimitHoldReason: `현재 DSR 정책표는 ${dsrSelection.effectiveTo}까지 확인되어 ${applicationDate} 기준 한도와 충족 판정을 보류했어요.`,
      registry,
    };
  }

  if (!region || !mortgagePolicy) {
    return {
      applicationDate,
      dsrStatus: 'verified',
      dsrEffectiveTo: dsrSelection.effectiveTo,
      dsrNotice: null,
      regionSupported: false,
      canJudgeMortgageLimit: false,
      canShowManualRepayment: true,
      mortgageLimitHoldReason: !mortgagePolicy
        ? '신청일의 담보 기준 확인이 필요해요.'
        : '선택한 지역 코드의 규제·방공제 기준을 확인할 수 없어 한도 판정을 보류했어요.',
      registry,
    };
  }

  if (region.isCapitalArea && normalizedHouseCount >= 1) {
    const mortgageLimitHoldReason =
      normalizedHouseCount === 1 && disposalPlan === 'dispose-within-deadline'
        ? '수도권 1주택 갈아타기(기존 주택 처분 조건)는 6개월 내 처분 약정·규제지역 예외 심사 확인이 필요해 한도 판정을 보류했어요.'
        : '수도권 유주택·다주택 보유 조건은 주담대 제한 및 예외 기준 확인이 필요해 한도 판정을 보류했어요.';

    return {
      applicationDate,
      dsrStatus: 'verified',
      dsrEffectiveTo: dsrSelection.effectiveTo,
      dsrNotice: null,
      regionSupported: true,
      canJudgeMortgageLimit: false,
      canShowManualRepayment: true,
      mortgageLimitHoldReason,
      registry,
    };
  }

  return {
    applicationDate,
    dsrStatus: 'verified',
    dsrEffectiveTo: dsrSelection.effectiveTo,
    dsrNotice: null,
    regionSupported: true,
    canJudgeMortgageLimit: true,
    canShowManualRepayment: true,
    mortgageLimitHoldReason: null,
    registry,
  };
}
