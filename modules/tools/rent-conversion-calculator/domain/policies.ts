/**
 * 전월세 전환율 상한에 쓰는 값. 연 1회와 한국은행 기준금리 결정 직후 점검한다.
 *
 * - 기준금리: 한국은행 「한국은행 기준금리 추이」
 * - 가산율·고정 상한: 주택임대차보호법 제7조의2, 같은 법 시행령 제9조
 *   (제1항 연 1할, 제2항 연 2퍼센트. 시행 2026-07-01 대통령령 제36423호 본문)
 */
export const RENT_CONVERSION_POLICY = {
  checkedAt: '2026-12-11',
  baseRate: {
    percent: 3.25,
    decidedAt: '2026-11-26',
  },
  spreadPercent: 2,
  fixedCeilingPercent: 10,
  sources: [
    {
      label: '한국은행 기준금리 추이',
      url: 'https://www.bok.or.kr/portal/singl/baseRate/list.do?dataSeCd=01&menuNo=200643',
    },
    {
      label: '주택임대차보호법 제7조의2',
      url: 'https://www.law.go.kr/법령/주택임대차보호법/제7조의2',
    },
    {
      label: '주택임대차보호법 시행령 제9조',
      url: 'https://www.law.go.kr/법령/주택임대차보호법시행령',
    },
  ],
} as const;

/** 두 비율 중 낮은 쪽이 상한이다 (주택임대차보호법 제7조의2). */
export function calculateLegalCapPercent(baseRatePercent: number): number {
  const withSpread = baseRatePercent + RENT_CONVERSION_POLICY.spreadPercent;
  const cap = Math.min(RENT_CONVERSION_POLICY.fixedCeilingPercent, withSpread);
  return Math.round(cap * 100) / 100;
}

export const LEGAL_CAP_PERCENT = calculateLegalCapPercent(
  RENT_CONVERSION_POLICY.baseRate.percent
);
