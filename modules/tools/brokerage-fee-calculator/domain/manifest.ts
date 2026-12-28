import type { ToolManifest } from '../../../../shared/contracts/tool-manifest.ts';
import { formatCurrencyToKoreanUnits } from '../../../../shared/domain/money-formatting.ts';
import {
  calculateBrokerageSummary,
  type BrokerageSummaryInput,
  type BrokerageSummarySuccess,
} from './calculation.ts';
import { BROKERAGE_FEE_POLICY } from './policies.ts';

function calculateExample(
  input: BrokerageSummaryInput
): BrokerageSummarySuccess {
  const result = calculateBrokerageSummary(input);
  if (result.status === 'invalid') {
    throw new Error(`중개보수 FAQ 예시가 잘못됐습니다: ${result.message}`);
  }
  return result;
}

const saleExample = calculateExample({
  dealType: 'sale',
  amount: 500_000_000,
  taxType: 'general',
});
const jeonseExample = calculateExample({
  dealType: 'jeonse',
  amount: 300_000_000,
  taxType: 'general',
});
const monthlyLowExample = calculateExample({
  dealType: 'monthly',
  deposit: 10_000_000,
  monthlyRent: 350_000,
  taxType: 'general',
});

const won = formatCurrencyToKoreanUnits;

export const BROKERAGE_FEE_CALCULATOR_MANIFEST = {
  id: 'brokerage-fee-calculator',
  name: '중개보수 계산기',
  seoTitle: '중개보수 계산기 – 매매·전세·월세 복비 상한요율 및 부가세 계산',
  shortName: '중개보수 계산기',
  breadcrumbLabel: '중개보수 계산기',
  publishedAt: '2026-12-11',
  updatedAt: BROKERAGE_FEE_POLICY.checkedAt,
  description:
    '매매·전세·월세 주택 거래 시 법정 중개보수 상한요율과 한도액, 일반·간이과세자 부가세 포함 총액을 계산합니다. 월세 환산 거래금액(100배·70배)과 계약 전 협의 팁도 바로 확인할 수 있습니다.',
  keywords: [
    '중개보수 계산기',
    '복비 계산기',
    '부동산 중개수수료 계산기',
    '매매 중개보수',
    '전세 중개보수',
    '월세 중개보수',
    '월세 복비 환산',
    '주택 중개보수 상한요율',
    '중개보수 부가세',
  ],
  searchAliases: [
    '복비',
    '부동산 수수료',
    '중개수수료',
    '전세 중개보수',
    '월세 중개보수',
  ],
  category: 'calculator',
  badge: 'NEW',
  color: 'from-sunshine-500 to-sunshine-800',
  icon: 'Calculator',
  features: [
    '매매·전세·월세 주택 중개보수 상한요율 및 한도액 자동 계산',
    '월세 환산 거래금액(100배 / 5천만원 미만 70배) 1줄 계산 과정 제공',
    '일반과세자(10%)·간이과세자(0%)·모름 선택별 부가세 포함 총액 계산',
    '법정 상한 안내와 계약 체결 전 협의 팁 제공',
    '매매 비용계산기·전세/월세 이사 준비 안내 연계',
  ],
  useCases: [
    '아파트 매매 계약 전 법정 복비 상한과 부가세 확인',
    '전세·월세 계약 시 환산 거래금액과 중개보수 한도 파악',
    '중개사무소 과세 유형(일반·간이)에 따른 실부담 차이 비교',
  ],
  faq: [
    {
      question: '매매가 5억 원 아파트를 살 때 중개보수와 부가세는 얼마인가요?',
      answer: `${BROKERAGE_FEE_POLICY.checkedAt} 확인 기준, 주택 매매가 2억 원 이상~9억 원 미만 구간은 상한요율 ${saleExample.ratePercent}%가 적용되어 중개보수 상한은 ${won(saleExample.fee)}입니다. 일반과세자 중개사무소라면 부가세 10%(${won(saleExample.vatAmount)})가 별도로 붙어 총 ${won(saleExample.totalWithVat)} 이내에서 계약 전 협의할 수 있습니다.`,
    },
    {
      question: '전세 보증금 3억 원 계약의 중개보수 상한은 얼마인가요?',
      answer: `임대차 보증금 1억 원 이상~6억 원 미만 구간은 상한요율 ${jeonseExample.ratePercent}%(한도 없음)가 적용되어 중개보수 상한은 ${won(jeonseExample.fee)}입니다. 일반과세자 부가세 10%(${won(jeonseExample.vatAmount)})를 포함하면 최대 ${won(jeonseExample.totalWithVat)}이며, 간이과세자라면 부가세 없이 ${won(jeonseExample.fee)} 이하입니다.`,
    },
    {
      question:
        '보증금 1,000만 원에 월세 35만 원이면 중개보수는 얼마로 계산되나요?',
      answer: `먼저 '보증금 + 월세 × 100'으로 1차 환산하면 ${won(monthlyLowExample.monthlyConversion?.firstPass ?? 0)}으로 5,000만 원 미만이므로, 월세에 70배를 적용한 ${won(monthlyLowExample.baseAmount)}이 거래금액이 됩니다. 5,000만 원 미만 임대차 상한요율 ${monthlyLowExample.ratePercent}%(한도 ${won(monthlyLowExample.limit ?? 0)})를 적용해 중개보수 상한은 ${won(monthlyLowExample.fee)}, 일반과세자 부가세 10% 포함 시 ${won(monthlyLowExample.totalWithVat)}입니다.`,
    },
    {
      question: '계산된 중개보수를 그대로 다 내야 하나요?',
      answer:
        '아닙니다. 계산되는 금액은 법정 상한이며, 실제 중개보수는 상한 범위 안에서 의뢰인과 공인중개사가 합의해 정합니다. 계약서에 도장을 찍기 전(중개대상물 확인·설명 단계)에 요율과 부가세 포함 여부를 미리 협의해 두는 것이 안전합니다.',
    },
    {
      question: '중개사무소가 간이과세자인지 일반과세자인지 어떻게 확인하나요?',
      answer:
        '일반과세자는 중개보수의 10%를 부가가치세로 별도 청구하지만, 간이과세자는 부가가치세를 청구할 수 없습니다(과세유형에 따라 세금계산서 또는 현금영수증 발행). 중개사무소 내 게시된 사업자등록증이나 국세청 홈택스 사업자상태 조회로 과세 유형을 확인할 수 있습니다.',
    },
  ],
  howTo: [
    {
      name: '거래 종류 선택',
      text: '매매, 전세, 월세 중 해당하는 주택 거래 유형을 선택합니다.',
    },
    {
      name: '거래 금액 입력',
      text: '매매가나 전세 보증금, 또는 월세 보증금과 월세를 원 단위로 입력합니다.',
    },
    {
      name: '중개사 과세 유형 선택',
      text: '중개사무소의 과세 유형(일반과세자 10%, 간이과세자 0%, 모름)을 고릅니다.',
    },
    {
      name: '상한·부가세 확인 및 협의',
      text: '적용 요율과 한도액, 부가세 포함 총액을 확인하고 계약 체결 전에 협의에 활용합니다.',
    },
  ],
  applicationCategory: 'FinanceApplication',
  estimatedTime: 'PT1M',
  tools: ['웹 브라우저'],
  relatedTools: [
    'home-buying-funds-calculator',
    'acquisition-tax-calculator',
    'rent-conversion-calculator',
  ],
} satisfies ToolManifest;
