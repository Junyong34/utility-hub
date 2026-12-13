import type { ToolManifest } from '../../../../shared/contracts/tool-manifest.ts';
import { GIFT_TAX_POLICY } from './policies.ts';

export const GIFT_TAX_CALCULATOR_MANIFEST = {
  id: 'gift-tax-calculator',
  name: '증여세 계산기',
  seoTitle:
    '증여세 계산기 – 2026 부모·자녀 증여공제 및 혼인·출산 공제 세액 계산',
  shortName: '증여세',
  description:
    '2026년 주택 구입자금·현금 증여 시 직계존속 공제(5,000만 원), 혼인·출산 추가공제(1억 원), 10년 합산과 신고세액공제(3%)를 반영해 예상 증여세와 세후 금액을 계산하세요.',
  publishedAt: '2026-12-13',
  updatedAt: GIFT_TAX_POLICY.checkedAt,
  category: 'calculator',
  icon: 'Calculator',
  applicationCategory: 'FinanceApplication',
  estimatedTime: 'PT2M',
  keywords: [
    '증여세 계산기',
    '2026 증여세 계산',
    '부모 자녀 증여세 면제 한도',
    '혼인 출산 증여재산공제',
    '직계존속 증여공제 5000만원',
    '10년 합산 증여세 계산',
    '증여세 신고 기한',
    '증여세 신고세액공제 3%',
    '부부 증여 공제 6억',
    '주택 구입자금 증여세',
    '세대생략 할증 증여세',
    '증여세 세율 누진공제',
  ],
  features: [
    '10년간 증여 합산과 관계별 공제',
    '세대생략 할증과 기한 내 신고 공제',
    '신고 기한과 세후 금액 확인',
  ],
  faq: [
    {
      question: '성인 자녀가 부모에게 3억 원을 처음 받으면 세금은 얼마인가요?',
      answer:
        '기본공제 5,000만 원을 빼면 과세표준은 2억 5,000만 원입니다. 다른 공제나 채무가 없다면 산출세액은 4,000만 원이고 기한 내 신고 시 3,880만 원을 냅니다.',
    },
    {
      question:
        '부모님과 조부모님에게 따로 받으면 각각 5,000만 원을 공제하나요?',
      answer:
        '성년 수증자는 직계존속 전체에 대해 10년간 5,000만 원을 함께 씁니다. 반면 이전 증여액은 같은 증여자와 그 배우자(직계존속인 경우)에게 받은 합계가 1,000만 원 이상일 때 합산합니다.',
    },
    {
      question: '혼인·출산 증여재산공제 1억 원은 기본공제와 별도인가요?',
      answer:
        '네. 직계존속 기본공제 5,000만 원과 별도로 혼인신고일 전후 2년 또는 자녀 출생일·입양신고일 이후 2년 이내 증여 시 최대 1억 원을 추가 공제할 수 있습니다(통합 한도 1억 원).',
    },
    {
      question: '증여세 신고 기한과 기한 내 신고 공제율은 어떻게 되나요?',
      answer:
        '증여받은 날이 속하는 달의 말일부터 3개월 이내에 신고·납부해야 하며, 법정 기한 내 신고 시 산출세액의 3%를 신고세액공제로 차감합니다.',
    },
  ],
  howTo: [
    {
      name: '이번 증여 입력',
      text: '증여일, 관계, 연령과 받은 금액, 실제 인수한 채무를 입력합니다.',
    },
    {
      name: '공제와 과거 증여 확인',
      text: '혼인·출산 공제 적용 여부를 고르고 과거 신고서의 공제액과 산출세액을 입력합니다.',
    },
    {
      name: '세금과 남는 금액 확인',
      text: '기한 내 신고할 때의 예상 세액, 신고 기한과 세후 금액을 확인합니다.',
    },
  ],
  relatedTools: [
    'home-buying-funds-calculator',
    'inheritance-tax-calculator',
    'acquisition-tax-calculator',
    'capital-gains-tax-calculator',
  ],
} satisfies ToolManifest;
