import type { ToolManifest } from '../../../../shared/contracts/tool-manifest.ts';
import { CAPITAL_GAINS_TAX_POLICY } from './policies.ts';
export const CAPITAL_GAINS_TAX_CALCULATOR_MANIFEST = {
  id: 'capital-gains-tax-calculator',
  name: '양도소득세 계산기',
  seoTitle:
    '양도소득세 계산기 – 2026·2027 1세대 1주택 비과세·장기보유특별공제·다주택 중과 계산',
  shortName: '양도세',
  description:
    '2026년과 2027년에 국내 주택을 팔 때 1세대 1주택 비과세와 장기보유특별공제, 다주택 중과를 반영해 양도소득세와 지방소득세, 예정신고 기한을 확인하세요.',
  publishedAt: '2026-12-13',
  updatedAt: CAPITAL_GAINS_TAX_POLICY.checkedAt,
  category: 'calculator',
  icon: 'Calculator',
  applicationCategory: 'FinanceApplication',
  estimatedTime: 'PT2M',
  keywords: [
    '양도소득세 계산기',
    '양도세 계산기',
    '2026 양도소득세 계산',
    '2027 양도소득세 계산',
    '1세대 1주택 비과세 12억',
    '장기보유특별공제 계산',
    '다주택자 양도세 중과',
    '고가주택 양도세 계산',
    '일시적 2주택 비과세',
    '조정대상지역 양도소득세',
    '양도소득세 예정신고 기한',
    '양도소득세 필요경비 공제',
    '지방소득세 양도세 계산',
  ],
  searchAliases: ['양도세'],
  features: [
    '고가주택의 과세 대상 양도차익 계산',
    '단기 보유와 다주택 중과 세액 비교',
    '지방소득세와 예정신고 기한 확인',
  ],
  faq: [
    {
      question: '집을 15억 원에 팔면 3억 원에 세금을 매기나요?',
      answer:
        '1세대 1주택 비과세 요건을 갖췄다면 15억 원 중 12억 원을 초과한 비율인 20%를 양도차익에 곱합니다. 차익이 6억 8,000만 원이면 이 중 1억 3,600만 원에서 공제를 빼고 세금을 계산합니다.',
    },
    {
      question: '조정대상지역 여부를 왜 두 번 확인하나요?',
      answer:
        '취득 당시의 지정 여부는 1주택 비과세에 필요한 거주 기간을 판단할 때 씁니다. 양도 당시 지정 여부는 다주택 중과를 적용할 때 확인합니다.',
    },
    {
      question: '양도소득세 예정신고는 언제까지 해야 하나요?',
      answer:
        '주택을 양도한 날(잔금 청산일 또는 등기접수일 중 빠른 날)이 속하는 달의 말일부터 2개월 이내에 양도소득세와 지방소득세를 신고·납부해야 합니다.',
    },
    {
      question: '1세대 1주택 장기보유특별공제는 최대 몇 %까지 받나요?',
      answer:
        '보유 기간에 따른 공제(연 4%, 최대 40%)와 실거주 기간에 따른 공제(연 4%, 최대 40%)를 합산해 10년 이상 보유·거주 시 최대 80%까지 적용됩니다.',
    },
  ],
  howTo: [
    {
      name: '거래 내용 입력',
      text: '거래 유형을 선택하고 취득일과 양도일, 실제 매매가와 필요경비를 입력합니다.',
    },
    {
      name: '보유·거주 요건 확인',
      text: '실거주 기간과 세대 주택 수, 취득 당시와 양도 당시의 조정대상지역 여부를 선택합니다.',
    },
    {
      name: '예상 세금 확인',
      text: '과세 대상 차익에서 공제를 뺀 과세표준과 예상 세금, 예정신고 기한을 확인합니다.',
    },
  ],
  relatedTools: [
    'home-buying-funds-calculator',
    'holding-tax-calculator',
    'acquisition-tax-calculator',
    'gift-tax-calculator',
  ],
} satisfies ToolManifest;
