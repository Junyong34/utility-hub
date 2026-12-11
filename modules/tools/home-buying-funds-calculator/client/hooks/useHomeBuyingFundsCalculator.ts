/**
 * 주택 매수 필요자금 계산기 상태 관리 훅
 */

'use client';

import { useQueryStates } from 'nuqs';
import { useMemo } from 'react';
import {
  calculateHomeBuyingFunds,
  type HomeBuyingInput,
  type HomeBuyingResult,
} from '../../public';
import {
  purchaseTypeParser,
  salePriceParser,
  balconyExtensionFeeParser,
  optionFeeParser,
  loanAmountParser,
  currentCashParser,
  downPaymentRatioParser,
  hasDefenseFundParser,
  hasDownPaymentPaidParser,
  paidDownPaymentParser,
  paidOptionAmountParser,
  paidInterimPaymentsParser,
  isAdjustedAreaParser,
  houseCountParser,
  ownedHouseCountParser,
  isHeavyTaxExcludedParser,
  resolveOwnedHouseCount,
  isOver85m2Parser,
  isFirstTimeParser,
  acquisitionTaxReliefTypeParser,
  manualAcquisitionTaxReliefParser,
  isTempTwoHouseParser,
  standardPriceParser,
  regionalTypeParser,
  brokerageFeePresetParser,
  lawyerFeePresetParser,
  cleaningFeePresetParser,
  movingFeePresetParser,
  interiorFeePresetParser,
  manualAcquisitionTaxParser,
  manualLocalEducationTaxParser,
  manualRuralSpecialTaxParser,
  manualRegistrationTaxParser,
  manualNationalHousingBondParser,
  manualBrokerageFeeParser,
  manualLawyerFeeParser,
  manualManagementDepositParser,
  manualCleaningFeeParser,
  manualMovingFeeParser,
  manualInteriorFeeParser,
  manualDefenseFundAmountParser,
  contingencyRatioParser,
} from './parsers';

export function useHomeBuyingFundsCalculator() {
  const [state, setState] = useQueryStates(
    {
      purchaseType: purchaseTypeParser,
      salePrice: salePriceParser,
      balconyExtensionFee: balconyExtensionFeeParser,
      optionFee: optionFeeParser,
      loanAmount: loanAmountParser,
      currentCash: currentCashParser,
      downPaymentRatio: downPaymentRatioParser,
      hasDefenseFund: hasDefenseFundParser,
      hasDownPaymentPaid: hasDownPaymentPaidParser,
      paidDownPayment: paidDownPaymentParser,
      paidOptionAmount: paidOptionAmountParser,
      paidInterimPayments: paidInterimPaymentsParser,
      isAdjustedArea: isAdjustedAreaParser,
      houseCount: houseCountParser,
      ownedHouseCount: ownedHouseCountParser,
      isHeavyTaxExcluded: isHeavyTaxExcludedParser,
      isOver85m2: isOver85m2Parser,
      isFirstTime: isFirstTimeParser,
      acquisitionTaxReliefType: acquisitionTaxReliefTypeParser,
      manualAcquisitionTaxRelief: manualAcquisitionTaxReliefParser,
      isTempTwoHouse: isTempTwoHouseParser,
      standardPrice: standardPriceParser,
      regionalType: regionalTypeParser,
      brokerageFeePreset: brokerageFeePresetParser,
      lawyerFeePreset: lawyerFeePresetParser,
      cleaningFeePreset: cleaningFeePresetParser,
      movingFeePreset: movingFeePresetParser,
      interiorFeePreset: interiorFeePresetParser,
      manualAcquisitionTax: manualAcquisitionTaxParser,
      manualLocalEducationTax: manualLocalEducationTaxParser,
      manualRuralSpecialTax: manualRuralSpecialTaxParser,
      manualRegistrationTax: manualRegistrationTaxParser,
      manualNationalHousingBond: manualNationalHousingBondParser,
      manualBrokerageFee: manualBrokerageFeeParser,
      manualLawyerFee: manualLawyerFeeParser,
      manualManagementDeposit: manualManagementDepositParser,
      manualCleaningFee: manualCleaningFeeParser,
      manualMovingFee: manualMovingFeeParser,
      manualInteriorFee: manualInteriorFeeParser,
      manualDefenseFundAmount: manualDefenseFundAmountParser,
      contingencyRatio: contingencyRatioParser,
    },
    {
      history: 'replace',
      shallow: false,
    }
  );

  const input: HomeBuyingInput = useMemo(
    () => ({
      purchaseType: state.purchaseType,
      salePrice: state.salePrice,
      balconyExtensionFee: state.balconyExtensionFee,
      optionFee: state.optionFee,
      loanAmount: state.loanAmount,
      currentCash: state.currentCash,
      downPaymentRatio: state.downPaymentRatio,
      hasDefenseFund: state.hasDefenseFund,
      hasDownPaymentPaid: state.hasDownPaymentPaid,
      paidDownPayment: state.paidDownPayment,
      paidOptionAmount: state.paidOptionAmount,
      paidInterimPayments: state.paidInterimPayments,
      isAdjustedArea: state.isAdjustedArea,
      houseCount: resolveOwnedHouseCount(state),
      isHeavyTaxExcluded: state.isHeavyTaxExcluded,
      isOver85m2: state.isOver85m2,
      isFirstTime: state.isFirstTime,
      acquisitionTaxReliefType: state.acquisitionTaxReliefType ?? undefined,
      manualAcquisitionTaxRelief: state.manualAcquisitionTaxRelief,
      isTempTwoHouse: state.isTempTwoHouse,
      standardPrice: state.standardPrice,
      regionalType: state.regionalType as
        | 'seoul'
        | 'overconcentration'
        | 'metro'
        | 'other',
      brokerageFeePreset: state.brokerageFeePreset as 'auto' | 'manual',
      lawyerFeePreset: state.lawyerFeePreset as 'auto' | 'manual',
      cleaningFeePreset: state.cleaningFeePreset as
        | 'none'
        | 'basic'
        | 'premium'
        | 'manual',
      movingFeePreset: state.movingFeePreset as
        | 'small'
        | 'medium'
        | 'large'
        | 'manual',
      interiorFeePreset: state.interiorFeePreset as
        | 'none'
        | 'basic'
        | 'standard'
        | 'premium'
        | 'manual',
      manualAcquisitionTax: state.manualAcquisitionTax ?? undefined,
      manualLocalEducationTax: state.manualLocalEducationTax ?? undefined,
      manualRuralSpecialTax: state.manualRuralSpecialTax ?? undefined,
      manualRegistrationTax: state.manualRegistrationTax ?? undefined,
      manualNationalHousingBond: state.manualNationalHousingBond ?? undefined,
      manualBrokerageFee: state.manualBrokerageFee ?? undefined,
      manualLawyerFee: state.manualLawyerFee ?? undefined,
      manualManagementDeposit: state.manualManagementDeposit ?? undefined,
      manualCleaningFee: state.manualCleaningFee ?? undefined,
      manualMovingFee: state.manualMovingFee ?? undefined,
      manualInteriorFee: state.manualInteriorFee ?? undefined,
      manualDefenseFundAmount: state.manualDefenseFundAmount ?? undefined,
      contingencyRatio: state.contingencyRatio,
    }),
    [state]
  );

  const result: HomeBuyingResult = useMemo(
    () => calculateHomeBuyingFunds(input),
    [input]
  );

  const reset = () => {
    setState({
      purchaseType: 'resale',
      salePrice: 0,
      balconyExtensionFee: 0,
      optionFee: 0,
      loanAmount: 0,
      currentCash: 0,
      downPaymentRatio: 10,
      hasDefenseFund: false,
      hasDownPaymentPaid: false,
      paidDownPayment: 0,
      paidOptionAmount: 0,
      paidInterimPayments: [],
      isAdjustedArea: false,
      houseCount: null,
      ownedHouseCount: null,
      isHeavyTaxExcluded: false,
      isOver85m2: false,
      isFirstTime: false,
      acquisitionTaxReliefType: null,
      manualAcquisitionTaxRelief: 0,
      isTempTwoHouse: false,
      standardPrice: 0,
      regionalType: 'seoul',
      brokerageFeePreset: 'auto',
      lawyerFeePreset: 'auto',
      cleaningFeePreset: 'none',
      movingFeePreset: 'small',
      interiorFeePreset: 'none',
      manualAcquisitionTax: null,
      manualLocalEducationTax: null,
      manualRuralSpecialTax: null,
      manualRegistrationTax: null,
      manualNationalHousingBond: null,
      manualBrokerageFee: null,
      manualLawyerFee: null,
      manualManagementDeposit: null,
      manualCleaningFee: null,
      manualMovingFee: null,
      manualInteriorFee: null,
      manualDefenseFundAmount: null,
      contingencyRatio: 5,
    });
  };

  // 화면의 houseCount는 '현재 보유 주택 수'라서 새 query(ownedHouseCount)에 쓰고 예전 query는 지운다.
  const updateInput = (updates: Partial<HomeBuyingInput>) => {
    const { houseCount, ...rest } = updates;
    setState(
      houseCount === undefined
        ? rest
        : { ...rest, ownedHouseCount: houseCount, houseCount: null }
    );
  };

  return {
    input,
    result,
    state,
    setState,
    updateInput,
    reset,
  };
}
