/**
 * 주택 매수 관련 세금 계산 함수
 */

import { resolveHousingRegion } from '../../../housing-region/public.ts';
import type {
  AcquisitionTaxReliefType,
  ContractStampTaxShareMode,
  HomeBuyingInput,
} from './types.ts';
import {
  BUYER_STAMP_TAX_SHARE,
  CONTRACT_STAMP_TAX_RATES,
  STAMP_TAX_RATES,
} from './presets.ts';

// 2026년 하반기~12월 즉시매도 할인율(13.3~15.9% 추이) 반영 기본 추정치 14%
export const DEFAULT_NATIONAL_HOUSING_BOND_DISCOUNT_RATE_PERCENT = 14;
export const DEFAULT_NATIONAL_HOUSING_BOND_DISCOUNT_RATE =
  DEFAULT_NATIONAL_HOUSING_BOND_DISCOUNT_RATE_PERCENT / 100;

const NATIONAL_BOND_METRO_SIDO_CODES = new Set([
  '11', // 서울특별시
  '26', // 부산광역시
  '27', // 대구광역시
  '28', // 인천광역시
  '30', // 대전광역시
  '31', // 울산광역시
]);

const NATIONAL_BOND_GWANGJU_DISTRICT_CODES = new Set([
  '12210', // 전남광주통합특별시 동구
  '12240', // 전남광주통합특별시 서구
  '12270', // 전남광주통합특별시 남구
  '12300', // 전남광주통합특별시 북구
  '12330', // 전남광주통합특별시 광산구
]);

/**
 * 국민주택채권 '특별시·광역시' 요율 대상 여부.
 * 방공제 구역의 `'metro'`는 경기 5개 시를 포함하고 인천을 `'overconcentration'`으로 묶으므로,
 * 반드시 법정동 시·도 코드(서울·6대 광역시 및 전남광주통합특별시 자치구) 기준으로 판정한다.
 */
export function isNationalHousingBondMetro(regionCode: string): boolean {
  const sidoCode = regionCode.slice(0, 2);
  return (
    NATIONAL_BOND_METRO_SIDO_CODES.has(sidoCode) ||
    NATIONAL_BOND_GWANGJU_DISTRICT_CODES.has(regionCode)
  );
}

export const FIRST_TIME_RELIEF_LIMIT = 2_000_000; // 생애최초 감면 한도 200만원
export const NEWBORN_RELIEF_LIMIT = 5_000_000; // 출산가구 감면 한도 500만원 (2024년 1월 이후 출생)
export const RELIEF_PRICE_CAP = 1_200_000_000; // 감면 주택가액 상한 12억원

export interface AcquisitionTaxReliefSummary {
  type: AcquisitionTaxReliefType;
  eligible: boolean;
  maxDeduction: number;
  appliedDeduction: number;
  ineligibleReason?: string;
}

/**
 * 취득세 감면 유형 해석 (명시값이 없으면 기존 isFirstTime 불리언으로 하위 호환)
 */
export function resolveAcquisitionTaxReliefType(
  input: Pick<HomeBuyingInput, 'acquisitionTaxReliefType' | 'isFirstTime'>
): AcquisitionTaxReliefType {
  if (input.acquisitionTaxReliefType) {
    return input.acquisitionTaxReliefType;
  }
  return input.isFirstTime ? 'first-time' : 'none';
}

/**
 * 감면 전 기본 취득세 산출 (표준세율 및 다주택 중과 반영)
 */
export function calculateBaseAcquisitionTax(input: HomeBuyingInput): number {
  const heavyRate = getHeavyAcquisitionTaxRate(input);
  if (heavyRate === null) {
    // 지방세법 제11조제1항제8호 가~다목 표준세율 (1주택, 비조정 2주택, 일시적 2주택, 중과 제외)
    return calculateStandardHomeAcquisitionTax(input.salePrice);
  }
  return Math.floor((input.salePrice * Math.round(heavyRate * 100)) / 100);
}

/**
 * 취득세 감면 적용 요약 (생애최초 200만원 / 출산가구 500만원 / 직접 입력)
 * - 생애최초: 「지방세특례제한법」 제36조의3 (무주택, 취득가액 12억 이하, 최대 200만원)
 * - 출산가구: 「지방세특례제한법」 제36조의4 (2024년 1월 이후 자녀 출생, 1주택 이하, 12억 이하, 최대 500만원)
 * - 직접 입력: 향후 제도 변경·소형주택(300만원) 등 별도 한도를 직접 공제
 */
export function resolveAcquisitionTaxRelief(
  input: HomeBuyingInput,
  baseTax: number = calculateBaseAcquisitionTax(input)
): AcquisitionTaxReliefSummary {
  const type = resolveAcquisitionTaxReliefType(input);

  if (type === 'none') {
    return {
      type,
      eligible: false,
      maxDeduction: 0,
      appliedDeduction: 0,
    };
  }

  if (type === 'first-time') {
    if (input.houseCount !== 0) {
      return {
        type,
        eligible: false,
        maxDeduction: FIRST_TIME_RELIEF_LIMIT,
        appliedDeduction: 0,
        ineligibleReason: '무주택자(0주택)만 생애최초 감면이 적용됩니다.',
      };
    }
    if (input.salePrice > RELIEF_PRICE_CAP) {
      return {
        type,
        eligible: false,
        maxDeduction: FIRST_TIME_RELIEF_LIMIT,
        appliedDeduction: 0,
        ineligibleReason: '취득가액 12억원 이하 주택에만 적용됩니다.',
      };
    }
    return {
      type,
      eligible: true,
      maxDeduction: FIRST_TIME_RELIEF_LIMIT,
      appliedDeduction: Math.min(baseTax, FIRST_TIME_RELIEF_LIMIT),
    };
  }

  if (type === 'newborn') {
    // houseCount는 현재 보유 주택 수: 무주택이거나 1주택 보유 중 일시적 2주택일 때만 1가구 1주택
    const isOneHouseHousehold =
      input.houseCount === 0 ||
      (input.houseCount === 1 && input.isTempTwoHouse);
    if (!isOneHouseHousehold) {
      return {
        type,
        eligible: false,
        maxDeduction: NEWBORN_RELIEF_LIMIT,
        appliedDeduction: 0,
        ineligibleReason:
          '출산가구 감면은 1가구 1주택(무주택·일시적 1주택) 기준으로 적용됩니다.',
      };
    }
    if (input.salePrice > RELIEF_PRICE_CAP) {
      return {
        type,
        eligible: false,
        maxDeduction: NEWBORN_RELIEF_LIMIT,
        appliedDeduction: 0,
        ineligibleReason: '취득가액 12억원 이하 주택에만 적용됩니다.',
      };
    }
    return {
      type,
      eligible: true,
      maxDeduction: NEWBORN_RELIEF_LIMIT,
      appliedDeduction: Math.min(baseTax, NEWBORN_RELIEF_LIMIT),
    };
  }

  // manual: 사용자 직접 입력 감면액
  const manualAmount =
    typeof input.manualAcquisitionTaxRelief === 'number' &&
    Number.isFinite(input.manualAcquisitionTaxRelief) &&
    input.manualAcquisitionTaxRelief > 0
      ? Math.floor(input.manualAcquisitionTaxRelief)
      : 0;

  return {
    type,
    eligible: manualAmount > 0,
    maxDeduction: manualAmount,
    appliedDeduction: Math.min(baseTax, manualAmount),
  };
}

// 「지방세법」 제11조제1항제8호 가목~다목 (2026-01-01 시행, 공포일자 2025.12.31., 법률 제21308호)
// 무주택자·1주택자의 유상거래 주택 취득 표준세율 구간 경계값.
// 원문(law.go.kr, MST=282559, JO=001100):
//   가. 취득당시가액이 6억원 이하인 주택: 1천분의 10
//   나. 6억원 초과 9억원 이하: (취득당시가액 × 2 / 3억원 − 3) × 1/100
//       (소수점 다섯째자리에서 반올림하여 넷째자리까지 계산)
//   다. 9억원을 초과하는 주택: 1천분의 30
const STANDARD_RATE_LOWER_THRESHOLD = 600_000_000; // 6억원
const STANDARD_RATE_UPPER_THRESHOLD = 900_000_000; // 9억원

/**
 * 무주택자·1주택자의 유상거래 주택 취득 표준세율 기준 산출세액
 * 「지방세법」 제11조제1항제8호 가목~다목
 *
 * 나목 구간은 BigInt 정수 연산으로 계산한다. `(salePrice / 300_000_000) * 2 - 3`처럼
 * 부동소수점 나눗셈을 거치면 이진수로 정확히 표현되지 않는 값(예: 0.01005)이 생겨
 * 정확히 .5에서 반올림해야 하는 지점(예: 600,750,000원 → 1.005% → 1.01%)에서
 * `Math.round`가 100.5 대신 99.99999999999999… 같은 값을 보고 한 자리 낮게
 * 반올림하는 사례가 실측으로 확인됐다(200개 tie 중 61개). 아래는 그 오차를 원천 차단한다.
 */
export function calculateStandardHomeAcquisitionTax(salePrice: number): number {
  // 리포지토리 tsconfig의 target(ES2017)이 BigInt 리터럴(`1n`) 문법을 emit할 수 없어
  // `BigInt(...)` 함수 호출 형태만 사용한다(값 자체는 리터럴과 동일하게 동작한다).
  const price = BigInt(salePrice);

  if (salePrice <= STANDARD_RATE_LOWER_THRESHOLD) {
    // 가목: 1천분의 10 = 1%. BigInt 정수 나눗셈(양수이므로 절사=버림)으로 계산해
    // 부동소수점 표현 오차 가능성을 배제한다.
    return Number((price * BigInt(1)) / BigInt(100));
  }

  if (salePrice <= STANDARD_RATE_UPPER_THRESHOLD) {
    // 나목: 세율 = (취득당시가액 × 2 / 3억원 − 3) × 1/100, 소수점 다섯째자리에서
    // 반올림하여 넷째자리까지 계산한다.
    //
    // 세율 × 10000 = (2 × salePrice − 9억) / 300만 을 정수(BigInt) 연산으로 구한다.
    // 이 구간(6억 초과 9억 이하)에서는 분자가 항상 양수이므로,
    // round-half-up(a / b) = floor((a + b/2) / b) (b가 짝수일 때 항상 성립) 공식을
    // 그대로 정수 나눗셈에 적용하면 부동소수점을 전혀 거치지 않고 정확한 반올림을 얻는다.
    const numerator = BigInt(2) * price - BigInt(900_000_000);
    const divisor = BigInt(3_000_000); // 항상 짝수
    const roundedRatePer10000 = (numerator + divisor / BigInt(2)) / divisor;
    // 산출세액 = salePrice × (roundedRatePer10000 / 10000), 원 단위 절사(버림)
    return Number((price * roundedRatePer10000) / BigInt(10_000));
  }

  // 다목: 1천분의 30 = 3%
  return Number((price * BigInt(3)) / BigInt(100));
}

/**
 * 이번 취득 후의 주택 수.
 * 화면의 '주택 수'는 현재 보유 주택 수(이번 취득 전)이므로 1을 더한다.
 */
function getHouseCountAfterPurchase(input: HomeBuyingInput): number {
  return Math.max(0, input.houseCount) + 1;
}

/**
 * 「지방세법」 제13조의2 다주택 중과세율. 중과 대상이 아니면 null.
 *
 * 근거(2026-12-11 확인): 여수시 2026 지방세 안내 주택 유상승계취득 세율표
 * (https://www.yeosu.go.kr/contents/7316/tax_2026.pdf)
 * - 취득 후 2주택: 조정대상지역 8%, 비조정 표준세율(1~3%)
 * - 취득 후 3주택: 조정대상지역 12%, 비조정 8%
 * - 취득 후 4주택 이상: 12%
 * - 일시적 2주택: 1주택 표준세율. 처분기한은 3년이고, 2026-10-01 이후 취득분 중 종전·신규 주택이
 *   모두 조정대상지역이면 2년(지방세법 시행령 2026-09-30 개정, 경과규정 있음). 기한은 사용자가
 *   판단해 선택하므로 계산에서는 선택 여부만 본다.
 * - 중과 제외 주택(지방세법 시행령 제28조의2: 공시가격 1억원 이하, 비수도권 2억원 이하 등):
 *   표준세율. 해당 여부는 사용자가 선택한다.
 */
export function getHeavyAcquisitionTaxRate(
  input: HomeBuyingInput
): 0.08 | 0.12 | null {
  if (input.isHeavyTaxExcluded) return null;

  const resolvedRegion = input.regionCode
    ? resolveHousingRegion(input.regionCode)
    : null;
  const isAdjustedArea = resolvedRegion
    ? resolvedRegion.isTaxAdjusted
    : input.isAdjustedArea;

  const housesAfter = getHouseCountAfterPurchase(input);

  if (housesAfter <= 1) return null;
  if (housesAfter === 2) {
    if (input.isTempTwoHouse || !isAdjustedArea) return null;
    return 0.08;
  }
  if (housesAfter === 3) {
    return isAdjustedArea ? 0.12 : 0.08;
  }
  return 0.12;
}

/**
 * 취득세 계산
 * 주택 수, 조정대상지역, 중과 제외, 취득세 감면(생애최초·출산가구·직접 입력)에 따라 산출
 */
export function calculateAcquisitionTax(input: HomeBuyingInput): number {
  const baseTax = calculateBaseAcquisitionTax(input);
  const relief = resolveAcquisitionTaxRelief(input, baseTax);
  return Math.max(0, baseTax - relief.appliedDeduction);
}

/**
 * 지방교육세 과세표준(취득세분) 계산.
 *
 * 「지방세법」 제151조제1항제1호 본문 + 제11조제1항제8호 특칙(law.go.kr, MST=282559,
 * JO=015100, 조문시행일자 2026-01-01) 원문:
 *   "취득물건에 대하여 … 과세표준에 제11조제1항제1호부터 제7호까지와 제12조의 세율에서
 *   1천분의 20을 뺀 세율을 적용하여 산출한 금액(제11조제1항제8호의 경우에는 해당 세율에
 *   100분의 50을 곱한 세율을 적용하여 산출한 금액)의 100분의 20."
 * 즉 주택 유상취득(제8호)의 지방교육세는 "과세표준 × (제8호 표준세율 × 50%) × 20%"이며,
 * 이는 표준세율 기준 산출세액 × 10%와 같다 — 실제로 감면을 받았는지와 무관하게 표준세율
 * 기준으로 계산한다는 뜻이다.
 *
 * 다만 같은 항 제1호다목은 "지방세감면법령에서 취득세의 감면율을 정하는 경우"에 한해
 * 지방교육세도 같은 감면율만큼 줄여준다고 정하는데, 「지방세특례제한법」 제36조의3의 생애최초
 * 감면은 비율(%)이 아니라 정액(200만원) 공제 방식이라 이 다목의 "감면율"에 해당하지 않는다.
 * 따라서 생애최초 감면이 적용돼도 지방교육세 과세표준은 줄어들지 않고, 감면 전 표준세율
 * 기준 산출세액을 그대로 사용해야 한다.
 *
 * 이 보정은 무주택자·1주택자(제11조제1항제8호가 실제로 적용되는 구간)에 자동 계산으로
 * 생애최초 감면이 적용된 경우에만 유효하다. 사용자가 취득세를 직접 입력했다면(manualAcquisitionTax)
 * 그 값을 그대로 지방교육세 기준으로 쓴다. 다주택 중과(제13조의2, 제151조제1항제1호나목 적용
 * 대상)는 이번 검증 범위 밖이라 손대지 않고 기존처럼 실제 취득세를 그대로 사용한다.
 */
export function calculateLocalEducationTaxBase(
  input: HomeBuyingInput,
  acquisitionTax: number
): number {
  // 「지방세법」 제151조제1항제1호나목: 제13조의2 중과 시 지방교육세는
  // (제11조제1항제7호나목 4% − 중과기준세율 2%) × 20% = 과세표준의 0.4%.
  // calculateLocalEducationTax가 과세표준(산출세액)의 10%를 취하므로 과세표준의 4%를 넘긴다.
  // 중과 여부는 입력 조건으로 정해지므로 취득세를 직접 입력해도 같은 기준을 쓴다.
  if (getHeavyAcquisitionTaxRate(input) !== null) {
    return Math.floor((input.salePrice * 4) / 100);
  }

  if (input.manualAcquisitionTax !== undefined) {
    return acquisitionTax;
  }

  // 감면이 적용돼도 과세표준은 감면 전 표준세율 산출세액이다(정액 공제형 감면).
  const relief = resolveAcquisitionTaxRelief(input);
  return relief.eligible
    ? calculateStandardHomeAcquisitionTax(input.salePrice)
    : acquisitionTax;
}

/**
 * 지방교육세 계산
 * 과세표준(취득세분 산출세액, `calculateLocalEducationTaxBase` 참고)의 10%
 */
export function calculateLocalEducationTax(acquisitionTax: number): number {
  return Math.floor(acquisitionTax * 0.1);
}

/**
 * 농어촌특별세 계산 (2026-12-11 확인)
 *
 * - 「농어촌특별세법」 제4조제11호·시행령 제4조: 국민주택규모(전용 85㎡) 이하 주택은
 *   가격·주택 수와 무관하게 비과세.
 * - 제5조제1항제6호: 85㎡ 초과 주택은 "표준세율을 100분의 2로 적용하여 산출한 취득세액"의
 *   100분의 10 = 취득가액의 0.2%.
 * - 제13조의2 중과 주택(85㎡ 초과): 8% 중과 0.6%, 12% 중과 1.0%
 *   (2차 출처: https://glasswallet.com/calculate/real-estate-acquisition-tax/multi-home).
 *
 * ⚠ 미해결: 85㎡ 초과 주택에 생애최초 감면을 받은 경우, 제5조제1항제1호(감면세액의 20%)가
 * 추가로 붙는지와 제6호의 "지방세특례제한법에 따라 산출한 취득세액"이 감면을 반영하는지를
 * 원문만으로 확정하지 못했다. 이 경우 감면 없는 0.2%로 계산하고 화면에 확인 필요로 표시한다.
 */
export function calculateRuralSpecialTax(input: HomeBuyingInput): number {
  if (!input.isOver85m2) return 0;

  const heavyRate = getHeavyAcquisitionTaxRate(input);
  const perMille = heavyRate === 0.12 ? 10 : heavyRate === 0.08 ? 6 : 2;
  return Math.floor((input.salePrice * perMille) / 1000);
}

/**
 * 등록면허세 계산 (매매 소유권이전)
 * 「지방세법」 제23조제1호: 취득을 원인으로 하는 등기는 등록면허세 대상이 아니며 취득세에
 * 통합되어 있다. 따라서 매매에서는 0원이다. 근저당 설정 등록면허세는 은행 부담이라 넣지 않는다
 * (하나은행 대출 상품설명서 2025-12-01: 등록세·교육세·법무사 수수료는 은행 부담).
 */
export function calculateRegistrationTax(): number {
  return 0;
}

function findStampTax(
  amount: number,
  rates: ReadonlyArray<{ max: number; tax: number }>
): number {
  const bracket = rates.find(rate => amount <= rate.max);
  return bracket ? bracket.tax : 0;
}

/**
 * 대출 약정 인지세의 매수인 부담분
 * 「인지세법」 제3조제1항제2호·제6조제8호, 은행과 고객이 50%씩 부담
 */
export function calculateStampTax(loanAmount: number): number {
  return Math.floor(
    findStampTax(loanAmount, STAMP_TAX_RATES) * BUYER_STAMP_TAX_SHARE
  );
}

/**
 * 매매계약서 인지세의 매수인 부담분
 * 「인지세법」 제3조제1항제1호·제6조제5호
 * 기본값 `'full'`은 등기 실무상 매수인이 전액 부담하는 관행, `'half'`는 매도인과 절반 분담 협의 시
 */
export function calculateContractStampTax(
  salePrice: number,
  shareMode: ContractStampTaxShareMode = 'full'
): number {
  const fullTax = findStampTax(salePrice, CONTRACT_STAMP_TAX_RATES);
  return shareMode === 'half'
    ? Math.floor(fullTax * BUYER_STAMP_TAX_SHARE)
    : fullTax;
}

export interface NationalHousingBondBreakdown {
  /** 시가표준액 구간별 의무 매입 요율 */
  purchaseRate: number;
  /** 국민주택채권 의무 매입액 (원, 원 단위 버림) */
  purchaseAmount: number;
  /** 적용 할인 손실률 (기본 0.12 = 12%) */
  discountRate: number;
  /** 예상 할인 손실액 (즉시 매각 시 실부담액, 원 단위 버림) */
  discountLoss: number;
}

/**
 * 국민주택채권 매입액과 즉시 매각 시 예상 할인 손실을 분리 계산한다.
 * isMetro는 '특별시·광역시' 여부다. 서울 밖 과밀억제권역은 '그 외 지역' 요율을 쓴다
 * (KB Think 국민주택채권 매입률 표, 2026-12-11 확인). 즉시매도 할인율은 매일 바뀌므로
 * 기본값 14%(0.14)는 최근 시장 추이를 반영한 추정치다.
 */
export function calculateNationalHousingBondBreakdown(
  standardPrice: number,
  isMetro: boolean,
  discountRate: number = DEFAULT_NATIONAL_HOUSING_BOND_DISCOUNT_RATE
): NationalHousingBondBreakdown {
  const safePrice =
    typeof standardPrice === 'number' &&
    Number.isFinite(standardPrice) &&
    standardPrice > 0
      ? standardPrice
      : 0;
  const safeDiscountRate =
    typeof discountRate === 'number' &&
    Number.isFinite(discountRate) &&
    discountRate >= 0
      ? Math.min(1, discountRate)
      : DEFAULT_NATIONAL_HOUSING_BOND_DISCOUNT_RATE;

  let purchaseRate = 0;

  // 시가표준액 구간별 요율 적용
  if (safePrice < 20_000_000) {
    purchaseRate = 0;
  } else if (safePrice < 50_000_000) {
    purchaseRate = 0.013;
  } else if (safePrice < 100_000_000) {
    purchaseRate = isMetro ? 0.019 : 0.014;
  } else if (safePrice < 160_000_000) {
    purchaseRate = isMetro ? 0.021 : 0.016;
  } else if (safePrice < 260_000_000) {
    purchaseRate = isMetro ? 0.023 : 0.018;
  } else if (safePrice < 600_000_000) {
    purchaseRate = isMetro ? 0.026 : 0.021;
  } else {
    purchaseRate = isMetro ? 0.031 : 0.026;
  }

  const purchaseAmount = Math.floor(safePrice * purchaseRate);
  const discountLoss = Math.floor(purchaseAmount * safeDiscountRate);

  return {
    purchaseRate,
    purchaseAmount,
    discountRate: safeDiscountRate,
    discountLoss,
  };
}

/**
 * 국민주택채권 실부담액(예상 할인 손실) 계산
 */
export function calculateNationalHousingBond(
  standardPrice: number,
  isMetro: boolean
): number {
  return calculateNationalHousingBondBreakdown(standardPrice, isMetro)
    .discountLoss;
}

/**
 * 방공제 금액 계산
 * 소액임차인 최우선변제 보호를 위해 은행이 대출금액에서 차감하는 금액
 * 「주택임대차보호법 시행령」 제10조제1항 (2023-02-21 개정, 2026-12-11 확인)
 * MCI·MCG 등 보증보험에 가입하면 차감하지 않는다.
 */
export function calculateDefenseFundAmount(
  regionalType: 'seoul' | 'overconcentration' | 'metro' | 'other'
): number {
  switch (regionalType) {
    case 'seoul':
      return 55_000_000; // 서울: 5,500만원
    case 'overconcentration':
      return 48_000_000; // 과밀억제권역·세종·용인·화성·김포: 4,800만원
    case 'metro':
      return 28_000_000; // 광역시·안산·광주·파주·이천·평택: 2,800만원
    case 'other':
      return 25_000_000; // 그 밖의 지역: 2,500만원
    default:
      return 25_000_000;
  }
}
