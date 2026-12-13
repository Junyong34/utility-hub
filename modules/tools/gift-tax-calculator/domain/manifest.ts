import type { ToolManifest } from '../../../../shared/contracts/tool-manifest.ts';
import { GIFT_TAX_POLICY } from './policies.ts';

export const GIFT_TAX_CALCULATOR_MANIFEST = {
  id: 'gift-tax-calculator',
  name: '증여세 계산기',
  shortName: '증여세',
  description:
    '2026년 집 살 돈을 증여받을 때 10년간 받은 금액과 혼인·출산 공제를 반영해 예상 증여세, 신고 기한, 세후 금액을 확인하세요.',
  publishedAt: '2026-12-13',
  updatedAt: GIFT_TAX_POLICY.checkedAt,
  category: 'calculator',
  icon: 'Calculator',
  applicationCategory: 'FinanceApplication',
  keywords: [
    '증여세 계산기',
    '부모 자녀 증여',
    '혼인 출산 증여재산공제',
    '증여세 신고 기한',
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
    'capital-gains-tax-calculator',
  ],
} satisfies ToolManifest;
