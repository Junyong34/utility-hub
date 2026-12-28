import type { ToolManifest } from '../../../../shared/contracts/tool-manifest.ts';
import { HOLDING_TAX_POLICY } from './policies.ts';

export const HOLDING_TAX_CALCULATOR_MANIFEST = {
  id: 'holding-tax-calculator',
  name: '보유세 계산기',
  seoTitle:
    '보유세 계산기 – 2026 재산세·종합부동산세 공시가격별 세액·납부 일정 계산',
  shortName: '보유세',
  description:
    '2026년 주택 공시가격으로 재산세와 종합부동산세를 계산하고, 7월·9월·12월에 얼마씩 낼지 확인하세요.',
  publishedAt: '2026-12-13',
  updatedAt: HOLDING_TAX_POLICY.checkedAt,
  category: 'calculator',
  icon: 'Calculator',
  applicationCategory: 'FinanceApplication',
  estimatedTime: 'PT2M',
  keywords: [
    '보유세 계산기',
    '2026 보유세 계산',
    '재산세 계산기',
    '종합부동산세 계산기',
    '종부세 계산기',
    '아파트 공시가격 보유세',
    '1세대 1주택 종부세 공제 12억',
    '고령자 장기보유 세액공제',
    '재산세 납부 시기 7월 9월',
    '종부세 납부 기간 12월',
    '6월 1일 과세기준일',
    '공정시장가액비율 재산세',
  ],
  searchAliases: ['재산세', '종부세', '종합부동산세'],
  features: [
    '주택별 재산세와 합산 종부세',
    '고령자와 장기보유 공제',
    '6월 1일 소유자와 납부 일정 확인',
  ],
  faq: [
    {
      question: '6월 1일에 잔금을 내면 누가 재산세를 내나요?',
      answer:
        '일반적인 주택 매매라면 매수인이 냅니다. 잔금 지급과 이전 등기가 모두 6월 2일 이후라면 매도인이 냅니다.',
    },
    {
      question: '9월에도 재산세를 내나요?',
      answer:
        '주택분 재산세는 보통 7월과 9월에 절반씩 냅니다. 연간 주택분 재산세가 20만 원 이하이면 조례에 따라 7월에 한 번에 부과할 수 있습니다.',
    },
    {
      question:
        '1세대 1주택자는 종합부동산세 기본공제와 세액공제를 얼마나 받나요?',
      answer:
        '1세대 1주택 단독 명의는 공시가격 합계 12억 원까지 기본공제되며, 만 60세 이상 고령자 공제(20~40%)와 5년 이상 장기보유 공제(20~50%)를 합산해 최대 80%까지 세액공제를 받을 수 있습니다.',
    },
    {
      question: '재산세와 종합부동산세는 언제 납부하나요?',
      answer:
        '주택분 재산세는 매년 7월(16~31일)과 9월(16~30일)에 절반씩 부과되며, 종합부동산세는 매년 12월 1일부터 15일까지 신고·납부합니다.',
    },
  ],
  howTo: [
    {
      name: '과세 연도와 주택 확인',
      text: '6월 1일에 보유한 국내 주택의 소유 형태와 1세대 1주택 해당 여부를 선택하세요.',
    },
    {
      name: '공시가격과 공제 정보 입력',
      text: '본인 명의 주택별 공시가격과 도시지역분 적용 여부를 입력하고, 1세대 1주택이면 나이와 보유 기간을 적으세요.',
    },
    {
      name: '세액과 납기 확인',
      text: '예상 보유세와 납기별 금액을 확인하고, 전년도 자료가 없어 적용하지 못한 상한이 있는지 살펴보세요.',
    },
  ],
  relatedTools: [
    'home-buying-funds-calculator',
    'capital-gains-tax-calculator',
    'acquisition-tax-calculator',
    'gift-tax-calculator',
  ],
} satisfies ToolManifest;
