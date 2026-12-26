export const PURCHASE_POLICY = {
  effectiveFrom: '2026-01-01',
  effectiveThrough: '2027-12-31',
  checkedAt: '2026-12-12',
  /** 디딤돌과 신생아 특례에 함께 적용하는 기금 순자산 상한. 접수일로 나눈다. */
  fundAssets: {
    changedFrom: '2027-01-01',
    before: 511_000_000,
    after: 539_000_000,
    checkedAt: '2026-12-26',
    href: 'https://nhuf.molit.go.kr/FP/FP08/FP0804/FP080402.jsp?articleId=1325&id=3&mode=S',
  },
  newlywedIncomeExceptionFrom: '2026-10-19',
  adultAge: 19,
  didimdol: {
    singleHeadAge: 30,
    income: {
      general: 60_000_000,
      firstHomeOrTwoChildren: 70_000_000,
      newlywed: 85_000_000,
      newlywedApplicant: 60_000_000,
    },
    price: {
      general: 500_000_000,
      newlywedOrTwoChildren: 600_000_000,
      singleHead: 300_000_000,
    },
    area: { general: 85, rural: 100, singleHead: 60, ruralSingleHead: 70 },
    limits: [
      { label: '일반', amount: 200_000_000 },
      { label: '생애최초', amount: 240_000_000 },
      { label: '신혼 또는 2자녀 이상', amount: 320_000_000 },
      { label: '만 30세 이상 미혼 단독세대주', amount: 150_000_000 },
      {
        label: '만 30세 이상 미혼 단독세대주 중 생애최초',
        amount: 200_000_000,
      },
    ],
    href: 'https://nhuf.molit.go.kr/FP/FP05/FP0503/FP05030101.jsp',
  },
  newborn: {
    income: {
      general: 130_000_000,
      twoEarners: 200_000_000,
      perEarner: 130_000_000,
    },
    price: 900_000_000,
    area: { general: 85, rural: 100 },
    limits: [{ label: '일반 구입용도', amount: 400_000_000 }],
    href: 'https://nhuf.molit.go.kr/FP/FP05/FP0503/FP05030801.jsp',
  },
  bogeumjari: {
    effectiveFrom: '2026-07-20',
    effectiveThrough: '2026-12-31',
    income: {
      general: 70_000_000,
      newlywed: 85_000_000,
      oneChild: 90_000_000,
      twoChildren: 100_000_000,
      newlywedApplicant: 70_000_000,
    },
    price: 600_000_000,
    disposeWithinYears: 3,
    limits: [
      { label: '일반', amount: 360_000_000 },
      { label: '다자녀 또는 전세사기피해자', amount: 400_000_000 },
      { label: '생애최초', amount: 420_000_000 },
    ],
    href: 'https://bank.hf.go.kr/IBMN01M002',
  },
} as const;
