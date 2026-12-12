import type { ToolManifest } from '../../../../shared/contracts/tool-manifest.ts';

export const PURCHASE_POLICY_LOAN_ELIGIBILITY_MANIFEST = {
  id: 'purchase-policy-loan-eligibility',
  name: '주택구입 정책대출 조건 확인',
  shortName: '주택구입 정책대출',
  description:
    '2026년 디딤돌대출, 신생아 특례 디딤돌대출, 보금자리론의 주택구입 신청 조건을 항목별로 확인하세요.',
  category: 'calculator',
  icon: 'Home',
  publishedAt: '2026-12-12',
  updatedAt: '2026-12-12',
  applicationCategory: 'FinanceApplication',
  keywords: [
    '주택구입 정책대출',
    '디딤돌 대출 조건',
    '신생아 특례 디딤돌',
    '보금자리론 조건',
  ],
  faq: [
    {
      question: '모든 입력 조건에 맞으면 대출이 승인되나요?',
      answer:
        '입력한 조건의 판정입니다. 실제 승인은 서류, 신용도, 담보, 기존 대출 등 은행과 보증기관의 심사를 거쳐 정해져요.',
    },
    {
      question: '공시 상품 한도는 얼마까지 받을 수 있다는 뜻인가요?',
      answer:
        '기관에서 해당 상품에 공시한 최대 금액이에요. 실제 승인 금액은 주택 평가와 심사 조건에 따라 달라져요.',
    },
  ],
  howTo: [
    {
      name: '신청 기준일과 가구 정보 입력',
      text: '2026년 신청 기준일을 고른 뒤 아는 가구 조건을 입력하세요.',
    },
    {
      name: '소득·보유 주택과 구입할 주택 정보 입력',
      text: '부부합산 소득, 기존 주택과 대출, 매수할 주택의 평가액과 면적을 입력하세요.',
    },
    {
      name: '상품별 판정 및 공식 안내 확인',
      text: '상품별 조건표의 판정과 확인 이유를 읽고, 궁금한 항목은 공식 신청 안내에서 확인하세요.',
    },
  ],
  relatedTools: ['mortgage-limit-calculator', 'home-buying-funds-calculator'],
} satisfies ToolManifest;
