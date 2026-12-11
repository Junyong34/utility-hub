import { formatCurrencyToKoreanUnits } from '../../../../shared/domain/money-formatting.ts';
import type { ToolManifest } from '../../../../shared/contracts/tool-manifest.ts';
import { calculateRentConversion } from './conversion.ts';
import type { RentConversionInput } from './conversion.ts';
import { LEGAL_CAP_PERCENT, RENT_CONVERSION_POLICY } from './policies.ts';

const { baseRate, checkedAt, fixedCeilingPercent, spreadPercent } =
  RENT_CONVERSION_POLICY;

/** FAQ 예시 금액을 계산기와 같은 함수로 구해 상한이 바뀌어도 어긋나지 않게 한다. */
function calculateExample(input: RentConversionInput) {
  const result = calculateRentConversion(input, LEGAL_CAP_PERCENT);
  if (result.status === 'invalid') {
    throw new Error(`전월세 전환 FAQ 예시가 잘못됐습니다: ${result.message}`);
  }
  return {
    deposit: formatCurrencyToKoreanUnits(result.depositAfter),
    rent: formatCurrencyToKoreanUnits(result.rentAfter),
  };
}

const toRentExample = calculateExample({
  mode: 'to-rent',
  jeonse: 300_000_000,
  keep: 100_000_000,
  ratePercent: LEGAL_CAP_PERCENT,
});
const toJeonseExample = calculateExample({
  mode: 'to-jeonse',
  deposit: 100_000_000,
  rent: 500_000,
  ratePercent: LEGAL_CAP_PERCENT,
});
const adjustExample = calculateExample({
  mode: 'adjust',
  deposit: 100_000_000,
  rent: 500_000,
  change: 'up',
  amount: 50_000_000,
  ratePercent: LEGAL_CAP_PERCENT,
});

export const RENT_CONVERSION_CALCULATOR_MANIFEST = {
  id: 'rent-conversion-calculator',
  name: '전월세 전환 계산기',
  seoTitle: '전월세 전환 계산기 – 전세 월세 전환율, 보증금 조정 월세 계산',
  shortName: '전월세 전환 계산기',
  breadcrumbLabel: '전월세 전환 계산기',
  publishedAt: '2026-12-11',
  updatedAt: checkedAt,
  description:
    '전세를 월세로, 월세를 전세로 바꾸면 얼마인지 계산합니다. 보증금을 올리거나 내릴 때 달라지는 월세와 법정 전환율 상한을 넘는지도 함께 확인할 수 있습니다.',
  keywords: [
    '전월세 전환 계산기',
    '전월세 전환율',
    '전세 월세 전환',
    '월세 전세 전환',
    '전월세 전환율 계산',
    '보증금 월세 조정',
    '보증금 올리면 월세',
    '반전세 계산',
    '법정 전월세 전환율',
  ],
  category: 'calculator',
  badge: 'NEW',
  color: 'from-sunshine-500 to-sunshine-800',
  icon: 'Home',
  features: [
    '전세 → 월세, 월세 → 전세 환산',
    '보증금 증액·감액에 따른 월세 변화 계산',
    '한국은행 기준금리로 구한 법정 전환율 상한 적용',
    '상한을 넘는 전환율이면 상한 기준 월세 안내',
    '입력값이 담긴 결과 링크 복사',
  ],
  useCases: [
    '집주인이 전세를 반전세로 바꾸자고 할 때 월세 확인',
    '월세 매물과 전세 매물의 부담 비교',
    '보증금을 더 내고 월세를 줄일 때 금액 협의',
  ],
  faq: [
    {
      question: '전세 3억 원을 보증금 1억 원으로 낮추면 월세는 얼마인가요?',
      answer: `월 ${toRentExample.rent}입니다. 줄어드는 보증금 2억 원에 전환율 연 ${LEGAL_CAP_PERCENT}%를 곱해 12개월로 나눈 금액이며, ${checkedAt}에 확인한 법정 상한을 적용했습니다. 더 낮은 전환율로 합의하면 월세도 줄어듭니다.`,
    },
    {
      question: '보증금 1억 원에 월세 50만 원이면 전세로 얼마인가요?',
      answer: `전환율 연 ${LEGAL_CAP_PERCENT}%로 환산하면 약 ${toJeonseExample.deposit}입니다. 1년 치 월세 600만 원을 전환율로 나눈 금액에 보증금 1억 원을 더했습니다. 전환율을 낮게 잡을수록 환산한 전세금은 커집니다.`,
    },
    {
      question: '보증금을 5천만 원 올리면 월세가 얼마나 내려가나요?',
      answer: `보증금 1억 원에 월세 50만 원인 집이라면 전환율 연 ${LEGAL_CAP_PERCENT}% 기준으로 월세가 ${adjustExample.rent}이 됩니다. 실제로 얼마를 줄일지는 집주인과 합의한 전환율에 따라 달라집니다.`,
    },
    {
      question: '법정 전월세 전환율 상한은 어떻게 정해지나요?',
      answer: `연 ${fixedCeilingPercent}%와 '한국은행 기준금리 + 연 ${spreadPercent}%' 중 낮은 비율입니다(주택임대차보호법 제7조의2, 시행령 제9조). ${checkedAt} 확인 기준으로 기준금리는 ${baseRate.decidedAt}에 정해진 연 ${baseRate.percent}%이므로 상한은 연 ${LEGAL_CAP_PERCENT}%입니다. 기준금리가 바뀌면 상한도 바뀝니다.`,
    },
    {
      question: '월세를 전세로 바꿀 때도 상한이 적용되나요?',
      answer:
        '법 조문은 보증금의 전부나 일부를 월세로 바꾸는 경우만 정하고 있습니다. 월세를 보증금으로 바꾸는 방향에는 정해진 상한이 없어 집주인과 세입자가 합의한 비율을 씁니다.',
    },
    {
      question: '상한보다 많은 월세를 이미 냈다면 어떻게 하나요?',
      answer:
        '주택임대차보호법 제10조의2에 따라 산정률을 넘겨 낸 월세는 돌려 달라고 청구할 수 있습니다. 상황마다 판단이 다를 수 있으니 주택임대차분쟁조정위원회나 법률 전문가에게 먼저 확인하세요.',
    },
  ],
  howTo: [
    {
      name: '바꾸려는 방향 선택',
      text: '전세 → 월세, 월세 → 전세, 보증금 조정 중 하나를 고릅니다.',
    },
    {
      name: '금액 입력',
      text: '지금 계약의 보증금과 월세, 바꾸려는 보증금을 원 단위로 넣습니다.',
    },
    {
      name: '전환율 확인',
      text: '처음에는 법정 상한이 들어 있습니다. 집주인과 이야기한 비율이 있으면 그 값으로 바꿉니다.',
    },
    {
      name: '결과 확인과 공유',
      text: '환산 금액과 계산 과정을 확인하고, 필요하면 결과 링크를 복사해 공유합니다.',
    },
  ],
  applicationCategory: 'FinanceApplication',
  estimatedTime: 'PT1M',
  tools: ['웹 브라우저'],
  relatedTools: ['pyeong-calculator', 'loan-calculator'],
} satisfies ToolManifest;
