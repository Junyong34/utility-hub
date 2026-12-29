/**
 * 주택 매수 필요자금 전체 계산 및 정규화
 */

import { resolveHousingRegion } from '../../../housing-region/public.ts';
import type {
  HomeBuyingInput,
  HomeBuyingResult,
  CostBreakdownItem,
  FlowChartNode,
} from './types.ts';
import {
  DEFAULT_NATIONAL_HOUSING_BOND_DISCOUNT_RATE_PERCENT,
  calculateAcquisitionTax,
  calculateLocalEducationTax,
  calculateLocalEducationTaxBase,
  calculateRuralSpecialTax,
  calculateRegistrationTax,
  calculateStampTax,
  calculateContractStampTax,
  getHeavyAcquisitionTaxRate,
  calculateNationalHousingBondBreakdown,
  calculateDefenseFundAmount,
  isNationalHousingBondMetro,
  resolveAcquisitionTaxRelief,
} from './taxes.ts';
import { BROKERAGE_GENERAL_VAT_RATE } from './presets.ts';
import { calculateBrokerageFee } from './brokerage-fee.ts';
import {
  calculateLawyerFeeBreakdown,
  calculateCleaningFee,
  calculateMovingFee,
  calculateInteriorFee,
} from './practical-costs.ts';
import { resolveManagementDepositAmount } from './management-deposit.ts';
import { summarizePaidAmounts } from './paid-amounts.ts';
import { resolvePurchasePrice } from './purchase-price.ts';

const HOME_ACQUISITION_COSTS = new Set([
  'contract-stamp-tax',
  'acquisition-tax',
  'local-education-tax',
  'rural-special-tax',
  'registration-tax',
  'national-housing-bond',
  'brokerage-fee',
  'lawyer-fee',
]);

export function sumHomeAcquisitionCosts(
  breakdown: readonly Pick<CostBreakdownItem, 'id' | 'amount'>[]
): number {
  return breakdown.reduce(
    (total, item) =>
      HOME_ACQUISITION_COSTS.has(item.id) ? total + item.amount : total,
    0
  );
}

/**
 * 전체 필요자금 계산
 */
export function calculateHomeBuyingFunds(
  input: HomeBuyingInput
): HomeBuyingResult {
  const breakdown: CostBreakdownItem[] = [];
  const priceSummary = resolvePurchasePrice(input);
  const totalPrice = priceSummary.totalPrice;
  const resolvedRegion = input.regionCode
    ? resolveHousingRegion(input.regionCode)
    : null;
  const effectiveInput: HomeBuyingInput = {
    ...input,
    salePrice: totalPrice,
    ...(resolvedRegion
      ? {
          isAdjustedArea: resolvedRegion.isTaxAdjusted,
          regionalType: resolvedRegion.defenseFundZone,
        }
      : {}),
  };

  // 계약금
  const downPayment = Math.floor(totalPrice * (input.downPaymentRatio / 100));
  breakdown.push({
    id: 'down-payment',
    stage: 'contract',
    category: 'other',
    label: '계약금',
    amount: downPayment,
    calculationMode: 'auto',
    confidence: 'high',
    formula: `${priceSummary.isPresale ? '총 분양가' : '매매가'} × ${input.downPaymentRatio}%`,
  });

  // 매매계약서 인지세 (매수인 부담분)
  const contractStampTaxShare = input.contractStampTaxShare ?? 'full';
  const contractStampTax = calculateContractStampTax(
    totalPrice,
    contractStampTaxShare
  );
  breakdown.push({
    id: 'contract-stamp-tax',
    stage: 'contract',
    category: 'public',
    label: '인지세(매매계약서)',
    amount: contractStampTax,
    calculationMode: 'auto',
    confidence: 'medium',
    note:
      contractStampTax === 0
        ? '주택 1억원 이하 비과세'
        : contractStampTaxShare === 'full'
          ? '실무 등기 관행(매수인 전액) 기준 · 매도인과 50% 분담 협의 가능'
          : `${(contractStampTax * 2) / 10_000}만원 중 매도인과 절반 분담(협의 시)`,
  });

  // 취득세
  const acquisitionTaxRelief = resolveAcquisitionTaxRelief(effectiveInput);
  const acquisitionTax =
    input.manualAcquisitionTax ?? calculateAcquisitionTax(effectiveInput);
  const acquisitionTaxNote = input.manualAcquisitionTax
    ? '사용자 직접 입력'
    : acquisitionTaxRelief.appliedDeduction > 0
      ? acquisitionTaxRelief.type === 'newborn'
        ? `출산가구 감면 −${acquisitionTaxRelief.appliedDeduction.toLocaleString('ko-KR')}원 적용`
        : acquisitionTaxRelief.type === 'first-time'
          ? `생애최초 감면 −${acquisitionTaxRelief.appliedDeduction.toLocaleString('ko-KR')}원 적용`
          : `취득세 감면 직접 입력 −${acquisitionTaxRelief.appliedDeduction.toLocaleString('ko-KR')}원 적용`
      : priceSummary.isPresale
        ? '총 분양가(확장·옵션 포함), 주택 수, 지역, 면적 기준 자동 계산'
        : '주택 수, 지역, 면적 기준 자동 계산';
  breakdown.push({
    id: 'acquisition-tax',
    stage: 'balance',
    category: 'public',
    label: '취득세',
    amount: acquisitionTax,
    calculationMode: input.manualAcquisitionTax ? 'manual' : 'auto',
    confidence: input.manualAcquisitionTax ? 'high' : 'medium',
    note: acquisitionTaxNote,
  });

  const isHeavyTaxed = getHeavyAcquisitionTaxRate(effectiveInput) !== null;

  // 지방교육세 (과세표준은 감면 전 표준세율 기준 산출세액 — calculateLocalEducationTaxBase 참고)
  const localEducationTax =
    input.manualLocalEducationTax ??
    calculateLocalEducationTax(
      calculateLocalEducationTaxBase(effectiveInput, acquisitionTax)
    );
  breakdown.push({
    id: 'local-education-tax',
    stage: 'balance',
    category: 'public',
    label: '지방교육세',
    amount: localEducationTax,
    calculationMode: input.manualLocalEducationTax ? 'manual' : 'auto',
    confidence: 'high',
    // 「지방세법」 제151조제1항제1호 기준 산출세액(감면 전 표준세율 취득세)의 10%.
    // 생애최초 감면이 적용된 경우 이 값은 화면에 보이는 취득세(감면 후)와 다르다 —
    // calculateLocalEducationTaxBase 참고. 감면이 없으면 산출세액 = 취득세라 값이 같다.
    formula: input.manualLocalEducationTax
      ? undefined
      : isHeavyTaxed
        ? '매매가 × 0.4% (다주택 중과)'
        : '산출세액(감면 전) × 10%',
  });

  // 농어촌특별세
  const isFirstTimeReliefOver85 =
    input.manualRuralSpecialTax === undefined &&
    input.isOver85m2 &&
    acquisitionTaxRelief.appliedDeduction > 0;
  const ruralSpecialTax =
    input.manualRuralSpecialTax ?? calculateRuralSpecialTax(effectiveInput);
  breakdown.push({
    id: 'rural-special-tax',
    stage: 'balance',
    category: 'public',
    label: '농어촌특별세',
    amount: ruralSpecialTax,
    calculationMode: input.manualRuralSpecialTax ? 'manual' : 'auto',
    confidence: isFirstTimeReliefOver85 ? 'low' : 'medium',
    note: !input.isOver85m2
      ? '전용 85㎡ 이하 비과세'
      : isFirstTimeReliefOver85
        ? '취득세 감면 시 농특세는 관할 지자체 확인 필요'
        : undefined,
  });

  // 등록면허세
  const registrationTax =
    input.manualRegistrationTax ?? calculateRegistrationTax();
  breakdown.push({
    id: 'registration-tax',
    stage: 'registration',
    category: 'public',
    label: '등록면허세',
    amount: registrationTax,
    calculationMode: input.manualRegistrationTax ? 'manual' : 'auto',
    confidence: 'high',
    note: input.manualRegistrationTax
      ? '사용자 직접 입력'
      : '매매 소유권이전은 취득세에 포함되어 별도 부과 없음',
  });

  // 인지세
  const stampTax = calculateStampTax(input.loanAmount);
  breakdown.push({
    id: 'stamp-tax',
    stage: 'loan',
    category: 'loan-registration',
    label: '인지세(대출약정)',
    amount: stampTax,
    calculationMode: 'auto',
    confidence: 'high',
    note:
      input.loanAmount === 0
        ? '대출 없음'
        : stampTax === 0
          ? '대출 5천만원 이하 비과세'
          : '은행과 50%씩 부담',
  });

  // 국민주택채권
  // 국민주택채권 요율은 '특별시·광역시'와 '그 외 지역'으로만 나뉜다.
  const isMetro =
    input.regionCode && resolvedRegion
      ? isNationalHousingBondMetro(input.regionCode)
      : effectiveInput.regionalType === 'seoul' ||
        effectiveInput.regionalType === 'metro';
  const discountRatePercent =
    typeof input.nationalHousingBondDiscountRatePercent === 'number' &&
    Number.isFinite(input.nationalHousingBondDiscountRatePercent)
      ? Math.min(50, Math.max(0, input.nationalHousingBondDiscountRatePercent))
      : DEFAULT_NATIONAL_HOUSING_BOND_DISCOUNT_RATE_PERCENT;
  const bondBreakdown = calculateNationalHousingBondBreakdown(
    input.standardPrice,
    isMetro,
    discountRatePercent / 100
  );
  const nationalHousingBond =
    input.manualNationalHousingBond ?? bondBreakdown.discountLoss;
  breakdown.push({
    id: 'national-housing-bond',
    stage: 'registration',
    category: 'loan-registration',
    label: '국민주택채권 실부담액',
    amount: nationalHousingBond,
    calculationMode: input.manualNationalHousingBond ? 'manual' : 'auto',
    confidence: 'medium',
    note:
      bondBreakdown.purchaseAmount > 0
        ? `채권 매입액 ${bondBreakdown.purchaseAmount.toLocaleString('ko-KR')}원 · ${input.manualNationalHousingBond !== undefined ? '예상 할인 손실 직접 입력' : `즉시매도 ${discountRatePercent}% 기준`} (할인율은 매일 바뀌므로 그날 은행·법무사에 확인)`
        : '즉시 매각 시 할인 반영 (할인율은 매일 바뀌므로 그날 은행·법무사에 확인)',
    ...(bondBreakdown.purchaseAmount > 0
      ? {
          formula: `채권 매입액 ${bondBreakdown.purchaseAmount.toLocaleString('ko-KR')}원 (매입률 ${(bondBreakdown.purchaseRate * 100).toFixed(1)}%)`,
        }
      : {}),
  });

  // 방공제는 대출금에서 차감되므로 잔금 계산에만 반영하고 breakdown에는 추가하지 않음
  // (실제 지출이 아니라 대출 승인액과 실제 받는 금액의 차이일 뿐)

  // 중개보수 (분양 아파트는 자동 계산 시 0원, 전매 등 직접 입력 시 사용자 값 반영)
  const includeBrokerageVat = input.includeBrokerageVat ?? true;
  const brokerageCore = priceSummary.isPresale
    ? null
    : calculateBrokerageFee({ dealType: 'sale', amount: totalPrice });
  const brokerageVat =
    brokerageCore && includeBrokerageVat
      ? Math.floor(brokerageCore.fee * BROKERAGE_GENERAL_VAT_RATE)
      : 0;
  const autoBrokerageFee = brokerageCore ? brokerageCore.fee + brokerageVat : 0;
  const brokerageFee = input.manualBrokerageFee ?? autoBrokerageFee;
  breakdown.push({
    id: 'brokerage-fee',
    stage: 'contract',
    category: 'practical',
    label: '중개보수(복비)',
    amount: brokerageFee,
    calculationMode: input.manualBrokerageFee ? 'manual' : 'auto',
    confidence:
      input.manualBrokerageFee || priceSummary.isPresale ? 'high' : 'medium',
    note: input.manualBrokerageFee
      ? '사용자 직접 입력'
      : priceSummary.isPresale
        ? '분양 아파트 중개보수 없음 (전매 시 직접 입력)'
        : includeBrokerageVat
          ? '법정 상한 요율 + 일반과세자 부가세 10% 기준 (협의·간이과세자 시 감소)'
          : '법정 상한 요율 기준, 부가세 별도 (일반과세자는 10% 추가)',
    ...(input.manualBrokerageFee === undefined &&
    !priceSummary.isPresale &&
    brokerageCore &&
    brokerageCore.fee > 0
      ? {
          formula: includeBrokerageVat
            ? `상한액 ${brokerageCore.fee.toLocaleString('ko-KR')}원 + 부가세 10%(${brokerageVat.toLocaleString('ko-KR')}원)`
            : `상한액 ${brokerageCore.fee.toLocaleString('ko-KR')}원 (부가세 미포함)`,
        }
      : {}),
  });

  // 법무사 비용
  const lawyerBreakdown = calculateLawyerFeeBreakdown(totalPrice);
  const lawyerFee = input.manualLawyerFee ?? lawyerBreakdown.totalFee;
  breakdown.push({
    id: 'lawyer-fee',
    stage: 'registration',
    category: 'practical',
    label: '법무사 비용',
    amount: lawyerFee,
    calculationMode: input.manualLawyerFee ? 'manual' : 'auto',
    confidence: 'low',
    note: input.manualLawyerFee
      ? '사용자 직접 입력'
      : '대한법무사협회 보수기준 상한 추정치 · 비교견적 시 30~50% 절감 가능 · 대출 시 은행 지정 법무사를 쓰면 할인이 어려울 수 있음 (보수와 세금·실비 분리 견적 권장)',
    ...(input.manualLawyerFee === undefined && lawyerBreakdown.totalFee > 0
      ? {
          formula: `기본보수 ${lawyerBreakdown.baseFee.toLocaleString('ko-KR')}원 + 대행·실비 ${(lawyerBreakdown.agencyFee / 10_000).toLocaleString('ko-KR')}만원 + 부가세 10% + 등기증지 ${(lawyerBreakdown.courtStampFee / 10_000).toLocaleString('ko-KR')}만원`,
        }
      : {}),
  });

  // 관리비예치금
  const managementDeposit = resolveManagementDepositAmount(
    input.manualManagementDeposit
  );
  breakdown.push({
    id: 'management-deposit',
    stage: 'move',
    category: 'practical',
    label: '관리비예치금',
    amount: managementDeposit,
    calculationMode: 'manual',
    confidence: 'low',
    note: '단지마다 다름',
  });

  // 청소 비용
  const cleaningFee =
    input.cleaningFeePreset === 'manual'
      ? (input.manualCleaningFee ?? 0)
      : calculateCleaningFee(input.cleaningFeePreset);
  if (cleaningFee > 0) {
    breakdown.push({
      id: 'cleaning-fee',
      stage: 'move',
      category: 'practical',
      label: '청소 비용',
      amount: cleaningFee,
      calculationMode: input.cleaningFeePreset === 'manual' ? 'manual' : 'auto',
      confidence: 'low',
    });
  }

  // 이사 비용
  const movingFee =
    input.movingFeePreset === 'manual'
      ? (input.manualMovingFee ?? 0)
      : calculateMovingFee(input.movingFeePreset);
  if (movingFee > 0) {
    breakdown.push({
      id: 'moving-fee',
      stage: 'move',
      category: 'practical',
      label: '이사 비용',
      amount: movingFee,
      calculationMode: input.movingFeePreset === 'manual' ? 'manual' : 'auto',
      confidence: 'low',
    });
  }

  // 인테리어 비용
  const interiorFee =
    input.interiorFeePreset === 'manual'
      ? (input.manualInteriorFee ?? 0)
      : calculateInteriorFee(totalPrice, input.interiorFeePreset);
  if (interiorFee > 0) {
    breakdown.push({
      id: 'interior-fee',
      stage: 'move',
      category: 'practical',
      label: '인테리어 비용',
      amount: interiorFee,
      calculationMode: input.interiorFeePreset === 'manual' ? 'manual' : 'auto',
      confidence: 'low',
      note:
        input.interiorFeePreset === 'manual'
          ? '사용자 직접 입력'
          : '30평대(전용 84㎡) 기준 추정치',
    });
  }

  // 예비비 (계약금과 잔금을 제외한 부대비용만 대상)
  const totalBeforeContingency = breakdown
    .filter(item => item.id !== 'down-payment' && item.id !== 'balance')
    .reduce((sum, item) => sum + item.amount, 0);
  const contingency = Math.floor(
    totalBeforeContingency * (input.contingencyRatio / 100)
  );
  if (contingency > 0) {
    breakdown.push({
      id: 'contingency',
      stage: 'balance',
      category: 'other',
      label: '예비비',
      amount: contingency,
      calculationMode: 'auto',
      confidence: 'medium',
      formula: `부대비용 합계 × ${input.contingencyRatio}%`,
    });
  }

  // 실제 받는 대출금 (방공제 차감 후 0원 하한 적용)
  const actualLoanAmount = input.hasDefenseFund
    ? Math.max(
        0,
        input.loanAmount -
          (input.manualDefenseFundAmount ??
            calculateDefenseFundAmount(effectiveInput.regionalType))
      )
    : input.loanAmount;

  // 매매가를 넘는 대출금은 세금·부대비용에 쓸 수 있는 돈으로 보지 않는다.
  const loanExcessAmount = Math.max(0, actualLoanAmount - totalPrice);

  // 잔금 (총 취득가액 - 계약금 - 실제받는대출금)
  const balance =
    totalPrice - downPayment - (actualLoanAmount - loanExcessAmount);
  const balanceExcessAmount = Math.max(0, -balance);
  const priceLabel = priceSummary.isPresale ? '총 분양가' : '매매가';
  const balanceNotes = [
    loanExcessAmount > 0 ? `대출금은 ${priceLabel}만큼만 반영` : null,
    balanceExcessAmount > 0
      ? `계약금과 대출금을 더하면 ${priceLabel}보다 ${balanceExcessAmount.toLocaleString('ko-KR')}원 많아 합계에서 뺐어요.`
      : null,
  ].filter(note => note !== null);
  breakdown.push({
    id: 'balance',
    stage: 'balance',
    category: 'other',
    label: '잔금',
    amount: balance,
    calculationMode: 'auto',
    confidence: balanceExcessAmount > 0 ? 'review' : 'high',
    formula: input.hasDefenseFund
      ? `${priceLabel} - 계약금 - 실제받는대출금 (방공제 차감 후)`
      : `${priceLabel} - 계약금 - 대출금`,
    ...(balanceNotes.length > 0 ? { note: balanceNotes.join(' · ') } : {}),
  });

  // 총 필요 자기자본 (이미 대출금이 제외된 금액)
  const totalRequiredEquity = breakdown.reduce(
    (sum, item) => sum + item.amount,
    0
  );

  // 최소 필요 현금 = 총 필요 자기자본 (대출금은 이미 잔금 계산에서 제외됨)
  const minRequiredCash = totalRequiredEquity;

  // 권장 필요 현금 (예비비는 이미 breakdown에 포함되어 있음)
  const recommendedCash = totalRequiredEquity;

  // 대출 없을 경우 필요 현금 (잔금에 대출금을 더함)
  const cashWithoutLoan = minRequiredCash + input.loanAmount - loanExcessAmount;

  // 이미 납부한 금액(계약금·옵션·중도금 1~n차, 레거시 hasDownPaymentPaid 포함)
  const { totalPaidAmount } = summarizePaidAmounts(effectiveInput);

  // 현재 보유 현금 대비 부족액/여유자금 (총 필요 현금에서 이미 납부한 금액을 차감해 비교)
  const cashGap = input.currentCash - (minRequiredCash - totalPaidAmount);

  return {
    totalRequiredEquity,
    minRequiredCash,
    recommendedCash,
    cashWithoutLoan,
    cashGap,
    loanExcessAmount,
    balanceExcessAmount,
    breakdown,
  };
}

/**
 * 플로우 차트 노드 생성
 */
export function generateFlowChartNodes(
  breakdown: CostBreakdownItem[]
): FlowChartNode[] {
  const stages: Array<CostBreakdownItem['stage']> = [
    'contract',
    'loan',
    'balance',
    'registration',
    'move',
  ];
  const nodes: FlowChartNode[] = [];

  for (const stage of stages) {
    const stageItems = breakdown.filter(item => item.stage === stage);
    const amount = stageItems.reduce((sum, item) => sum + item.amount, 0);

    if (amount > 0) {
      nodes.push({
        stage,
        label: getStageLabel(stage),
        amount,
        isOptional: stage === 'move',
      });
    }
  }

  return nodes;
}

function getStageLabel(stage: CostBreakdownItem['stage']): string {
  const labels: Record<CostBreakdownItem['stage'], string> = {
    contract: '계약 단계',
    loan: '대출 준비',
    balance: '잔금 단계',
    registration: '등기 단계',
    move: '입주 준비',
  };
  return labels[stage];
}
