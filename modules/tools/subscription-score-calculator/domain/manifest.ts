import type { ToolManifest } from '../../../../shared/contracts/tool-manifest.ts';

export const SUBSCRIPTION_SCORE_CALCULATOR_MANIFEST = {
  id: 'subscription-score-calculator',
  name: '청약가점 계산기',
  seoTitle:
    '청약가점 계산기 – 무주택기간·부양가족·청약통장 84점 만점 자동 계산',
  shortName: '청약가점',
  description:
    '민영주택 일반공급 청약가점(84점 만점)을 무주택기간(32점), 부양가족 수(35점), 청약통장 가입기간·배우자 합산(17점)으로 계산하고 다음 점수 상승일을 확인하세요.',
  category: 'calculator',
  icon: 'Calculator',
  publishedAt: '2026-12-12',
  updatedAt: '2026-12-12',
  applicationCategory: 'FinanceApplication',
  estimatedTime: 'PT2M',
  keywords: [
    '청약가점 계산기',
    '주택청약 가점 계산',
    '무주택기간 점수 계산',
    '부양가족 수 청약가점',
    '배우자 청약통장 합산',
    '청약통장 가입기간 점수',
    '민영주택 일반공급 가점',
    '84점 만점 청약가점',
    '미성년자 청약통장 인정기간',
    '청약가점 다음 상승일',
    '청약홈 가점 기준',
    '아파트 청약 가점제',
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
    {
      question: '배우자와 직계존속·직계비속은 어떻게 부양가족 수에 포함되나요?',
      answer:
        '배우자는 세대 분리 여부와 무관하게 부양가족(1명)으로 인정되며, 직계존속은 3년 이상, 직계비속(미혼 자녀)은 주민등록표 등본상 동일 세대 등재 요건을 충족해야 합산됩니다.',
    },
    {
      question:
        '가점제 청약을 신청하기 전에 1순위 조건도 먼저 확인해야 하나요?',
      answer:
        '네. 가점이 높더라도 지역·전용면적별 청약 예치금이나 통장 가입기간이 부족하면 1순위 청약 자체가 불가능하므로 청약 1순위 확인 도구와 함께 점검해야 합니다.',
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
    'purchase-policy-loan-eligibility',
  ],
} satisfies ToolManifest;
