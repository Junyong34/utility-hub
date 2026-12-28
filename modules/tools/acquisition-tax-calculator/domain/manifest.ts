import type { ToolManifest } from '../../../../shared/contracts/tool-manifest.ts';
import { formatCurrencyToKoreanUnits } from '../../../../shared/domain/money-formatting.ts';
import { calculateAcquisitionTaxBreakdown } from './calculation.ts';
import { ACQUISITION_TAX_POLICY } from './policies.ts';

const { checkedAt } = ACQUISITION_TAX_POLICY;

// E8 숫자형 FAQ 예시를 실제 계산 함수로 산출해 기준 변경 시에도 숫자가 어긋나지 않게 한다.
const firstTime600M = calculateAcquisitionTaxBreakdown({
  salePrice: 600_000_000,
  regionCode: '11680', // 서울 강남구(조정대상지역)
  isOver85m2: false,
  housesAfter: '1',
  isFirstTime: true,
  isTempTwoHouse: false,
});

const standard800MUnder85 = calculateAcquisitionTaxBreakdown({
  salePrice: 800_000_000,
  regionCode: '11680',
  isOver85m2: false,
  housesAfter: '1',
  isFirstTime: false,
  isTempTwoHouse: false,
});

const standard800MOver85 = calculateAcquisitionTaxBreakdown({
  salePrice: 800_000_000,
  regionCode: '11680',
  isOver85m2: true,
  housesAfter: '1',
  isFirstTime: false,
  isTempTwoHouse: false,
});

const twoHouseAdjusted900M = calculateAcquisitionTaxBreakdown({
  salePrice: 900_000_000,
  regionCode: '11680',
  isOver85m2: false,
  housesAfter: '2',
  isFirstTime: false,
  isTempTwoHouse: false,
});

const tempTwoHouse900M = calculateAcquisitionTaxBreakdown({
  salePrice: 900_000_000,
  regionCode: '11680',
  isOver85m2: false,
  housesAfter: '2',
  isFirstTime: false,
  isTempTwoHouse: true,
});

const ruralDiff800M =
  standard800MOver85.totalTax - standard800MUnder85.totalTax;

export const ACQUISITION_TAX_CALCULATOR_MANIFEST = {
  id: 'acquisition-tax-calculator',
  name: '취득세 계산기',
  seoTitle: '취득세 계산기 – 주택 매매 취득세·지방교육세·농특세·신고기한 계산',
  shortName: '취득세 계산기',
  breadcrumbLabel: '취득세 계산기',
  publishedAt: '2026-12-11',
  updatedAt: checkedAt,
  description:
    '매매가, 전용면적 85㎡ 초과 여부, 시·도·시·군·구 소재지, 취득 후 주택 수, 생애최초·일시적 2주택 조건으로 취득세·지방교육세·농어촌특별세와 실효세율, 신고·납부 기한을 바로 계산합니다.',
  keywords: [
    '취득세 계산기',
    '아파트 취득세 계산기',
    '주택 취득세 계산',
    '생애최초 취득세 감면',
    '다주택 취득세 중과',
    '일시적 2주택 취득세',
    '지방교육세 농어촌특별세',
    '취득세 신고 납부 기한',
  ],
  searchAliases: ['취등록세'],
  category: 'calculator',
  badge: 'NEW',
  color: 'from-primary to-sunshine-700',
  icon: 'Calculator',
  features: [
    '취득세·지방교육세·농어촌특별세 항목별 세액 및 실효세율 계산',
    '시·도·시·군·구 소재지별 조정대상지역 자동 판정',
    '취득 후 주택 수(1~4주택+), 생애최초 감면, 일시적 2주택 반영',
    '잔금일·등기 예정일 기준 취득세 신고·납부 기한 계산',
    '계산 조건을 주택 구입 비용 계산기로 바로 연동',
  ],
  useCases: [
    '매수 검토 중인 아파트의 취득세와 지방교육세·농특세 합계 확인',
    '조정대상지역 2주택 중과 여부와 일시적 2주택 세율 차이 비교',
    '생애최초 200만 원 감면 적용 시 실제 납부할 취득세 확인',
    '잔금일 기준 취득세 신고·납부 마감일 사전 점검',
  ],
  faq: [
    {
      question:
        '6억 원 아파트를 생애최초 무주택자가 사면 취득세와 총 세금은 얼마인가요?',
      answer: `총 세금은 ${formatCurrencyToKoreanUnits(firstTime600M.totalTax)}(실효세율 ${firstTime600M.effectiveTotalRatePercent.toFixed(2)}%)입니다. 전용 85㎡ 이하·생애최초 감면 조건에서 취득세는 표준세율 1%(600만 원)에서 200만 원을 공제한 ${formatCurrencyToKoreanUnits(firstTime600M.acquisitionTax)}이고, 지방교육세는 감면 전 산출세액의 10%인 ${formatCurrencyToKoreanUnits(firstTime600M.localEducationTax)}이며, 농어촌특별세는 비과세(0원)입니다(${checkedAt} 기준).`,
    },
    {
      question:
        '8억 원 아파트를 전용 85㎡ 초과로 사면 85㎡ 이하보다 세금이 얼마나 늘어나나요?',
      answer: `무주택(취득 후 1주택)·생애최초 미적용 조건에서 85㎡ 이하 총 세금은 ${formatCurrencyToKoreanUnits(standard800MUnder85.totalTax)}(취득세 ${formatCurrencyToKoreanUnits(standard800MUnder85.acquisitionTax)} + 지방교육세 ${formatCurrencyToKoreanUnits(standard800MUnder85.localEducationTax)})이고, 85㎡ 초과는 농어촌특별세 0.2%(${formatCurrencyToKoreanUnits(standard800MOver85.ruralSpecialTax)})가 추가돼 총 ${formatCurrencyToKoreanUnits(standard800MOver85.totalTax)}으로 ${formatCurrencyToKoreanUnits(ruralDiff800M)} 늘어납니다(${checkedAt} 기준).`,
    },
    {
      question:
        '조정대상지역 9억 원 아파트를 취득 후 2주택으로 사면 취득세가 얼마나 나오나요?',
      answer: `조정대상지역(예: 서울 강남구)·전용 85㎡ 이하 조건에서 일반 2주택은 8% 중과세율이 적용돼 취득세 ${formatCurrencyToKoreanUnits(twoHouseAdjusted900M.acquisitionTax)} + 지방교육세 ${formatCurrencyToKoreanUnits(twoHouseAdjusted900M.localEducationTax)}(0.4%) = 총 ${formatCurrencyToKoreanUnits(twoHouseAdjusted900M.totalTax)}(실효세율 ${twoHouseAdjusted900M.effectiveTotalRatePercent.toFixed(2)}%)입니다. 반면 일시적 2주택 요건을 충족하면 1주택 표준세율 3%가 적용돼 총 ${formatCurrencyToKoreanUnits(tempTwoHouse900M.totalTax)}(취득세 ${formatCurrencyToKoreanUnits(tempTwoHouse900M.acquisitionTax)} + 지방교육세 ${formatCurrencyToKoreanUnits(tempTwoHouse900M.localEducationTax)})가 됩니다.`,
    },
    {
      question: '토지거래허가 전에 대금을 완납하면 취득세는 언제 내나요?',
      answer:
        '지방세법 제20조에 따라 허가일·지정 해제일·축소일 등 해당 사유가 발생한 날부터 60일 이내에 신고·납부합니다. 해당 기산일과 등기 신청 전 신고·납부 여부는 관할 시·군·구 세무부서에 확인하세요.',
    },
    {
      question: '취득세 신고·납부 기한은 언제까지인가요?',
      answer:
        '「지방세법」 제20조에 따라 매매 취득일(보통 잔금일)부터 60일 이내에 신고·납부해야 합니다. 다만 60일 이내라도 소유권 이전등기를 먼저 신청하는 경우에는 등기 신청 접수일까지 신고·납부를 마쳐야 하며, 주택담보대출을 받으면 통상 잔금일에 등기를 진행합니다.',
    },
    {
      question:
        '분양권·입주권·상속·증여 취득이나 법인 취득도 이 계산기로 계산할 수 있나요?',
      answer:
        '아니요. 이 계산기는 개인의 주택 유상승계취득(매매) 기준만 지원하며, 분양권·입주권·상속·증여 취득과 법인 취득은 적용 세율과 취득 시기 기준이 달라 범위 밖입니다.',
    },
  ],
  howTo: [
    {
      name: '매매가와 전용면적 입력',
      text: '주택 매매가와 전용면적 85㎡ 이하·초과 여부를 선택합니다.',
    },
    {
      name: '소재지 선택',
      text: '시·도와 시·군·구를 고르면 취득세 중과 기준인 조정대상지역 여부가 자동으로 적용됩니다.',
    },
    {
      name: '주택 수와 감면·특례 조건 선택',
      text: '취득 후 보유 주택 수(1~4주택+)와 생애최초 여부, 일시적 2주택 여부를 선택하고 필요하면 잔금일·등기 예정일을 입력합니다.',
    },
    {
      name: '세목별 세액·기한 확인 및 비용계산기 이동',
      text: '취득세·지방교육세·농어촌특별세 합계, 실효세율, 신고 기한을 확인한 뒤 중개보수·법무사까지 전체 비용 보기로 이동합니다.',
    },
  ],
  applicationCategory: 'FinanceApplication',
  estimatedTime: 'PT1M',
  tools: ['웹 브라우저'],
  relatedTools: [
    'home-buying-funds-calculator',
    'mortgage-limit-calculator',
    'loan-calculator',
  ],
} satisfies ToolManifest;
