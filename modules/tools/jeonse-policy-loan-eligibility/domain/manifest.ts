import type { ToolManifest } from '../../../../shared/contracts/tool-manifest.ts';

export const JEONSE_POLICY_LOAN_ELIGIBILITY_MANIFEST = {
  id: 'jeonse-policy-loan-eligibility',
  name: '전세자금대출 조건 확인',
  seoTitle:
    '전세자금대출 조건 확인 – 2026·2027 버팀목·청년·신혼부부·신생아 특례 자격',
  shortName: '전세자금대출 조건',
  description:
    '일반·청년전용·신혼부부전용 버팀목전세자금과 신생아 특례 전세대출의 소득·순자산·보증금 요건과 신청 기한을 2026·2027년 접수일에 맞춰 확인하세요.',
  category: 'calculator',
  icon: 'Home',
  publishedAt: '2026-12-12',
  updatedAt: '2026-12-26',
  applicationCategory: 'FinanceApplication',
  estimatedTime: 'PT2M',
  keywords: [
    '전세자금대출 조건 확인',
    '버팀목전세자금 신청 조건',
    '청년전용 버팀목전세대출',
    '신혼부부전용 전세자금대출',
    '신생아 특례 버팀목전세대출',
    '2026 버팀목대출 소득 기준',
    '버팀목 전세대출 순자산 기준',
    '2027 버팀목대출 순자산 기준',
    '수도권 전세보증금 한도',
    '중소기업 청년 전세대출',
    '전세대출 신청 기한',
    '전세 정책대출 비교',
    '무주택 세대주 전세대출',
  ],
  faq: [
    {
      question: '전세자금대출은 언제까지 신청해야 하나요?',
      answer:
        '신규 계약은 잔금일과 전입일 중 빠른 날에서 3개월 이내에 신청해요. 갱신은 갱신일, 월세에서 전세로 전환했다면 전환일부터 3개월 이내예요. 보증 기한도 따로 확인하세요.',
    },
    {
      question: '조건을 충족하면 대출이 승인되나요?',
      answer:
        '입력한 항목의 판정만 안내해요. 실제 승인은 은행과 보증기관의 서류·신용·보증 심사로 정해져요.',
    },
    {
      question: '임차보증금이 수도권 기준 상한을 조금 넘으면 신청할 수 없나요?',
      answer:
        '버팀목 계열 정책대출은 지역별 보증금 상한을 초과하면 대상에서 제외됩니다. 계약 전 예상 보증금과 전용면적이 기준 안에 들어오는지 먼저 확인하는 것이 안전합니다.',
    },
    {
      question: '전세대출을 받을 때 전세보증보험도 같이 확인해야 하나요?',
      answer:
        '네. 일부 보증 상품이나 반환보증 가입을 위해서는 HUG·HF·SGI 보증 요건과 선순위채권 한도를 함께 충족해야 하므로 전세보증보험 계산기로 보증 가능 여부와 비용을 같이 점검하는 것이 좋습니다.',
    },
  ],
  howTo: [
    {
      name: '신청 기준일과 가구 정보 입력',
      text: '신청 기준일과 신청인·가구 조건을 입력하세요.',
    },
    {
      name: '소득과 임차 계약 조건 입력',
      text: '소득, 순자산, 기존 대출, 임차보증금과 주택 정보를 입력하세요. 잔금일과 전입일 또는 갱신일을 넣으면 신청 기한도 확인할 수 있어요.',
    },
    {
      name: '상품별 판정 확인',
      text: '상품마다 충족 여부와 이유를 확인하고, 보증이나 심사 항목은 공식 신청 안내에서 확인하세요.',
    },
  ],
  relatedTools: [
    'jeonse-guarantee-calculator',
    'rent-conversion-calculator',
    'loan-calculator',
  ],
} satisfies ToolManifest;
