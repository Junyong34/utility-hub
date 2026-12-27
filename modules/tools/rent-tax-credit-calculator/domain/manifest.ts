import type { ToolManifest } from '../../../../shared/contracts/tool-manifest.ts';
import { RENT_TAX_CREDIT_POLICY } from './policies.ts';

export const RENT_TAX_CREDIT_CALCULATOR_MANIFEST = {
  id: 'rent-tax-credit-calculator',
  name: '월세 세액공제 계산기',
  seoTitle: '월세 세액공제 계산기 – 2026 연말정산 월세 환급액·공제한도 계산',
  description:
    '2026년과 2027년에 낸 월세의 세액공제 예상액을 계산하세요. 공제율 15%·17%와 연 1,000만 원(2027년 1,400만 원) 한도, 무주택·전입신고 요건을 확인할 수 있어요.',
  publishedAt: '2026-12-11',
  updatedAt: RENT_TAX_CREDIT_POLICY.checkedAt,
  category: 'calculator',
  icon: 'Calculator',
  keywords: [
    '월세 세액공제 계산기',
    '2026 월세 세액공제',
    '2027 월세 세액공제',
    '연말정산 월세 환급액',
    '월세 세액공제 한도',
    '월세 세액공제 조건',
    '총급여 8000만원 월세 공제',
    '월세 15% 17% 공제율',
    '무주택 세대주 월세 공제',
    '전입신고 월세 세액공제',
    '오피스텔 월세 세액공제',
    '고시원 월세 세액공제',
    '월세 현금영수증 소득공제 비교',
  ],
  features: [
    '월세 세액공제 요건 확인',
    '공제율·연간 한도 적용',
    '공제 전 남은 소득세액으로 세금 감소액 추정',
  ],
  applicationCategory: 'FinanceApplication',
  estimatedTime: 'PT1M',
  faq: [
    {
      question: '월세 60만 원을 12개월 내면 얼마를 공제받나요?',
      answer:
        '2026년 총급여 4,000만 원인 근로자가 공제 요건을 모두 갖추고 17%를 적용받으면 예상 공제액은 122만 4,000원입니다.',
    },
    {
      question: '2027년에 낸 월세는 얼마까지 공제받나요?',
      answer:
        '2027년 1월 1일부터 낸 월세는 연 1,400만 원까지 공제 대상입니다. 2026년에 낸 월세는 2027년 초에 연말정산하더라도 연 1,000만 원까지입니다.',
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
    {
      question: '전입신고를 늦게 했거나 계약자가 가족이면 공제되나요?',
      answer:
        '주민등록상 전입신고일 이후 납입한 월세만 공제 대상이 되며, 근로자 본인 또는 기본공제대상자 명의로 임차 계약을 체결해야 합니다.',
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
  relatedTools: [
    'rent-conversion-calculator',
    'jeonse-guarantee-calculator',
    'brokerage-fee-calculator',
  ],
} satisfies ToolManifest;
