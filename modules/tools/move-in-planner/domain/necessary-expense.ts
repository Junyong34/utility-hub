/**
 * 양도소득세 필요경비 인정 여부 및 증빙 보관 안내 분류.
 *
 * 근거: 소득세법 제97조·시행령 제163조 및 국세청 양도소득세 필요경비 안내
 * 기준일: 2026-12-11
 */

export type NecessaryExpenseCategory =
  | 'acquisition-tax'
  | 'stamp-tax'
  | 'lawyer-fee'
  | 'national-housing-bond'
  | 'brokerage-fee';

export interface NecessaryExpenseClassification {
  eligible: boolean;
  category: NecessaryExpenseCategory | null;
  badgeLabel: '증빙 보관' | null;
  guidance: string | null;
}

export const NECESSARY_EXPENSE_SOURCE =
  '소득세법 제97조·시행령 제163조 및 국세청 양도소득세 필요경비 안내 (2026-12-11 기준)';

const NON_ELIGIBLE: NecessaryExpenseClassification = {
  eligible: false,
  category: null,
  badgeLabel: null,
  guidance: null,
};

function eligibleResult(
  category: NecessaryExpenseCategory,
  guidance: string
): NecessaryExpenseClassification {
  return {
    eligible: true,
    category,
    badgeLabel: '증빙 보관',
    guidance,
  };
}

/**
 * 부대비용 항목 이름(`CostItem.label`)으로 양도소득세 필요경비 인정 여부를 분류한다.
 * 단순 이사·청소·시공·설치 비용과 대출약정 인지세·근저당 설정 비용·임대차 중개보수는 제외한다.
 */
export function classifyNecessaryExpense(
  label: string
): NecessaryExpenseClassification {
  const compact = label.replace(/\s+/g, '').trim();

  if (!compact) {
    return NON_ELIGIBLE;
  }

  // 1. 취득세 및 부가 세목(지방교육세·농어촌특별세)
  if (/(취득세|지방교육세|농어촌특별세)/.test(compact)) {
    return eligibleResult(
      'acquisition-tax',
      '취득세·지방교육세·농어촌특별세 납부확인서와 영수증을 보관하세요.'
    );
  }

  // 2. 매매계약서 인지세 (대출약정 인지세 제외)
  if (/(인지세|인지대)/.test(compact)) {
    if (/(대출|금전소비대차|약정)/.test(compact) && !/매매/.test(compact)) {
      return NON_ELIGIBLE;
    }

    return eligibleResult(
      'stamp-tax',
      '매매계약서 인지세만 인정돼요. 대출약정 인지세는 제외됩니다.'
    );
  }

  // 3. 소유권 이전 등기 법무사 보수 (근저당권 설정 비용 제외)
  if (/(법무사|소유권이전등기|소유권이전보수|소유권이전수수료)/.test(compact)) {
    if (/(근저당|저당권)/.test(compact) && !/소유권/.test(compact)) {
      return NON_ELIGIBLE;
    }

    return eligibleResult(
      'lawyer-fee',
      '소유권 이전 등기 보수만 인정돼요. 근저당권 설정 비용은 제외되니 적격증빙을 보관하세요.'
    );
  }

  // 4. 국민주택채권 매각차손 / 할인 손실
  if (/국민주택채권|주택채권|채권.*(매각|할인|차손|실부담)/.test(compact)) {
    if (
      /(매입원금|원금상환|만기상환)/.test(compact) &&
      !/(차손|손실|실부담|매각)/.test(compact)
    ) {
      return NON_ELIGIBLE;
    }

    return eligibleResult(
      'national-housing-bond',
      '채권 매각차손(할인 손실)만 인정돼요. 매입증명·매각영수증을 보관하세요.'
    );
  }

  // 5. 매수 중개보수 / 중개수수료 / 복비 (임대차 제외)
  if (/(중개보수|중개수수료|복비|중개료|부동산수수료)/.test(compact)) {
    if (/(전세|월세|임대)/.test(compact) && !/(매수|매매)/.test(compact)) {
      return NON_ELIGIBLE;
    }

    return eligibleResult(
      'brokerage-fee',
      '매수 시 법정 한도 내 지급분만 인정돼요. 세금계산서·현금영수증 등 적격증빙을 보관하세요.'
    );
  }

  return NON_ELIGIBLE;
}
