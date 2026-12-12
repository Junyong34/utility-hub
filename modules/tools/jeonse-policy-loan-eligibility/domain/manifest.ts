import type { ToolManifest } from '../../../../shared/contracts/tool-manifest.ts';

export const JEONSE_POLICY_LOAN_ELIGIBILITY_MANIFEST = {
  id: 'jeonse-policy-loan-eligibility',
  name: '전세자금대출 조건 확인',
  shortName: '전세자금대출 조건',
  description:
    '2026년 버팀목, 청년전용, 신혼부부전용, 신생아 특례 전세자금대출의 신청 조건과 신청 기한을 확인하세요.',
  category: 'calculator',
  icon: 'Home',
  publishedAt: '2026-12-12',
  updatedAt: '2026-12-12',
  applicationCategory: 'FinanceApplication',
  keywords: [
    '전세자금대출 조건 확인',
    '버팀목전세자금 신청 조건',
    '청년전용 버팀목',
    '신혼부부전용 전세자금',
    '신생아 특례 버팀목',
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
  ],
  howTo: [
    {
      name: '신청 기준일과 가구 정보 입력',
      text: '2026년 신청 기준일과 신청인·가구 조건을 입력하세요.',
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
  relatedTools: ['jeonse-guarantee-calculator', 'rent-conversion-calculator'],
} satisfies ToolManifest;
