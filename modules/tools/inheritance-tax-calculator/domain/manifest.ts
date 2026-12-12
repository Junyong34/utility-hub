import type { ToolManifest } from '../../../../shared/contracts/tool-manifest.ts';
export const INHERITANCE_TAX_CALCULATOR_MANIFEST = {
  id: 'inheritance-tax-calculator',
  name: '상속세 계산기',
  shortName: '상속세',
  description:
    '상속재산에서 채무와 장례비, 상속공제를 빼고 예상 상속세와 신고 기한을 확인하세요. 배우자가 받는 금액에 따른 세액도 비교할 수 있어요.',
  category: 'calculator',
  icon: 'Calculator',
  publishedAt: '2026-12-13',
  updatedAt: '2026-12-13',
  applicationCategory: 'FinanceApplication',
  keywords: [
    '상속세 계산기',
    '배우자 상속공제',
    '상속세 신고 기한',
    '동거주택 상속공제',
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
  relatedTools: ['gift-tax-calculator'],
} satisfies ToolManifest;
