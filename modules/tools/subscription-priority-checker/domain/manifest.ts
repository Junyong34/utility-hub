import type { ToolManifest } from '../../../../shared/contracts/tool-manifest.ts';

export const SUBSCRIPTION_PRIORITY_CHECKER_MANIFEST = {
  id: 'subscription-priority-checker',
  name: '청약 1순위 확인',
  seoTitle:
    '청약 1순위 조건 확인 – 국민주택·민영주택 지역별 예치금·납입횟수 진단',
  shortName: '청약 1순위',
  description:
    '국민주택과 민영주택 일반공급 청약 1순위 자격을 거주 지역·전용면적별 청약통장 예치금, 가입기간, 납입 횟수 기준으로 확인하고 예상 충족일을 계산하세요.',
  category: 'calculator',
  icon: 'Home',
  publishedAt: '2026-12-12',
  updatedAt: '2026-12-12',
  applicationCategory: 'FinanceApplication',
  estimatedTime: 'PT1M',
  keywords: [
    '청약 1순위 확인',
    '청약 1순위 조건',
    '민영주택 청약 예치금',
    '국민주택 납입 횟수',
    '서울 수도권 청약 1순위',
    '청약통장 가입기간 12개월',
    '청약 예치금 지역 기준',
    '85㎡ 이하 청약 예치금',
    '청약통장 25만원 인정한도',
    '투기과열지구 청약 1순위',
    '일반공급 청약 자격',
    '청약 1순위 충족일 계산',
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
    {
      question: '예치금은 모집공고일 당일에 채워도 인정되나요?',
      answer:
        '민영주택 예치금은 입주자모집공고일 당일까지 부족한 금액을 입금하면 인정되는 것이 일반적입니다. 다만 정확한 마감 시각과 기준은 모집공고문에서 확인해야 합니다.',
    },
    {
      question: '청약 1순위가 되면 무조건 당첨 확률이 같나요?',
      answer:
        '1순위는 청약 신청 자격을 의미하며, 민영주택 가점제 물량은 청약가점 순으로, 국민주택 일반공급은 무주택기간·저축총액·납입횟수 순으로 당첨자가 정해집니다.',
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
  relatedTools: [
    'subscription-score-calculator',
    'pyeong-calculator',
    'home-buying-funds-calculator',
  ],
} satisfies ToolManifest;
