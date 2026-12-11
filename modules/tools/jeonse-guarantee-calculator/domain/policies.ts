export const HUG_POLICY = {
  effectiveFrom: '2026-07-01',
  checkedAt: '2026-12-11',
  depositCap: { capital: 700_000_000, local: 500_000_000 },
  collateralPercent: 90,
  assessedValuePercent: 140,
  seniorLienPercent: 60,
  multiHouseLienPercent: 80,
  rentConversionPercent: 6.5,
  preScreenDaysBeforeStart: 14,
  surchargeThresholdPercent: 50,
  surchargePercent: 10,
} as const;

// 연 보증료율을 0.001% 단위로 저장한다. 각 행은 부채비율 ≤70%, ≤80%, >80% 순서다.
export const HUG_FEE_RATES = [
  {
    maxDeposit: 100_000_000,
    apartment: [97, 117, 137],
    other: [111, 142, 172],
  },
  {
    maxDeposit: 200_000_000,
    apartment: [102, 124, 146],
    other: [117, 151, 184],
  },
  {
    maxDeposit: 500_000_000,
    apartment: [107, 131, 154],
    other: [124, 161, 197],
  },
  {
    maxDeposit: HUG_POLICY.depositCap.capital,
    apartment: [113, 138, 164],
    other: [132, 172, 211],
  },
] as const;

export const HUG_SOCIAL_DISCOUNTS = [
  {
    id: 'income',
    label: '소득 기준 충족',
    condition: '신청인과 배우자의 합산 연소득이 5,000만 원 이하여야 해요.',
    percent: 60,
  },
  {
    id: 'single-senior',
    label: '1인 고령가구',
    condition: '신청인이 만 65세 이상이고 동거인 없이 단독 세대주여야 해요.',
    percent: 60,
  },
  {
    id: 'single-parent',
    label: '한부모가족',
    condition: '한부모가족지원법에 따른 지원 대상이어야 해요.',
    percent: 60,
  },
  {
    id: 'children',
    label: '다자녀가구',
    condition: '태아를 포함한 미성년 자녀가 3명 이상이어야 해요.',
    percent: 40,
  },
  { id: 'disability', label: '장애인 가구', percent: 40 },
  {
    id: 'senior',
    label: '고령 신청인',
    condition: '신청인이 만 65세 이상이어야 해요.',
    percent: 40,
  },
  {
    id: 'senior-care',
    label: '어르신 부양 가구',
    condition:
      '만 65세 이상인 해당 어르신과 같은 세대를 1년 이상 구성해야 해요.',
    percent: 40,
  },
  {
    id: 'newlyweds',
    label: '신혼부부',
    condition:
      '부부 합산 연소득 6,000만 원 이하이고 혼인 7년 이내이거나 3개월 이내 결혼 예정이어야 해요.',
    percent: 40,
  },
  { id: 'multicultural', label: '다문화가구', percent: 40 },
  {
    id: 'merit',
    label: '국가유공자 가구',
    condition: '국가유공자 또는 선순위 유족 요건을 확인하세요.',
    percent: 40,
  },
  { id: 'rescue', label: '의사상자 가구', percent: 40 },
  {
    id: 'distribution-lawsuit',
    label: '배당이의 소송',
    condition:
      '신청인 또는 배우자가 소송 당사자이고 우선변제 요건을 충족해야 해요. 신청인 연소득 4,000만 원 이하(부부 합산 6,000만 원 이하)도 확인하세요.',
    percent: 40,
  },
] as const;

export type HugSocialDiscount =
  | (typeof HUG_SOCIAL_DISCOUNTS)[number]['id']
  | 'none';

export const HUG_SOURCES = {
  product: 'https://m.khug.or.kr/hug/web/ig/dr/igdr000001.jsp',
  faq: 'https://www.khug.or.kr/hug/web/ig/dr/igdr000003.jsp?gotoPage=3',
  conversion: 'https://www.khug.or.kr/khmb/m/cc/nn/ccnn000002.jsp?idx=37801',
  fee: 'https://www.khug.or.kr/ebook_2026/catImage/3/khug_2026.pdf#page=79',
  preScreen: 'https://www.khug.or.kr/hug/web/ig/dr/igdr000001.jsp?tabMenu=Y',
} as const;
