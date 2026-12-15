'use client';

import * as React from 'react';
import {
  ArrowLeft,
  CheckCircle2,
  FlaskConical,
  Printer,
  RotateCcw,
} from 'lucide-react';
import { readCalculatorSession } from '@/modules/calculator-session/client';
import { CALCULATOR_TOOL_LABELS } from '@/modules/calculator-session/public';
import { listRegionOptions } from '@/modules/housing-region/public';
import type {
  DsrLoanInput,
  DsrRateType,
} from '@/modules/tools/dsr-calculator/public';
import type { RepaymentMethod } from '@/modules/tools/loan-calculator/public';
import { consumeHandoff } from '@/shared/client/session-handoff';
import {
  formatCurrencyToKoreanUnits,
  formatNumberWithCommas,
  parseWonAmount,
} from '@/shared/domain/money-formatting';
import { Badge } from '@/shared/ui/badge';
import { Button } from '@/shared/ui/button';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/shared/ui/card';
import { Input } from '@/shared/ui/input';
import { Label } from '@/shared/ui/label';
import { Separator } from '@/shared/ui/separator';
import { WonInput } from '@/shared/ui/won-input';
import type {
  InflowTiming,
  PreCalcNoticeId,
} from '../domain/pre-calc-notices.ts';
import {
  SAMPLE_FEASIBILITY_INPUT,
  calculatePurchaseReport,
  type DebtStatus,
  type PurchaseReportInput,
} from '../domain/report.ts';
import { CostBreakdownList } from '../ui/CostBreakdownList.tsx';
import {
  FinancialStepProgress,
  type FinancialStepId,
  type FinancialStepItem,
} from '../ui/FinancialStepProgress.tsx';
import { PreCalcNoticePanel } from '../ui/PreCalcNoticePanel.tsx';
import { PurchaseReportSummary } from '../ui/PurchaseReportSummary.tsx';
import { ScenarioComparisonTable } from '../ui/ScenarioComparisonTable.tsx';

const REGION_OPTIONS = listRegionOptions();

const STEP_DEFINITIONS: ReadonlyArray<{
  id: FinancialStepId;
  accessibleLabel: string;
  shortTitle: string;
  subtitle: string;
}> = [
  {
    id: 1,
    accessibleLabel: '1. 집·계약',
    shortTitle: '집·계약',
    subtitle: '지역·매수가',
  },
  {
    id: 2,
    accessibleLabel: '2. 현금·일정',
    shortTitle: '현금·일정',
    subtitle: '보유현금·유입',
  },
  {
    id: 3,
    accessibleLabel: '3. 소득·빚',
    shortTitle: '소득·빚',
    subtitle: '연소득·부채',
  },
  {
    id: 4,
    accessibleLabel: '4. 신규 대출',
    shortTitle: '신규 대출',
    subtitle: '원금·금리',
  },
  {
    id: 5,
    accessibleLabel: '5. 생활·입주',
    shortTitle: '생활·입주',
    subtitle: '생활비·관리비',
  },
];

type StepId = FinancialStepId;

interface SessionImportSuggestion {
  sourceLabels: string[];
  annualIncomeWon?: number;
  purchasePriceWon?: number;
  regionCode?: string;
  annualRate?: number;
  termMonths?: number;
  repaymentMethod?: RepaymentMethod;
}

function createBlankInput(): PurchaseReportInput {
  return {
    regionCode: '28185',
    exclusiveAreaM2: 84,
    purchasePriceWon: 600_000_000,
    collateralValueWon: 600_000_000,
    collateralConfirmed: false,
    standardPriceWon: 420_000_000,
    priceSourceLabel: '직접 입력 (기본 예시 6억 원)',
    priceModified: false,
    isSampleData: false,
    ownedHouseCount: 0,
    isFirstTime: false,
    acquisitionTaxReliefType: 'none',
    applicationDate: '2026-12-15',

    heldCashWon: 0,
    emergencyFundWon: 0,
    paidDownPaymentWon: 0,
    expectedInflowWon: 0,
    inflowTiming: 'before-balance',

    annualIncomeWon: null,
    monthlyNetIncomeWon: null,
    debtStatus: 'unanswered',
    existingLoans: [],
    existingMonthlyDebtPaymentWon: 0,
    overdraftLimitWon: 0,

    desiredLoanWon: 350_000_000,
    newLoanRate: 4.0,
    loanRateConfirmed: false,
    rateType: 'variable',
    termMonths: 360,
    repaymentMethod: 'equal-payment',
    seniorDebtWon: 0,
    hasDefenseFundInsurance: false,

    monthlyLivingCostWon: null,
    housingFixedCostWon: 0,
    managementFeeSource: 'none',
    monthlySavingsGoalWon: 300_000,
    cleaningFeePreset: 'basic',
    movingFeePreset: 'medium',
    interiorFeePreset: 'none',
    manualManagementDepositWon: 0,
    moveInCostsEstimated: true,
  };
}

function findSidoForDistrict(districtCode: string): string {
  const matched = REGION_OPTIONS.find(sido =>
    sido.districts.some(district => district.code === districtCode)
  );
  return matched?.code ?? REGION_OPTIONS[0]?.code ?? '11';
}

export function PurchaseReportWorkspace() {
  const [input, setInput] =
    React.useState<PurchaseReportInput>(createBlankInput);
  const [activeStep, setActiveStep] = React.useState<StepId>(1);
  const [showCrisis, setShowCrisis] = React.useState(false);
  const [sampleCaseLoaded, setSampleCaseLoaded] = React.useState(false);
  const [handoffImported, setHandoffImported] = React.useState(false);
  const [formVersion, setFormVersion] = React.useState(0);
  const [sessionSuggestion, setSessionSuggestion] =
    React.useState<SessionImportSuggestion | null>(null);
  const [existingDebtBalanceText, setExistingDebtBalanceText] =
    React.useState('');
  const [existingDebtMonthlyText, setExistingDebtMonthlyText] =
    React.useState('');
  const [existingDebtRateText, setExistingDebtRateText] = React.useState('4.5');

  const inputSectionRef = React.useRef<HTMLDivElement | null>(null);

  React.useEffect(() => {
    const handoff = consumeHandoff('zento:apartment-report-handoff:v1');
    if (handoff) {
      setHandoffImported(true);
      setInput(prev => ({
        ...prev,
        ...(handoff.complexName ? { complexName: handoff.complexName } : {}),
        ...(handoff.address ? { address: handoff.address } : {}),
        regionCode: handoff.regionCode,
        exclusiveAreaM2: handoff.exclusiveAreaM2 ?? prev.exclusiveAreaM2,
        purchasePriceWon: handoff.purchasePriceWon,
        collateralValueWon: handoff.purchasePriceWon,
        standardPriceWon: Math.round(handoff.purchasePriceWon * 0.7),
        priceSourceLabel: handoff.priceSourceLabel,
        priceModified: handoff.priceModified,
        isSampleData: handoff.isSampleData,
        ownedHouseCount: handoff.ownedHouseCount ?? prev.ownedHouseCount,
        isFirstTime: handoff.isFirstTime ?? prev.isFirstTime,
        acquisitionTaxReliefType: handoff.isFirstTime ? 'first-time' : 'none',
        desiredLoanWon: handoff.desiredLoanWon ?? prev.desiredLoanWon,
        newLoanRate: handoff.annualRate ?? prev.newLoanRate,
        termMonths: handoff.termMonths ?? prev.termMonths,
        repaymentMethod: handoff.repaymentMethod ?? prev.repaymentMethod,
        ...(handoff.estimatedMonthlyManagementFeeWon !== undefined
          ? {
              housingFixedCostWon: handoff.estimatedMonthlyManagementFeeWon,
              managementFeeSource: 'complex-reference' as const,
              managementFeeReferenceMonth: handoff.managementFeeReferenceMonth,
            }
          : {}),
      }));
      setActiveStep(2);
      setFormVersion(prev => prev + 1);
    }

    const session = readCalculatorSession();
    const shared = session.shared;
    const sources = new Set<string>();
    const suggestion: SessionImportSuggestion = { sourceLabels: [] };

    const incomeEntry = shared['loan.dsr.annualIncomeWon'];
    if (incomeEntry && incomeEntry.value > 0) {
      suggestion.annualIncomeWon = incomeEntry.value;
      sources.add(CALCULATOR_TOOL_LABELS[incomeEntry.sourceTool]);
    }
    const priceEntry = shared['purchase.priceWon'];
    if (!handoff && priceEntry && priceEntry.value > 0) {
      suggestion.purchasePriceWon = priceEntry.value;
      sources.add(CALCULATOR_TOOL_LABELS[priceEntry.sourceTool]);
    }
    const regionEntry = shared['purchase.regionCode'];
    if (!handoff && regionEntry && regionEntry.value) {
      suggestion.regionCode = regionEntry.value;
      sources.add(CALCULATOR_TOOL_LABELS[regionEntry.sourceTool]);
    }
    const rateEntry = shared['loan.newMortgage.annualRate'];
    if (!handoff && rateEntry && rateEntry.value > 0) {
      suggestion.annualRate = rateEntry.value;
      sources.add(CALCULATOR_TOOL_LABELS[rateEntry.sourceTool]);
    }

    if (sources.size > 0) {
      suggestion.sourceLabels = [...sources];
      setSessionSuggestion(suggestion);
    }
  }, []);

  const report = React.useMemo(() => calculatePurchaseReport(input), [input]);
  const base = report.scenarios.base;

  const jumpToStep = (step: StepId) => {
    setActiveStep(step);
    inputSectionRef.current?.scrollIntoView({
      behavior: 'smooth',
      block: 'start',
    });
  };

  const handleNoticeAction = (id: PreCalcNoticeId) => {
    switch (id) {
      case 'collateral-and-rate':
        jumpToStep(1);
        return;
      case 'policy-scope':
        jumpToStep(1);
        return;
      case 'inflow-timing':
        jumpToStep(2);
        return;
      case 'estimated-costs':
        jumpToStep(5);
        return;
    }
  };

  const handleApplySessionSuggestion = () => {
    if (!sessionSuggestion) return;

    setInput(prev => ({
      ...prev,
      ...(sessionSuggestion.annualIncomeWon !== undefined
        ? { annualIncomeWon: sessionSuggestion.annualIncomeWon }
        : {}),
      ...(sessionSuggestion.purchasePriceWon !== undefined
        ? {
            purchasePriceWon: sessionSuggestion.purchasePriceWon,
            collateralValueWon: sessionSuggestion.purchasePriceWon,
            standardPriceWon: Math.round(
              sessionSuggestion.purchasePriceWon * 0.7
            ),
            priceSourceLabel: `다른 계산기에서 불러옴 (${sessionSuggestion.sourceLabels.join(', ')})`,
          }
        : {}),
      ...(sessionSuggestion.regionCode
        ? { regionCode: sessionSuggestion.regionCode }
        : {}),
      ...(sessionSuggestion.annualRate !== undefined
        ? { newLoanRate: sessionSuggestion.annualRate }
        : {}),
    }));
    setSessionSuggestion(null);
    setFormVersion(prev => prev + 1);
  };

  const handleLoadSampleCase = () => {
    setSampleCaseLoaded(true);
    setInput(SAMPLE_FEASIBILITY_INPUT);
    setExistingDebtBalanceText('');
    setExistingDebtMonthlyText('');
    setFormVersion(prev => prev + 1);
  };

  const handleResetInputs = () => {
    setSampleCaseLoaded(false);
    setHandoffImported(false);
    setInput(createBlankInput());
    setExistingDebtBalanceText('');
    setExistingDebtMonthlyText('');
    setActiveStep(1);
    setFormVersion(prev => prev + 1);
  };

  const handleBackToExplore = () => {
    if (
      typeof window !== 'undefined' &&
      document.referrer.includes('/home-buying/apartments') &&
      window.history.length > 1
    ) {
      window.history.back();
      return;
    }
    window.location.assign('/home-buying/apartments');
  };

  const updateWonField = (
    field: keyof PurchaseReportInput,
    rawValue: string
  ) => {
    const parsed = parseWonAmount(rawValue);
    if (parsed !== null) {
      setInput(prev => ({
        ...prev,
        [field]: parsed,
      }));
    } else if (rawValue.trim() === '') {
      setInput(prev => ({
        ...prev,
        [field]:
          field === 'annualIncomeWon' ||
          field === 'monthlyNetIncomeWon' ||
          field === 'monthlyLivingCostWon'
            ? null
            : 0,
      }));
    }
  };

  const updateExistingLoanSummary = (
    balanceRaw: string,
    monthlyRaw: string,
    rateRaw: string
  ) => {
    const balance = parseWonAmount(balanceRaw) ?? 0;
    const monthly = parseWonAmount(monthlyRaw) ?? 0;
    const rate = Math.max(0, Number.parseFloat(rateRaw) || 4.5);

    const nextLoans: DsrLoanInput[] =
      balance > 0
        ? [
            {
              id: 'existing-loan-1',
              name: '기존 보유 대출',
              loanType: 'credit',
              balance,
              annualRate: rate,
              termMonths: 60,
              repaymentMethod: 'equal-payment',
              rateType: 'variable',
              regionType: 'none',
            },
          ]
        : [];

    setInput(prev => ({
      ...prev,
      existingLoans: nextLoans,
      existingMonthlyDebtPaymentWon: monthly,
    }));
  };

  const activeSidoCode = findSidoForDistrict(input.regionCode);
  const activeSido = REGION_OPTIONS.find(item => item.code === activeSidoCode);
  const stepItems: FinancialStepItem[] = STEP_DEFINITIONS.map(step => {
    let completed = false;
    switch (step.id) {
      case 1:
        completed = input.purchasePriceWon > 0 && Boolean(input.regionCode);
        break;
      case 2:
        completed = input.heldCashWon > 0 || input.paidDownPaymentWon > 0;
        break;
      case 3:
        completed =
          input.annualIncomeWon !== null &&
          input.monthlyNetIncomeWon !== null &&
          input.debtStatus !== 'unanswered';
        break;
      case 4:
        completed = input.desiredLoanWon > 0 && input.newLoanRate > 0;
        break;
      case 5:
        completed = input.monthlyLivingCostWon !== null;
        break;
    }

    return {
      ...step,
      completed,
    };
  });

  return (
    <div className="mx-auto max-w-[72rem] space-y-6 px-4 py-6 sm:px-6 lg:py-8">
      {/* 상단 액션 바 */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between print:hidden">
        <div className="flex flex-wrap items-center gap-2">
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={handleBackToExplore}
          >
            <ArrowLeft aria-hidden="true" className="size-4" />
            단지 탐색으로 돌아가기
          </Button>
          <Button
            type="button"
            variant="secondary"
            size="sm"
            onClick={handleLoadSampleCase}
          >
            <FlaskConical aria-hidden="true" className="size-4" />
            가상 사례로 체험하기 (6억 사례)
          </Button>
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={handleResetInputs}
          >
            <RotateCcw aria-hidden="true" className="size-4" />
            입력 초기화
          </Button>
        </div>

        <Button
          type="button"
          variant="dark"
          size="sm"
          onClick={() => window.print()}
        >
          <Printer aria-hidden="true" className="size-4" />
          리포트 인쇄하기
        </Button>
      </div>

      {/* 안내 배너 */}
      {sampleCaseLoaded ? (
        <div
          role="note"
          className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-beige-deep bg-cream px-4 py-2.5 text-xs font-medium text-foreground"
        >
          <span>
            타당성 조사 가상 사례(인천 연수구 6억 · 대출 4억 · 현금 2.3억)가
            적용 중입니다. 각 입력값을 자유롭게 고쳐 보세요.
          </span>
          <Badge variant="cream">예시 조건 적용 중</Badge>
        </div>
      ) : handoffImported ? (
        <div
          role="note"
          className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-hairline-soft bg-cream-soft px-4 py-2.5 text-xs text-foreground"
        >
          <span>
            방금 탐색한 단지·가격 조건을 불러왔습니다. 보유 현금·소득·생활비를
            입력하면 개인 맞춤 리포트가 즉시 갱신됩니다.
          </span>
          <Badge variant="outline">탐색 조건 이어받음</Badge>
        </div>
      ) : null}

      {sessionSuggestion ? (
        <div
          role="region"
          aria-label="다른 계산기 입력값 불러오기 제안"
          className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-hairline-soft bg-surface px-4 py-3 text-xs print:hidden"
        >
          <div>
            <p className="font-semibold text-foreground">
              같은 탭의 다른 계산기({sessionSuggestion.sourceLabels.join(', ')})
              입력값이 있어요.
            </p>
            <p className="text-muted-foreground">
              원하실 때만 반영하며, 이미 수정한 값은 자동으로 덮어쓰지 않습니다.
            </p>
          </div>
          <div className="flex gap-2">
            <Button
              type="button"
              size="xs"
              variant="outline"
              onClick={() => setSessionSuggestion(null)}
            >
              닫기
            </Button>
            <Button
              type="button"
              size="xs"
              onClick={handleApplySessionSuggestion}
            >
              불러와 적용하기
            </Button>
          </div>
        </div>
      ) : null}

      {/* 단계별 재무 입력 카드 */}
      <Card ref={inputSectionRef} className="print:hidden">
        <CardHeader className="pb-3">
          <CardTitle className="text-lg">
            내 자금 조건 입력 (5단계 · 브라우저 안에서만 계산)
          </CardTitle>
          <CardDescription>
            한 번에 모든 항목을 입력하지 않아도 됩니다. 입력한 내용부터 즉시
            리포트에 반영되며 서버나 주소창으로 전송되지 않습니다.
          </CardDescription>
          <FinancialStepProgress
            steps={stepItems}
            activeStep={activeStep}
            onSelectStep={setActiveStep}
          />
        </CardHeader>

        <CardContent className="space-y-4">
          {activeStep === 1 ? (
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="report-sido">시·도</Label>
                <select
                  id="report-sido"
                  value={activeSidoCode}
                  onChange={event => {
                    const nextSido = REGION_OPTIONS.find(
                      item => item.code === event.target.value
                    );
                    if (nextSido?.districts[0]) {
                      setInput(prev => ({
                        ...prev,
                        regionCode: nextSido.districts[0].code,
                      }));
                    }
                  }}
                  className="flex h-11 w-full rounded-md border border-input bg-canvas px-3 text-sm"
                >
                  {REGION_OPTIONS.map(sido => (
                    <option key={sido.code} value={sido.code}>
                      {sido.name}
                    </option>
                  ))}
                </select>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="report-district">시·군·구</Label>
                <select
                  id="report-district"
                  value={input.regionCode}
                  onChange={event =>
                    setInput(prev => ({
                      ...prev,
                      regionCode: event.target.value,
                    }))
                  }
                  className="flex h-11 w-full rounded-md border border-input bg-canvas px-3 text-sm"
                >
                  {(activeSido?.districts ?? []).map(district => (
                    <option key={district.code} value={district.code}>
                      {district.name}
                    </option>
                  ))}
                </select>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="report-purchase-price">
                  매수 희망 가격 (원)
                </Label>
                <WonInput
                  key={`price-${formVersion}`}
                  id="report-purchase-price"
                  defaultValue={
                    input.purchasePriceWon > 0
                      ? formatNumberWithCommas(input.purchasePriceWon)
                      : ''
                  }
                  onInput={event => {
                    const parsed = parseWonAmount(event.currentTarget.value);
                    if (parsed !== null) {
                      setInput(prev => ({
                        ...prev,
                        purchasePriceWon: parsed,
                        priceModified: true,
                        priceSourceLabel: '리포트에서 직접 수정함',
                      }));
                    }
                  }}
                />
                <p className="text-xs text-muted-foreground">
                  {formatCurrencyToKoreanUnits(input.purchasePriceWon)}
                </p>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="report-collateral-value">
                  담보평가액 (원 · 모르면 매수가와 동일)
                </Label>
                <WonInput
                  key={`collateral-${formVersion}`}
                  id="report-collateral-value"
                  defaultValue={
                    input.collateralValueWon > 0
                      ? formatNumberWithCommas(input.collateralValueWon)
                      : ''
                  }
                  onInput={event =>
                    updateWonField(
                      'collateralValueWon',
                      event.currentTarget.value
                    )
                  }
                />
                <label className="flex items-center gap-2 text-xs text-muted-foreground">
                  <input
                    type="checkbox"
                    checked={input.collateralConfirmed}
                    onChange={event =>
                      setInput(prev => ({
                        ...prev,
                        collateralConfirmed: event.target.checked,
                      }))
                    }
                  />
                  은행 담보평가액(KB시세 등)을 직접 확인했어요
                </label>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="report-house-count">현재 보유 주택 수</Label>
                <select
                  id="report-house-count"
                  value={input.ownedHouseCount}
                  onChange={event =>
                    setInput(prev => ({
                      ...prev,
                      ownedHouseCount: Number(event.target.value),
                    }))
                  }
                  className="flex h-11 w-full rounded-md border border-input bg-canvas px-3 text-sm"
                >
                  <option value={0}>무주택 (0채)</option>
                  <option value={1}>1주택 보유</option>
                  <option value={2}>2주택 이상</option>
                </select>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="report-application-date">
                  대출 신청 예정일 (정책 기준일)
                </Label>
                <Input
                  id="report-application-date"
                  type="date"
                  value={input.applicationDate}
                  onChange={event =>
                    setInput(prev => ({
                      ...prev,
                      applicationDate: event.target.value,
                    }))
                  }
                />
                <p className="text-xs text-muted-foreground">
                  현재 DSR 기준은 2026-12-31까지 확인되어 있으며, 2027년 이후
                  날짜는 한도 판정을 보류합니다.
                </p>
              </div>
            </div>
          ) : null}

          {activeStep === 2 ? (
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="report-held-cash">
                  오늘 보유 현금·예적금 (원)
                </Label>
                <WonInput
                  key={`held-${formVersion}`}
                  id="report-held-cash"
                  defaultValue={
                    input.heldCashWon > 0
                      ? formatNumberWithCommas(input.heldCashWon)
                      : ''
                  }
                  onInput={event =>
                    updateWonField('heldCashWon', event.currentTarget.value)
                  }
                  placeholder="예: 230,000,000"
                />
                <p className="text-xs text-muted-foreground">
                  {formatCurrencyToKoreanUnits(input.heldCashWon)}
                </p>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="report-emergency-fund">
                  남겨둘 현금 비상금 (원)
                </Label>
                <WonInput
                  key={`emerg-${formVersion}`}
                  id="report-emergency-fund"
                  defaultValue={
                    input.emergencyFundWon > 0
                      ? formatNumberWithCommas(input.emergencyFundWon)
                      : ''
                  }
                  onInput={event =>
                    updateWonField(
                      'emergencyFundWon',
                      event.currentTarget.value
                    )
                  }
                  placeholder="예: 20,000,000"
                />
                <p className="text-xs text-muted-foreground">
                  비상금은 가용 현금에서 제외하고 지킵니다 (부대비용 예비비와
                  별도).
                </p>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="report-expected-inflow">
                  반환 보증금·매각 순대금 예정액 (원)
                </Label>
                <WonInput
                  key={`inflow-${formVersion}`}
                  id="report-expected-inflow"
                  defaultValue={
                    input.expectedInflowWon > 0
                      ? formatNumberWithCommas(input.expectedInflowWon)
                      : ''
                  }
                  onInput={event =>
                    updateWonField(
                      'expectedInflowWon',
                      event.currentTarget.value
                    )
                  }
                  placeholder="없으면 비워두기"
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="report-inflow-timing">
                  예정 자금 입금 시점
                </Label>
                <select
                  id="report-inflow-timing"
                  value={input.inflowTiming}
                  onChange={event =>
                    setInput(prev => ({
                      ...prev,
                      inflowTiming: event.target.value as InflowTiming,
                    }))
                  }
                  className="flex h-11 w-full rounded-md border border-input bg-canvas px-3 text-sm"
                >
                  <option value="before-balance">잔금일 이전 수령 확정</option>
                  <option value="same-day-unknown">
                    잔금일 당일 수령 (입금 순서 미확인)
                  </option>
                  <option value="after-balance">잔금일 이후 수령 예정</option>
                </select>
                <p className="text-xs text-muted-foreground">
                  입금 순서가 불분명하거나 잔금 이후 수령 자금은 가용 현금에
                  앞당겨 더하지 않습니다.
                </p>
              </div>
            </div>
          ) : null}

          {activeStep === 3 ? (
            <div className="space-y-4">
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <Label htmlFor="report-annual-income">
                    심사용 연소득 (세전 원)
                  </Label>
                  <WonInput
                    key={`annual-${formVersion}`}
                    id="report-annual-income"
                    defaultValue={
                      input.annualIncomeWon !== null
                        ? formatNumberWithCommas(input.annualIncomeWon)
                        : ''
                    }
                    onInput={event =>
                      updateWonField(
                        'annualIncomeWon',
                        event.currentTarget.value
                      )
                    }
                    placeholder="예: 90,000,000"
                  />
                  <p className="text-xs text-muted-foreground">
                    {input.annualIncomeWon !== null
                      ? formatCurrencyToKoreanUnits(input.annualIncomeWon)
                      : '미입력 (DSR 한도 계산에 필요)'}
                  </p>
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="report-net-income">
                    가구 월 실수령액 (세후 원)
                  </Label>
                  <WonInput
                    key={`net-${formVersion}`}
                    id="report-net-income"
                    defaultValue={
                      input.monthlyNetIncomeWon !== null
                        ? formatNumberWithCommas(input.monthlyNetIncomeWon)
                        : ''
                    }
                    onInput={event =>
                      updateWonField(
                        'monthlyNetIncomeWon',
                        event.currentTarget.value
                      )
                    }
                    placeholder="예: 5,500,000"
                  />
                  <p className="text-xs text-muted-foreground">
                    {input.monthlyNetIncomeWon !== null
                      ? formatCurrencyToKoreanUnits(input.monthlyNetIncomeWon)
                      : '미입력 (월 여유 계산에 필요)'}
                  </p>
                </div>
              </div>

              <div className="space-y-2">
                <Label htmlFor="report-debt-status">기존 대출 보유 여부</Label>
                <select
                  id="report-debt-status"
                  value={input.debtStatus}
                  onChange={event =>
                    setInput(prev => ({
                      ...prev,
                      debtStatus: event.target.value as DebtStatus,
                    }))
                  }
                  className="flex h-11 w-full rounded-md border border-input bg-canvas px-3 text-sm sm:w-72"
                >
                  <option value="unanswered">아직 확인 전 (미응답)</option>
                  <option value="none">기존 대출 없음 (0원)</option>
                  <option value="has-debt">기존 대출 있음</option>
                </select>
                <p className="text-xs text-muted-foreground">
                  ‘미응답’과 ‘기존 대출 없음’을 구분합니다. 미응답 상태에서는
                  충족 판정을 확정하지 않아요.
                </p>
              </div>

              {input.debtStatus === 'has-debt' ? (
                <div className="grid gap-4 rounded-lg border border-hairline-soft bg-surface p-4 sm:grid-cols-3">
                  <div className="space-y-1.5">
                    <Label htmlFor="report-debt-balance">
                      기존 대출 잔액 합계 (원)
                    </Label>
                    <WonInput
                      key={`debt-balance-${input.debtStatus}-${formVersion}`}
                      id="report-debt-balance"
                      defaultValue={existingDebtBalanceText}
                      onInput={event => {
                        const raw = event.currentTarget.value;
                        setExistingDebtBalanceText(raw);
                        updateExistingLoanSummary(
                          raw,
                          existingDebtMonthlyText,
                          existingDebtRateText
                        );
                      }}
                      placeholder="예: 30,000,000"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="report-debt-monthly">
                      실제 월 상환액 합계 (원)
                    </Label>
                    <WonInput
                      key={`debt-monthly-${input.debtStatus}-${formVersion}`}
                      id="report-debt-monthly"
                      defaultValue={existingDebtMonthlyText}
                      onInput={event => {
                        const raw = event.currentTarget.value;
                        setExistingDebtMonthlyText(raw);
                        updateExistingLoanSummary(
                          existingDebtBalanceText,
                          raw,
                          existingDebtRateText
                        );
                      }}
                      placeholder="예: 550,000"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="report-debt-rate">평균 연 금리 (%)</Label>
                    <Input
                      id="report-debt-rate"
                      type="number"
                      step="0.1"
                      value={existingDebtRateText}
                      onChange={event => {
                        const raw = event.target.value;
                        setExistingDebtRateText(raw);
                        updateExistingLoanSummary(
                          existingDebtBalanceText,
                          existingDebtMonthlyText,
                          raw
                        );
                      }}
                    />
                  </div>
                </div>
              ) : null}
            </div>
          ) : null}

          {activeStep === 4 ? (
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="report-desired-loan">희망 대출 원금 (원)</Label>
                <WonInput
                  key={`loan-${formVersion}`}
                  id="report-desired-loan"
                  defaultValue={
                    input.desiredLoanWon > 0
                      ? formatNumberWithCommas(input.desiredLoanWon)
                      : ''
                  }
                  onInput={event =>
                    updateWonField('desiredLoanWon', event.currentTarget.value)
                  }
                />
                <p className="text-xs text-muted-foreground">
                  {formatCurrencyToKoreanUnits(input.desiredLoanWon)}
                </p>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="report-loan-rate">신규 대출 금리 (%)</Label>
                <Input
                  id="report-loan-rate"
                  type="number"
                  min={0}
                  max={20}
                  step="0.1"
                  value={input.newLoanRate}
                  onChange={event =>
                    setInput(prev => ({
                      ...prev,
                      newLoanRate: Math.max(
                        0,
                        Number.parseFloat(event.target.value) || 0
                      ),
                    }))
                  }
                />
                <label className="flex items-center gap-2 text-xs text-muted-foreground">
                  <input
                    type="checkbox"
                    checked={input.loanRateConfirmed}
                    onChange={event =>
                      setInput(prev => ({
                        ...prev,
                        loanRateConfirmed: event.target.checked,
                      }))
                    }
                  />
                  은행 상담에서 실제 적용 금리를 안내받았어요
                </label>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="report-rate-type">금리 유형 (DSR 심사)</Label>
                <select
                  id="report-rate-type"
                  value={input.rateType}
                  onChange={event =>
                    setInput(prev => ({
                      ...prev,
                      rateType: event.target.value as DsrRateType,
                    }))
                  }
                  className="flex h-11 w-full rounded-md border border-input bg-canvas px-3 text-sm"
                >
                  <option value="variable">변동형</option>
                  <option value="mixed">혼합형</option>
                  <option value="periodic">주기형</option>
                  <option value="fixed">고정형</option>
                </select>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="report-repayment-method">상환 방식·만기</Label>
                <div className="flex gap-2">
                  <select
                    id="report-repayment-method"
                    value={input.repaymentMethod}
                    onChange={event =>
                      setInput(prev => ({
                        ...prev,
                        repaymentMethod: event.target.value as RepaymentMethod,
                      }))
                    }
                    className="flex h-11 flex-1 rounded-md border border-input bg-canvas px-3 text-sm"
                  >
                    <option value="equal-payment">원리금균등</option>
                    <option value="equal-principal">원금균등</option>
                    <option value="lump-sum">만기일시</option>
                  </select>
                  <select
                    aria-label="대출 만기"
                    value={input.termMonths}
                    onChange={event =>
                      setInput(prev => ({
                        ...prev,
                        termMonths: Number(event.target.value),
                      }))
                    }
                    className="flex h-11 w-28 rounded-md border border-input bg-canvas px-2 text-sm"
                  >
                    <option value={240}>20년</option>
                    <option value={360}>30년</option>
                    <option value={480}>40년</option>
                  </select>
                </div>
              </div>

              <div className="sm:col-span-2">
                <label className="flex items-center gap-2 text-xs text-foreground">
                  <input
                    type="checkbox"
                    checked={input.hasDefenseFundInsurance}
                    onChange={event =>
                      setInput(prev => ({
                        ...prev,
                        hasDefenseFundInsurance: event.target.checked,
                      }))
                    }
                  />
                  소액임차보증금(방공제) 보증보험(MCI/MCG) 가입으로 차감 면제
                  가정
                </label>
              </div>
            </div>
          ) : null}

          {activeStep === 5 ? (
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="report-living-cost">
                  입주 후 월 생활비 (식비·교육·보험·교통 등, 원)
                </Label>
                <WonInput
                  key={`living-${formVersion}`}
                  id="report-living-cost"
                  defaultValue={
                    input.monthlyLivingCostWon !== null
                      ? formatNumberWithCommas(input.monthlyLivingCostWon)
                      : ''
                  }
                  onInput={event =>
                    updateWonField(
                      'monthlyLivingCostWon',
                      event.currentTarget.value
                    )
                  }
                  placeholder="예: 3,300,000"
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="report-housing-fixed">
                  월 관리비·공과금 (원)
                </Label>
                <WonInput
                  key={`fixed-${formVersion}`}
                  id="report-housing-fixed"
                  defaultValue={
                    input.housingFixedCostWon > 0
                      ? formatNumberWithCommas(input.housingFixedCostWon)
                      : ''
                  }
                  onInput={event => {
                    updateWonField(
                      'housingFixedCostWon',
                      event.currentTarget.value
                    );
                    setInput(prev => ({
                      ...prev,
                      managementFeeSource: 'bill',
                    }));
                  }}
                  placeholder="고지서 기준 입력"
                />
                <p className="text-xs text-muted-foreground">
                  고지서 총액을 입력하면 공용관리비·개별사용료·장기수선충당금을
                  다시 합산하지 않습니다.
                  {input.managementFeeReferenceMonth
                    ? ` (단지 참고 기준월: ${input.managementFeeReferenceMonth}, 계절별 사용량 차이 주의)`
                    : ' (단지 참고와 고지서 금액은 계절에 따라 달라질 수 있습니다)'}
                </p>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="report-savings-goal">
                  입주 후 월 저축 목표 (원)
                </Label>
                <WonInput
                  key={`goal-${formVersion}`}
                  id="report-savings-goal"
                  defaultValue={
                    input.monthlySavingsGoalWon > 0
                      ? formatNumberWithCommas(input.monthlySavingsGoalWon)
                      : ''
                  }
                  onInput={event =>
                    updateWonField(
                      'monthlySavingsGoalWon',
                      event.currentTarget.value
                    )
                  }
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="report-interior-fee">
                  인테리어·수리 예상비 (원)
                </Label>
                <WonInput
                  key={`interior-${formVersion}`}
                  id="report-interior-fee"
                  defaultValue={
                    input.interiorFeePreset === 'manual' &&
                    input.manualInteriorFeeWon
                      ? formatNumberWithCommas(input.manualInteriorFeeWon)
                      : ''
                  }
                  onInput={event => {
                    const parsed = parseWonAmount(event.currentTarget.value);
                    setInput(prev => ({
                      ...prev,
                      interiorFeePreset:
                        parsed !== null && parsed > 0 ? 'manual' : 'none',
                      manualInteriorFeeWon: parsed ?? 0,
                      moveInCostsEstimated: false,
                    }));
                  }}
                  placeholder="예: 20,000,000"
                />
              </div>
            </div>
          ) : null}

          <div className="flex items-center justify-between border-t border-hairline-soft pt-3 text-xs">
            <Button
              type="button"
              size="xs"
              variant="outline"
              disabled={activeStep === 1}
              onClick={() =>
                setActiveStep(prev => Math.max(1, prev - 1) as StepId)
              }
            >
              이전 단계
            </Button>
            <span className="inline-flex items-center gap-1 text-muted-foreground">
              <CheckCircle2
                aria-hidden="true"
                className="size-3.5 text-primary"
              />
              입력값은 아래 리포트에 즉시 반영됩니다
            </span>
            <Button
              type="button"
              size="xs"
              variant="outline"
              disabled={activeStep === 5}
              onClick={() =>
                setActiveStep(prev => Math.min(5, prev + 1) as StepId)
              }
            >
              다음 단계
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* 계산 전 외부 변수 사전 안내 */}
      <PreCalcNoticePanel
        notices={report.preCalcNotices}
        onSelectNoticeAction={handleNoticeAction}
      />

      {/* 종합 리포트 요약 */}
      <PurchaseReportSummary
        report={report}
        complexName={input.complexName}
        priceSourceLabel={input.priceSourceLabel}
        isSampleData={input.isSampleData}
      />

      {/* 기본 vs 보수적(+위기) 비교 */}
      <ScenarioComparisonTable
        report={report}
        showCrisis={showCrisis}
        onToggleCrisis={() => setShowCrisis(prev => !prev)}
      />

      {/* 대출 한도 & 상환 체크포인트 */}
      <div className="grid gap-4 md:grid-cols-2">
        <Card>
          <CardHeader className="pb-3">
            <div className="flex items-center justify-between gap-2">
              <CardTitle className="text-base">
                대출 한도 판단 (심사 기준)
              </CardTitle>
              <Button
                type="button"
                size="xs"
                variant="outline"
                className="print:hidden"
                onClick={() => jumpToStep(1)}
              >
                조건 수정하기
              </Button>
            </div>
            <CardDescription>
              신청 예정일 {report.policyScope.applicationDate} · 정책 확인일{' '}
              {report.policyScope.dsrEffectiveTo}
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-2.5 text-xs sm:text-sm">
            {base.mortgageLimit ? (
              <>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">LTV 한도</span>
                  <span className="font-medium">
                    {formatCurrencyToKoreanUnits(base.mortgageLimit.ltvLimit)}
                  </span>
                </div>
                {base.mortgageLimit.priceCapLimit !== null ? (
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">
                      수도권·규제지역 총액 상한
                    </span>
                    <span className="font-medium">
                      {formatCurrencyToKoreanUnits(
                        base.mortgageLimit.priceCapLimit
                      )}
                    </span>
                  </div>
                ) : null}
                <div className="flex justify-between">
                  <span className="text-muted-foreground">
                    스트레스 DSR 한도
                  </span>
                  <span className="font-medium">
                    {base.mortgageLimit.dsrLimit !== null
                      ? formatCurrencyToKoreanUnits(base.mortgageLimit.dsrLimit)
                      : '해당 없음'}
                  </span>
                </div>
                <Separator />
                <div className="flex justify-between font-semibold">
                  <span>추정 약정 한도</span>
                  <span>
                    {formatCurrencyToKoreanUnits(
                      base.mortgageLimit.commitmentAmount
                    )}
                  </span>
                </div>
                <div className="flex justify-between text-xs text-muted-foreground">
                  <span>방공제 차감액</span>
                  <span>
                    −
                    {formatCurrencyToKoreanUnits(
                      base.mortgageLimit.defenseFundAmount
                    )}
                  </span>
                </div>
                <div className="flex justify-between text-xs font-medium">
                  <span>잔금일 예상 순유입액</span>
                  <span>
                    {formatCurrencyToKoreanUnits(
                      base.mortgageLimit.netDisbursementAmount
                    )}
                  </span>
                </div>
                <p className="rounded-md bg-surface p-2.5 text-xs text-muted-foreground">
                  {base.mortgageLimit.improvementTip}
                </p>
              </>
            ) : (
              <div
                data-testid="policy-hold-box"
                className="rounded-md border border-hairline-soft bg-surface p-3 text-xs text-muted-foreground"
              >
                <p className="font-semibold text-foreground">
                  정책·한도 판정을 표시하지 않았습니다
                </p>
                <p className="mt-1">
                  {report.policyScope.mortgageLimitHoldReason ??
                    '심사용 연소득 또는 지역 정보를 입력하면 추정 한도를 확인할 수 있어요.'}
                </p>
              </div>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-3">
            <div className="flex items-center justify-between gap-2">
              <CardTitle className="text-base">
                희망 대출 상환 요약 ({input.newLoanRate.toFixed(1)}%)
              </CardTitle>
              <Button
                type="button"
                size="xs"
                variant="outline"
                className="print:hidden"
                onClick={() => jumpToStep(4)}
              >
                대출 조건 수정하기
              </Button>
            </div>
            <CardDescription>
              첫 납입일 미정 시 회차 기준으로 표시합니다.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-2.5 text-xs sm:text-sm">
            <div className="flex justify-between">
              <span className="text-muted-foreground">선택 대출 원금</span>
              <span className="font-semibold">
                {formatCurrencyToKoreanUnits(base.loanSchedule.principalWon)}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-muted-foreground">최대 월 납입액</span>
              <span className="font-medium">
                {formatCurrencyToKoreanUnits(
                  base.loanSchedule.maxMonthlyPaymentWon
                )}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-muted-foreground">만기까지 총이자</span>
              <span className="font-medium">
                {formatCurrencyToKoreanUnits(
                  base.loanSchedule.totalInterestWon
                )}
              </span>
            </div>
            <Separator />
            <p className="text-xs font-medium text-foreground">
              경과 연차별 남은 원금
            </p>
            <div className="grid grid-cols-2 gap-2 text-xs sm:grid-cols-3">
              {base.loanSchedule.yearlyCheckpoints.map(point => (
                <div
                  key={point.year}
                  className="rounded-md bg-surface px-2.5 py-2"
                >
                  <p className="text-muted-foreground">{point.year}년 후</p>
                  <p className="font-semibold">
                    {formatCurrencyToKoreanUnits(point.remainingBalanceWon)}
                  </p>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      </div>

      {/* 구입·입주 비용 상세 */}
      <CostBreakdownList
        breakdown={base.funds.breakdown}
        onEditCosts={() => jumpToStep(5)}
      />

      {/* 인쇄용 기준 및 출처 푸터 */}
      <footer className="rounded-xl border border-hairline-soft bg-surface p-4 text-xs text-muted-foreground">
        <p className="font-semibold text-foreground">
          리포트 출력 기준 및 안내 (Zento)
        </p>
        <ul className="mt-1.5 list-disc space-y-1 pl-4">
          <li>
            대상·가격 출처: {input.complexName ? `${input.complexName} · ` : ''}
            {input.priceSourceLabel} (
            {formatCurrencyToKoreanUnits(input.purchasePriceWon)})
          </li>
          <li>
            적용 정책 기준일: {report.policyScope.applicationDate} (DSR 확인
            유효기간 ~{report.policyScope.dsrEffectiveTo})
          </li>
          <li>
            누락·확인 필요 항목:{' '}
            {report.missingRequiredFields.length > 0
              ? report.missingRequiredFields.join(', ')
              : '필수 입력값 모두 입력됨'}
          </li>
        </ul>
      </footer>
    </div>
  );
}
