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
    label: '신청인과 배우자 합산 연소득 5천만 원 이하',
    percent: 60,
  },
  { id: 'single-senior', label: '만 65세 이상 1인 세대주', percent: 60 },
  { id: 'single-parent', label: '법정 지원 대상 한부모가족', percent: 60 },
  { id: 'children', label: '미성년 자녀·태아가 3명 이상', percent: 40 },
  { id: 'disability', label: '장애인 가구', percent: 40 },
  { id: 'senior', label: '만 65세 이상 신청인', percent: 40 },
  {
    id: 'senior-care',
    label: '만 65세 이상 어르신을 1년 이상 부양',
    percent: 40,
  },
  { id: 'newlyweds', label: '소득·혼인 요건을 갖춘 신혼부부', percent: 40 },
  { id: 'multicultural', label: '다문화가구', percent: 40 },
  { id: 'merit', label: '국가유공자 또는 선순위 유족 가구', percent: 40 },
  { id: 'rescue', label: '의사상자 가구', percent: 40 },
  {
    id: 'distribution-lawsuit',
    label: '소득·우선변제 요건을 갖춘 배당이의 소송 당사자',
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
