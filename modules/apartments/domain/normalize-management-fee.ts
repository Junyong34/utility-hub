import type {
  PublicCommonCharges,
  PublicRepairReserveCharge,
  PublicUsageCharges,
} from '../../public-data/public.ts';
import type {
  ApartmentDetail,
  ApartmentManagementFeeItem,
} from './contract.ts';

const MANAGEMENT_FEE_SOURCE_LABEL =
  '국토교통부 K-apt 공동주택 관리비 (D4·D5·D6)';

export interface NormalizeComplexManagementFeeInput {
  billingMonth: string; // YYYYMM
  households: number | undefined;
  commonCharges: PublicCommonCharges | null;
  usageCharges: PublicUsageCharges | null;
  repairReserve: PublicRepairReserveCharge | null;
}

export function buildRecentManagementFeeMonths(
  now: Date = new Date(),
  count = 2
): string[] {
  const kstDate = new Date(now.getTime() + 9 * 60 * 60 * 1000);
  const currentYear = kstDate.getUTCFullYear();
  const currentMonth = kstDate.getUTCMonth(); // 0-based
  const months: string[] = [];

  // K-apt 관리비는 통상 2개월 지연 공개되므로 기준월 2개월 전부터 거슬러 조회한다.
  for (let i = 0; i < count; i += 1) {
    const d = new Date(Date.UTC(currentYear, currentMonth - 2 - i, 1));
    const yyyy = String(d.getUTCFullYear());
    const mm = String(d.getUTCMonth() + 1).padStart(2, '0');
    months.push(`${yyyy}${mm}`);
  }

  return months;
}

function formatReferenceMonth(billingMonth: string): string {
  return `${billingMonth.slice(0, 4)}-${billingMonth.slice(4, 6)}`;
}

function formatAmountEntry({
  label,
  complexTotalWon,
  households,
  missingNote,
}: {
  label: string;
  complexTotalWon: number | null;
  households: number | undefined;
  missingNote: string;
}): ApartmentManagementFeeItem {
  if (complexTotalWon === null) {
    return {
      label,
      amountWon: null,
      unit: '월 · 미확인',
      note: missingNote,
    };
  }

  if (households !== undefined && households > 0) {
    const perHousehold = Math.round(complexTotalWon / households);
    return {
      label,
      amountWon: perHousehold,
      unit: '월 (세대당 단순 평균)',
      note: `단지 월 총액 ${complexTotalWon.toLocaleString('ko-KR')}원 ÷ ${households.toLocaleString('ko-KR')}세대`,
    };
  }

  return {
    label,
    amountWon: complexTotalWon,
    unit: '월 · 단지 전체',
    note: '세대수 미확인으로 단지 전체 월 부과액만 표시합니다.',
  };
}

export function normalizeComplexManagementFee({
  billingMonth,
  households,
  commonCharges,
  usageCharges,
  repairReserve,
}: NormalizeComplexManagementFeeInput): ApartmentDetail['managementFee'] {
  if (!commonCharges && !usageCharges && !repairReserve) {
    return {
      status: 'missing',
      referenceMonth: null,
      sourceLabel: MANAGEMENT_FEE_SOURCE_LABEL,
      unitLabel: '자료 없음 (고지서 기준 직접 입력)',
      items: [],
      includedItems: [],
      excludedItems: [
        '공용관리비(D4)·개별사용료(D5)·장기수선충당금(D6) 미공개 또는 누락',
      ],
      monthlyEstimatePerHouseholdWon: null,
      canAutoConvert: false,
      note: '해당 기준월의 K-apt 관리비 공개 내역이 없어 리포트에서 고지서 총액을 직접 입력해 주세요.',
    };
  }

  const referenceMonth = formatReferenceMonth(billingMonth);
  const hasHouseholds = households !== undefined && households > 0;

  const commonItem = formatAmountEntry({
    label: '공용관리비 (D4)',
    complexTotalWon: commonCharges ? commonCharges.totalWon : null,
    households,
    missingNote: '공용관리비 내역 미확인',
  });
  const usageItem = formatAmountEntry({
    label: '개별사용료 (D5 · 난방·전기·수도 등)',
    complexTotalWon: usageCharges ? usageCharges.totalWon : null,
    households,
    missingNote: '개별사용료 내역 미확인',
  });
  const reserveItem = formatAmountEntry({
    label: '장기수선충당금 월부과액 (D6)',
    complexTotalWon: repairReserve ? repairReserve.monthlyLevyWon : null,
    households,
    missingNote: '장기수선충당금 월부과액 미확인',
  });

  const items = [commonItem, usageItem, reserveItem];

  const includedItems: string[] = [];
  if (commonCharges) {
    includedItems.push(
      ...commonCharges.items.map(item => `공용:${item.label}`)
    );
  }
  if (usageCharges) {
    includedItems.push(...usageCharges.items.map(item => `개별:${item.label}`));
  }
  if (repairReserve) {
    includedItems.push('장기수선충당금 월부과액');
  }

  const excludedItems: string[] = [];
  if (!commonCharges) {
    excludedItems.push('공용관리비 전체(미확인)');
  } else if (commonCharges.missingItemLabels.length > 0) {
    excludedItems.push(
      `공용관리비 일부 누락(${commonCharges.missingItemLabels.join(', ')})`
    );
  }

  if (!usageCharges) {
    excludedItems.push('개별사용료 전체(미확인)');
  } else if (usageCharges.missingItemLabels.length > 0) {
    excludedItems.push(
      `개별사용료 일부 누락(${usageCharges.missingItemLabels.join(', ')})`
    );
  }

  if (!repairReserve) {
    excludedItems.push('장기수선충당금 월부과액(미확인)');
  }

  excludedItems.push(
    'TV수신료·개별 인터넷·세대별 선택 주차비 등 고지서 별도 항목'
  );

  const isPartial =
    !commonCharges ||
    !usageCharges ||
    !repairReserve ||
    commonCharges.missingItemLabels.length > 0 ||
    usageCharges.missingItemLabels.length > 0;

  const knownComplexTotal =
    (commonCharges?.totalWon ?? 0) +
    (usageCharges?.totalWon ?? 0) +
    (repairReserve?.monthlyLevyWon ?? 0);

  const monthlyEstimatePerHouseholdWon = hasHouseholds
    ? Math.round(knownComplexTotal / households)
    : null;

  return {
    status: isPartial ? 'partial' : 'fresh',
    referenceMonth,
    sourceLabel: MANAGEMENT_FEE_SOURCE_LABEL,
    unitLabel: hasHouseholds
      ? '세대당 월 단순 평균 참고치 (단지 총액 ÷ 세대수)'
      : '단지 전체 월 총액 (세대수 미확인)',
    items,
    includedItems,
    excludedItems,
    monthlyEstimatePerHouseholdWon,
    // 전용면적·세대별 사용량에 따라 실제 고지액이 다르므로 자동 환산으로 덮어쓰지 않고 고지서 총액 직접 입력을 우선 안내한다.
    canAutoConvert: false,
    note: '전용면적·계절별 사용량에 따라 실제 세대 고지액이 달라 자동 환산하지 않습니다. 리포트에서 고지서 총액을 입력하면 포함 항목을 중복 합산하지 않습니다.',
  };
}
