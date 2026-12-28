import type { ToolManifest } from '../../../../shared/contracts/tool-manifest.ts';
import { formatCurrencyToKoreanUnits } from '../../../../shared/domain/money-formatting.ts';
import { calculateMortgageLimit } from './calculation.ts';
import { MORTGAGE_LIMIT_POLICY } from './policies.ts';

const { checkedAt, defaultLoanRateFallback, overdraftAssumedAnnualRate } =
  MORTGAGE_LIMIT_POLICY;

const seoulFirstTimeExample = calculateMortgageLimit({
  salePrice: 900_000_000,
  collateralValue: 900_000_000,
  regionCode: '11680',
  ownedHouseCount: 0,
  isFirstTime: true,
  annualIncome: 70_000_000,
  existingLoans: [],
  overdraftLimit: 0,
  newLoanRate: defaultLoanRateFallback,
  rateType: 'variable',
  termMonths: 360,
  repaymentMethod: 'equal-payment',
  hasDefenseFundInsurance: false,
  useDti: false,
  asOfDate: checkedAt,
});

const gyeonggiCapExample = calculateMortgageLimit({
  salePrice: 1_800_000_000,
  collateralValue: 1_800_000_000,
  regionCode: '41480',
  ownedHouseCount: 0,
  isFirstTime: false,
  annualIncome: 150_000_000,
  existingLoans: [],
  overdraftLimit: 0,
  newLoanRate: defaultLoanRateFallback,
  rateType: 'variable',
  termMonths: 360,
  repaymentMethod: 'equal-payment',
  hasDefenseFundInsurance: false,
  useDti: false,
  asOfDate: checkedAt,
});

const withoutOverdraftExample = calculateMortgageLimit({
  salePrice: 900_000_000,
  collateralValue: 900_000_000,
  regionCode: '28185',
  ownedHouseCount: 0,
  isFirstTime: false,
  annualIncome: 60_000_000,
  existingLoans: [],
  overdraftLimit: 0,
  newLoanRate: defaultLoanRateFallback,
  rateType: 'variable',
  termMonths: 360,
  repaymentMethod: 'equal-payment',
  hasDefenseFundInsurance: false,
  useDti: false,
  asOfDate: checkedAt,
});

const withOverdraftExample = calculateMortgageLimit({
  salePrice: 900_000_000,
  collateralValue: 900_000_000,
  regionCode: '28185',
  ownedHouseCount: 0,
  isFirstTime: false,
  annualIncome: 60_000_000,
  existingLoans: [],
  overdraftLimit: 50_000_000,
  newLoanRate: defaultLoanRateFallback,
  rateType: 'variable',
  termMonths: 360,
  repaymentMethod: 'equal-payment',
  hasDefenseFundInsurance: false,
  useDti: false,
  asOfDate: checkedAt,
});

const overdraftReduction =
  withoutOverdraftExample.commitmentAmount -
  withOverdraftExample.commitmentAmount;

export const MORTGAGE_LIMIT_CALCULATOR_MANIFEST = {
  id: 'mortgage-limit-calculator',
  name: '주담대 한도 계산기',
  seoTitle: '주담대 한도 계산기 – LTV·DSR·수도권 총액 상한 통합 계산',
  shortName: '주담대 한도',
  breadcrumbLabel: '주담대 한도 계산기',
  publishedAt: '2026-12-11',
  updatedAt: checkedAt,
  description:
    '매매가·담보 시가, 소재지 규제, 연소득, 기존 대출과 마이너스통장을 반영해 LTV·수도권 총액 상한·스트레스 DSR 중 예상 대출 한도와 방공제 후 실수령액을 계산합니다.',
  keywords: [
    '주담대 한도 계산기',
    '주택담보대출 한도',
    'LTV DSR 한도 계산',
    '스트레스 DSR 한도',
    '수도권 주담대 총액 상한',
    '방공제 실수령액',
    '마이너스통장 주담대 한도',
    '생애최초 LTV',
  ],
  searchAliases: ['주택담보대출', 'LTV', '담보대출 한도'],
  category: 'calculator',
  badge: 'NEW',
  color: 'from-primary to-sunshine-700',
  icon: 'Calculator',
  features: [
    'LTV·총액 상한·스트레스 DSR·DTI 4가지 한도 동시 비교',
    '시·도·시·군·구 소재지별 규제지역·수도권·방공제 자동 판정',
    '마이너스통장 한도 전액의 DSR 반영',
    '방공제 차감 후 실수령액 및 첫 달 상환액 계산',
    '계산한 한도를 주택 구입 비용 계산기로 바로 연동',
  ],
  useCases: [
    '매수 검토 중인 집에서 실제로 얼마까지 대출되는지 확인',
    'LTV·총액 상한·DSR 중 내 한도를 막는 기준 파악',
    '마이너스통장이나 기존 대출을 정리했을 때 한도 변화 비교',
    '방공제를 뺀 실수령액 기준으로 필요한 현금 계산',
  ],
  faq: [
    {
      question:
        '서울 9억 원 아파트를 생애최초 무주택자가 연소득 7천만 원으로 사면 주담대 한도는 얼마인가요?',
      answer: `대출 가능 약정액은 약 ${formatCurrencyToKoreanUnits(seoulFirstTimeExample.commitmentAmount)}(방공제 ${formatCurrencyToKoreanUnits(seoulFirstTimeExample.defenseFundAmount)} 차감 후 실수령액 약 ${formatCurrencyToKoreanUnits(seoulFirstTimeExample.netDisbursementAmount)})입니다. ${checkedAt} 기준 서울(규제지역) 생애최초 LTV ${seoulFirstTimeExample.ltvRatio * 100}% 한도는 ${formatCurrencyToKoreanUnits(seoulFirstTimeExample.ltvLimit)}, 수도권 총액 상한은 ${formatCurrencyToKoreanUnits(seoulFirstTimeExample.priceCapLimit ?? 0)}이며, 금리 연 ${defaultLoanRateFallback}%·변동형·30년 원리금균등·기존 대출 없음 조건에서 스트레스 DSR 한도(${formatCurrencyToKoreanUnits(seoulFirstTimeExample.dsrLimit ?? 0)})가 가장 낮아 한도를 결정합니다.`,
    },
    {
      question:
        '경기도 비규제 지역 18억 원 아파트를 고소득 무주택자가 사면 주담대가 얼마까지 나오나요?',
      answer: `비규제 지역이어도 수도권이면 주택가격 구간별 총액 상한이 적용되어 최대 ${formatCurrencyToKoreanUnits(gyeonggiCapExample.commitmentAmount)}(방공제 차감 후 실수령액은 지역에 따라 다름)까지 가능합니다. 경기 파주시(비규제)·담보 시가 18억 원·무주택(LTV ${gyeonggiCapExample.ltvRatio * 100}% = ${formatCurrencyToKoreanUnits(gyeonggiCapExample.ltvLimit)})·연소득 1억 5,000만 원·금리 연 ${defaultLoanRateFallback}% 조건에서는 담보 시가에 따른 총액 상한 ${formatCurrencyToKoreanUnits(gyeonggiCapExample.priceCapLimit ?? 0)}이 한도를 정합니다.`,
    },
    {
      question:
        '연소득 6천만 원에 마이너스통장 5천만 원이 있으면 주담대 한도가 얼마나 줄어드나요?',
      answer: `비규제 수도권(인천 연수구)·담보 시가 9억 원·금리 연 ${defaultLoanRateFallback}%·변동형·30년 원리금균등 조건에서, 마이너스통장이 없을 때 약정 한도는 ${formatCurrencyToKoreanUnits(withoutOverdraftExample.commitmentAmount)}이지만 한도 5,000만 원이 있으면 ${formatCurrencyToKoreanUnits(withOverdraftExample.commitmentAmount)}으로 약 ${formatCurrencyToKoreanUnits(overdraftReduction)} 줄어듭니다. 마이너스통장은 실제로 쓰지 않았더라도 한도 전액을 만기 60개월 신용대출(연 ${overdraftAssumedAnnualRate}% 가정)로 DSR에 합산하기 때문입니다.`,
    },
    {
      question: '매매가와 KB 시세(담보 시가)가 다르면 어느 금액이 기준인가요?',
      answer:
        'LTV 한도와 수도권·규제지역 총액 상한은 계약서 매매가가 아니라 은행이 인정하는 담보 시가(KB 시세·감정가 등) 기준입니다. 반면 취득세와 중개보수는 매매가 기준이므로, 시세가 매매가와 다르다면 담보 시가 칸을 별도로 수정해 계산하세요.',
    },
    {
      question: '방공제(소액임차보증금)는 왜 빼고, 어떻게 안 뺄 수 있나요?',
      answer:
        '주택임대차보호법상 소액임차인의 최우선변제금을 보호하기 위해 은행이 대출 약정액에서 일정 금액(서울 5,500만 원, 과밀억제권역 4,800만 원 등)을 차감할 수 있습니다. 은행에서 MCI·MCG 같은 보증보험에 가입하면 방공제 없이 약정액 전액을 받을 수 있으므로, 고급 설정에서 보증보험 가입 여부를 켜면 실수령액 변화를 바로 확인할 수 있습니다.',
    },
  ],
  howTo: [
    {
      name: '집 정보와 소재지 입력',
      text: '매매가(또는 담보 시가), 시·도 및 시·군·구 소재지, 보유 주택 수와 생애최초 여부를 선택합니다.',
    },
    {
      name: '연소득과 기존 대출 입력',
      text: '세전 연소득과 기존 대출, 마이너스통장 한도를 입력합니다. 이 금액은 URL에 남기지 않고 현재 탭에서만 처리합니다.',
    },
    {
      name: '새 대출 조건 설정',
      text: '예상 금리(기본값은 은행권 주담대 공시 금리 범위 중간값), 금리 유형, 상환 기간, 상환 방식을 정합니다.',
    },
    {
      name: '한도 비교 및 비용계산기 연동',
      text: 'LTV·총액 상한·DSR·DTI 막대에서 막는 기준과 방공제 후 실수령액을 확인한 뒤, 필요한 현금 계산하기로 이동합니다.',
    },
  ],
  applicationCategory: 'FinanceApplication',
  estimatedTime: 'PT2M',
  tools: ['웹 브라우저'],
  relatedTools: [
    'home-buying-funds-calculator',
    'dsr-calculator',
    'loan-calculator',
  ],
} satisfies ToolManifest;
