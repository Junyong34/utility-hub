import type { ToolManifest } from '../../../../shared/contracts/tool-manifest.ts';
import { INHERITANCE_TAX_POLICY } from './policies.ts';

export const INHERITANCE_TAX_CALCULATOR_MANIFEST = {
  id: 'inheritance-tax-calculator',
  name: '상속세 계산기',
  seoTitle:
    '상속세 계산기 – 일괄공제·배우자 상속공제·금융재산공제 예상 세액 계산',
  shortName: '상속세',
  description:
    '상속재산에서 채무·장례비·일괄공제(5억 원)·배우자 상속공제(5억~30억 원)·금융재산 상속공제를 차감해 예상 상속세액과 법정 신고 기한을 바로 계산하세요.',
  category: 'calculator',
  icon: 'Calculator',
  publishedAt: '2026-12-13',
  updatedAt: INHERITANCE_TAX_POLICY.checkedAt,
  applicationCategory: 'FinanceApplication',
  estimatedTime: 'PT2M',
  keywords: [
    '상속세 계산기',
    '상속세 면제한도',
    '배우자 상속공제 계산',
    '일괄공제 5억 상속세',
    '동거주택 상속공제',
    '금융재산 상속공제',
    '상속세 신고 기한',
    '사전증여 합산 상속세',
    '상속세 세율 누진공제',
    '장례비 공제 한도',
    '아파트 상속세 계산',
    '상속세 예상 세액 비교',
  ],
  faq: [
    {
      question: '배우자가 재산을 받지 않아도 공제되나요?',
      answer:
        '거주자가 사망하고 법률상 배우자가 살아 있다면 실제로 받은 금액이 없거나 5억원 미만일 때 배우자공제는 5억원이에요. 전체 상속공제에는 별도 한도가 있어요.',
    },
    {
      question: '상속세는 언제까지 신고하나요?',
      answer:
        '일반적인 국내 상속은 사망한 달의 말일부터 6개월 이내에 신고해요. 기한이 토요일이나 공휴일이면 다음 평일까지예요.',
    },
    {
      question:
        '배우자와 자녀가 모두 있을 때 보통 얼마까지 상속세가 안 나오나요?',
      answer:
        '일괄공제 5억 원과 배우자 상속공제 최소 5억 원이 함께 적용되면, 사전증여 등 특이 사항이 없는 경우 통상 10억 원까지는 과세표준이 발생하지 않습니다.',
    },
    {
      question: '생전에 증여한 재산도 상속세 계산에 포함되나요?',
      answer:
        '네. 상속인에게 사망 전 10년 이내, 상속인 외의 자에게 5년 이내에 증여한 재산은 상속세 과세가액에 합산되며 이미 납부한 증여세액은 일정 한도 내에서 공제됩니다.',
    },
  ],
  howTo: [
    {
      name: '상속인 확인',
      text: '사망일과 자녀 수를 입력하고 배우자가 있다면 실제 상속액을 적으세요.',
    },
    {
      name: '상속재산과 공제 입력',
      text: '재산 총액과 빚, 장례비, 순금융재산을 입력하고 사전증여와 동거주택 요건을 확인하세요.',
    },
    {
      name: '세액 비교',
      text: '공제 한도와 신고 기한을 확인하고 배우자 상속액별 예상 세액을 비교하세요.',
    },
  ],
  relatedTools: [
    'gift-tax-calculator',
    'acquisition-tax-calculator',
    'home-buying-funds-calculator',
  ],
} satisfies ToolManifest;
