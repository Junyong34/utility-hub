import type { ToolManifest } from '../../../../shared/contracts/tool-manifest.ts';
export const SUBSCRIPTION_PRIORITY_CHECKER_MANIFEST = {
  id: 'subscription-priority-checker',
  name: '청약 1순위 확인',
  shortName: '청약 1순위',
  description:
    '국민주택과 민영주택의 일반공급 1순위 조건을 비교하고, 부족한 납입 횟수와 예치금, 예상 충족일을 확인하세요.',
  category: 'calculator',
  icon: 'Home',
  publishedAt: '2026-12-12',
  updatedAt: '2026-12-12',
  applicationCategory: 'FinanceApplication',
  keywords: [
    '청약 1순위 확인',
    '청약 예치금',
    '국민주택 납입 횟수',
    '민영주택 1순위',
  ],
  faq: [
    {
      question: '예치금은 어느 지역을 기준으로 보나요?',
      answer:
        '모집공고일에 신청자가 주민등록을 둔 지역과 신청할 주택의 전용면적으로 정해요. 가입 기간과 납입 횟수는 분양 단지의 지역을 따릅니다.',
    },
    {
      question: '납입액을 늘리면 인정 횟수도 늘어나나요?',
      answer:
        '한 회차에 더 납입해도 횟수는 늘지 않아요. 국민주택 저축총액은 2024년 10월분까지 회당 10만 원, 11월분부터 25만 원까지 인정해요. 선납·연체는 해당 약정 회차 기준이에요.',
    },
  ],
  howTo: [
    {
      name: '통장 정보 입력',
      text: '공고일, 통장 종류, 가입일, 납입 인정 횟수와 예치금 잔액을 입력하세요.',
    },
    {
      name: '지역과 세대 선택',
      text: '주소지와 분양 단지를 구분하고 전용면적과 세대 조건을 입력하세요.',
    },
    {
      name: '조건별 비교',
      text: '두 유형의 부족한 조건을 확인하고 모집공고문과 비교하세요.',
    },
  ],
  relatedTools: ['subscription-score-calculator'],
} satisfies ToolManifest;
