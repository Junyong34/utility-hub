import assert from 'node:assert/strict';
import test from 'node:test';

import { solveMaxPrincipalByDsr } from '../../dsr-calculator/public.ts';
import { calculateLoan } from '../../loan-calculator/public.ts';
import {
  MORTGAGE_LIMIT_POLICY,
  MORTGAGE_POLICY_PERIODS,
  buildHomeBuyingFundsHandoffPath,
  calculateMortgageLimit,
  getBlockingReasonLabel,
  getImprovementTip,
} from '../public.ts';

const SEOUL_GANGNAM = '11680'; // 수도권 + 규제지역 + 방공제 seoul(5500만)
const INCHEON_YEONSU = '28185'; // 수도권 + 비규제 + 방공제 overconcentration(4800만)
const GYEONGGI_PAJU = '41480'; // 수도권 + 비규제 + 방공제 metro(2800만)
const BUSAN_HAEUNDAE = '26350'; // 비수도권 + 비규제 + 방공제 metro(2800만)

function createInput(overrides = {}) {
  return {
    salePrice: 900_000_000,
    regionCode: SEOUL_GANGNAM,
    ownedHouseCount: 0,
    isFirstTime: false,
    annualIncome: 100_000_000,
    existingLoans: [],
    overdraftLimit: 0,
    newLoanRate: 4.2,
    rateType: 'variable',
    termMonths: 360,
    repaymentMethod: 'equal-payment',
    seniorDebt: 0,
    hasDefenseFundInsurance: false,
    useDti: false,
    asOfDate: '2026-12-11',
    ...overrides,
  };
}

test('ltv_ratios_match_statutory_rules_across_regulation_and_house_count', () => {
  // 규제지역(서울) 무주택 일반 -> 40%
  const regulatedNoHouse = calculateMortgageLimit(
    createInput({
      regionCode: SEOUL_GANGNAM,
      ownedHouseCount: 0,
      isFirstTime: false,
      salePrice: 1_000_000_000,
    })
  );
  assert.equal(regulatedNoHouse.ltvRatio, 0.4);
  assert.equal(regulatedNoHouse.ltvLimit, 400_000_000);

  // 규제지역(서울) 생애최초 무주택 -> 70%
  const regulatedFirstTime = calculateMortgageLimit(
    createInput({
      regionCode: SEOUL_GANGNAM,
      ownedHouseCount: 0,
      isFirstTime: true,
      salePrice: 1_000_000_000,
    })
  );
  assert.equal(regulatedFirstTime.ltvRatio, 0.7);
  assert.equal(regulatedFirstTime.ltvLimit, 700_000_000);

  // 규제지역(서울) 유주택(1주택 이상) -> 0% (생애최초 플래그가 있어도 0%)
  const regulatedMultiHouse = calculateMortgageLimit(
    createInput({
      regionCode: SEOUL_GANGNAM,
      ownedHouseCount: 1,
      isFirstTime: true,
      salePrice: 1_000_000_000,
    })
  );
  assert.equal(regulatedMultiHouse.ltvRatio, 0);
  assert.equal(regulatedMultiHouse.ltvLimit, 0);
  assert.equal(regulatedMultiHouse.commitmentAmount, 0);
  assert.equal(regulatedMultiHouse.blockingReason, 'ltv');

  // 비규제지역 무주택 -> 70%
  const nonRegulatedNoHouse = calculateMortgageLimit(
    createInput({
      regionCode: INCHEON_YEONSU,
      ownedHouseCount: 0,
      isFirstTime: false,
      salePrice: 1_000_000_000,
    })
  );
  assert.equal(nonRegulatedNoHouse.ltvRatio, 0.7);
  assert.equal(nonRegulatedNoHouse.ltvLimit, 700_000_000);

  // 비규제라도 수도권이면 추가 구입 대출이 막힌다.
  const capitalOwner = calculateMortgageLimit(
    createInput({
      regionCode: INCHEON_YEONSU,
      ownedHouseCount: 1,
      salePrice: 1_000_000_000,
    })
  );
  assert.equal(capitalOwner.ltvRatio, 0);
  assert.equal(capitalOwner.commitmentAmount, 0);

  // 지방 비규제 유주택 -> 60%
  const localOwner = calculateMortgageLimit(
    createInput({
      regionCode: BUSAN_HAEUNDAE,
      ownedHouseCount: 1,
      salePrice: 1_000_000_000,
    })
  );
  assert.equal(localOwner.ltvRatio, 0.6);
  assert.equal(localOwner.ltvLimit, 600_000_000);
});

test('local_first_time_buyers_get_80_percent_up_to_600m_but_never_less_than_the_general_limit', () => {
  const limits = [500_000_000, 750_000_000, 800_000_000, 1_000_000_000].map(
    salePrice => {
      const { ltvRatio, ltvLimit } = calculateMortgageLimit(
        createInput({
          regionCode: BUSAN_HAEUNDAE,
          ownedHouseCount: 0,
          isFirstTime: true,
          salePrice,
        })
      );
      return [ltvRatio, ltvLimit];
    }
  );
  assert.deepEqual(limits, [
    [0.8, 400_000_000],
    [0.8, 600_000_000],
    [0.8, 600_000_000],
    [0.7, 700_000_000],
  ]);
});

test('policy_loan_ltv_follows_region_and_first_time_status_unless_set_by_hand', () => {
  const ratioFor = overrides =>
    calculateMortgageLimit(
      createInput({
        loanPreset: 'policy',
        incomeCriterion: 'dti',
        ownedHouseCount: 0,
        ...overrides,
      })
    ).ltvRatio;
  assert.deepEqual(
    [SEOUL_GANGNAM, INCHEON_YEONSU, BUSAN_HAEUNDAE].map(regionCode => [
      ratioFor({ regionCode, isFirstTime: false }),
      ratioFor({ regionCode, isFirstTime: true }),
    ]),
    [
      [0.7, 0.7],
      [0.7, 0.7],
      [0.7, 0.8],
    ]
  );
  assert.equal(
    ratioFor({ regionCode: SEOUL_GANGNAM, customLtvPercent: 55 }),
    0.55
  );
});

test('price_cap_applies_at_exact_15_and_25_eok_boundaries_for_capital_including_non_regulated', () => {
  // 비규제 수도권(인천 연수구, 경기 파주시)도 총액 상한 적용
  for (const regionCode of [SEOUL_GANGNAM, INCHEON_YEONSU, GYEONGGI_PAJU]) {
    assert.equal(
      calculateMortgageLimit(
        createInput({ regionCode, salePrice: 1_500_000_000 })
      ).priceCapLimit,
      600_000_000
    );
    assert.equal(
      calculateMortgageLimit(
        createInput({ regionCode, salePrice: 1_500_000_001 })
      ).priceCapLimit,
      400_000_000
    );
    assert.equal(
      calculateMortgageLimit(
        createInput({ regionCode, salePrice: 2_500_000_000 })
      ).priceCapLimit,
      400_000_000
    );
    assert.equal(
      calculateMortgageLimit(
        createInput({ regionCode, salePrice: 2_500_000_001 })
      ).priceCapLimit,
      200_000_000
    );
  }

  // 비수도권 비규제지역(부산 해운대구)은 총액 상한 없음 (null)
  const localResult = calculateMortgageLimit(
    createInput({
      regionCode: BUSAN_HAEUNDAE,
      salePrice: 3_000_000_000,
      annualIncome: 300_000_000,
    })
  );
  assert.equal(localResult.priceCapLimit, null);
});

test('minimum_limit_selects_binding_constraint_and_blocking_reason', () => {
  // 1) LTV가 가장 작은 경우: 서울 일반 무주택 LTV 40%, 시가 6억 -> LTV 2.4억 < 총액 상한 6억 < DSR(연소득 2억)
  const ltvBlocked = calculateMortgageLimit(
    createInput({
      regionCode: SEOUL_GANGNAM,
      salePrice: 600_000_000,
      ownedHouseCount: 0,
      isFirstTime: false,
      annualIncome: 200_000_000,
    })
  );
  assert.equal(ltvBlocked.blockingReason, 'ltv');
  assert.equal(ltvBlocked.commitmentAmount, ltvBlocked.ltvLimit);
  assert.equal(ltvBlocked.commitmentAmount, 240_000_000);

  // 2) 총액 상한이 가장 작은 경우: 경기 비규제 시가 18억, 무주택 LTV 70%(12.6억), 연소득 2억(DSR > 4억) -> 상한 4억
  const capBlocked = calculateMortgageLimit(
    createInput({
      regionCode: GYEONGGI_PAJU,
      salePrice: 1_800_000_000,
      ownedHouseCount: 0,
      isFirstTime: false,
      annualIncome: 200_000_000,
    })
  );
  assert.equal(capBlocked.blockingReason, 'price-cap');
  assert.equal(capBlocked.commitmentAmount, 400_000_000);

  // 3) DSR이 가장 작은 경우: 비규제 인천 시가 10억(LTV 7억, 상한 6억), 연소득 5천만 -> DSR < 6억
  const dsrBlocked = calculateMortgageLimit(
    createInput({
      regionCode: INCHEON_YEONSU,
      salePrice: 1_000_000_000,
      ownedHouseCount: 0,
      annualIncome: 50_000_000,
    })
  );
  assert.equal(dsrBlocked.blockingReason, 'dsr');
  assert.equal(dsrBlocked.commitmentAmount, dsrBlocked.dsrLimit);
  assert.ok(dsrBlocked.commitmentAmount < 600_000_000);

  for (const reason of ['ltv', 'price-cap', 'dsr', 'dti']) {
    assert.ok(getBlockingReasonLabel(reason).length > 0);
    assert.ok(getImprovementTip(reason).length > 0);
  }
});

test('defense_fund_insurance_sets_deduction_to_zero_otherwise_deducts_once', () => {
  const withoutInsurance = calculateMortgageLimit(
    createInput({
      regionCode: SEOUL_GANGNAM,
      salePrice: 1_000_000_000,
      annualIncome: 200_000_000,
      hasDefenseFundInsurance: false,
    })
  );
  assert.equal(withoutInsurance.commitmentAmount, 400_000_000);
  assert.equal(withoutInsurance.defenseFundAmount, 55_000_000);
  assert.equal(withoutInsurance.netDisbursementAmount, 345_000_000);

  const withInsurance = calculateMortgageLimit(
    createInput({
      regionCode: SEOUL_GANGNAM,
      salePrice: 1_000_000_000,
      annualIncome: 200_000_000,
      hasDefenseFundInsurance: true,
    })
  );
  assert.equal(withInsurance.commitmentAmount, 400_000_000);
  assert.equal(withInsurance.defenseFundAmount, 0);
  assert.equal(withInsurance.netDisbursementAmount, 400_000_000);

  // 약정액이 방공제보다 작아도 실수령액은 0원 미만으로 내려가지 않는다.
  const tinyLoan = calculateMortgageLimit(
    createInput({
      regionCode: SEOUL_GANGNAM,
      salePrice: 100_000_000,
      annualIncome: 200_000_000,
      hasDefenseFundInsurance: false,
    })
  );
  assert.equal(tinyLoan.commitmentAmount, 40_000_000);
  assert.equal(tinyLoan.defenseFundAmount, 55_000_000);
  assert.equal(tinyLoan.netDisbursementAmount, 0);
});

test('collateral_value_overrides_sale_price_for_ltv_and_price_cap', () => {
  const result = calculateMortgageLimit(
    createInput({
      regionCode: INCHEON_YEONSU,
      salePrice: 1_400_000_000, // 매매가는 15억 이하이지만
      collateralValue: 1_600_000_000, // 담보 시가가 15억 초과 -> 상한 4억, LTV 70% = 11.2억
      ownedHouseCount: 0,
      annualIncome: 300_000_000,
    })
  );

  assert.equal(result.salePrice, 1_400_000_000);
  assert.equal(result.collateralValue, 1_600_000_000);
  assert.equal(result.ltvLimit, 1_120_000_000);
  assert.equal(result.priceCapLimit, 400_000_000);
  assert.equal(result.commitmentAmount, 400_000_000);
  assert.equal(result.blockingReason, 'price-cap');
});

test('overdraft_limit_full_amount_is_counted_as_60_month_credit_loan_in_dsr', () => {
  const overdraftLimit = 50_000_000;
  const fromOverdraft = calculateMortgageLimit(
    createInput({
      regionCode: BUSAN_HAEUNDAE,
      salePrice: 1_000_000_000,
      annualIncome: 80_000_000,
      overdraftLimit,
      existingLoans: [],
    })
  );

  const syntheticCreditLoan = {
    id: 'overdraft-limit',
    name: '마이너스통장 한도',
    loanType: 'credit',
    balance: overdraftLimit,
    annualRate: MORTGAGE_LIMIT_POLICY.overdraftAssumedAnnualRate,
    termMonths: 60,
    repaymentMethod: 'equal-payment',
    rateType: 'variable',
    regionType: 'none',
  };

  const directDsr = solveMaxPrincipalByDsr({
    annualIncome: 80_000_000,
    policyContext: {
      policyVersion: '2026-h2',
      lenderGroup: 'bank',
      existingLoans: [syntheticCreditLoan],
      newLoan: {
        id: 'new-mortgage',
        name: '신규 주택담보대출',
        loanType: 'mortgage',
        balance: 0,
        annualRate: 4.2,
        termMonths: 360,
        repaymentMethod: 'equal-payment',
        rateType: 'variable',
        regionType: 'local',
      },
    },
    existingLoans: [syntheticCreditLoan],
    newLoan: {
      id: 'new-mortgage',
      name: '신규 주택담보대출',
      loanType: 'mortgage',
      balance: 0,
      annualRate: 4.2,
      termMonths: 360,
      repaymentMethod: 'equal-payment',
      rateType: 'variable',
      regionType: 'local',
    },
  });

  assert.equal(fromOverdraft.dsrLimit, directDsr.principal);

  const withoutOverdraft = calculateMortgageLimit(
    createInput({
      regionCode: BUSAN_HAEUNDAE,
      salePrice: 1_000_000_000,
      annualIncome: 80_000_000,
      overdraftLimit: 0,
    })
  );
  assert.ok(fromOverdraft.dsrLimit < withoutOverdraft.dsrLimit);
});

test('dti_is_null_when_disabled_and_calculates_40_percent_limit_when_enabled', () => {
  const dtiOff = calculateMortgageLimit(
    createInput({
      regionCode: INCHEON_YEONSU,
      annualIncome: 80_000_000,
      useDti: false,
    })
  );
  assert.equal(dtiOff.dtiLimit, null);

  const creditLoan = {
    id: 'existing-1',
    name: '보유 신용대출',
    loanType: 'credit',
    balance: 40_000_000,
    annualRate: 5.0,
    termMonths: 60,
    repaymentMethod: 'equal-payment',
    rateType: 'variable',
    regionType: 'none',
  };

  const dtiOn = calculateMortgageLimit(
    createInput({
      regionCode: INCHEON_YEONSU,
      salePrice: 1_500_000_000,
      annualIncome: 80_000_000,
      existingLoans: [creditLoan],
      useDti: true,
    })
  );

  assert.notEqual(dtiOn.dtiLimit, null);
  // DTI는 스트레스 금리를 더하지 않고 신용대출 원금을 빼지 않고 이자(200만원)만 빼므로
  // 변동금리 스트레스(+3%p) + 60개월 원리금을 빼는 DSR 한도보다 크다.
  assert.ok(dtiOn.dtiLimit > dtiOn.dsrLimit);

  // 고정금리(스트레스 금리 0%p) + 기존 대출 없음이면 DSR 40%와 DTI 40%가 일치한다.
  const fixedNoDebt = calculateMortgageLimit(
    createInput({
      regionCode: INCHEON_YEONSU,
      salePrice: 1_500_000_000,
      annualIncome: 80_000_000,
      rateType: 'fixed',
      useDti: true,
    })
  );
  assert.equal(fixedNoDebt.appliedStressRate, 0);
  assert.equal(fixedNoDebt.dtiLimit, fixedNoDebt.dsrLimit);
});

test('senior_debt_reduces_ltv_limit_and_first_month_payment_matches_loan_calculator', () => {
  const result = calculateMortgageLimit(
    createInput({
      regionCode: SEOUL_GANGNAM,
      salePrice: 1_000_000_000,
      annualIncome: 200_000_000,
      seniorDebt: 100_000_000,
      repaymentMethod: 'equal-principal',
    })
  );

  assert.equal(result.ltvLimit, 300_000_000);
  assert.equal(result.commitmentAmount, 300_000_000);
  assert.equal(
    result.firstMonthPayment,
    calculateLoan(300_000_000, 4.2, 360, 'equal-principal', false)
      .monthlyPayment
  );
});

test('outdated_policy_date_sets_is_outdated_flag_and_invalid_region_throws', () => {
  const outdated = calculateMortgageLimit(
    createInput({ asOfDate: '2027-07-01' })
  );
  assert.equal(outdated.policySelection.isOutdated, true);
  assert.equal(outdated.policySelection.preset.version, '2027-h1');

  assert.throws(
    () => calculateMortgageLimit(createInput({ regionCode: '99999' })),
    RangeError
  );
});

test('handoff_url_never_contains_amounts_income_loans_or_overdraft_and_keeps_region_flags', () => {
  const result = calculateMortgageLimit(
    createInput({
      regionCode: SEOUL_GANGNAM,
      salePrice: 900_000_000,
      ownedHouseCount: 0,
      isFirstTime: true,
      annualIncome: 75_000_000,
      overdraftLimit: 30_000_000,
      hasDefenseFundInsurance: false,
    })
  );

  const href = buildHomeBuyingFundsHandoffPath({
    salePrice: result.salePrice,
    regionCode: result.regionCode,
    ownedHouseCount: 0,
    isFirstTime: true,
    region: result.region,
    commitmentAmount: result.commitmentAmount,
    defenseFundAmount: result.defenseFundAmount,
    hasDefenseFundInsurance: false,
  });

  const url = new URL(href, 'https://www.zento.kr');
  assert.equal(url.pathname, '/tools/home-buying-funds-calculator');
  assert.equal(url.searchParams.get('regionCode'), SEOUL_GANGNAM);
  assert.equal(url.searchParams.get('ownedHouseCount'), '0');
  assert.equal(url.searchParams.get('isFirstTime'), 'true');
  assert.equal(url.searchParams.get('isAdjustedArea'), 'true');
  assert.equal(url.searchParams.get('regionalType'), 'seoul');
  assert.equal(url.searchParams.get('hasDefenseFund'), 'true');

  assert.equal(url.searchParams.has('salePrice'), false);
  assert.equal(url.searchParams.has('loanAmount'), false);
  assert.equal(url.searchParams.has('manualDefenseFundAmount'), false);
  assert.equal(url.searchParams.has('annualIncome'), false);
  assert.equal(url.searchParams.has('income'), false);
  assert.equal(url.searchParams.has('existingLoans'), false);
  assert.equal(url.searchParams.has('overdraftLimit'), false);

  const insuredHref = buildHomeBuyingFundsHandoffPath({
    regionCode: result.regionCode,
    ownedHouseCount: 0,
    isFirstTime: true,
    region: result.region,
    defenseFundAmount: result.defenseFundAmount,
    hasDefenseFundInsurance: true,
  });
  const insuredUrl = new URL(insuredHref, 'https://www.zento.kr');
  assert.equal(insuredUrl.searchParams.get('hasDefenseFund'), 'false');
});

test('custom_ltv_percent_overrides_statutory_ratio_for_policy_loans', () => {
  const result = calculateMortgageLimit(
    createInput({
      regionCode: SEOUL_GANGNAM,
      salePrice: 500_000_000,
      ownedHouseCount: 0,
      isFirstTime: false,
      annualIncome: 150_000_000,
      customLtvPercent: 80,
    })
  );

  assert.equal(result.isCustomLtv, true);
  assert.equal(result.ltvRatio, 0.8);
  assert.equal(result.ltvLabel, '직접 설정 80%');
  assert.equal(result.ltvLimit, 400_000_000);
  assert.equal(result.commitmentAmount, 400_000_000);
  assert.equal(result.blockingReason, 'ltv');
});

test('dti_income_criterion_disables_dsr_and_price_cap_by_default_and_uses_dti_limit_percent', () => {
  const policyLoan = calculateMortgageLimit(
    createInput({
      regionCode: SEOUL_GANGNAM,
      salePrice: 600_000_000,
      ownedHouseCount: 0,
      isFirstTime: true,
      annualIncome: 60_000_000,
      newLoanRate: 3.5,
      rateType: 'fixed',
      customLtvPercent: 80,
      incomeCriterion: 'dti',
      dtiLimitPercent: 60,
    })
  );

  assert.equal(policyLoan.incomeCriterion, 'dti');
  assert.equal(policyLoan.dsrLimit, null);
  assert.equal(policyLoan.priceCapLimit, null);
  assert.equal(policyLoan.priceCapApplied, false);
  assert.equal(policyLoan.dtiLimitPercent, 60);
  assert.equal(policyLoan.appliedStressRate, 0);
  assert.equal(policyLoan.ltvLimit, 480_000_000);
  assert.notEqual(policyLoan.dtiLimit, null);
  assert.ok(policyLoan.dtiLimit > 480_000_000);
  assert.equal(policyLoan.commitmentAmount, 480_000_000);
  assert.equal(policyLoan.blockingReason, 'ltv');

  // 연소득이 낮아 DTI 60%가 막는 경우 라벨과 팁에 60%가 반영된다.
  const dtiBlocked = calculateMortgageLimit(
    createInput({
      regionCode: SEOUL_GANGNAM,
      salePrice: 900_000_000,
      annualIncome: 40_000_000,
      newLoanRate: 4.0,
      customLtvPercent: 80,
      incomeCriterion: 'dti',
      dtiLimitPercent: 60,
    })
  );

  assert.equal(dtiBlocked.blockingReason, 'dti');
  assert.equal(dtiBlocked.commitmentAmount, dtiBlocked.dtiLimit);
  assert.equal(
    getBlockingReasonLabel('dti', {
      dtiLimitPercent: dtiBlocked.dtiLimitPercent,
    }),
    'DTI 60% 한도'
  );
  assert.match(dtiBlocked.improvementTip, /DTI 60%/);

  // 정책대출(DTI) 모드에서도 applyPriceCap=true로 명시하면 총액 상한을 적용한다.
  const withCap = calculateMortgageLimit(
    createInput({
      regionCode: SEOUL_GANGNAM,
      salePrice: 1_000_000_000,
      annualIncome: 200_000_000,
      customLtvPercent: 80,
      incomeCriterion: 'dti',
      dtiLimitPercent: 60,
      applyPriceCap: true,
    })
  );

  assert.equal(withCap.priceCapApplied, true);
  assert.equal(withCap.priceCapLimit, 600_000_000);
  assert.equal(withCap.commitmentAmount, 600_000_000);
  assert.equal(withCap.blockingReason, 'price-cap');
});

test('all_equal_lowest_active_limits_are_identified_before_display_rounding', () => {
  const result = calculateMortgageLimit(
    createInput({ salePrice: 1500000000, annualIncome: 300000000 })
  );
  assert.deepEqual(result.bindingReasons, ['ltv', 'price-cap']);
});
test('loan_estimate_never_exceeds_an_active_limit_or_yields_negative_proceeds', () => {
  for (let i = 1; i <= 50; i++) {
    const result = calculateMortgageLimit(
      createInput({
        salePrice: i * 60000000,
        annualIncome: (51 - i) * 5000000,
        useDti: i % 2 === 0,
        regionCode: i % 3 ? SEOUL_GANGNAM : BUSAN_HAEUNDAE,
      })
    );
    const amounts = [
      result.ltvLimit,
      result.priceCapLimit,
      result.dsrLimit,
      result.dtiLimit,
    ].filter(x => x !== null);
    assert.equal(result.commitmentAmount, Math.min(...amounts));
    assert.ok(
      result.netDisbursementAmount >= 0 &&
        result.netDisbursementAmount <= result.commitmentAmount
    );
  }
});

test('mortgage_rules_start_on_the_verified_effective_date', () => {
  const observed = ['2025-10-15', '2025-10-16'].map(
    asOfDate => calculateMortgageLimit(createInput({ asOfDate })).policyVerified
  );
  assert.deepEqual(observed, [false, true]);
});

test('mortgage_policy_records_cover_every_price_and_have_dated_sources', () => {
  let previous = '';
  for (const policy of MORTGAGE_POLICY_PERIODS) {
    assert.ok(previous < policy.effectiveFrom);
    assert.ok(policy.checkedAt <= policy.reviewBy);
    assert.ok(policy.sources.length > 0);
    let max = 0;
    for (const tier of policy.priceCapTiers) {
      assert.ok(tier.maxCollateralValue > max);
      max = tier.maxCollateralValue;
    }
    assert.equal(max, Infinity);
    previous = policy.effectiveFrom;
  }
});
