'use client';

import * as React from 'react';
import { ArrowLeft, FlaskConical, Printer, RotateCcw } from 'lucide-react';
import {
  readCalculatorSession,
  resetAllCalculatorSessions,
} from '@/modules/calculator-session/client';
import { CALCULATOR_TOOL_LABELS } from '@/modules/calculator-session/public';
import { listRegionOptions } from '@/modules/housing-region/public';
import type {
  DsrLoanInput,
  DsrRateType,
} from '@/modules/tools/dsr-calculator/public';
import type { AcquisitionTaxReliefType } from '@/modules/tools/home-buying-funds-calculator/public';
import type { RepaymentMethod } from '@/modules/tools/loan-calculator/public';
import { useKstDate } from '@/shared/client/use-kst-date';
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
import {
  evaluateExistingDebt,
  type DebtStatus,
} from '../domain/existing-debt.ts';
import type { DisposalPlan } from '../domain/policy-scope.ts';
import type {
  InflowTiming,
  PreCalcNoticeId,
} from '../domain/pre-calc-notices.ts';
import {
  SAMPLE_FEASIBILITY_INPUT,
  calculatePurchaseReport,
  type PurchaseReportInput,
  type PurchaseReportResult,
} from '../domain/report.ts';
import { resolveCompletedSteps } from '../domain/step-completion.ts';
import { CashflowTimelineCard } from '../ui/CashflowTimelineCard.tsx';
import { CostBreakdownList } from '../ui/CostBreakdownList.tsx';
import {
  FinancialStepProgress,
  type FinancialStepId,
  type FinancialStepItem,
} from '../ui/FinancialStepProgress.tsx';
import { LandPermitCheck } from '../ui/LandPermitCheck.tsx';
import { MoreInputs } from '../ui/MoreInputs.tsx';
import { PreCalcNoticePanel } from '../ui/PreCalcNoticePanel.tsx';
import {
  PurchaseReportAnswerBar,
  PurchaseReportAnswers,
} from '../ui/PurchaseReportAnswers.tsx';
import { PurchaseReportSummary } from '../ui/PurchaseReportSummary.tsx';
import {
  ReportDetailSection,
  type ReportSectionDisclosure,
} from '../ui/ReportDetailSection.tsx';
import { ScenarioComparisonTable } from '../ui/ScenarioComparisonTable.tsx';

const REGION_OPTIONS = listRegionOptions();

const STEP_DEFINITIONS: ReadonlyArray<{
  id: FinancialStepId;
  accessibleLabel: string;
  question: string;
  shortTitle: string;
  subtitle: string;
}> = [
  {
    id: 1,
    accessibleLabel: '1. 집·계약',
    question: '어떤 집을 사려고 하나요?',
    shortTitle: '집·계약',
    subtitle: '지역·매수가',
  },
  {
    id: 2,
    accessibleLabel: '2. 현금·일정',
    question: '지금 쓸 수 있는 돈은 얼마인가요?',
    shortTitle: '현금·일정',
    subtitle: '보유현금·유입',
  },
  {
    id: 3,
    accessibleLabel: '3. 소득·빚',
    question: '소득과 갚고 있는 대출은 얼마인가요?',
    shortTitle: '소득·빚',
    subtitle: '연소득·부채',
  },
  {
    id: 4,
    accessibleLabel: '4. 신규 대출',
    question: '얼마를 빌릴 계획인가요?',
    shortTitle: '신규 대출',
    subtitle: '원금·금리',
  },
  {
    id: 5,
    accessibleLabel: '5. 생활·입주',
    question: '입주한 뒤 한 달에 얼마를 쓰나요?',
    shortTitle: '생활·입주',
    subtitle: '생활비·관리비',
  },
];

type StepId = FinancialStepId;

const RATE_TYPE_LABELS: Record<DsrRateType, string> = {
  variable: '변동형',
  mixed: '혼합형',
  periodic: '주기형',
  fixed: '고정형',
};

const REPAYMENT_METHOD_LABELS: Record<RepaymentMethod, string> = {
  'equal-payment': '원리금균등',
  'equal-principal': '원금균등',
  'lump-sum': '만기일시',
};

/** 답에 필요한 입력 이름을 실제 입력 위치로 연결한다. */
const REQUIRED_INPUT_LOCATIONS: Readonly<
  Record<string, { step: StepId; fieldId: string }>
> = {
  '매수 희망 가격': { step: 1, fieldId: 'report-purchase-price' },
  '지원 지역 선택': { step: 1, fieldId: 'report-sido' },
  '보유 현금': { step: 2, fieldId: 'report-held-cash' },
  '심사용 연소득': { step: 3, fieldId: 'report-annual-income' },
  '가구 월 실수령액': { step: 3, fieldId: 'report-net-income' },
  '기존 대출 보유 여부': { step: 3, fieldId: 'report-debt-status' },
  '기존 대출 보유 여부 다시 확인': { step: 3, fieldId: 'report-debt-status' },
  '기존 대출 잔액': { step: 3, fieldId: 'report-debt-balance' },
  '기존 대출 월 상환액': { step: 3, fieldId: 'report-debt-monthly' },
  '한도대출 약정 한도': { step: 3, fieldId: 'report-overdraft-limit' },
  '월 생활비': { step: 5, fieldId: 'report-living-cost' },
};

function scrollBehavior(): ScrollBehavior {
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches
    ? 'auto'
    : 'smooth';
}

type DetailSectionId =
  | 'comparison'
  | 'timeline'
  | 'loan-limit'
  | 'repayment'
  | 'costs';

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
    disposalPlan: 'none',
    isFirstTime: false,
    acquisitionTaxReliefType: 'none',
    applicationDate: '',

    heldCashWon: null,
    emergencyFundWon: 0,
    paidDownPaymentWon: 0,
    interimPaymentWon: 0,
    expectedInflowWon: 0,
    inflowTiming: 'before-balance',
    contractDate: '',
    interimDate: '',
    balanceDate: '',
    loanDisbursementDate: '',
    expectedInflowDate: '',
    moveInDate: '',

    annualIncomeWon: null,
    monthlyNetIncomeWon: null,
    debtStatus: 'unanswered',
    existingLoans: [],
    existingLoanBalanceWon: null,
    existingMonthlyDebtPaymentWon: null,
    overdraftLimitWon: null,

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

function buildLimitSummary(report: PurchaseReportResult): React.ReactNode {
  const limit = report.scenarios.base.mortgageLimit;
  if (limit) {
    const limitText = `추정 한도 ${formatCurrencyToKoreanUnits(limit.commitmentAmount)}`;
    const statusText =
      limit.desiredLoanExceedsLimitByWon > 0
        ? `희망 대출이 ${formatCurrencyToKoreanUnits(limit.desiredLoanExceedsLimitByWon)} 더 많아요`
        : '희망 대출이 한도 안이에요';

    return (
      <span className="inline-flex flex-wrap items-baseline gap-x-1.5 gap-y-0.5">
        <span className="whitespace-nowrap">{limitText}</span>
        <span aria-hidden="true">·</span>
        <span>{statusText}</span>
      </span>
    );
  }
  return report.policyScope.mortgageLimitHoldReason === null
    ? report.missingLimitFields.length > 0
      ? `${report.missingLimitFields.join(', ')}을(를) 입력하면 추정 한도를 볼 수 있어요`
      : '필요한 조건을 입력하면 추정 한도를 볼 수 있어요'
    : '적용 기준을 확인할 때까지 한도 판정을 보류했어요';
}

export function PurchaseReportWorkspace() {
  const [draftInput, setInput] =
    React.useState<PurchaseReportInput>(createBlankInput);
  const [activeStep, setActiveStep] = React.useState<StepId>(1);
  const [showCrisis, setShowCrisis] = React.useState(false);
  const [sampleCaseLoaded, setSampleCaseLoaded] = React.useState(false);
  const [handoffImported, setHandoffImported] = React.useState(false);
  const [resetNotice, setResetNotice] = React.useState(false);
  const [formVersion, setFormVersion] = React.useState(0);
  const [collateralVersion, setCollateralVersion] = React.useState(0);
  const [openSections, setOpenSections] = React.useState<
    ReadonlySet<DetailSectionId>
  >(new Set());
  const disclosureFor = (id: DetailSectionId): ReportSectionDisclosure => ({
    open: openSections.has(id),
    onToggle: () =>
      setOpenSections(prev => {
        const next = new Set(prev);
        if (!next.delete(id)) next.add(id);
        return next;
      }),
  });
  const [openMoreInputs, setOpenMoreInputs] = React.useState<
    ReadonlySet<StepId>
  >(new Set());
  const moreInputsFor = (step: StepId) => ({
    open: openMoreInputs.has(step),
    onToggle: () =>
      setOpenMoreInputs(prev => {
        const next = new Set(prev);
        if (!next.delete(step)) next.add(step);
        return next;
      }),
  });
  // 예시 기본값이 있는 단계(집·계약, 신규 대출)는 사용자가 확인해야 완료로 센다.
  const [confirmedSteps, setConfirmedSteps] = React.useState<
    ReadonlySet<StepId>
  >(new Set());
  const confirmStep = (step: StepId) =>
    setConfirmedSteps(prev =>
      prev.has(step) ? prev : new Set(prev).add(step)
    );
  const editedFieldsRef = React.useRef<Set<string>>(new Set());
  const [sessionSuggestion, setSessionSuggestion] =
    React.useState<SessionImportSuggestion | null>(null);
  const [existingDebtRateText, setExistingDebtRateText] = React.useState('4.5');
  const today = useKstDate();
  const [useToday, setUseToday] = React.useState(true);

  const input = React.useMemo(
    () => (useToday ? { ...draftInput, applicationDate: today } : draftInput),
    [useToday, draftInput, today]
  );
  const inputSectionRef = React.useRef<HTMLDivElement | null>(null);
  const questionRef = React.useRef<HTMLHeadingElement | null>(null);
  const answersRef = React.useRef<HTMLDivElement | null>(null);
  const resultsRef = React.useRef<HTMLDivElement | null>(null);

  React.useEffect(() => {
    const handoff = consumeHandoff('zento:apartment-report-handoff:v1');
    if (handoff) {
      setHandoffImported(true);
      const resolvedReliefType: AcquisitionTaxReliefType =
        handoff.acquisitionTaxReliefType ??
        (handoff.isFirstTime ? 'first-time' : 'none');
      const resolvedIsFirstTime =
        handoff.acquisitionTaxReliefType !== undefined
          ? resolvedReliefType === 'first-time'
          : (handoff.isFirstTime ?? false);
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
        isFirstTime:
          handoff.acquisitionTaxReliefType !== undefined
            ? resolvedIsFirstTime
            : (handoff.isFirstTime ?? prev.isFirstTime),
        acquisitionTaxReliefType: resolvedReliefType,
        heldCashWon: handoff.heldCashWon ?? prev.heldCashWon,
        annualIncomeWon: handoff.annualIncomeWon ?? prev.annualIncomeWon,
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
      setConfirmedSteps(
        new Set(handoff.desiredLoanWon !== undefined ? [1, 4] : [1])
      );
      setActiveStep(2);
      setFormVersion(prev => prev + 1);
    }

    const session = readCalculatorSession();
    const shared = session.shared;
    const sources = new Set<string>();
    const suggestion: SessionImportSuggestion = { sourceLabels: [] };

    const incomeEntry = shared['loan.dsr.annualIncomeWon'];
    if (
      handoff?.annualIncomeWon === undefined &&
      incomeEntry &&
      incomeEntry.value > 0
    ) {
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

  const jumpToStep = (
    step: StepId,
    { openMore = false, fieldId }: { openMore?: boolean; fieldId?: string } = {}
  ) => {
    setActiveStep(step);
    if (openMore) {
      setOpenMoreInputs(prev => new Set(prev).add(step));
    }
    // 새 단계가 그려진 뒤 초점과 화면 위치를 함께 옮긴다.
    requestAnimationFrame(() => {
      const field = fieldId ? document.getElementById(fieldId) : null;
      if (field) {
        field.focus({ preventScroll: true });
        field.scrollIntoView({ behavior: scrollBehavior(), block: 'center' });
        return;
      }
      questionRef.current?.focus({ preventScroll: true });
      const section = inputSectionRef.current;
      if (section && section.getBoundingClientRect().top < 0) {
        section.scrollIntoView({ behavior: scrollBehavior(), block: 'start' });
      }
    });
  };

  const handleRequestInput = (label: string) => {
    const location = REQUIRED_INPUT_LOCATIONS[label];
    if (location) jumpToStep(location.step, { fieldId: location.fieldId });
  };

  const showAnswers = () => {
    // 넓은 화면에는 답이 이미 옆에 있으므로 상세 결과로 보낸다.
    const target = window.matchMedia('(min-width: 64rem)').matches
      ? resultsRef.current
      : answersRef.current;
    target?.focus({ preventScroll: true });
    target?.scrollIntoView({ behavior: scrollBehavior(), block: 'start' });
  };

  const handleNoticeAction = (id: PreCalcNoticeId) => {
    switch (id) {
      case 'collateral-and-rate':
        if (input.collateralConfirmed && !input.loanRateConfirmed) {
          jumpToStep(4);
        } else {
          jumpToStep(1, { openMore: true });
        }
        return;
      case 'policy-scope':
        jumpToStep(1, { openMore: true });
        return;
      case 'inflow-timing':
        if (input.inflowTiming === 'same-day-unknown') {
          jumpToStep(2, { openMore: true, fieldId: 'report-inflow-timing' });
        } else {
          jumpToStep(2, {
            openMore: true,
            fieldId: 'report-expected-inflow-date',
          });
        }
        return;
      case 'estimated-costs':
        jumpToStep(5, { openMore: true });
        return;
    }
  };

  const handleApplySessionSuggestion = () => {
    if (!sessionSuggestion) return;

    const edited = editedFieldsRef.current;
    if (sessionSuggestion.purchasePriceWon !== undefined) {
      confirmStep(1);
    }

    setInput(prev => ({
      ...prev,
      ...(sessionSuggestion.annualIncomeWon !== undefined &&
      !edited.has('annualIncomeWon') &&
      prev.annualIncomeWon === null
        ? { annualIncomeWon: sessionSuggestion.annualIncomeWon }
        : {}),
      ...(sessionSuggestion.purchasePriceWon !== undefined &&
      !edited.has('purchasePriceWon') &&
      !prev.priceModified
        ? {
            purchasePriceWon: sessionSuggestion.purchasePriceWon,
            collateralValueWon: sessionSuggestion.purchasePriceWon,
            standardPriceWon: Math.round(
              sessionSuggestion.purchasePriceWon * 0.7
            ),
            priceSourceLabel: `다른 계산기에서 불러옴 (${sessionSuggestion.sourceLabels.join(', ')})`,
          }
        : {}),
      ...(sessionSuggestion.regionCode && !edited.has('regionCode')
        ? { regionCode: sessionSuggestion.regionCode }
        : {}),
      ...(sessionSuggestion.annualRate !== undefined &&
      !edited.has('newLoanRate')
        ? { newLoanRate: sessionSuggestion.annualRate }
        : {}),
    }));
    setSessionSuggestion(null);
    setResetNotice(false);
    setFormVersion(prev => prev + 1);
  };

  const handleLoadSampleCase = () => {
    setSampleCaseLoaded(true);
    setConfirmedSteps(new Set([1, 4]));
    setResetNotice(false);
    editedFieldsRef.current.clear();
    setUseToday(false);
    setInput(SAMPLE_FEASIBILITY_INPUT);
    setExistingDebtRateText('4.5');
    setFormVersion(prev => prev + 1);
  };

  const handleResetInputs = () => {
    resetAllCalculatorSessions();
    editedFieldsRef.current.clear();
    setSessionSuggestion(null);
    setSampleCaseLoaded(false);
    setHandoffImported(false);
    setShowCrisis(false);
    setResetNotice(true);
    setUseToday(true);
    setInput(createBlankInput());
    setConfirmedSteps(new Set());
    setExistingDebtRateText('4.5');
    setOpenMoreInputs(new Set());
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
    editedFieldsRef.current.add(String(field));
    setResetNotice(false);
    if (field === 'desiredLoanWon') {
      confirmStep(4);
    }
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
          field === 'heldCashWon' ||
          field === 'annualIncomeWon' ||
          field === 'monthlyNetIncomeWon' ||
          field === 'monthlyLivingCostWon' ||
          field === 'existingLoanBalanceWon' ||
          field === 'existingMonthlyDebtPaymentWon' ||
          field === 'overdraftLimitWon'
            ? null
            : 0,
      }));
    }
  };

  const buildExistingLoansFromBalance = (
    balance: number | null,
    rateRaw: string
  ): DsrLoanInput[] => {
    if (balance === null || balance <= 0) {
      return [];
    }
    const rate = Math.max(0, Number.parseFloat(rateRaw) || 4.5);
    return [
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
    ];
  };

  const updateExistingDebtBalance = (rawValue: string) => {
    setResetNotice(false);
    const parsed = parseWonAmount(rawValue);
    if (parsed !== null) {
      setInput(prev => ({
        ...prev,
        existingLoanBalanceWon: parsed,
        existingLoans: buildExistingLoansFromBalance(
          parsed,
          existingDebtRateText
        ),
      }));
    } else if (rawValue.trim() === '') {
      setInput(prev => ({
        ...prev,
        existingLoanBalanceWon: null,
        existingLoans: [],
      }));
    }
  };

  const updateExistingDebtMonthly = (rawValue: string) => {
    setResetNotice(false);
    const parsed = parseWonAmount(rawValue);
    if (parsed !== null) {
      setInput(prev => ({
        ...prev,
        existingMonthlyDebtPaymentWon: parsed,
      }));
    } else if (rawValue.trim() === '') {
      setInput(prev => ({
        ...prev,
        existingMonthlyDebtPaymentWon: null,
      }));
    }
  };

  const updateExistingDebtRate = (rateRaw: string) => {
    setResetNotice(false);
    setExistingDebtRateText(rateRaw);
    setInput(prev => ({
      ...prev,
      existingLoans: buildExistingLoansFromBalance(
        prev.existingLoanBalanceWon ?? null,
        rateRaw
      ),
    }));
  };

  const debtEvaluation = evaluateExistingDebt(input);

  const activeSidoCode = findSidoForDistrict(input.regionCode);
  const activeSido = REGION_OPTIONS.find(item => item.code === activeSidoCode);
  const completedSteps = resolveCompletedSteps(input, confirmedSteps);
  const stepItems: FinancialStepItem[] = STEP_DEFINITIONS.map(step => ({
    ...step,
    completed: completedSteps.includes(step.id),
  }));

  const answersBasis = [
    input.complexName,
    `매수가 ${formatCurrencyToKoreanUnits(input.purchasePriceWon)}`,
    `대출 ${formatCurrencyToKoreanUnits(input.desiredLoanWon)} 기준`,
  ]
    .filter(Boolean)
    .join(' · ');

  return (
    <div className="mx-auto max-w-[72rem] space-y-6 px-4 pt-6 pb-28 sm:px-6 lg:py-8">
      <div className="space-y-1 print:hidden">
        <h1 className="text-heading-4 font-semibold text-foreground">
          아파트 매수 자금 리포트
        </h1>
        <p className="text-sm text-muted-foreground">
          현금부터 생활비까지 답하면 부족한 돈과 매달 남는 돈을 알려드려요.
        </p>
      </div>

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
      {resetNotice ? (
        <div
          role="status"
          data-testid="report-reset-notice"
          className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-hairline-soft bg-surface px-4 py-2.5 text-xs text-foreground print:hidden"
        >
          <span>
            입력한 개인 조건과 같은 탭 계산기 공유값을 모두 초기화했습니다.
            새로고침해도 이전 입력은 복원되지 않습니다.
          </span>
          <Badge variant="outline">초기화 완료</Badge>
        </div>
      ) : null}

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
            방금 탐색한 조건을 불러왔습니다. 비어 있는 현금·소득·생활비를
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

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_20rem] print:block print:space-y-6">
        {/* 단계별 재무 입력 카드 */}
        <Card ref={inputSectionRef} className="print:hidden">
          <CardHeader className="pb-3">
            <CardTitle className="text-lg">
              <h2>내 자금 조건 입력</h2>
            </CardTitle>
            <CardDescription>
              답한 내용부터 바로 계산해요. 입력값은 서버나 주소창으로 보내지
              않아요.
            </CardDescription>
            <FinancialStepProgress
              steps={stepItems}
              activeStep={activeStep}
              onSelectStep={setActiveStep}
            />
          </CardHeader>

          <CardContent className="space-y-5">
            <h3
              ref={questionRef}
              tabIndex={-1}
              className="text-lg font-semibold text-foreground focus:outline-none"
            >
              {STEP_DEFINITIONS[activeStep - 1].question}
            </h3>
            {activeStep === 1 ? (
              <div className="max-w-xl space-y-5">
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
                        editedFieldsRef.current.add('regionCode');
                        setResetNotice(false);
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
                    onChange={event => {
                      editedFieldsRef.current.add('regionCode');
                      setResetNotice(false);
                      setInput(prev => ({
                        ...prev,
                        regionCode: event.target.value,
                      }));
                    }}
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
                        editedFieldsRef.current.add('purchasePriceWon');
                        confirmStep(1);
                        setResetNotice(false);
                        // 사용자가 정하지 않은 담보평가액은 매수가를 따라간다.
                        const followsPrice =
                          !editedFieldsRef.current.has('collateralValueWon') &&
                          !input.collateralConfirmed;
                        if (followsPrice) {
                          setCollateralVersion(prev => prev + 1);
                        }
                        setInput(prev => ({
                          ...prev,
                          purchasePriceWon: parsed,
                          ...(followsPrice
                            ? { collateralValueWon: parsed }
                            : {}),
                          standardPriceWon: Math.round(parsed * 0.7),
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
                  <Label htmlFor="report-house-count">현재 보유 주택 수</Label>
                  <select
                    id="report-house-count"
                    value={input.ownedHouseCount}
                    onChange={event => {
                      const nextCount = Number(event.target.value);
                      setInput(prev => ({
                        ...prev,
                        ownedHouseCount: nextCount,
                        disposalPlan:
                          nextCount === 1
                            ? prev.disposalPlan && prev.disposalPlan !== 'none'
                              ? prev.disposalPlan
                              : 'dispose-within-deadline'
                            : 'none',
                        ...(nextCount > 0
                          ? {
                              isFirstTime: false,
                              acquisitionTaxReliefType:
                                prev.acquisitionTaxReliefType === 'first-time'
                                  ? 'none'
                                  : prev.acquisitionTaxReliefType,
                            }
                          : {}),
                      }));
                    }}
                    className="flex h-11 w-full rounded-md border border-input bg-canvas px-3 text-sm"
                  >
                    <option value={0}>무주택 (0채)</option>
                    <option value={1}>1주택 보유</option>
                    <option value={2}>2주택 이상</option>
                  </select>
                </div>

                {input.ownedHouseCount === 1 ? (
                  <div className="space-y-1.5">
                    <Label htmlFor="report-disposal-plan">
                      기존 1주택 처분 계획 (갈아타기 여부)
                    </Label>
                    <select
                      id="report-disposal-plan"
                      value={input.disposalPlan ?? 'dispose-within-deadline'}
                      onChange={event =>
                        setInput(prev => ({
                          ...prev,
                          disposalPlan: event.target.value as DisposalPlan,
                        }))
                      }
                      className="flex h-11 w-full rounded-md border border-input bg-canvas px-3 text-sm"
                    >
                      <option value="dispose-within-deadline">
                        기한 내 처분 예정 (일시적 2주택)
                      </option>
                      <option value="keep">기존 주택 유지 (추가 매수)</option>
                    </select>
                    <p className="text-xs text-muted-foreground">
                      일시적 2주택 처분 조건은 취득세 표준세율에 반영되며,
                      수도권은 처분 기한·예외 심사 확인이 필요해 한도 판정을
                      보류합니다.
                    </p>
                  </div>
                ) : null}

                <div className="space-y-1.5">
                  <Label htmlFor="report-tax-relief">
                    생애최초·취득세 감면 유형
                  </Label>
                  <select
                    id="report-tax-relief"
                    value={input.acquisitionTaxReliefType}
                    onChange={event => {
                      const nextType = event.target
                        .value as AcquisitionTaxReliefType;
                      setInput(prev => ({
                        ...prev,
                        acquisitionTaxReliefType: nextType,
                        isFirstTime: nextType === 'first-time',
                      }));
                    }}
                    className="flex h-11 w-full rounded-md border border-input bg-canvas px-3 text-sm"
                  >
                    <option value="none">해당 없음</option>
                    {input.ownedHouseCount === 0 ? (
                      <option value="first-time">
                        생애최초 주택 구입 (LTV 70% · 취득세 감면 검토)
                      </option>
                    ) : null}
                    <option value="newborn">
                      출산·양육 가구 (취득세 감면 검토)
                    </option>
                  </select>
                  <p className="text-xs text-muted-foreground">
                    실거래가·보유 주택 수 요건을 함께 반영해 취득세 감면과
                    생애최초 LTV 기준을 계산합니다.
                  </p>
                </div>

                <MoreInputs
                  appliedValues={`전용 ${input.exclusiveAreaM2}㎡ · 담보평가액 ${formatCurrencyToKoreanUnits(input.collateralValueWon)} · 대출 신청일 ${input.applicationDate || '미정'}`}
                  {...moreInputsFor(1)}
                >
                  <div className="space-y-1.5">
                    <Label htmlFor="report-exclusive-area">전용면적 (㎡)</Label>
                    <Input
                      id="report-exclusive-area"
                      type="number"
                      min={10}
                      max={300}
                      step="0.01"
                      value={input.exclusiveAreaM2}
                      onChange={event => {
                        const parsed = Number.parseFloat(event.target.value);
                        if (!Number.isNaN(parsed) && parsed > 0) {
                          setInput(prev => ({
                            ...prev,
                            exclusiveAreaM2: parsed,
                          }));
                        }
                      }}
                    />
                    <p className="text-xs text-muted-foreground">
                      {input.exclusiveAreaM2 > 85
                        ? '85㎡ 초과 주택으로 농어촌특별세가 포함됩니다.'
                        : '국민주택규모(85㎡ 이하) 기준입니다.'}
                    </p>
                  </div>

                  <div className="space-y-1.5">
                    <Label htmlFor="report-collateral-value">
                      담보평가액 (원 · 모르면 매수가와 동일)
                    </Label>
                    <WonInput
                      key={`collateral-${formVersion}-${collateralVersion}`}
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
                        id="report-collateral-confirmed"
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
                    <Label htmlFor="report-application-date">
                      대출 신청 예정일 (정책 기준일)
                    </Label>
                    <Input
                      id="report-application-date"
                      type="date"
                      value={input.applicationDate}
                      onChange={event => {
                        const applicationDate = event.target.value;
                        setUseToday(false);
                        setInput(prev => ({ ...prev, applicationDate }));
                      }}
                    />
                    <p className="text-xs text-muted-foreground">
                      신청 예정일에 적용할 DSR 기준을 확인할 수 없으면 한도
                      판정을 보류해요. 직접 입력한 대출액으로 월 상환액은 볼 수
                      있어요.
                    </p>
                  </div>
                </MoreInputs>
              </div>
            ) : null}

            {activeStep === 2 ? (
              <div className="max-w-xl space-y-5">
                <div className="space-y-1.5">
                  <Label htmlFor="report-held-cash">
                    오늘 보유 현금·예적금 (원)
                  </Label>
                  <WonInput
                    key={`held-${formVersion}`}
                    id="report-held-cash"
                    defaultValue={
                      input.heldCashWon !== null
                        ? formatNumberWithCommas(input.heldCashWon)
                        : ''
                    }
                    onInput={event =>
                      updateWonField('heldCashWon', event.currentTarget.value)
                    }
                    placeholder="예: 230,000,000"
                  />
                  <p className="text-xs text-muted-foreground">
                    {input.heldCashWon !== null
                      ? formatCurrencyToKoreanUnits(input.heldCashWon)
                      : '미입력 (현금 부족 여부 계산에 필요)'}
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

                {input.expectedInflowWon > 0 ? (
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
                      <option value="before-balance">
                        잔금일 이전 수령 확정
                      </option>
                      <option value="same-day-unknown">
                        잔금일 당일 수령 (입금 순서 미확인)
                      </option>
                      <option value="after-balance">
                        잔금일 이후 수령 예정
                      </option>
                    </select>
                    <p className="text-xs text-muted-foreground">
                      입금 순서가 불분명하거나 잔금 이후 수령 자금은 가용 현금에
                      앞당겨 더하지 않습니다.
                    </p>
                  </div>
                ) : null}

                <MoreInputs
                  appliedValues={`이미 낸 돈 ${formatCurrencyToKoreanUnits(input.paidDownPaymentWon)} · 중도금 ${formatCurrencyToKoreanUnits(input.interimPaymentWon ?? 0)} · 잔금일 ${input.balanceDate || '미정'}`}
                  {...moreInputsFor(2)}
                >
                  <div className="space-y-1.5">
                    <Label htmlFor="report-paid-down-payment">
                      이미 낸 계약금·중도금 (기납부액, 원)
                    </Label>
                    <WonInput
                      key={`paid-${formVersion}`}
                      id="report-paid-down-payment"
                      defaultValue={
                        input.paidDownPaymentWon > 0
                          ? formatNumberWithCommas(input.paidDownPaymentWon)
                          : ''
                      }
                      onInput={event =>
                        updateWonField(
                          'paidDownPaymentWon',
                          event.currentTarget.value
                        )
                      }
                      placeholder="없으면 0 (이미 낸 금액은 1회만 차감)"
                    />
                    <p className="text-xs text-muted-foreground">
                      {input.paidDownPaymentWon > 0
                        ? `${formatCurrencyToKoreanUnits(input.paidDownPaymentWon)} (계약금·중도금·잔금 지출에서 1회만 차감)`
                        : '이미 납부한 계약금·중도금이 있으면 남은 지출에서 한 번만 뺍니다.'}
                    </p>
                  </div>

                  <div className="space-y-1.5">
                    <Label htmlFor="report-interim-payment">
                      중도금 예정액 (원 · 없으면 0)
                    </Label>
                    <WonInput
                      key={`interim-${formVersion}`}
                      id="report-interim-payment"
                      defaultValue={
                        (input.interimPaymentWon ?? 0) > 0
                          ? formatNumberWithCommas(input.interimPaymentWon ?? 0)
                          : ''
                      }
                      onInput={event =>
                        updateWonField(
                          'interimPaymentWon',
                          event.currentTarget.value
                        )
                      }
                      placeholder="예: 0 (중도금 없으면 비워두기)"
                    />
                  </div>

                  <div className="space-y-4 border-t border-hairline-soft pt-5">
                    <div>
                      <p className="text-xs font-semibold text-foreground">
                        계약·중도금·잔금·입주 일정 (날짜별 부족액 계산용)
                      </p>
                      <p className="text-[11px] text-muted-foreground">
                        날짜를 비워두면 총액 요약만 보여드리고, 날짜와 입금
                        순서를 확인하면 최저 잔액과 최초 부족일을 계산합니다.
                      </p>
                    </div>

                    <div className="space-y-4">
                      <div className="space-y-1">
                        <Label htmlFor="report-contract-date">계약일</Label>
                        <Input
                          id="report-contract-date"
                          type="date"
                          value={input.contractDate ?? ''}
                          onChange={event =>
                            setInput(prev => ({
                              ...prev,
                              contractDate: event.target.value,
                            }))
                          }
                        />
                      </div>

                      {(input.interimPaymentWon ?? 0) > 0 ? (
                        <div className="space-y-1">
                          <Label htmlFor="report-interim-date">
                            중도금 납부일
                          </Label>
                          <Input
                            id="report-interim-date"
                            type="date"
                            value={input.interimDate ?? ''}
                            onChange={event =>
                              setInput(prev => ({
                                ...prev,
                                interimDate: event.target.value,
                              }))
                            }
                          />
                        </div>
                      ) : null}

                      <div className="space-y-1">
                        <Label htmlFor="report-balance-date">잔금일</Label>
                        <Input
                          id="report-balance-date"
                          type="date"
                          value={input.balanceDate ?? ''}
                          onChange={event =>
                            setInput(prev => ({
                              ...prev,
                              balanceDate: event.target.value,
                            }))
                          }
                        />
                      </div>

                      <div className="space-y-1">
                        <Label htmlFor="report-loan-disbursement-date">
                          대출 실행일 (비우면 잔금일)
                        </Label>
                        <Input
                          id="report-loan-disbursement-date"
                          type="date"
                          value={input.loanDisbursementDate ?? ''}
                          onChange={event =>
                            setInput(prev => ({
                              ...prev,
                              loanDisbursementDate: event.target.value,
                            }))
                          }
                        />
                      </div>

                      {input.expectedInflowWon > 0 &&
                      input.inflowTiming !== 'same-day-unknown' ? (
                        <div className="space-y-1">
                          <Label htmlFor="report-expected-inflow-date">
                            보증금·매각대금 수령일
                          </Label>
                          <Input
                            id="report-expected-inflow-date"
                            type="date"
                            value={input.expectedInflowDate ?? ''}
                            onChange={event =>
                              setInput(prev => ({
                                ...prev,
                                expectedInflowDate: event.target.value,
                              }))
                            }
                          />
                        </div>
                      ) : null}

                      <div className="space-y-1">
                        <Label htmlFor="report-move-in-date">
                          이사·입주일 (비우면 잔금일)
                        </Label>
                        <Input
                          id="report-move-in-date"
                          type="date"
                          value={input.moveInDate ?? ''}
                          onChange={event =>
                            setInput(prev => ({
                              ...prev,
                              moveInDate: event.target.value,
                            }))
                          }
                        />
                      </div>
                    </div>
                  </div>
                </MoreInputs>
              </div>
            ) : null}

            {activeStep === 3 ? (
              <div className="max-w-xl space-y-5">
                <div className="space-y-5">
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
                  <Label htmlFor="report-debt-status">
                    기존 대출 보유 여부
                  </Label>
                  <select
                    id="report-debt-status"
                    value={input.debtStatus}
                    onChange={event =>
                      setInput(prev => ({
                        ...prev,
                        debtStatus: event.target.value as DebtStatus,
                      }))
                    }
                    className="flex h-11 w-full rounded-md border border-input bg-canvas px-3 text-sm"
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
                  <div className="space-y-5 rounded-lg border border-hairline-soft bg-surface p-4">
                    <div className="space-y-1.5">
                      <Label htmlFor="report-debt-balance">
                        기존 대출 잔액 합계 (원)
                      </Label>
                      <WonInput
                        key={`debt-balance-${input.debtStatus}-${formVersion}`}
                        id="report-debt-balance"
                        defaultValue={
                          input.existingLoanBalanceWon !== null &&
                          input.existingLoanBalanceWon !== undefined
                            ? formatNumberWithCommas(
                                input.existingLoanBalanceWon
                              )
                            : ''
                        }
                        onInput={event =>
                          updateExistingDebtBalance(event.currentTarget.value)
                        }
                        placeholder="예: 30,000,000 (없으면 0 입력)"
                      />
                      <p className="text-xs text-muted-foreground">
                        {input.existingLoanBalanceWon !== null &&
                        input.existingLoanBalanceWon !== undefined
                          ? formatCurrencyToKoreanUnits(
                              input.existingLoanBalanceWon
                            )
                          : '미입력 (일반 대출이 없으면 0원을 직접 입력해 주세요)'}
                      </p>
                    </div>
                    <div className="space-y-1.5">
                      <Label htmlFor="report-debt-monthly">
                        실제 월 상환액 합계 (원)
                      </Label>
                      <WonInput
                        key={`debt-monthly-${input.debtStatus}-${formVersion}`}
                        id="report-debt-monthly"
                        defaultValue={
                          input.existingMonthlyDebtPaymentWon !== null
                            ? formatNumberWithCommas(
                                input.existingMonthlyDebtPaymentWon
                              )
                            : ''
                        }
                        onInput={event =>
                          updateExistingDebtMonthly(event.currentTarget.value)
                        }
                        placeholder="예: 550,000 (없으면 0 입력)"
                      />
                      <p className="text-xs text-muted-foreground">
                        {input.existingMonthlyDebtPaymentWon !== null
                          ? formatCurrencyToKoreanUnits(
                              input.existingMonthlyDebtPaymentWon
                            )
                          : '미입력 (월 여유 계산에 필요, 이자만 내거나 없으면 0원)'}
                      </p>
                    </div>
                    <div className="space-y-1.5">
                      <Label htmlFor="report-debt-rate">평균 연 금리 (%)</Label>
                      <Input
                        id="report-debt-rate"
                        type="number"
                        step="0.1"
                        value={existingDebtRateText}
                        onChange={event =>
                          updateExistingDebtRate(event.target.value)
                        }
                      />
                      <p className="text-xs text-muted-foreground">
                        {(input.existingLoanBalanceWon ?? 0) > 0
                          ? '일반 대출 잔액 기준으로 DSR 심사에 반영해요.'
                          : '일반 대출 잔액이 있을 때만 DSR 심사에 반영해요.'}
                      </p>
                    </div>
                    <div className="space-y-1.5">
                      <Label htmlFor="report-overdraft-limit">
                        마이너스통장·한도대출 약정 한도 (원)
                      </Label>
                      <WonInput
                        key={`overdraft-${input.debtStatus}-${formVersion}`}
                        id="report-overdraft-limit"
                        defaultValue={
                          input.overdraftLimitWon !== null
                            ? formatNumberWithCommas(input.overdraftLimitWon)
                            : ''
                        }
                        onInput={event =>
                          updateWonField(
                            'overdraftLimitWon',
                            event.currentTarget.value
                          )
                        }
                        placeholder="없으면 0 입력 (한도 기준 DSR 반영)"
                      />
                      <p className="text-xs text-muted-foreground">
                        {input.overdraftLimitWon !== null
                          ? formatCurrencyToKoreanUnits(input.overdraftLimitWon)
                          : '미입력 (한도대출이 없으면 0원을 직접 입력해 주세요)'}
                      </p>
                    </div>
                    {debtEvaluation.needsZeroDebtRecheck ? (
                      <p
                        role="alert"
                        className="rounded-md border border-destructive/30 bg-destructive/10 px-3 py-2 text-xs font-medium text-destructive"
                      >
                        일반 대출 잔액과 한도대출 한도가 모두 0원입니다. 기존
                        대출이 없다면 위에서 ‘기존 대출 없음 (0원)’을 선택해
                        주세요.
                      </p>
                    ) : null}
                  </div>
                ) : null}
              </div>
            ) : null}

            {activeStep === 4 ? (
              <div className="max-w-xl space-y-5">
                <div className="space-y-1.5">
                  <Label htmlFor="report-desired-loan">
                    희망 대출 원금 (원)
                  </Label>
                  <WonInput
                    key={`loan-${formVersion}`}
                    id="report-desired-loan"
                    defaultValue={
                      input.desiredLoanWon > 0
                        ? formatNumberWithCommas(input.desiredLoanWon)
                        : ''
                    }
                    onInput={event =>
                      updateWonField(
                        'desiredLoanWon',
                        event.currentTarget.value
                      )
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
                    onChange={event => {
                      editedFieldsRef.current.add('newLoanRate');
                      setResetNotice(false);
                      setInput(prev => ({
                        ...prev,
                        newLoanRate: Math.max(
                          0,
                          Number.parseFloat(event.target.value) || 0
                        ),
                      }));
                    }}
                  />
                  <label className="flex items-center gap-2 text-xs text-muted-foreground">
                    <input
                      id="report-loan-rate-confirmed"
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

                <MoreInputs
                  appliedValues={`${RATE_TYPE_LABELS[input.rateType]} · ${REPAYMENT_METHOD_LABELS[input.repaymentMethod]} ${Math.round(input.termMonths / 12)}년 · 선순위 채권 ${formatCurrencyToKoreanUnits(input.seniorDebtWon)}`}
                  {...moreInputsFor(4)}
                >
                  <div className="space-y-1.5">
                    <Label htmlFor="report-rate-type">
                      금리 유형 (DSR 심사)
                    </Label>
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
                    <Label htmlFor="report-repayment-method">
                      상환 방식·만기
                    </Label>
                    <div className="flex gap-2">
                      <select
                        id="report-repayment-method"
                        value={input.repaymentMethod}
                        onChange={event =>
                          setInput(prev => ({
                            ...prev,
                            repaymentMethod: event.target
                              .value as RepaymentMethod,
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

                  <div className="space-y-1.5">
                    <Label htmlFor="report-senior-debt">
                      선순위 채권·기존 임차보증금 (원 · 없으면 0)
                    </Label>
                    <WonInput
                      key={`senior-${formVersion}`}
                      id="report-senior-debt"
                      defaultValue={
                        input.seniorDebtWon > 0
                          ? formatNumberWithCommas(input.seniorDebtWon)
                          : ''
                      }
                      onInput={event =>
                        updateWonField(
                          'seniorDebtWon',
                          event.currentTarget.value
                        )
                      }
                      placeholder="예: 0 (끼고 사는 임차보증금·선순위 근저당)"
                    />
                    <p className="text-xs text-muted-foreground">
                      LTV 가능 한도에서 먼저 차감되며, 방공제와는 별도
                      항목입니다.
                    </p>
                  </div>

                  <div className="space-y-1">
                    <label className="flex items-center gap-2 text-xs text-foreground">
                      <input
                        id="report-defense-fund-insurance"
                        type="checkbox"
                        checked={input.hasDefenseFundInsurance}
                        onChange={event =>
                          setInput(prev => ({
                            ...prev,
                            hasDefenseFundInsurance: event.target.checked,
                          }))
                        }
                      />
                      소액임차보증금(방공제) 보증보험(MCI/MCG) 가입으로 차감
                      면제 가정
                    </label>
                    <p className="ps-5 text-xs text-muted-foreground">
                      선택 지역 기준 방공제:{' '}
                      <strong className="font-medium text-foreground">
                        {formatCurrencyToKoreanUnits(
                          report.regionalDefenseFundWon
                        )}
                      </strong>
                      {' · '}미가입 시 약정 한도가 아닌 잔금일 순유입액과 필요
                      현금에서 1회만 차감합니다.
                    </p>
                  </div>
                </MoreInputs>
              </div>
            ) : null}

            {activeStep === 5 ? (
              <div className="max-w-xl space-y-5">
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

                <MoreInputs
                  appliedValues={`관리비 ${formatCurrencyToKoreanUnits(input.housingFixedCostWon)} · 저축 목표 ${formatCurrencyToKoreanUnits(input.monthlySavingsGoalWon)} · 수리비 ${formatCurrencyToKoreanUnits(input.interiorFeePreset === 'manual' ? (input.manualInteriorFeeWon ?? 0) : 0)}`}
                  {...moreInputsFor(5)}
                >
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
                      고지서 총액을 입력하면
                      공용관리비·개별사용료·장기수선충당금을 다시 합산하지
                      않습니다.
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
                        const parsed = parseWonAmount(
                          event.currentTarget.value
                        );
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
                </MoreInputs>
              </div>
            ) : null}

            <div className="flex items-center justify-between gap-2 border-t border-hairline-soft pt-4">
              <Button
                type="button"
                variant="outline"
                disabled={activeStep === 1}
                onClick={() =>
                  jumpToStep(Math.max(1, activeStep - 1) as StepId)
                }
              >
                이전 단계
              </Button>
              {activeStep < 5 ? (
                <div className="flex items-center gap-2">
                  <Button type="button" variant="ghost" onClick={showAnswers}>
                    먼저 결과 보기
                  </Button>
                  <Button
                    type="button"
                    onClick={() => {
                      confirmStep(activeStep);
                      jumpToStep(Math.min(5, activeStep + 1) as StepId);
                    }}
                  >
                    다음 단계
                  </Button>
                </div>
              ) : (
                <Button type="button" onClick={showAnswers}>
                  결과 보기
                </Button>
              )}
            </div>
          </CardContent>
        </Card>

        {/* 세 가지 답: 넓은 화면은 오른쪽 고정, 좁은 화면은 폼 아래 */}
        <div className="lg:col-start-2 lg:row-span-2 lg:row-start-1">
          <div
            ref={answersRef}
            tabIndex={-1}
            className="scroll-mt-4 focus:outline-none lg:sticky lg:top-6 print:static"
          >
            <PurchaseReportAnswers
              report={report}
              basis={answersBasis}
              onRequestInput={handleRequestInput}
            />
          </div>
        </div>

        <div
          ref={resultsRef}
          tabIndex={-1}
          className="min-w-0 scroll-mt-4 space-y-6 focus:outline-none"
        >
          {/* 계산 전 외부 변수 사전 안내 */}
          <PreCalcNoticePanel
            notices={report.preCalcNotices}
            onSelectNoticeAction={handleNoticeAction}
            landPermitCheck={
              <LandPermitCheck
                key={`${input.regionCode}-${formVersion}`}
                regionCode={input.regionCode}
                contractDate={input.contractDate ?? ''}
                today={today}
                balanceDate={input.balanceDate ?? ''}
                moveInDate={input.moveInDate ?? ''}
                onEditSchedule={() =>
                  jumpToStep(2, {
                    openMore: true,
                    fieldId: 'report-contract-date',
                  })
                }
              />
            }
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
            {...disclosureFor('comparison')}
            report={report}
            showCrisis={showCrisis}
            onToggleCrisis={() => setShowCrisis(prev => !prev)}
          />

          {/* 날짜별 현금흐름 타임라인 */}
          <CashflowTimelineCard
            {...disclosureFor('timeline')}
            timeline={base.cashflowTimeline}
            onEditSchedule={() => jumpToStep(2, { openMore: true })}
          />

          {/* 대출 한도 & 상환 체크포인트 */}
          <div className="grid items-start gap-4 lg:grid-cols-2">
            <ReportDetailSection
              {...disclosureFor('loan-limit')}
              title="대출 한도 판단 (심사 기준)"
              summary={buildLimitSummary(report)}
              description={
                <>
                  신청 예정일 {report.policyScope.applicationDate} · DSR 기준
                  종료일 {report.policyScope.dsrEffectiveTo}
                </>
              }
              action={
                <Button
                  type="button"
                  size="xs"
                  variant="outline"
                  className="print:hidden"
                  onClick={() => jumpToStep(1, { openMore: true })}
                >
                  조건 수정하기
                </Button>
              }
              contentClassName="space-y-2.5 text-xs sm:text-sm"
            >
              {base.mortgageLimit ? (
                <>
                  <div className="flex items-baseline justify-between gap-3">
                    <span className="min-w-0 break-keep text-muted-foreground">
                      LTV 한도
                    </span>
                    <span className="shrink-0 text-right font-medium tabular-nums">
                      {formatCurrencyToKoreanUnits(base.mortgageLimit.ltvLimit)}
                    </span>
                  </div>
                  {base.mortgageLimit.priceCapLimit !== null ? (
                    <div className="flex items-baseline justify-between gap-3">
                      <span className="min-w-0 break-keep text-muted-foreground">
                        수도권·규제지역 총액 상한
                      </span>
                      <span className="shrink-0 text-right font-medium tabular-nums">
                        {formatCurrencyToKoreanUnits(
                          base.mortgageLimit.priceCapLimit
                        )}
                      </span>
                    </div>
                  ) : null}
                  <div className="flex items-baseline justify-between gap-3">
                    <span className="min-w-0 break-keep text-muted-foreground">
                      스트레스 DSR 한도
                    </span>
                    <span className="shrink-0 text-right font-medium tabular-nums">
                      {base.mortgageLimit.dsrLimit !== null
                        ? formatCurrencyToKoreanUnits(
                            base.mortgageLimit.dsrLimit
                          )
                        : '해당 없음'}
                    </span>
                  </div>
                  <Separator />
                  <div className="flex items-baseline justify-between gap-3 font-semibold">
                    <span className="min-w-0 break-keep">추정 약정 한도</span>
                    <span className="shrink-0 text-right tabular-nums">
                      {formatCurrencyToKoreanUnits(
                        base.mortgageLimit.commitmentAmount
                      )}
                    </span>
                  </div>
                  <div className="flex items-baseline justify-between gap-3 text-xs text-muted-foreground">
                    <span className="min-w-0 break-keep">방공제 차감액</span>
                    <span className="shrink-0 text-right tabular-nums">
                      −
                      {formatCurrencyToKoreanUnits(
                        base.mortgageLimit.defenseFundAmount
                      )}
                    </span>
                  </div>
                  <div className="flex items-baseline justify-between gap-3 text-xs font-medium">
                    <span className="min-w-0 break-keep">
                      잔금일 예상 순유입액
                    </span>
                    <span className="shrink-0 text-right tabular-nums">
                      {formatCurrencyToKoreanUnits(
                        base.mortgageLimit.netDisbursementAmount
                      )}
                    </span>
                  </div>
                  {base.maxLimitComparison ? (
                    <div
                      data-testid="max-limit-comparison"
                      className="space-y-2.5 rounded-md border border-hairline-soft bg-surface p-3 text-xs"
                    >
                      <p className="font-semibold text-foreground">
                        희망 대출 vs 유효한 추정 상한 비교
                      </p>
                      <div className="flex items-baseline justify-between gap-3">
                        <div className="min-w-0 space-y-0.5">
                          <span className="block break-keep text-muted-foreground">
                            희망 원금 첫 달 원리금
                          </span>
                          <span className="block text-[11px] text-muted-foreground/80 tabular-nums">
                            {formatCurrencyToKoreanUnits(
                              base.loanSchedule.principalWon
                            )}{' '}
                            기준
                          </span>
                        </div>
                        <span className="shrink-0 text-right font-semibold text-foreground tabular-nums">
                          월{' '}
                          {formatCurrencyToKoreanUnits(
                            base.loanSchedule.firstMonthPaymentWon
                          )}
                        </span>
                      </div>
                      <div className="flex items-baseline justify-between gap-3">
                        <div className="min-w-0 space-y-0.5">
                          <span className="block break-keep text-muted-foreground">
                            추정 상한 첫 달 원리금
                          </span>
                          <span className="block text-[11px] text-muted-foreground/80 tabular-nums">
                            {formatCurrencyToKoreanUnits(
                              base.maxLimitComparison.commitmentAmountWon
                            )}{' '}
                            기준
                          </span>
                        </div>
                        <span className="shrink-0 text-right font-semibold text-foreground tabular-nums">
                          월{' '}
                          {formatCurrencyToKoreanUnits(
                            base.maxLimitComparison.firstMonthPaymentWon
                          )}
                        </span>
                      </div>
                      <div className="flex items-baseline justify-between gap-3 border-t border-hairline-soft pt-2 text-muted-foreground">
                        <span className="min-w-0 break-keep">
                          상한 적용 시 순유입 차이
                        </span>
                        <span className="shrink-0 text-right font-semibold text-foreground tabular-nums">
                          {base.maxLimitComparison.cashGapDeltaFromDesiredWon >
                          0
                            ? '+'
                            : base.maxLimitComparison
                                  .cashGapDeltaFromDesiredWon < 0
                              ? '−'
                              : ''}
                          {formatCurrencyToKoreanUnits(
                            Math.abs(
                              base.maxLimitComparison.cashGapDeltaFromDesiredWon
                            )
                          )}
                        </span>
                      </div>
                      {base.maxLimitComparison.desiredLoanExceedsLimitByWon >
                      0 ? (
                        <p className="leading-relaxed font-medium break-keep text-destructive">
                          입력한 희망 대출이 추정 상한보다{' '}
                          {formatCurrencyToKoreanUnits(
                            base.maxLimitComparison.desiredLoanExceedsLimitByWon
                          )}{' '}
                          많습니다. (입력값은 그대로 보존했습니다)
                        </p>
                      ) : null}
                    </div>
                  ) : null}
                  <p className="rounded-lg bg-surface p-3 text-xs leading-relaxed break-keep text-muted-foreground">
                    {base.mortgageLimit.improvementTip}
                  </p>
                </>
              ) : report.policyScope.mortgageLimitHoldReason !== null ? (
                <div
                  data-testid="policy-hold-box"
                  className="rounded-md border border-hairline-soft bg-surface p-3 text-xs text-muted-foreground"
                >
                  <p className="font-semibold text-foreground">
                    정책·한도 판정을 표시하지 않았습니다
                  </p>
                  <p className="mt-1 leading-relaxed break-keep">
                    {report.policyScope.mortgageLimitHoldReason}
                  </p>
                </div>
              ) : (
                <div
                  data-testid="limit-missing-inputs-box"
                  className="space-y-2 rounded-md border border-hairline-soft bg-surface p-3 text-xs text-muted-foreground"
                >
                  <p className="font-semibold text-foreground">
                    한도 계산에 필요한 입력이 비어 있습니다
                  </p>
                  <p className="leading-relaxed break-keep">
                    필요한 입력:{' '}
                    {report.missingLimitFields.length > 0
                      ? report.missingLimitFields.join(', ')
                      : '심사용 연소득 또는 기존 대출 정보'}
                  </p>
                  {report.missingLimitFields[0] ? (
                    <Button
                      type="button"
                      size="xs"
                      variant="outline"
                      className="print:hidden"
                      onClick={() =>
                        handleRequestInput(report.missingLimitFields[0])
                      }
                    >
                      {report.missingLimitFields[0]} 입력하기
                    </Button>
                  ) : null}
                </div>
              )}
            </ReportDetailSection>

            <ReportDetailSection
              {...disclosureFor('repayment')}
              title={`희망 대출 상환 요약 (${input.newLoanRate.toFixed(1)}%)`}
              summary={
                <span className="inline-flex flex-wrap items-baseline gap-x-1.5 gap-y-0.5">
                  <span className="whitespace-nowrap">
                    첫 달{' '}
                    {formatCurrencyToKoreanUnits(
                      base.loanSchedule.firstMonthPaymentWon
                    )}
                  </span>
                  <span aria-hidden="true">·</span>
                  <span className="whitespace-nowrap">
                    만기까지 이자{' '}
                    {formatCurrencyToKoreanUnits(
                      base.loanSchedule.totalInterestWon
                    )}
                  </span>
                </span>
              }
              description="첫 납입일 미정 시 회차 기준으로 표시합니다."
              action={
                <Button
                  type="button"
                  size="xs"
                  variant="outline"
                  className="print:hidden"
                  onClick={() => jumpToStep(4)}
                >
                  대출 조건 수정하기
                </Button>
              }
              contentClassName="space-y-2.5 text-xs sm:text-sm"
            >
              <div className="flex items-baseline justify-between gap-3">
                <span className="min-w-0 break-keep text-muted-foreground">
                  선택 대출 원금
                </span>
                <span className="shrink-0 text-right font-semibold tabular-nums">
                  {formatCurrencyToKoreanUnits(base.loanSchedule.principalWon)}
                </span>
              </div>
              <div className="flex items-baseline justify-between gap-3">
                <span className="min-w-0 break-keep text-muted-foreground">
                  최대 월 납입액
                </span>
                <span className="shrink-0 text-right font-medium tabular-nums">
                  {formatCurrencyToKoreanUnits(
                    base.loanSchedule.maxMonthlyPaymentWon
                  )}{' '}
                  <span className="text-xs whitespace-nowrap text-muted-foreground">
                    ({base.loanSchedule.maxMonthlyPaymentMonth}회차)
                  </span>
                </span>
              </div>
              <div className="flex items-baseline justify-between gap-3">
                <span className="min-w-0 break-keep text-muted-foreground">
                  만기까지 총이자
                </span>
                <span className="shrink-0 text-right font-medium tabular-nums">
                  {formatCurrencyToKoreanUnits(
                    base.loanSchedule.totalInterestWon
                  )}
                </span>
              </div>
              <Separator />
              <p className="text-xs font-medium text-foreground">
                경과 연차별 남은 원금
              </p>
              <div className="divide-y divide-hairline-soft rounded-lg border border-hairline-soft bg-surface px-3 py-1 text-xs">
                {base.loanSchedule.yearlyCheckpoints.map(point => (
                  <div
                    key={point.year}
                    className="flex items-baseline justify-between gap-3 py-2"
                  >
                    <span className="text-muted-foreground">
                      {point.year}년 후
                    </span>
                    <span className="shrink-0 text-right font-semibold text-foreground tabular-nums">
                      {formatCurrencyToKoreanUnits(point.remainingBalanceWon)}
                    </span>
                  </div>
                ))}
              </div>
              {base.loanSchedule.scheduleRows.length > 0 ? (
                <details
                  data-testid="loan-schedule-details"
                  className="rounded-md border border-hairline-soft bg-surface px-3 py-2 text-xs"
                >
                  <summary className="cursor-pointer font-medium text-foreground">
                    회차별 원리금 상환표 보기 (초기 1~12회차 · 주요 연차)
                  </summary>
                  <div className="mt-2 overflow-x-auto">
                    <table className="w-full min-w-[26rem] border-collapse text-right text-[11px] tabular-nums">
                      <thead>
                        <tr className="border-b border-hairline-soft text-muted-foreground">
                          <th className="py-1.5 text-left font-medium">회차</th>
                          <th className="py-1.5 font-medium">월 납입</th>
                          <th className="py-1.5 font-medium">원금</th>
                          <th className="py-1.5 font-medium">이자</th>
                          <th className="py-1.5 font-medium">남은 원금</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-hairline-soft">
                        {base.loanSchedule.scheduleRows.map(row => (
                          <tr key={row.month}>
                            <td className="py-1.5 text-left font-medium text-foreground">
                              {row.month}회차
                            </td>
                            <td className="py-1.5">
                              {formatCurrencyToKoreanUnits(row.paymentWon)}
                            </td>
                            <td className="py-1.5 text-muted-foreground">
                              {formatCurrencyToKoreanUnits(row.principalWon)}
                            </td>
                            <td className="py-1.5 text-muted-foreground">
                              {formatCurrencyToKoreanUnits(row.interestWon)}
                            </td>
                            <td className="py-1.5 font-medium">
                              {formatCurrencyToKoreanUnits(
                                row.remainingBalanceWon
                              )}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </details>
              ) : null}
            </ReportDetailSection>
          </div>

          {/* 구입·입주 비용 상세 */}
          <CostBreakdownList
            {...disclosureFor('costs')}
            breakdown={base.funds.breakdown}
            additionalCostWon={base.funds.acquisitionAndPracticalCostWon}
            onEditCosts={() => jumpToStep(5, { openMore: true })}
          />

          {/* 인쇄용 기준 및 출처 푸터 */}
          <footer
            data-testid="report-print-footer"
            className="rounded-xl border border-hairline-soft bg-surface p-4 text-xs text-muted-foreground"
          >
            <h2 className="font-semibold text-foreground">
              리포트 출력 기준 및 안내 (Zento)
            </h2>
            <ul className="mt-1.5 list-disc space-y-1 pl-4">
              <li>
                대상·가격 출처:{' '}
                {input.complexName ? `${input.complexName} · ` : ''}
                {input.priceSourceLabel} (
                {formatCurrencyToKoreanUnits(input.purchasePriceWon)} · 전용{' '}
                {input.exclusiveAreaM2}㎡)
              </li>
              <li>
                적용 가정:{' '}
                {input.ownedHouseCount === 0
                  ? '무주택'
                  : `${input.ownedHouseCount}주택`}
                {' · '}대출 {input.newLoanRate.toFixed(1)}% (
                {REPAYMENT_METHOD_LABELS[input.repaymentMethod]}{' '}
                {Math.round(input.termMonths / 12)}년) · 방공제 보증보험{' '}
                {input.hasDefenseFundInsurance ? '가입 가정' : '미가입 차감'} ·
                예비비율 기본 5% / 보수적 10%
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
              <li>
                주의·사전 확인 안내:{' '}
                {report.preCalcNotices.length > 0
                  ? report.preCalcNotices.map(notice => notice.title).join(', ')
                  : '미확정 외부 변수 없음'}
              </li>
            </ul>
          </footer>
        </div>
      </div>

      <PurchaseReportAnswerBar report={report} onShowAnswers={showAnswers} />
    </div>
  );
}
