import type { ToolManifest } from '../../../../shared/contracts/tool-manifest.ts';
export const SUBSCRIPTION_SCORE_CALCULATOR_MANIFEST = {
  id: 'subscription-score-calculator',
  name: '청약가점 계산기',
  shortName: '청약가점',
  description:
    '민영주택 일반공급의 무주택기간, 부양가족, 청약통장 점수를 더해 총 가점과 다음 상승일을 확인하세요.',
  category: 'calculator',
  icon: 'Calculator',
  publishedAt: '2026-12-12',
  updatedAt: '2026-12-12',
  applicationCategory: 'FinanceApplication',
  keywords: [
    '청약가점 계산기',
    '무주택기간',
    '부양가족',
    '배우자 청약통장 합산',
  ],
  faq: [
    {
      question: '무주택기간은 언제부터 세나요?',
      answer:
        '만 30세 생일부터 세고 그 전에 혼인했다면 혼인신고일부터 세요. 본인이나 배우자가 이후 집을 소유했다면 마지막으로 무주택이 된 날부터 다시 세요.',
    },
    {
      question: '미성년 때 만든 통장은 얼마나 인정되나요?',
      answer:
        '2023년 말까지 미성년이던 기간은 최대 2년, 2024년 이후를 합쳐 최대 5년을 인정해요. 배우자 통장은 인정 기간의 절반에 해당하는 점수를 최대 3점까지 더하고, 부부 합계는 17점까지예요.',
    },
  ],
  howTo: [
    {
      name: '공고일과 무주택 이력',
      text: '공고일, 생년월일, 혼인과 주택 처분 이력을 입력하세요.',
    },
    {
      name: '통장과 가족',
      text: '통장 가입일과 등본·동거 요건을 충족하는 부양가족 수를 입력하세요.',
    },
    {
      name: '가점 확인',
      text: '항목별 가점과 다음 상승일을 확인하고 청약홈에서 대조하세요.',
    },
  ],
  relatedTools: [
    'subscription-priority-checker',
    'home-buying-funds-calculator',
  ],
} satisfies ToolManifest;
