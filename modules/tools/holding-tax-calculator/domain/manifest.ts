import type { ToolManifest } from '../../../../shared/contracts/tool-manifest.ts';
import { HOLDING_TAX_POLICY } from './policies.ts';

// 비공개 초안. 등록할 때 실제 공개일을 지정한다.
export const HOLDING_TAX_CALCULATOR_MANIFEST = {
  id: 'holding-tax-calculator',
  name: '보유세 계산기',
  shortName: '보유세',
  description:
    '2027년 주택 매매 일정을 기준으로 재산세를 누가 부담할지, 재산세와 종합부동산세는 언제 내는지 확인하세요.',
  updatedAt: HOLDING_TAX_POLICY.checkedAt,
  category: 'calculator',
  icon: 'Calculator',
  applicationCategory: 'FinanceApplication',
  keywords: ['보유세 계산기', '재산세 납기', '종합부동산세 과세기준일'],
  features: [
    '6월 1일 기준 주택 소유자 확인',
    '주택분 재산세와 종부세 납기 안내',
  ],
  faq: [
    {
      question: '6월 1일에 잔금을 내면 누가 재산세를 내나요?',
      answer:
        '일반적인 주택 매매라면 매수인이 냅니다. 계약만 하고 잔금 지급과 이전 등기가 모두 6월 2일 이후라면 매도인이 냅니다.',
    },
    {
      question: '9월에도 재산세를 내나요?',
      answer:
        '보통 7월과 9월에 절반씩 냅니다. 연간 주택분 재산세가 20만 원 이하이면 조례에 따라 7월에 한 번에 부과할 수 있습니다.',
    },
  ],
  howTo: [
    { name: '날짜 확인', text: '과세 연도와 매매 일정을 입력합니다.' },
    {
      name: '주택 자료 확인 (선택)',
      text: '필요하면 주택 자료 확인을 선택하고 6월 1일 기준 공시가격과 소유 지분 등을 입력합니다.',
    },
    {
      name: '납기 확인',
      text: '재산세 납세자와 세목별 납부 기한을 확인합니다.',
    },
  ],
  relatedTools: ['home-buying-funds-calculator'],
} satisfies Omit<ToolManifest, 'publishedAt'>;
