import type { ToolManifest } from '../../../../shared/contracts/tool-manifest.ts';
import { RENT_TAX_CREDIT_POLICY } from './policies.ts';

export const RENT_TAX_CREDIT_CALCULATOR_MANIFEST = {
  id: 'rent-tax-credit-calculator',
  name: '월세 세액공제 계산기',
  description:
    '2026년 총급여와 월세로 연말정산 예상 공제액을 계산하고 무주택·주택·전입 요건을 확인하세요.',
  publishedAt: '2026-12-11',
  updatedAt: RENT_TAX_CREDIT_POLICY.checkedAt,
  category: 'calculator',
  icon: 'Calculator',
  keywords: [
    '월세 세액공제 계산기',
    '2026 월세 세액공제',
    '연말정산 월세',
    '월세 공제 한도',
  ],
  features: [
    '월세 세액공제 요건 확인',
    '공제율·연간 한도 적용',
    '공제 전 남은 소득세액으로 세금 감소액 추정',
  ],
  applicationCategory: 'FinanceApplication',
  faq: [
    {
      question: '월세 60만 원을 12개월 내면 얼마를 공제받나요?',
      answer:
        '2026년 총급여 4,000만 원인 근로자가 공제 요건을 모두 갖추고 17%를 적용받으면 예상 공제액은 122만 4,000원입니다.',
    },
    {
      question: '집이 85㎡를 넘으면 공제받을 수 없나요?',
      answer:
        '기준시가가 4억 원 이하인 집도 면적과 관계없이 주택 요건을 충족할 수 있습니다. 수도권 밖 비도시 읍·면에 있거나 기본공제 대상 자녀·손자녀가 3명 이상이면 전용면적 기준이 100㎡입니다.',
    },
    {
      question: '월세 세액공제 요건에 맞지 않으면 어떻게 하나요?',
      answer:
        '국세청에 주택임차료 현금영수증 발급을 신청해 소득공제를 검토할 수 있습니다. 같은 월세에 대해 세액공제와 현금영수증 소득공제를 함께 받을 수는 없습니다.',
    },
  ],
  howTo: [
    {
      name: '급여와 월세 입력',
      text: '월세를 낸 연도, 총급여, 월세와 낸 개월 수를 입력합니다.',
    },
    {
      name: '공제 요건 확인',
      text: '무주택 세대, 주택과 전입 요건 및 계약 명의를 확인합니다.',
    },
    {
      name: '예상 공제액 확인',
      text: '해당 요건을 충족하면 공제율, 한도와 예상 공제액을 확인합니다.',
    },
  ],
  relatedTools: ['rent-conversion-calculator'],
} satisfies ToolManifest;
