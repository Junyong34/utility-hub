export const JEONSE_POLICY = {
  effectiveFrom: '2026-01-01',
  effectiveThrough: '2027-12-31',
  checkedAt: '2026-12-12',
  publishedLimitContractFrom: '2025-06-28',
  applicationMonths: 3,
  adultAge: 19,
  leasePaidPercent: 5,
  /** 네 상품에 함께 적용하는 기금 순자산 상한. 접수일로 나눈다. */
  assets: {
    changedFrom: '2027-01-01',
    before: 345_000_000,
    after: 374_000_000,
    checkedAt: '2026-12-26',
  },
  area: { general: 85, rural: 100 },
  income: {
    general: 50_000_000,
    childrenOrRelocation: 60_000_000,
    newlywed: 75_000_000,
  },
  deposits: {
    general: { capital: 300_000_000, noncapital: 200_000_000 },
    newlywedOrChildren: { capital: 400_000_000, noncapital: 300_000_000 },
  },
  youth: {
    maxAge: 34,
    militaryMaxAge: 39,
    singleHeadAge: 25,
    singleHeadArea: 60,
    deposit: 300_000_000,
  },
  newlywed: {
    incomeExceptionFrom: '2026-10-19',
    applicantIncome: 50_000_000,
  },
  newborn: {
    income: 130_000_000,
    twoEarnersIncome: 200_000_000,
    deposits: { capital: 500_000_000, noncapital: 400_000_000 },
  },
  notices: {
    plannedRelief:
      'https://www.korea.kr/briefing/pressReleaseView.do?newsId=156794940',
    assets:
      'https://nhuf.molit.go.kr/FP/FP08/FP0804/FP080402.jsp?articleId=1325&id=3&mode=S',
    newlywedIncome:
      'https://nhuf.molit.go.kr/FP/FP08/FP0804/FP080402.jsp?articleId=1316&id=3&mode=S',
  },
  products: [
    {
      id: 'standard',
      name: '버팀목전세자금',
      href: 'https://nhuf.molit.go.kr/FP/FP05/FP0502/FP05020101.jsp',
      limits: [
        { label: '일반 · 수도권', amount: 120_000_000 },
        { label: '일반 · 비수도권', amount: 80_000_000 },
        { label: '신혼 또는 2자녀 이상 · 수도권', amount: 250_000_000 },
        { label: '신혼 또는 2자녀 이상 · 비수도권', amount: 160_000_000 },
      ],
    },
    {
      id: 'youth',
      name: '청년전용 버팀목전세자금',
      href: 'https://nhuf.molit.go.kr/FP/FP05/FP0502/FP05020301.jsp',
      limits: [
        { label: '일반', amount: 150_000_000 },
        { label: '만 25세 미만 단독세대주', amount: 120_000_000 },
      ],
    },
    {
      id: 'newlywed',
      name: '신혼부부전용 전세자금',
      href: 'https://nhuf.molit.go.kr/FP/FP05/FP0502/FP05020401.jsp',
      limits: [
        { label: '수도권', amount: 250_000_000 },
        { label: '비수도권', amount: 160_000_000 },
      ],
    },
    {
      id: 'newborn',
      name: '신생아 특례 버팀목대출',
      href: 'https://nhuf.molit.go.kr/FP/FP05/FP0502/FP05021401.jsp',
      limits: [{ label: '호당', amount: 240_000_000 }],
    },
  ],
} as const;
