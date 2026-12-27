import type { ToolManifest } from '../../../../shared/contracts/tool-manifest.ts';

export const PURCHASE_POLICY_LOAN_ELIGIBILITY_MANIFEST = {
  id: 'purchase-policy-loan-eligibility',
  name: '주택구입 정책대출 조건 확인',
  seoTitle:
    '주택구입 정책대출 조건 확인 – 2026·2027 디딤돌·신생아 특례·보금자리론 자격',
  shortName: '주택구입 정책대출',
  description:
    '디딤돌대출과 신생아 특례 구입자금대출의 소득·순자산·주택가격·면적 요건을 2026·2027년 접수일에 맞춰 확인하고, 2026년 보금자리론 요건도 함께 비교하세요.',
  category: 'calculator',
  icon: 'Home',
  publishedAt: '2026-12-12',
  updatedAt: '2026-12-26',
  applicationCategory: 'FinanceApplication',
  estimatedTime: 'PT2M',
  keywords: [
    '주택구입 정책대출',
    '디딤돌대출 조건',
    '신생아 특례 디딤돌대출',
    '보금자리론 조건',
    '2026 디딤돌대출 소득 기준',
    '디딤돌대출 자산 기준',
    '2027 디딤돌대출 순자산 기준',
    '신생아 특례대출 자격 요건',
    '생애최초 디딤돌대출 한도',
    '신혼부부 디딤돌대출 조건',
    '정책모기지 자격 조회',
    '내집마련 디딤돌대출 신청',
    '주택구입자금 대출 조건 비교',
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
    {
      question:
        '디딤돌대출과 신생아 특례 디딤돌대출의 가장 큰 차이는 무엇인가요?',
      answer:
        '신생아 특례 디딤돌대출은 출산(입양 포함) 가구를 대상으로 소득·주택가격 상한과 금리 우대 폭을 일반 디딤돌대출보다 넓게 적용하는 것이 특징입니다.',
    },
    {
      question:
        '보금자리론과 디딤돌대출을 동시에 비교할 때 무엇을 먼저 보나요?',
      answer:
        '무주택 여부, 부부합산 연소득, 순자산 기준, 매수 주택 가격(시세·매매가)과 전용면적 기준을 먼저 맞추면 선택 가능한 상품군을 빠르게 좁힐 수 있습니다.',
    },
  ],
  howTo: [
    {
      name: '신청 기준일과 가구 정보 입력',
      text: '신청 기준일을 고른 뒤 아는 가구 조건을 입력하세요.',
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
  relatedTools: [
    'mortgage-limit-calculator',
    'home-buying-funds-calculator',
    'loan-calculator',
  ],
} satisfies ToolManifest;
