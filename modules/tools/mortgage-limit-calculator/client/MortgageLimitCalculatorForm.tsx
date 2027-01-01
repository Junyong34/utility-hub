'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import { useKstDate } from '@/shared/client/use-kst-date';
import { getDsrPolicyFor } from '@/modules/tools/dsr-calculator/public';
import { LoanCriteria } from '../ui.ts';
import { useSearchParams } from 'next/navigation';
import {
  ChevronDown,
  ChevronUp,
  ExternalLink,
  Info,
  Plus,
  RotateCcw,
} from 'lucide-react';
import {
  AutoFillProvenanceHint,
  CalculatorResetMenu,
  SharedSuggestionBanner,
  readCalculatorSession,
  subscribeCalculatorSession,
  updateCalculatorSession,
  type SuggestionGroupItem,
} from '@/modules/calculator-session/client';
import {
  applySuggestedField,
  clearToolField,
  commitToolField,
  dismissSuggestion,
  getDraftKey,
  recordAutoFilledField,
  resetSingleTool,
  resolveFieldHydration,
  resolvePurchasePairHydration,
  type CalculatorSessionState,
  type CalculatorToolId,
  type FieldSuggestion,
  type SharedFieldKey,
} from '@/modules/calculator-session/public';
import {
  listRegionOptions,
  resolveHousingRegion,
  resolveLandPermit,
} from '@/modules/housing-region/public';
import {
  LoanEditorCard,
  type DsrLoanInput,
  type DsrRateType,
} from '@/modules/tools/dsr-calculator/client';
import { stripSensitiveParamsFromCurrentUrl } from '@/shared/client/analytics';
import { consumeHandoff, readHandoff } from '@/shared/client/session-handoff';
import {
  useCalculationCompleteEvent,
  type CalculatorEntrySource,
} from '@/shared/client/use-calculation-complete-event';
import {
  formatCurrencyToKoreanUnits,
  formatNumberWithCommas,
  parseFormattedNumber,
} from '@/shared/domain/money-formatting';
import { AmountInputField } from '@/shared/ui/AmountInputField';
import { Badge } from '@/shared/ui/badge';
import { Button } from '@/shared/ui/button';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/shared/ui/card';
import { Checkbox } from '@/shared/ui/checkbox';
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from '@/shared/ui/collapsible';
import { EditableNumberInput } from '@/shared/ui/editable-number-input';
import { Label } from '@/shared/ui/label';
import { SegmentedControl } from '@/shared/ui/segmented-control';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/shared/ui/select';
import { TooltipProvider } from '@/shared/ui/tooltip';
import {
  MORTGAGE_LIMIT_POLICY,
  calculateMortgageLimit,
  getMortgagePolicyFor,
  resolveLtvLimit,
  type MortgageIncomeCriterion,
  type MortgageLimitRepaymentMethod,
  type MortgageLoanPreset,
} from '../public.ts';
import {
  DEFENSE_FUND_ZONE_LABELS,
  HOUSE_COUNT_OPTIONS,
  INCOME_CRITERION_OPTIONS,
  LOAN_PRESET_OPTIONS,
  RATE_TYPE_OPTIONS,
  REPAYMENT_METHOD_OPTIONS,
} from '../ui.ts';
import { MortgageLimitResultCard } from './MortgageLimitResultCard.tsx';

export interface MortgageRateReference {
  minRate: number | null;
  maxRate: number | null;
  disclosureMonth: string | null;
  sourceName: string;
  isSampleData: boolean;
}

export interface MortgageLimitCalculatorFormProps {
  defaultRate: number;
  rateReference: MortgageRateReference;
  homeBuyingFundsHref: string | null;
  dsrCalculatorHref: string | null;
  loanCalculatorHref: string | null;
  mortgageRatesHref: string;
}

const REGION_OPTIONS = listRegionOptions();
const DEFAULT_SIDO_CODE = REGION_OPTIONS[0]?.code ?? '11';
const DEFAULT_REGION_CODE = REGION_OPTIONS[0]?.districts[0]?.code ?? '11110';
const TOOL_ID: CalculatorToolId = 'mortgage-limit-calculator';

type MortgageAutoFillKey =
  | 'salePrice'
  | 'regionCode'
  | 'newLoanRate'
  | 'termMonths'
  | 'repaymentMethod';

type MortgageAutoFilledFields = Partial<
  Record<MortgageAutoFillKey, CalculatorToolId>
>;

interface MortgageSuggestionsState {
  salePrice?: FieldSuggestion;
  regionCode?: FieldSuggestion;
  annualIncome?: FieldSuggestion;
  newLoanRate?: FieldSuggestion;
  termMonths?: FieldSuggestion;
  repaymentMethod?: FieldSuggestion;
}

function getDistrictDisplayLabel(districtCode: string): string {
  for (const sido of REGION_OPTIONS) {
    const found = sido.districts.find(
      district => district.code === districtCode
    );
    if (found) {
      return `${sido.name} ${found.name}`;
    }
  }
  return districtCode;
}

function formatRepaymentMethodLabel(
  method: MortgageLimitRepaymentMethod
): string {
  switch (method) {
    case 'equal-principal':
      return '원금균등';
    default:
      return '원리금균등';
  }
}

function parsePositiveIntParam(rawValue: string | null): number | null {
  if (!rawValue) return null;
  const parsed = Number.parseInt(rawValue, 10);
  return Number.isFinite(parsed) && parsed >= 0 ? parsed : null;
}

function findSidoCodeForDistrict(districtCode: string): string {
  const matched = REGION_OPTIONS.find(sido =>
    sido.districts.some(district => district.code === districtCode)
  );
  return matched?.code ?? DEFAULT_SIDO_CODE;
}

function formatDisclosureMonthLabel(month: string | null): string {
  if (!month) return '최근 공시';
  const [year, monthPart] = month.split('-');
  if (!year || !monthPart) return month;
  return `${year}년 ${Number(monthPart)}월`;
}

export function MortgageLimitCalculatorForm({
  defaultRate,
  rateReference,
  homeBuyingFundsHref,
  dsrCalculatorHref,
  loanCalculatorHref,
  mortgageRatesHref,
}: MortgageLimitCalculatorFormProps) {
  const searchParams = useSearchParams();

  const initialSalePrice = useMemo(
    () => parsePositiveIntParam(searchParams.get('salePrice')) ?? 0,
    [searchParams]
  );
  const initialCollateral = useMemo(
    () => parsePositiveIntParam(searchParams.get('collateralValue')),
    [searchParams]
  );
  const initialRegionCode = useMemo(() => {
    const candidate = searchParams.get('regionCode');
    return candidate && resolveHousingRegion(candidate)
      ? candidate
      : DEFAULT_REGION_CODE;
  }, [searchParams]);
  const initialOwnedHouseCount = useMemo(() => {
    const parsed = parsePositiveIntParam(searchParams.get('ownedHouseCount'));
    if (parsed === null) return 0;
    return Math.min(2, parsed);
  }, [searchParams]);
  const initialFirstTime = useMemo(
    () => searchParams.get('isFirstTime') === 'true',
    [searchParams]
  );

  const [salePrice, setSalePrice] = useState<number>(initialSalePrice);
  const [collateralValue, setCollateralValue] = useState<number>(
    initialCollateral ?? initialSalePrice
  );
  const [isCollateralManual, setIsCollateralManual] = useState<boolean>(
    initialCollateral !== null && initialCollateral !== initialSalePrice
  );
  const isCollateralManualRef = useRef<boolean>(
    initialCollateral !== null && initialCollateral !== initialSalePrice
  );
  const entrySourceRef = useRef<CalculatorEntrySource>('direct');
  const [hasEdited, setHasEdited] = useState<boolean>(false);
  const [regionCode, setRegionCode] = useState<string>(initialRegionCode);
  // 소재지를 고르거나 불러오기 전에는 기본 지역이 예시라는 것을 화면에 알린다.
  const [isRegionExample, setIsRegionExample] = useState<boolean>(
    !resolveHousingRegion(searchParams.get('regionCode') ?? '')
  );
  const [ownedHouseCount, setOwnedHouseCount] = useState<number>(
    initialOwnedHouseCount
  );
  const [isFirstTime, setIsFirstTime] = useState<boolean>(
    initialOwnedHouseCount === 0 ? initialFirstTime : false
  );

  // 연소득, 기존 대출, 마이너스통장은 절대 URL에 넣지 않습니다.
  const [annualIncome, setAnnualIncome] = useState<number>(0);
  const [existingLoans, setExistingLoans] = useState<DsrLoanInput[]>([]);
  const [overdraftLimit, setOverdraftLimit] = useState<number>(0);

  const [newLoanRate, setNewLoanRate] = useState<number>(defaultRate);
  const [rateType, setRateType] = useState<DsrRateType>('variable');
  const [introductoryPeriodMonths, setIntroductoryPeriodMonths] =
    useState<number>(60);
  const [termMonths, setTermMonths] = useState<number>(
    MORTGAGE_LIMIT_POLICY.defaultTermMonths
  );
  const [repaymentMethod, setRepaymentMethod] =
    useState<MortgageLimitRepaymentMethod>('equal-payment');

  const [advancedOpen, setAdvancedOpen] = useState<boolean>(false);
  const [loanPreset, setLoanPreset] = useState<MortgageLoanPreset>('bank');
  const [customLtvPercent, setCustomLtvPercent] = useState<number | null>(null);
  const [incomeCriterion, setIncomeCriterion] =
    useState<MortgageIncomeCriterion>('dsr');
  const [dtiLimitPercent, setDtiLimitPercent] = useState<number>(
    MORTGAGE_LIMIT_POLICY.dtiLimitPercent
  );
  const [applyPriceCap, setApplyPriceCap] = useState<boolean>(true);
  const [seniorDebt, setSeniorDebt] = useState<number>(0);
  const [hasDefenseFundInsurance, setHasDefenseFundInsurance] =
    useState<boolean>(false);
  const [useDti, setUseDti] = useState<boolean>(false);
  const [autoFilledFields, setAutoFilledFields] =
    useState<MortgageAutoFilledFields>({});
  const [suggestions, setSuggestions] = useState<MortgageSuggestionsState>({});
  const [sessionGeneration, setSessionGeneration] = useState<number>(0);
  const generationRef = useRef<number>(0);
  const didHydrateRef = useRef<boolean>(false);

  const resetLocalState = useCallback(() => {
    setSalePrice(0);
    setCollateralValue(0);
    isCollateralManualRef.current = false;
    setIsCollateralManual(false);
    setRegionCode(DEFAULT_REGION_CODE);
    setIsRegionExample(true);
    setOwnedHouseCount(0);
    setIsFirstTime(false);
    setAnnualIncome(0);
    setExistingLoans([]);
    setOverdraftLimit(0);
    setNewLoanRate(defaultRate);
    setRateType('variable');
    setIntroductoryPeriodMonths(60);
    setTermMonths(MORTGAGE_LIMIT_POLICY.defaultTermMonths);
    setRepaymentMethod('equal-payment');
    setLoanPreset('bank');
    setCustomLtvPercent(null);
    setIncomeCriterion('dsr');
    setDtiLimitPercent(MORTGAGE_LIMIT_POLICY.dtiLimitPercent);
    setApplyPriceCap(true);
    setSeniorDebt(0);
    setHasDefenseFundInsurance(false);
    setUseDti(false);
    setAutoFilledFields({});
    setSuggestions({});
  }, [defaultRate]);

  useEffect(() => {
    const syncOnGenerationChange = (nextSession: CalculatorSessionState) => {
      if (nextSession.generation !== generationRef.current) {
        generationRef.current = nextSession.generation;
        setSessionGeneration(nextSession.generation);
        resetLocalState();
        stripSensitiveParamsFromCurrentUrl(['salePrice', 'collateralValue']);
      }
    };

    const unsubscribe = subscribeCalculatorSession(syncOnGenerationChange);
    const onPageShow = () => {
      syncOnGenerationChange(readCalculatorSession());
    };
    window.addEventListener('pageshow', onPageShow);

    return () => {
      unsubscribe();
      window.removeEventListener('pageshow', onPageShow);
    };
  }, [resetLocalState]);

  // 같은 탭에서 홈 히어로·DSR 계산기·공유 세션이 넘긴 금액·소재지·금리·만기를 복원하고, URL의 개인 금액 쿼리를 제거합니다.
  useEffect(() => {
    let active = true;
    queueMicrotask(() => {
      if (!active || didHydrateRef.current) return;
      didHydrateRef.current = true;

      const initialSession = readCalculatorSession();
      generationRef.current = initialSession.generation;
      setSessionGeneration(initialSession.generation);

      const draftValues =
        initialSession.drafts[getDraftKey(TOOL_ID, 'default')]?.values ?? {};

      let nextSalePrice = initialSalePrice;
      let nextCollateral = initialCollateral ?? initialSalePrice;
      let nextIsCollateralManual =
        initialCollateral !== null && initialCollateral !== initialSalePrice;
      let nextRegionCode = initialRegionCode;
      let nextOwnedHouseCount = initialOwnedHouseCount;
      let nextIsFirstTime =
        initialOwnedHouseCount === 0 ? initialFirstTime : false;
      let nextAnnualIncome = 0;
      let nextExistingLoans: DsrLoanInput[] = [];
      let nextOverdraftLimit = 0;
      let nextNewLoanRate = defaultRate;
      let nextRateType: DsrRateType = 'variable';
      let nextIntroductoryPeriodMonths = 60;
      let nextTermMonths: number = MORTGAGE_LIMIT_POLICY.defaultTermMonths;
      let nextRepaymentMethod: MortgageLimitRepaymentMethod = 'equal-payment';
      let nextLoanPreset: MortgageLoanPreset = 'bank';
      let nextCustomLtvPercent: number | null = null;
      let nextIncomeCriterion: MortgageIncomeCriterion = 'dsr';
      let nextDtiLimitPercent: number = MORTGAGE_LIMIT_POLICY.dtiLimitPercent;
      let nextApplyPriceCap = true;
      let nextSeniorDebt = 0;
      let nextHasDefenseFundInsurance = false;
      let nextUseDti = false;

      if (typeof draftValues.collateralValue === 'number') {
        nextCollateral = draftValues.collateralValue;
      }
      if (typeof draftValues.isCollateralManual === 'boolean') {
        nextIsCollateralManual = draftValues.isCollateralManual;
      }
      if (
        typeof draftValues.ownedHouseCount === 'number' &&
        initialOwnedHouseCount === 0
      ) {
        nextOwnedHouseCount = Math.min(
          2,
          Math.max(0, Math.round(draftValues.ownedHouseCount))
        );
      }
      if (typeof draftValues.isFirstTime === 'boolean' && !initialFirstTime) {
        nextIsFirstTime =
          nextOwnedHouseCount === 0 ? draftValues.isFirstTime : false;
      }
      if (typeof draftValues.overdraftLimit === 'number') {
        nextOverdraftLimit = Math.max(
          0,
          Math.round(draftValues.overdraftLimit)
        );
      }
      if (
        draftValues.rateType === 'fixed' ||
        draftValues.rateType === 'variable' ||
        draftValues.rateType === 'mixed' ||
        draftValues.rateType === 'periodic'
      ) {
        nextRateType = draftValues.rateType;
      }
      if (typeof draftValues.introductoryPeriodMonths === 'number') {
        nextIntroductoryPeriodMonths = Math.max(
          1,
          Math.round(draftValues.introductoryPeriodMonths)
        );
      }
      if (
        draftValues.loanPreset === 'bank' ||
        draftValues.loanPreset === 'policy'
      ) {
        nextLoanPreset = draftValues.loanPreset;
      }
      if (typeof draftValues.customLtvPercent === 'number') {
        nextCustomLtvPercent = draftValues.customLtvPercent;
      } else if (draftValues.customLtvPercent === false) {
        nextCustomLtvPercent = null;
      }
      if (
        draftValues.incomeCriterion === 'dsr' ||
        draftValues.incomeCriterion === 'dti'
      ) {
        nextIncomeCriterion = draftValues.incomeCriterion;
      }
      if (typeof draftValues.dtiLimitPercent === 'number') {
        nextDtiLimitPercent = Math.min(
          100,
          Math.max(1, Math.round(draftValues.dtiLimitPercent))
        );
      }
      if (typeof draftValues.applyPriceCap === 'boolean') {
        nextApplyPriceCap = draftValues.applyPriceCap;
      }
      if (typeof draftValues.seniorDebt === 'number') {
        nextSeniorDebt = Math.max(0, Math.round(draftValues.seniorDebt));
      }
      if (typeof draftValues.hasDefenseFundInsurance === 'boolean') {
        nextHasDefenseFundInsurance = draftValues.hasDefenseFundInsurance;
      }
      if (typeof draftValues.useDti === 'boolean') {
        nextUseDti = draftValues.useDti;
      }
      if (typeof draftValues.existingLoansJson === 'string') {
        try {
          const parsedLoans: unknown = JSON.parse(
            draftValues.existingLoansJson
          );
          if (Array.isArray(parsedLoans)) {
            nextExistingLoans = parsedLoans;
          }
        } catch {
          // 손상된 초안 목록 무시
        }
      }

      const nextAutoFilled: MortgageAutoFilledFields = {};
      const nextSuggestions: MortgageSuggestionsState = {};
      let nextSession: CalculatorSessionState = initialSession;
      let sessionChanged = false;

      let restoredFromFunds = false;
      const fundsHandoff = consumeHandoff('zento:funds-handoff:v1');
      if (fundsHandoff) {
        if (
          fundsHandoff.salePrice !== undefined &&
          fundsHandoff.salePrice > 0
        ) {
          nextSalePrice = fundsHandoff.salePrice;
          if (!nextIsCollateralManual) {
            nextCollateral = fundsHandoff.salePrice;
          }
          restoredFromFunds = true;
        }
        if (
          fundsHandoff.regionCode &&
          resolveHousingRegion(fundsHandoff.regionCode)
        ) {
          nextRegionCode = fundsHandoff.regionCode;
          restoredFromFunds = true;
        }
      }

      let restoredFromLoan = false;
      const loanHandoff = readHandoff('zento:loan-handoff:v1');
      if (loanHandoff) {
        if (loanHandoff.annualIncome > 0) {
          nextAnnualIncome = loanHandoff.annualIncome;
          restoredFromLoan = true;
        }
        if (loanHandoff.existingLoans.length > 0) {
          nextExistingLoans = loanHandoff.existingLoans;
          restoredFromLoan = true;
        }
      }

      const hasExplicitSalePriceParam = initialSalePrice > 0;
      const hasExplicitRegionParam =
        Boolean(searchParams.get('regionCode')) &&
        Boolean(resolveHousingRegion(searchParams.get('regionCode') ?? ''));
      const { price: salePriceRes, region: regionRes } =
        resolvePurchasePairHydration(nextSession, {
          toolId: TOOL_ID,
          mode: 'default',
          priceFieldName: 'salePrice',
          regionFieldName: 'regionCode',
        });

      if (
        !hasExplicitSalePriceParam &&
        !(fundsHandoff?.salePrice && fundsHandoff.salePrice > 0)
      ) {
        if (
          salePriceRes.action === 'keep-draft' &&
          typeof salePriceRes.draftValue === 'number'
        ) {
          nextSalePrice = salePriceRes.draftValue;
          if (!nextIsCollateralManual) {
            nextCollateral = salePriceRes.draftValue;
          }
          if (
            salePriceRes.draftProvenance === 'auto-filled' &&
            salePriceRes.draftSourceTool
          ) {
            nextAutoFilled.salePrice = salePriceRes.draftSourceTool;
          }
          if (salePriceRes.suggestion) {
            nextSuggestions.salePrice = salePriceRes.suggestion;
          }
        } else if (
          salePriceRes.action === 'auto-fill' &&
          salePriceRes.sharedEntry &&
          typeof salePriceRes.sharedEntry.value === 'number' &&
          salePriceRes.sharedEntry.value > 0
        ) {
          nextSalePrice = Math.round(salePriceRes.sharedEntry.value);
          if (!nextIsCollateralManual) {
            nextCollateral = nextSalePrice;
          }
          nextAutoFilled.salePrice = salePriceRes.sharedEntry.sourceTool;
          nextSession = recordAutoFilledField(nextSession, {
            toolId: TOOL_ID,
            mode: 'default',
            fieldName: 'salePrice',
            value: nextSalePrice,
            sourceTool: salePriceRes.sharedEntry.sourceTool,
            appliedSeq: salePriceRes.sharedEntry.seq,
          });
          sessionChanged = true;
        } else if (salePriceRes.suggestion) {
          nextSuggestions.salePrice = salePriceRes.suggestion;
        }
      }

      if (
        !hasExplicitRegionParam &&
        !(
          fundsHandoff?.regionCode &&
          resolveHousingRegion(fundsHandoff.regionCode)
        )
      ) {
        if (
          regionRes.action === 'keep-draft' &&
          typeof regionRes.draftValue === 'string' &&
          resolveHousingRegion(regionRes.draftValue)
        ) {
          nextRegionCode = regionRes.draftValue;
          if (
            regionRes.draftProvenance === 'auto-filled' &&
            regionRes.draftSourceTool
          ) {
            nextAutoFilled.regionCode = regionRes.draftSourceTool;
          }
          if (regionRes.suggestion) {
            nextSuggestions.regionCode = regionRes.suggestion;
          }
        } else if (
          regionRes.action === 'auto-fill' &&
          regionRes.sharedEntry &&
          typeof regionRes.sharedEntry.value === 'string' &&
          resolveHousingRegion(regionRes.sharedEntry.value)
        ) {
          nextRegionCode = regionRes.sharedEntry.value;
          nextAutoFilled.regionCode = regionRes.sharedEntry.sourceTool;
          nextSession = recordAutoFilledField(nextSession, {
            toolId: TOOL_ID,
            mode: 'default',
            fieldName: 'regionCode',
            value: nextRegionCode,
            sourceTool: regionRes.sharedEntry.sourceTool,
            appliedSeq: regionRes.sharedEntry.seq,
          });
          sessionChanged = true;
        } else if (regionRes.suggestion) {
          nextSuggestions.regionCode = regionRes.suggestion;
        }
      }

      if (!restoredFromLoan) {
        const incomeRes = resolveFieldHydration(nextSession, {
          toolId: TOOL_ID,
          mode: 'default',
          fieldName: 'annualIncome',
          sharedKey: 'loan.dsr.annualIncomeWon',
          policy: 'suggest',
        });
        if (
          incomeRes.action === 'keep-draft' &&
          typeof incomeRes.draftValue === 'number'
        ) {
          nextAnnualIncome = Math.max(0, Math.round(incomeRes.draftValue));
          if (incomeRes.suggestion) {
            nextSuggestions.annualIncome = incomeRes.suggestion;
          }
        } else if (incomeRes.suggestion) {
          nextSuggestions.annualIncome = incomeRes.suggestion;
        }
      }

      const rateRes = resolveFieldHydration(nextSession, {
        toolId: TOOL_ID,
        mode: 'default',
        fieldName: 'newLoanRate',
        sharedKey: 'loan.newMortgage.annualRate',
        policy: 'auto',
      });
      if (
        rateRes.action === 'keep-draft' &&
        typeof rateRes.draftValue === 'number'
      ) {
        nextNewLoanRate = rateRes.draftValue;
        if (
          rateRes.draftProvenance === 'auto-filled' &&
          rateRes.draftSourceTool
        ) {
          nextAutoFilled.newLoanRate = rateRes.draftSourceTool;
        }
        if (rateRes.suggestion) {
          nextSuggestions.newLoanRate = rateRes.suggestion;
        }
      } else if (
        rateRes.action === 'auto-fill' &&
        rateRes.sharedEntry &&
        typeof rateRes.sharedEntry.value === 'number' &&
        rateRes.sharedEntry.value >= 0 &&
        rateRes.sharedEntry.value <= 30
      ) {
        nextNewLoanRate = rateRes.sharedEntry.value;
        nextAutoFilled.newLoanRate = rateRes.sharedEntry.sourceTool;
        nextSession = recordAutoFilledField(nextSession, {
          toolId: TOOL_ID,
          mode: 'default',
          fieldName: 'newLoanRate',
          value: nextNewLoanRate,
          sourceTool: rateRes.sharedEntry.sourceTool,
          appliedSeq: rateRes.sharedEntry.seq,
        });
        sessionChanged = true;
      } else if (rateRes.suggestion) {
        nextSuggestions.newLoanRate = rateRes.suggestion;
      }

      const termRes = resolveFieldHydration(nextSession, {
        toolId: TOOL_ID,
        mode: 'default',
        fieldName: 'termMonths',
        sharedKey: 'loan.newMortgage.termMonths',
        policy: 'auto',
      });
      if (
        termRes.action === 'keep-draft' &&
        typeof termRes.draftValue === 'number'
      ) {
        nextTermMonths = Math.min(
          600,
          Math.max(12, Math.round(termRes.draftValue))
        );
        if (
          termRes.draftProvenance === 'auto-filled' &&
          termRes.draftSourceTool
        ) {
          nextAutoFilled.termMonths = termRes.draftSourceTool;
        }
        if (termRes.suggestion) {
          nextSuggestions.termMonths = termRes.suggestion;
        }
      } else if (
        termRes.action === 'auto-fill' &&
        termRes.sharedEntry &&
        typeof termRes.sharedEntry.value === 'number' &&
        termRes.sharedEntry.value >= 12 &&
        termRes.sharedEntry.value <= 600
      ) {
        nextTermMonths = Math.round(termRes.sharedEntry.value);
        nextAutoFilled.termMonths = termRes.sharedEntry.sourceTool;
        nextSession = recordAutoFilledField(nextSession, {
          toolId: TOOL_ID,
          mode: 'default',
          fieldName: 'termMonths',
          value: nextTermMonths,
          sourceTool: termRes.sharedEntry.sourceTool,
          appliedSeq: termRes.sharedEntry.seq,
        });
        sessionChanged = true;
      } else if (termRes.suggestion) {
        nextSuggestions.termMonths = termRes.suggestion;
      }

      const methodRes = resolveFieldHydration(nextSession, {
        toolId: TOOL_ID,
        mode: 'default',
        fieldName: 'repaymentMethod',
        sharedKey: 'loan.newMortgage.repaymentMethod',
        policy: 'auto',
      });
      if (
        methodRes.action === 'keep-draft' &&
        (methodRes.draftValue === 'equal-payment' ||
          methodRes.draftValue === 'equal-principal')
      ) {
        nextRepaymentMethod = methodRes.draftValue;
        if (
          methodRes.draftProvenance === 'auto-filled' &&
          methodRes.draftSourceTool
        ) {
          nextAutoFilled.repaymentMethod = methodRes.draftSourceTool;
        }
        if (methodRes.suggestion) {
          nextSuggestions.repaymentMethod = methodRes.suggestion;
        }
      } else if (
        methodRes.action === 'auto-fill' &&
        methodRes.sharedEntry &&
        (methodRes.sharedEntry.value === 'equal-payment' ||
          methodRes.sharedEntry.value === 'equal-principal')
      ) {
        nextRepaymentMethod = methodRes.sharedEntry.value;
        nextAutoFilled.repaymentMethod = methodRes.sharedEntry.sourceTool;
        nextSession = recordAutoFilledField(nextSession, {
          toolId: TOOL_ID,
          mode: 'default',
          fieldName: 'repaymentMethod',
          value: nextRepaymentMethod,
          sourceTool: methodRes.sharedEntry.sourceTool,
          appliedSeq: methodRes.sharedEntry.seq,
        });
        sessionChanged = true;
      } else if (
        methodRes.suggestion &&
        (methodRes.suggestion.value === 'equal-payment' ||
          methodRes.suggestion.value === 'equal-principal')
      ) {
        nextSuggestions.repaymentMethod = methodRes.suggestion;
      }

      if (sessionChanged) {
        updateCalculatorSession(() => nextSession, initialSession.generation);
      }

      const hasAnyDraftOrShared =
        Object.keys(draftValues).length > 0 ||
        restoredFromFunds ||
        restoredFromLoan ||
        Object.keys(nextAutoFilled).length > 0;

      if (hasAnyDraftOrShared) {
        if (
          restoredFromFunds ||
          nextAutoFilled.salePrice ||
          typeof draftValues.salePrice === 'number'
        ) {
          setSalePrice(nextSalePrice);
        }
        if (
          typeof draftValues.collateralValue === 'number' ||
          restoredFromFunds ||
          nextAutoFilled.salePrice
        ) {
          setCollateralValue(nextCollateral);
        }
        if (typeof draftValues.isCollateralManual === 'boolean') {
          isCollateralManualRef.current = nextIsCollateralManual;
          setIsCollateralManual(nextIsCollateralManual);
        }
        if (
          restoredFromFunds ||
          nextAutoFilled.regionCode ||
          typeof draftValues.regionCode === 'string'
        ) {
          setRegionCode(nextRegionCode);
        }
        if (
          fundsHandoff?.regionCode ||
          nextAutoFilled.regionCode ||
          typeof draftValues.regionCode === 'string'
        ) {
          setIsRegionExample(false);
        }
        if (typeof draftValues.ownedHouseCount === 'number') {
          setOwnedHouseCount(nextOwnedHouseCount);
        }
        if (typeof draftValues.isFirstTime === 'boolean') {
          setIsFirstTime(nextIsFirstTime);
        }
        if (restoredFromLoan || typeof draftValues.annualIncome === 'number') {
          setAnnualIncome(nextAnnualIncome);
        }
        if (
          restoredFromLoan ||
          typeof draftValues.existingLoansJson === 'string'
        ) {
          setExistingLoans(nextExistingLoans);
        }
        if (typeof draftValues.overdraftLimit === 'number') {
          setOverdraftLimit(nextOverdraftLimit);
        }
        if (
          nextAutoFilled.newLoanRate ||
          typeof draftValues.newLoanRate === 'number'
        ) {
          setNewLoanRate(nextNewLoanRate);
        }
        if (
          draftValues.rateType === 'fixed' ||
          draftValues.rateType === 'variable' ||
          draftValues.rateType === 'mixed' ||
          draftValues.rateType === 'periodic'
        ) {
          setRateType(nextRateType);
        }
        if (typeof draftValues.introductoryPeriodMonths === 'number') {
          setIntroductoryPeriodMonths(nextIntroductoryPeriodMonths);
        }
        if (
          nextAutoFilled.termMonths ||
          typeof draftValues.termMonths === 'number'
        ) {
          setTermMonths(nextTermMonths);
        }
        if (
          nextAutoFilled.repaymentMethod ||
          typeof draftValues.repaymentMethod === 'string'
        ) {
          setRepaymentMethod(nextRepaymentMethod);
        }
        if (
          draftValues.loanPreset === 'bank' ||
          draftValues.loanPreset === 'policy'
        ) {
          setLoanPreset(nextLoanPreset);
        }
        if (
          typeof draftValues.customLtvPercent === 'number' ||
          draftValues.customLtvPercent === false
        ) {
          setCustomLtvPercent(nextCustomLtvPercent);
        }
        if (
          draftValues.incomeCriterion === 'dsr' ||
          draftValues.incomeCriterion === 'dti'
        ) {
          setIncomeCriterion(nextIncomeCriterion);
        }
        if (typeof draftValues.dtiLimitPercent === 'number') {
          setDtiLimitPercent(nextDtiLimitPercent);
        }
        if (typeof draftValues.applyPriceCap === 'boolean') {
          setApplyPriceCap(nextApplyPriceCap);
        }
        if (typeof draftValues.seniorDebt === 'number') {
          setSeniorDebt(nextSeniorDebt);
        }
        if (typeof draftValues.hasDefenseFundInsurance === 'boolean') {
          setHasDefenseFundInsurance(nextHasDefenseFundInsurance);
        }
        if (typeof draftValues.useDti === 'boolean') {
          setUseDti(nextUseDti);
        }
      }

      if (Object.keys(nextAutoFilled).length > 0) {
        setAutoFilledFields(nextAutoFilled);
      }
      if (Object.keys(nextSuggestions).length > 0) {
        setSuggestions(nextSuggestions);
      }

      if (restoredFromFunds) {
        entrySourceRef.current = 'home-hero';
      } else if (restoredFromLoan) {
        entrySourceRef.current = 'handoff';
      }

      stripSensitiveParamsFromCurrentUrl(['salePrice', 'collateralValue']);
    });

    return () => {
      active = false;
    };
  }, [
    defaultRate,
    initialCollateral,
    initialFirstTime,
    initialOwnedHouseCount,
    initialRegionCode,
    initialSalePrice,
    searchParams,
  ]);

  const sidoCode = findSidoCodeForDistrict(regionCode);
  const selectedSido =
    REGION_OPTIONS.find(option => option.code === sidoCode) ??
    REGION_OPTIONS[0];
  const selectedDistrict = selectedSido?.districts.find(
    district => district.code === regionCode
  );
  const resolvedRegion = resolveHousingRegion(regionCode);
  const asOfDate = useKstDate();
  const activePolicy = getMortgagePolicyFor(asOfDate);
  const autoLtv = useMemo(() => {
    if (!resolvedRegion) {
      return { ratio: 0, label: '지역 선택 필요' };
    }
    return resolveLtvLimit({
      region: resolvedRegion,
      policy: activePolicy ?? undefined,
      ownedHouseCount,
      isFirstTime: ownedHouseCount === 0 && isFirstTime,
      collateralValue,
      loanPreset,
    });
  }, [
    isFirstTime,
    ownedHouseCount,
    resolvedRegion,
    activePolicy,
    collateralValue,
    loanPreset,
  ]);

  const handleLoanPresetChange = (nextPreset: MortgageLoanPreset) => {
    setLoanPreset(nextPreset);
    commitFieldToSession('loanPreset', nextPreset);
    // 담보 비율은 대출 종류와 소재지에 맞는 자동 값에서 다시 시작한다.
    setCustomLtvPercent(null);
    commitFieldToSession('customLtvPercent', false);
    if (nextPreset === 'policy') {
      setIncomeCriterion('dti');
      setDtiLimitPercent(MORTGAGE_LIMIT_POLICY.policyLoanDefaultDtiPercent);
      setApplyPriceCap(false);
      commitFieldToSession('incomeCriterion', 'dti');
      commitFieldToSession(
        'dtiLimitPercent',
        MORTGAGE_LIMIT_POLICY.policyLoanDefaultDtiPercent
      );
      commitFieldToSession('applyPriceCap', false);
      return;
    }

    setIncomeCriterion('dsr');
    setDtiLimitPercent(MORTGAGE_LIMIT_POLICY.dtiLimitPercent);
    setApplyPriceCap(true);
    commitFieldToSession('incomeCriterion', 'dsr');
    commitFieldToSession(
      'dtiLimitPercent',
      MORTGAGE_LIMIT_POLICY.dtiLimitPercent
    );
    commitFieldToSession('applyPriceCap', true);
  };

  const handleIncomeCriterionChange = (
    nextCriterion: MortgageIncomeCriterion
  ) => {
    setIncomeCriterion(nextCriterion);
    commitFieldToSession('incomeCriterion', nextCriterion);
    if (nextCriterion === 'dti') {
      const nextDti =
        dtiLimitPercent === MORTGAGE_LIMIT_POLICY.dtiLimitPercent
          ? MORTGAGE_LIMIT_POLICY.policyLoanDefaultDtiPercent
          : dtiLimitPercent;
      setDtiLimitPercent(nextDti);
      setApplyPriceCap(false);
      commitFieldToSession('dtiLimitPercent', nextDti);
      commitFieldToSession('applyPriceCap', false);
    } else {
      setDtiLimitPercent(MORTGAGE_LIMIT_POLICY.dtiLimitPercent);
      setApplyPriceCap(true);
      commitFieldToSession(
        'dtiLimitPercent',
        MORTGAGE_LIMIT_POLICY.dtiLimitPercent
      );
      commitFieldToSession('applyPriceCap', true);
    }
  };

  const commitFieldToSession = useCallback(
    (
      fieldName: string,
      value: string | number | boolean,
      sharedKey?: SharedFieldKey,
      sharedValue?: string | number | boolean | null
    ) => {
      setHasEdited(true);
      updateCalculatorSession(current => {
        if (sharedKey && sharedValue === null) {
          return clearToolField(current, {
            toolId: TOOL_ID,
            mode: 'default',
            fieldName,
            emptyValue: 0,
            sharedKey,
          });
        }
        return commitToolField(current, {
          toolId: TOOL_ID,
          mode: 'default',
          fieldName,
          value,
          sharedKey,
          sharedValue: sharedValue ?? undefined,
        });
      }, generationRef.current);
    },
    []
  );

  /** 세션에 저장하지 않는 항목도 직접 고친 것으로 남긴다. */
  const editUnsavedField =
    <Value,>(setValue: (value: Value) => void) =>
    (value: Value) => {
      setHasEdited(true);
      setValue(value);
    };
  const handleSeniorDebtChange = editUnsavedField(setSeniorDebt);

  const handleSalePriceChange = (nextSalePrice: number) => {
    const normalized = Number.isFinite(nextSalePrice)
      ? Math.max(0, Math.round(nextSalePrice))
      : 0;
    setSalePrice(normalized);
    if (!isCollateralManualRef.current) {
      setCollateralValue(normalized);
      commitFieldToSession('collateralValue', normalized);
    }
    setAutoFilledFields(prev => ({ ...prev, salePrice: undefined }));
    setSuggestions(prev => ({ ...prev, salePrice: undefined }));
    commitFieldToSession(
      'salePrice',
      normalized,
      'purchase.priceWon',
      normalized > 0 ? normalized : null
    );
  };

  const handleCollateralChange = (nextCollateral: number) => {
    const normalized = Number.isFinite(nextCollateral)
      ? Math.max(0, Math.round(nextCollateral))
      : 0;
    isCollateralManualRef.current = true;
    setIsCollateralManual(true);
    setCollateralValue(normalized);
    commitFieldToSession('isCollateralManual', true);
    commitFieldToSession('collateralValue', normalized);
  };

  const handleRegionCodeChange = (nextRegionCode: string) => {
    setRegionCode(nextRegionCode);
    setIsRegionExample(false);
    setAutoFilledFields(prev => ({ ...prev, regionCode: undefined }));
    setSuggestions(prev => ({ ...prev, regionCode: undefined }));
    if (resolveHousingRegion(nextRegionCode)) {
      commitFieldToSession(
        'regionCode',
        nextRegionCode,
        'purchase.regionCode',
        nextRegionCode
      );
    }
  };

  const handleSidoChange = (nextSidoCode: string) => {
    const nextSido = REGION_OPTIONS.find(
      option => option.code === nextSidoCode
    );
    const firstDistrictCode = nextSido?.districts[0]?.code;
    if (firstDistrictCode) {
      handleRegionCodeChange(firstDistrictCode);
    }
  };

  const handleAnnualIncomeChange = (nextIncome: number) => {
    const normalized = Number.isFinite(nextIncome)
      ? Math.max(0, Math.round(nextIncome))
      : 0;
    setAnnualIncome(normalized);
    setSuggestions(prev => ({ ...prev, annualIncome: undefined }));
    commitFieldToSession(
      'annualIncome',
      normalized,
      'loan.dsr.annualIncomeWon',
      normalized > 0 ? normalized : null
    );
  };

  const handleNewLoanRateChange = (nextRate: number) => {
    setNewLoanRate(nextRate);
    setAutoFilledFields(prev => ({ ...prev, newLoanRate: undefined }));
    setSuggestions(prev => ({ ...prev, newLoanRate: undefined }));
    if (Number.isFinite(nextRate) && nextRate >= 0 && nextRate <= 30) {
      commitFieldToSession(
        'newLoanRate',
        nextRate,
        'loan.newMortgage.annualRate',
        nextRate
      );
    }
  };

  const handleTermMonthsChange = (nextTerm: number) => {
    const normalized = Number.isFinite(nextTerm)
      ? Math.max(12, Math.min(600, Math.round(nextTerm)))
      : 12;
    setTermMonths(normalized);
    setAutoFilledFields(prev => ({ ...prev, termMonths: undefined }));
    setSuggestions(prev => ({ ...prev, termMonths: undefined }));
    commitFieldToSession(
      'termMonths',
      normalized,
      'loan.newMortgage.termMonths',
      normalized
    );
  };

  const handleRepaymentMethodChange = (
    nextMethod: MortgageLimitRepaymentMethod
  ) => {
    setRepaymentMethod(nextMethod);
    setAutoFilledFields(prev => ({ ...prev, repaymentMethod: undefined }));
    setSuggestions(prev => ({ ...prev, repaymentMethod: undefined }));
    commitFieldToSession(
      'repaymentMethod',
      nextMethod,
      'loan.newMortgage.repaymentMethod',
      nextMethod
    );
  };

  const handleAddExistingLoan = () => {
    const nextIndex = existingLoans.length + 1;
    const nextList: DsrLoanInput[] = [
      ...existingLoans,
      {
        id: `existing-${nextIndex}`,
        name: `보유 대출 ${nextIndex}`,
        loanType: 'credit',
        balance: 0,
        annualRate: 4.5,
        termMonths: 60,
        repaymentMethod: 'equal-payment',
        rateType: 'variable',
        regionType: 'none',
      },
    ];
    setExistingLoans(nextList);
    commitFieldToSession('existingLoansJson', JSON.stringify(nextList));
  };

  const handleUpdateExistingLoan = (loanId: string, nextLoan: DsrLoanInput) => {
    const nextList = existingLoans.map(loan =>
      loan.id === loanId ? nextLoan : loan
    );
    setExistingLoans(nextList);
    commitFieldToSession('existingLoansJson', JSON.stringify(nextList));
  };

  const handleRemoveExistingLoan = (loanId: string) => {
    const nextList = existingLoans
      .filter(loan => loan.id !== loanId)
      .map((loan, index) => ({
        ...loan,
        id: `existing-${index + 1}`,
        name: `보유 대출 ${index + 1}`,
      }));
    setExistingLoans(nextList);
    commitFieldToSession('existingLoansJson', JSON.stringify(nextList));
  };

  const handleResetCurrent = () => {
    resetLocalState();
    updateCalculatorSession(
      current => resetSingleTool(current, { toolId: TOOL_ID }),
      generationRef.current
    );
  };

  const handleResetAll = () => {
    const latestSession = readCalculatorSession();
    generationRef.current = latestSession.generation;
    setSessionGeneration(latestSession.generation);
    resetLocalState();
  };

  const applySuggestionItem = useCallback(
    (
      key: keyof MortgageSuggestionsState,
      suggestion: FieldSuggestion,
      fieldName: string
    ) => {
      setHasEdited(true);
      if (key === 'salePrice' && typeof suggestion.value === 'number') {
        const val = Math.round(suggestion.value);
        setSalePrice(val);
        if (!isCollateralManual) {
          setCollateralValue(val);
        }
        setAutoFilledFields(prev => ({
          ...prev,
          salePrice: suggestion.sourceTool,
        }));
      } else if (
        key === 'regionCode' &&
        typeof suggestion.value === 'string' &&
        resolveHousingRegion(suggestion.value)
      ) {
        setRegionCode(suggestion.value);
        setIsRegionExample(false);
        setAutoFilledFields(prev => ({
          ...prev,
          regionCode: suggestion.sourceTool,
        }));
      } else if (
        key === 'annualIncome' &&
        typeof suggestion.value === 'number'
      ) {
        setAnnualIncome(Math.round(suggestion.value));
      } else if (
        key === 'newLoanRate' &&
        typeof suggestion.value === 'number'
      ) {
        setNewLoanRate(suggestion.value);
        setAutoFilledFields(prev => ({
          ...prev,
          newLoanRate: suggestion.sourceTool,
        }));
      } else if (key === 'termMonths' && typeof suggestion.value === 'number') {
        setTermMonths(Math.round(suggestion.value));
        setAutoFilledFields(prev => ({
          ...prev,
          termMonths: suggestion.sourceTool,
        }));
      } else if (
        key === 'repaymentMethod' &&
        (suggestion.value === 'equal-payment' ||
          suggestion.value === 'equal-principal')
      ) {
        setRepaymentMethod(suggestion.value);
        setAutoFilledFields(prev => ({
          ...prev,
          repaymentMethod: suggestion.sourceTool,
        }));
      }

      updateCalculatorSession(
        current =>
          applySuggestedField(current, {
            toolId: TOOL_ID,
            mode: 'default',
            fieldName,
            value: suggestion.value,
            sourceTool: suggestion.sourceTool,
            appliedSeq: suggestion.seq,
          }),
        sessionGeneration
      );
      setSuggestions(prev => ({ ...prev, [key]: undefined }));
    },
    [isCollateralManual, sessionGeneration]
  );

  const dismissSuggestionItem = useCallback(
    (
      key: keyof MortgageSuggestionsState,
      suggestion: FieldSuggestion,
      fieldName: string
    ) => {
      updateCalculatorSession(
        current =>
          dismissSuggestion(current, {
            toolId: TOOL_ID,
            mode: 'default',
            fieldName,
            dismissedSeq: suggestion.seq,
          }),
        sessionGeneration
      );
      setSuggestions(prev => ({ ...prev, [key]: undefined }));
    },
    [sessionGeneration]
  );

  const suggestionItems = useMemo<SuggestionGroupItem[]>(() => {
    const items: SuggestionGroupItem[] = [];

    if (
      suggestions.salePrice &&
      typeof suggestions.salePrice.value === 'number'
    ) {
      const s = suggestions.salePrice;
      items.push({
        id: 'mortgage-sale-price',
        sourceTool: s.sourceTool,
        summaryText: `매매가 ${formatCurrencyToKoreanUnits(s.value as number)}이 있어요.`,
        actionLabel: '매매가 적용',
        onApply: () => applySuggestionItem('salePrice', s, 'salePrice'),
        onDismiss: () => dismissSuggestionItem('salePrice', s, 'salePrice'),
      });
    }

    if (
      suggestions.regionCode &&
      typeof suggestions.regionCode.value === 'string'
    ) {
      const s = suggestions.regionCode;
      items.push({
        id: 'mortgage-region-code',
        sourceTool: s.sourceTool,
        summaryText: `소재지 ${getDistrictDisplayLabel(s.value as string)}가 있어요.`,
        actionLabel: '지역 적용',
        onApply: () => applySuggestionItem('regionCode', s, 'regionCode'),
        onDismiss: () => dismissSuggestionItem('regionCode', s, 'regionCode'),
      });
    }

    if (
      suggestions.annualIncome &&
      typeof suggestions.annualIncome.value === 'number'
    ) {
      const s = suggestions.annualIncome;
      items.push({
        id: 'mortgage-annual-income',
        sourceTool: s.sourceTool,
        summaryText: `연소득 ${formatCurrencyToKoreanUnits(s.value as number)}이 있어요 (부부 합산 기준이 다르면 적용 후 수정하세요).`,
        actionLabel: '연소득 적용',
        onApply: () => applySuggestionItem('annualIncome', s, 'annualIncome'),
        onDismiss: () =>
          dismissSuggestionItem('annualIncome', s, 'annualIncome'),
      });
    }

    if (
      suggestions.newLoanRate &&
      typeof suggestions.newLoanRate.value === 'number'
    ) {
      const s = suggestions.newLoanRate;
      items.push({
        id: 'mortgage-loan-rate',
        sourceTool: s.sourceTool,
        summaryText: `신규 주담대 금리 연 ${s.value}%를 가져올 수 있어요.`,
        actionLabel: '금리 적용',
        onApply: () => applySuggestionItem('newLoanRate', s, 'newLoanRate'),
        onDismiss: () => dismissSuggestionItem('newLoanRate', s, 'newLoanRate'),
      });
    }

    if (
      suggestions.termMonths &&
      typeof suggestions.termMonths.value === 'number'
    ) {
      const s = suggestions.termMonths;
      items.push({
        id: 'mortgage-loan-term',
        sourceTool: s.sourceTool,
        summaryText: `대출 기간 ${s.value}개월을 가져올 수 있어요.`,
        actionLabel: '기간 적용',
        onApply: () => applySuggestionItem('termMonths', s, 'termMonths'),
        onDismiss: () => dismissSuggestionItem('termMonths', s, 'termMonths'),
      });
    }

    if (
      suggestions.repaymentMethod &&
      (suggestions.repaymentMethod.value === 'equal-payment' ||
        suggestions.repaymentMethod.value === 'equal-principal')
    ) {
      const s = suggestions.repaymentMethod;
      items.push({
        id: 'mortgage-repayment-method',
        sourceTool: s.sourceTool,
        summaryText: `상환 방식(${formatRepaymentMethodLabel(s.value as MortgageLimitRepaymentMethod)})을 가져올 수 있어요.`,
        actionLabel: '방식 적용',
        onApply: () =>
          applySuggestionItem('repaymentMethod', s, 'repaymentMethod'),
        onDismiss: () =>
          dismissSuggestionItem('repaymentMethod', s, 'repaymentMethod'),
      });
    }

    return items;
  }, [applySuggestionItem, dismissSuggestionItem, suggestions]);

  const dsrPolicy = asOfDate ? getDsrPolicyFor(asOfDate) : null;
  const held = incomeCriterion === 'dsr' && !!dsrPolicy?.isOutdated;

  const permit = resolveLandPermit(regionCode, asOfDate);

  const canCalculate = collateralValue > 0 && annualIncome > 0;

  const result = useMemo(() => {
    if (!canCalculate || !asOfDate || held) return null;

    return calculateMortgageLimit({
      salePrice,
      collateralValue,
      regionCode,
      ownedHouseCount,
      isFirstTime: ownedHouseCount === 0 && isFirstTime,
      annualIncome,
      existingLoans,
      overdraftLimit,
      newLoanRate,
      rateType,
      introductoryPeriodMonths,
      termMonths,
      repaymentMethod,
      customLtvPercent,
      loanPreset,
      incomeCriterion,
      dtiLimitPercent,
      applyPriceCap,
      seniorDebt,
      hasDefenseFundInsurance,
      useDti,
      asOfDate,
    });
  }, [
    annualIncome,
    applyPriceCap,
    held,
    asOfDate,
    canCalculate,
    collateralValue,
    customLtvPercent,
    dtiLimitPercent,
    existingLoans,
    hasDefenseFundInsurance,
    incomeCriterion,
    introductoryPeriodMonths,
    isFirstTime,
    loanPreset,
    newLoanRate,
    overdraftLimit,
    ownedHouseCount,
    rateType,
    regionCode,
    repaymentMethod,
    salePrice,
    seniorDebt,
    termMonths,
    useDti,
  ]);

  useCalculationCompleteEvent({
    toolId: TOOL_ID,
    hasEdited,
    hasResult: result !== null,
    entrySourceRef,
  });

  const repaymentMethodLabel =
    REPAYMENT_METHOD_OPTIONS.find(option => option.value === repaymentMethod)
      ?.label ?? '원리금균등';

  return (
    <TooltipProvider delayDuration={0} skipDelayDuration={0}>
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-end gap-2">
          <CalculatorResetMenu
            onResetCurrent={handleResetCurrent}
            onResetAll={handleResetAll}
            scopeLabel="주담대 한도 계산기"
          />
        </div>

        {suggestionItems.length > 0 ? (
          <SharedSuggestionBanner items={suggestionItems} />
        ) : null}

        {/* 1. 결과를 내는 데 꼭 필요한 두 값 */}
        <Card>
          <CardHeader className="border-b border-hairline-soft">
            <CardTitle>1. 매매가와 연소득</CardTitle>
            <CardDescription>
              두 값을 넣으면 한도를 바로 계산합니다. 연소득은 브라우저
              주소(URL)에 넣지 않습니다.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-6 pt-5">
            <AmountInputField
              id="mortgage-sale-price"
              label="매매가"
              value={formatNumberWithCommas(salePrice)}
              onChange={raw => handleSalePriceChange(parseFormattedNumber(raw))}
              placeholder="매매가를 입력하세요"
              unitText="원"
              summaryText={
                salePrice > 0
                  ? formatCurrencyToKoreanUnits(salePrice)
                  : undefined
              }
              tooltipContent="계약서 기준 매매가입니다. 취득세·중개보수·비용계산기 연동에 이 금액을 씁니다."
              quickActions={[
                {
                  label: '+5천만',
                  amount: 50_000_000,
                  onSelect: () => handleSalePriceChange(salePrice + 50_000_000),
                },
                {
                  label: '+1억',
                  amount: 100_000_000,
                  onSelect: () =>
                    handleSalePriceChange(salePrice + 100_000_000),
                },
                {
                  label: '+5억',
                  amount: 500_000_000,
                  onSelect: () =>
                    handleSalePriceChange(salePrice + 500_000_000),
                },
                {
                  label: '지우기',
                  amount: 0,
                  onSelect: () => handleSalePriceChange(0),
                },
              ]}
            />
            <AutoFillProvenanceHint
              sourceTool={autoFilledFields.salePrice}
              fieldLabel="매매가"
            />

            <AmountInputField
              id="mortgage-annual-income"
              label="연소득 (세전 · 부부 합산 시 합산액)"
              value={formatNumberWithCommas(annualIncome)}
              onChange={raw =>
                handleAnnualIncomeChange(parseFormattedNumber(raw))
              }
              placeholder="연소득을 입력하세요"
              unitText="원"
              summaryText={
                annualIncome > 0
                  ? formatCurrencyToKoreanUnits(annualIncome)
                  : undefined
              }
              tooltipContent="소득 심사 기준이 되는 세전 연소득입니다. 부부 합산 심사 시 배우자 연소득을 합산해 입력하세요."
              quickActions={[
                {
                  label: '+500만',
                  amount: 5_000_000,
                  onSelect: () =>
                    handleAnnualIncomeChange(annualIncome + 5_000_000),
                },
                {
                  label: '+1천만',
                  amount: 10_000_000,
                  onSelect: () =>
                    handleAnnualIncomeChange(annualIncome + 10_000_000),
                },
                {
                  label: '+5천만',
                  amount: 50_000_000,
                  onSelect: () =>
                    handleAnnualIncomeChange(annualIncome + 50_000_000),
                },
                {
                  label: '지우기',
                  amount: 0,
                  onSelect: () => handleAnnualIncomeChange(0),
                },
              ]}
            />
          </CardContent>
        </Card>

        <div className="space-y-3 rounded-xl border border-hairline-soft bg-cream-soft/75 p-4 text-sm text-foreground">
          <div className="space-y-2">
            <Label className="text-xs font-semibold text-muted-foreground">
              대출 기준 빠른 선택
            </Label>
            <SegmentedControl
              label="대출 기준 빠른 선택"
              value={loanPreset}
              options={LOAN_PRESET_OPTIONS}
              onChange={handleLoanPresetChange}
            />
          </div>
          <div role="note" className="flex items-start gap-2.5 text-xs">
            <Info className="mt-0.5 h-4 w-4 shrink-0 text-primary-text" />
            <p className="leading-relaxed text-muted-foreground">
              {incomeCriterion === 'dsr' ? (
                held ? (
                  '오늘 적용할 은행 심사 기준을 확인 중이에요.'
                ) : (
                  <>
                    연소득과 기존 대출로 갚을 수 있는 금액을 계산해요.{' '}
                    {dsrPolicy
                      ? `은행권 DSR ${dsrPolicy.preset.regulatoryLimit}% 가정`
                      : ''}
                    {useDti ? ` · DTI ${dtiLimitPercent}% 함께 적용` : ''}
                  </>
                )
              ) : (
                <>
                  주택담보대출 원리금과 다른 빚의 이자를 반영해요. DTI{' '}
                  {dtiLimitPercent}% 가정
                </>
              )}
              {' · '}LTV{' '}
              {customLtvPercent !== null
                ? `직접 설정 ${customLtvPercent}%`
                : autoLtv.label}
              {applyPriceCap ? ' · 지역별 총액 상한 검토' : ' · 총액 상한 제외'}
            </p>
          </div>
          {loanPreset === 'policy' || incomeCriterion === 'dti' ? (
            <p className="text-xs leading-relaxed break-keep">
              비율을 설정해 보는 예시예요. 상품별 자격과 최대 대출금은 따로
              확인하세요.{' '}
              <Link
                href="/tools/purchase-policy-loan-eligibility"
                className="text-primary-text font-semibold underline underline-offset-4"
              >
                주택구입 정책대출 조건 확인
              </Link>
            </p>
          ) : null}
          <LoanCriteria asOfDate={asOfDate} />
        </div>

        {/* 2. 집 정보 */}
        <Card>
          <CardHeader className="border-b border-hairline-soft">
            <CardTitle>2. 집 정보와 소재지</CardTitle>
            <CardDescription>
              담보 시가와 소재지에 따라 LTV, 수도권·규제지역 총액 상한, 방공제
              금액이 자동으로 정해집니다.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-6 pt-5">
            <div className="space-y-2 rounded-xl border border-hairline-soft bg-surface/65 p-4">
              {/* '매매가와 같게'가 나타나도 아래 금액 버튼이 밀리지 않게 높이를 둔다. */}
              <div className="flex min-h-8 flex-wrap items-center justify-between gap-2">
                <span className="text-xs font-semibold text-muted-foreground">
                  담보 시가 안내
                </span>
                {isCollateralManual ? (
                  <Button
                    type="button"
                    variant="outline"
                    size="xs"
                    className="h-auto min-h-8 py-1.5"
                    onClick={() => {
                      isCollateralManualRef.current = false;
                      setIsCollateralManual(false);
                      setCollateralValue(salePrice);
                      commitFieldToSession('isCollateralManual', false);
                      commitFieldToSession('collateralValue', salePrice);
                    }}
                  >
                    매매가와 같게
                  </Button>
                ) : null}
              </div>
              <AmountInputField
                id="mortgage-collateral-value"
                label="담보 시가 (KB 시세 등)"
                value={formatNumberWithCommas(collateralValue)}
                onChange={raw =>
                  handleCollateralChange(parseFormattedNumber(raw))
                }
                placeholder="담보 시가를 입력하세요"
                unitText="원"
                summaryText={
                  collateralValue > 0
                    ? formatCurrencyToKoreanUnits(collateralValue)
                    : undefined
                }
                quickActions={[
                  {
                    label: '+5천만',
                    amount: 50_000_000,
                    onSelect: () =>
                      handleCollateralChange(collateralValue + 50_000_000),
                  },
                  {
                    label: '+1억',
                    amount: 100_000_000,
                    onSelect: () =>
                      handleCollateralChange(collateralValue + 100_000_000),
                  },
                ]}
              />
              <p className="text-xs leading-relaxed text-muted-foreground">
                기본값은 매매가와 같습니다.{' '}
                <strong className="text-foreground">
                  은행 시세(KB 시세 등)가 다르면 고치세요.
                </strong>{' '}
                LTV 한도와 수도권·규제지역 총액 상한은 담보 시가 기준입니다.
              </p>
            </div>

            <div className="grid calculator-fields gap-4">
              <div className="space-y-2">
                <Label
                  htmlFor="mortgage-region-sido"
                  className="text-sm font-semibold"
                >
                  시·도
                </Label>
                <Select value={sidoCode} onValueChange={handleSidoChange}>
                  <SelectTrigger
                    id="mortgage-region-sido"
                    className="h-10 w-full"
                  >
                    <SelectValue placeholder="시·도 선택" />
                  </SelectTrigger>
                  <SelectContent>
                    {REGION_OPTIONS.map(sido => (
                      <SelectItem key={sido.code} value={sido.code}>
                        {sido.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-2">
                <Label
                  htmlFor="mortgage-region-district"
                  className="text-sm font-semibold"
                >
                  시·군·구
                </Label>
                <Select
                  value={regionCode}
                  onValueChange={handleRegionCodeChange}
                >
                  <SelectTrigger
                    id="mortgage-region-district"
                    className="h-10 w-full"
                  >
                    <SelectValue placeholder="시·군·구 선택" />
                  </SelectTrigger>
                  <SelectContent>
                    {(selectedSido?.districts ?? []).map(district => (
                      <SelectItem key={district.code} value={district.code}>
                        {district.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>
            <AutoFillProvenanceHint
              sourceTool={autoFilledFields.regionCode}
              fieldLabel="소재지"
            />
            {isRegionExample ? (
              <p
                data-testid="example-region-hint"
                className="text-caption text-muted-foreground"
              >
                예시 지역({getDistrictDisplayLabel(regionCode)})으로 계산하고
                있어요. 실제 소재지를 선택해 주세요.
              </p>
            ) : null}

            {resolvedRegion ? (
              <div
                data-testid="region-badges"
                className="space-y-2 rounded-lg border border-hairline-soft bg-surface px-4 py-3 text-xs"
              >
                <div className="flex flex-wrap items-center gap-2">
                  <Badge variant="secondary">
                    {resolvedRegion.isCapitalArea ? '수도권' : '비수도권'}
                  </Badge>
                  <Badge
                    variant={
                      resolvedRegion.isRegulated ? 'default' : 'secondary'
                    }
                  >
                    {resolvedRegion.isRegulated ? '규제지역' : '비규제지역'}
                  </Badge>
                  <Badge variant="outline">
                    방공제:{' '}
                    {DEFENSE_FUND_ZONE_LABELS[resolvedRegion.defenseFundZone]}
                  </Badge>
                </div>
                {permit.status !== 'unknown' && (
                  <p
                    aria-label="담보 지역 토지거래허가 안내"
                    className="break-keep text-muted-foreground"
                  >
                    <span className="font-medium text-foreground">
                      토지거래허가구역
                    </span>{' '}
                    {permit.message}{' '}
                    <Link
                      className="underline underline-offset-4"
                      href="/blog/investment/land-transaction-permit-guide"
                    >
                      대상 확인 방법
                    </Link>
                  </p>
                )}
                {selectedDistrict?.defenseFundZoneSplit ? (
                  <p className="text-muted-foreground">
                    일부 읍·면 지역 안내:{' '}
                    {selectedDistrict.defenseFundZoneSplit.areas} 지역은 방공제
                    기준이 다를 수 있습니다.
                  </p>
                ) : null}
              </div>
            ) : null}

            <div className="space-y-3">
              <Label className="text-sm font-semibold">현재 보유 주택 수</Label>
              <SegmentedControl
                label="현재 보유 주택 수"
                value={String(ownedHouseCount) as '0' | '1' | '2'}
                options={HOUSE_COUNT_OPTIONS}
                onChange={editUnsavedField(next => {
                  const nextCount = Number(next);
                  setOwnedHouseCount(nextCount);
                  if (nextCount > 0) {
                    setIsFirstTime(false);
                  }
                })}
              />
            </div>

            <div className="flex items-start gap-2.5">
              <Checkbox
                id="mortgage-first-time"
                checked={ownedHouseCount === 0 && isFirstTime}
                disabled={ownedHouseCount > 0}
                onCheckedChange={editUnsavedField(checked =>
                  setIsFirstTime(Boolean(checked))
                )}
              />
              <div className="space-y-1">
                <Label
                  htmlFor="mortgage-first-time"
                  className="cursor-pointer font-medium"
                >
                  생애최초 주택 구입
                </Label>
                <p className="text-xs text-muted-foreground">
                  {ownedHouseCount > 0
                    ? '생애최초 특례는 무주택일 때만 적용돼요.'
                    : '생애최초 여부에 따라 적용되는 담보 비율이 달라져요.'}
                </p>
              </div>
            </div>

            <div className="space-y-3 rounded-xl border border-hairline-soft bg-surface/65 p-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <Label
                  htmlFor="mortgage-custom-ltv"
                  className="text-sm font-semibold"
                >
                  적용 LTV 비율
                </Label>
                <Badge variant="outline" data-testid="applied-ltv-badge">
                  {customLtvPercent !== null
                    ? `직접 설정 ${customLtvPercent}%`
                    : `자동: ${autoLtv.label}`}
                </Badge>
              </div>
              <div className="flex flex-wrap items-center gap-1.5">
                <Button
                  type="button"
                  variant={customLtvPercent === null ? 'default' : 'outline'}
                  size="xs"
                  className="h-auto min-h-8 py-1.5"
                  onClick={() => {
                    setCustomLtvPercent(null);
                    commitFieldToSession('customLtvPercent', false);
                  }}
                >
                  자동 ({Math.round(autoLtv.ratio * 100)}%)
                </Button>
                {MORTGAGE_LIMIT_POLICY.ltvQuickPresets.map(preset => (
                  <Button
                    key={preset}
                    type="button"
                    variant={
                      customLtvPercent === preset ? 'default' : 'outline'
                    }
                    size="xs"
                    className="h-auto min-h-8 py-1.5"
                    onClick={() => {
                      setCustomLtvPercent(preset);
                      commitFieldToSession('customLtvPercent', preset);
                    }}
                  >
                    LTV {preset}%
                  </Button>
                ))}
              </div>
              <div className="flex max-w-xs items-center gap-2">
                <EditableNumberInput
                  id="mortgage-custom-ltv"
                  type="number"
                  inputMode="numeric"
                  min={0}
                  max={100}
                  step="1"
                  value={
                    customLtvPercent !== null
                      ? customLtvPercent
                      : Math.round(autoLtv.ratio * 100)
                  }
                  onChange={event => {
                    const parsed = event.currentTarget.valueAsNumber;
                    if (Number.isFinite(parsed)) {
                      const nextLtv = Math.min(
                        100,
                        Math.max(0, Math.round(parsed))
                      );
                      setCustomLtvPercent(nextLtv);
                      commitFieldToSession('customLtvPercent', nextLtv);
                    }
                  }}
                  className="h-9"
                />
                <span className="shrink-0 text-sm font-semibold">%</span>
              </div>
              <p className="text-xs leading-relaxed text-muted-foreground">
                기본값은 소재지·주택 수·생애최초 규정에 따라 자동 계산됩니다.
                직접 설정한 비율은 지역과 보유 주택에 따른 자동 계산보다
                우선해요.
                {loanPreset === 'policy' && resolvedRegion?.isRegulated
                  ? ' 보금자리론은 규제지역에서 생애최초가 아니면 60%까지 낮아질 수 있어요.'
                  : ''}
              </p>
            </div>
          </CardContent>
        </Card>

        {/* 3. 기존 대출 */}
        <Card>
          <CardHeader className="border-b border-hairline-soft">
            <CardTitle>3. 기존 대출</CardTitle>
            <CardDescription>
              보유 대출·마이너스통장 한도는 브라우저 주소(URL)에 넣지 않고 이
              화면에서만 계산합니다.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-6 pt-5">
            <AmountInputField
              id="mortgage-overdraft-limit"
              label="마이너스통장 한도"
              value={formatNumberWithCommas(overdraftLimit)}
              onChange={raw => {
                const next = parseFormattedNumber(raw);
                setOverdraftLimit(next);
                commitFieldToSession('overdraftLimit', next);
              }}
              placeholder="0"
              unitText="원"
              summaryText={
                overdraftLimit > 0
                  ? formatCurrencyToKoreanUnits(overdraftLimit)
                  : undefined
              }
              tooltipContent={`마이너스통장은 실제로 쓰지 않았더라도 한도 전액이 만기 ${MORTGAGE_LIMIT_POLICY.overdraftAssumedTermMonths}개월 신용대출(연 ${MORTGAGE_LIMIT_POLICY.overdraftAssumedAnnualRate}% 가정)로 DSR에 잡힙니다.`}
              quickActions={[
                {
                  label: '+1천만',
                  amount: 10_000_000,
                  onSelect: () => {
                    const next = overdraftLimit + 10_000_000;
                    setOverdraftLimit(next);
                    commitFieldToSession('overdraftLimit', next);
                  },
                },
                {
                  label: '+3천만',
                  amount: 30_000_000,
                  onSelect: () => {
                    const next = overdraftLimit + 30_000_000;
                    setOverdraftLimit(next);
                    commitFieldToSession('overdraftLimit', next);
                  },
                },
                {
                  label: '+5천만',
                  amount: 50_000_000,
                  onSelect: () => {
                    const next = overdraftLimit + 50_000_000;
                    setOverdraftLimit(next);
                    commitFieldToSession('overdraftLimit', next);
                  },
                },
                {
                  label: '지우기',
                  amount: 0,
                  onSelect: () => {
                    setOverdraftLimit(0);
                    commitFieldToSession('overdraftLimit', 0);
                  },
                },
              ]}
            />

            <div className="space-y-3 border-t border-hairline-soft pt-5">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <p className="text-base font-bold text-foreground">
                    기존 대출 (주담대·일반 신용대출)
                  </p>
                  <p className="text-xs text-muted-foreground">
                    이미 보유한 대출이 있다면 추가하세요. 마이너스통장은 위 한도
                    칸에 넣으면 중복 입력하지 않아도 됩니다.
                  </p>
                </div>
                <Button
                  type="button"
                  variant="outline"
                  onClick={handleAddExistingLoan}
                >
                  <Plus className="h-4 w-4" />
                  보유 대출 추가
                </Button>
              </div>

              {existingLoans.length === 0 ? (
                <div className="rounded-lg border border-dashed border-hairline-strong px-4 py-4 text-sm text-muted-foreground">
                  추가한 기존 대출이 없습니다. 없다면 이대로 진행하세요.
                </div>
              ) : (
                <div className="space-y-4">
                  {existingLoans.map((loan, index) => (
                    <LoanEditorCard
                      key={loan.id}
                      title={`보유 대출 ${index + 1}`}
                      description="보유 대출의 연간 원리금 상환액을 DSR과 DTI에 반영합니다."
                      amountLabel="현재 잔액"
                      loan={loan}
                      onChange={nextLoan =>
                        handleUpdateExistingLoan(loan.id, nextLoan)
                      }
                      onRemove={() => handleRemoveExistingLoan(loan.id)}
                      collapsible
                      defaultOpen={index === existingLoans.length - 1}
                    />
                  ))}
                </div>
              )}
            </div>
          </CardContent>
        </Card>

        {/* 4. 새 대출 조건 */}
        <Card>
          <CardHeader className="border-b border-hairline-soft">
            <CardTitle>4. 새 대출 조건</CardTitle>
            <CardDescription>
              금리 유형과 만기에 따라 스트레스 금리 가산 비율과 월 상환액이
              달라집니다.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-6 pt-5">
            <div className="space-y-3 rounded-xl border border-hairline-soft bg-surface/65 p-4">
              <div className="space-y-2">
                <Label className="text-sm font-semibold">소득 심사 기준</Label>
                <SegmentedControl
                  label="소득 심사 기준"
                  value={incomeCriterion}
                  options={INCOME_CRITERION_OPTIONS}
                  onChange={handleIncomeCriterionChange}
                />
              </div>

              {incomeCriterion === 'dti' ? (
                <div className="space-y-2.5 pt-1">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <Label
                      htmlFor="mortgage-dti-percent"
                      className="text-xs font-semibold text-foreground"
                    >
                      DTI 한도 비율
                    </Label>
                    <div className="flex flex-wrap gap-1.5">
                      {MORTGAGE_LIMIT_POLICY.dtiQuickPresets.map(preset => (
                        <Button
                          key={preset}
                          type="button"
                          variant={
                            dtiLimitPercent === preset ? 'default' : 'outline'
                          }
                          size="xs"
                          className="h-auto min-h-8 py-1.5"
                          onClick={() => {
                            setDtiLimitPercent(preset);
                            commitFieldToSession('dtiLimitPercent', preset);
                          }}
                        >
                          DTI {preset}%
                        </Button>
                      ))}
                    </div>
                  </div>
                  <div className="flex max-w-xs items-center gap-2">
                    <EditableNumberInput
                      id="mortgage-dti-percent"
                      type="number"
                      inputMode="numeric"
                      min={1}
                      max={100}
                      step="1"
                      value={dtiLimitPercent}
                      onChange={event => {
                        const parsed = Number(event.target.value);
                        if (Number.isFinite(parsed)) {
                          const nextDti = Math.min(
                            100,
                            Math.max(1, Math.round(parsed))
                          );
                          setDtiLimitPercent(nextDti);
                          commitFieldToSession('dtiLimitPercent', nextDti);
                        }
                      }}
                      className="h-9"
                    />
                    <span className="shrink-0 text-sm font-semibold">%</span>
                  </div>
                  <p className="text-xs leading-relaxed text-muted-foreground">
                    DTI 가정에서는 기존 신용대출과 마이너스통장의 연간 이자를
                    반영해요. 실제 상품의 심사 방식은 다를 수 있어요.
                  </p>
                </div>
              ) : (
                <p className="text-xs leading-relaxed text-muted-foreground">
                  은행권 주담대는 스트레스 DSR을 반영해요. DTI 기준으로
                  계산하려면 <strong>DTI 기준 (정책대출)</strong>을 선택하세요.
                </p>
              )}
            </div>

            <div className="grid calculator-fields gap-4">
              <div className="space-y-2">
                <Label
                  htmlFor="mortgage-new-rate"
                  className="text-sm font-semibold"
                >
                  예상 대출 금리
                </Label>
                <p className="text-xs text-muted-foreground">
                  {rateReference.minRate !== null &&
                  rateReference.maxRate !== null
                    ? `기본값 ${defaultRate}%는 ${formatDisclosureMonthLabel(rateReference.disclosureMonth)} ${rateReference.sourceName} 공시 범위(${rateReference.minRate}~${rateReference.maxRate}%) 중간값입니다.${rateReference.isSampleData ? ' (예시 자료)' : ''}`
                    : `기본값 ${defaultRate}% (공시 자료 미수신 시 참고값)`}
                </p>
                <div className="flex items-center gap-2">
                  <EditableNumberInput
                    id="mortgage-new-rate"
                    type="number"
                    inputMode="decimal"
                    min={0}
                    max={30}
                    step="0.01"
                    value={newLoanRate}
                    onChange={event =>
                      handleNewLoanRateChange(event.currentTarget.valueAsNumber)
                    }
                    className="h-10"
                  />
                  <span className="shrink-0 text-sm font-semibold">%</span>
                  <Link
                    href={mortgageRatesHref}
                    className="inline-flex shrink-0 items-center gap-1 text-xs font-medium text-primary-text underline underline-offset-4"
                  >
                    금리 보기
                    <ExternalLink className="h-3.5 w-3.5" />
                  </Link>
                </div>
              </div>

              <div className="space-y-2">
                <Label
                  htmlFor="mortgage-rate-type"
                  className="text-sm font-semibold"
                >
                  금리 유형
                </Label>
                <Select
                  value={rateType}
                  onValueChange={editUnsavedField(value =>
                    setRateType(value as DsrRateType)
                  )}
                >
                  <SelectTrigger
                    id="mortgage-rate-type"
                    className="h-10 w-full"
                  >
                    <SelectValue placeholder="금리 유형 선택" />
                  </SelectTrigger>
                  <SelectContent>
                    {RATE_TYPE_OPTIONS.map(option => (
                      <SelectItem key={option.value} value={option.value}>
                        {option.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>

            {rateType === 'mixed' || rateType === 'periodic' ? (
              <div className="space-y-2">
                <Label
                  htmlFor="mortgage-introductory-period"
                  className="text-sm font-semibold"
                >
                  {rateType === 'mixed' ? '고정금리 적용기간' : '금리 변동주기'}
                </Label>
                <p className="text-xs text-muted-foreground">
                  전체 만기 중 초기 고정(또는 변동주기) 비중이 클수록 스트레스
                  금리 반영 비율이 낮아집니다.
                </p>
                <div className="flex max-w-xs items-center gap-2">
                  <EditableNumberInput
                    id="mortgage-introductory-period"
                    type="number"
                    inputMode="numeric"
                    min={1}
                    max={termMonths}
                    value={introductoryPeriodMonths}
                    onChange={editUnsavedField(event =>
                      setIntroductoryPeriodMonths(
                        Math.max(1, event.currentTarget.valueAsNumber)
                      )
                    )}
                    className="h-10"
                  />
                  <span className="shrink-0 text-sm font-semibold">개월</span>
                </div>
              </div>
            ) : null}

            <div className="grid calculator-fields gap-4">
              <div className="space-y-2">
                <Label
                  htmlFor="mortgage-term-months"
                  className="text-sm font-semibold"
                >
                  대출 기간
                </Label>
                <p className="text-xs text-muted-foreground">
                  기본 360개월(30년)입니다.
                </p>
                <div className="space-y-2">
                  <div className="flex items-center gap-2">
                    <EditableNumberInput
                      id="mortgage-term-months"
                      type="number"
                      inputMode="numeric"
                      min={12}
                      max={600}
                      value={termMonths}
                      onChange={event =>
                        handleTermMonthsChange(
                          Math.max(12, event.currentTarget.valueAsNumber)
                        )
                      }
                      className="h-10"
                    />
                    <span className="shrink-0 text-sm font-semibold">개월</span>
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {[
                      { months: 240, label: '20년' },
                      { months: 360, label: '30년' },
                      { months: 480, label: '40년' },
                    ].map(preset => (
                      <Button
                        key={preset.months}
                        type="button"
                        variant={
                          termMonths === preset.months ? 'default' : 'outline'
                        }
                        size="xs"
                        className="h-auto min-h-8 py-1.5"
                        onClick={() => handleTermMonthsChange(preset.months)}
                      >
                        {preset.label}
                      </Button>
                    ))}
                  </div>
                </div>
              </div>

              <div className="space-y-2">
                <Label className="text-sm font-semibold">상환 방식</Label>
                <SegmentedControl
                  label="상환 방식"
                  value={repaymentMethod}
                  options={REPAYMENT_METHOD_OPTIONS}
                  onChange={handleRepaymentMethodChange}
                />
              </div>
            </div>
            <AutoFillProvenanceHint
              sourceTool={
                autoFilledFields.newLoanRate ??
                autoFilledFields.termMonths ??
                autoFilledFields.repaymentMethod
              }
              fieldLabel="새 주담대 금리·만기·상환 방식"
            />
          </CardContent>
        </Card>

        {/* 4. 고급 설정 (기본 접힘) */}
        <Collapsible open={advancedOpen} onOpenChange={setAdvancedOpen}>
          <Card>
            <CardHeader className="border-b border-hairline-soft">
              <CollapsibleTrigger asChild>
                <button
                  type="button"
                  className="flex w-full items-center justify-between gap-3 text-left"
                >
                  <div>
                    <CardTitle className="text-base">
                      고급 설정 (선순위 채권 · 방공제 보증보험 · DTI)
                    </CardTitle>
                    <CardDescription>
                      세입자 보증금, MCI·MCG 보증보험 가입 여부, DTI 함께 보기를
                      설정합니다.
                    </CardDescription>
                  </div>
                  <span className="inline-flex shrink-0 items-center gap-1 text-xs font-medium text-muted-foreground">
                    {advancedOpen ? '접기' : '펼치기'}
                    {advancedOpen ? (
                      <ChevronUp className="h-4 w-4" />
                    ) : (
                      <ChevronDown className="h-4 w-4" />
                    )}
                  </span>
                </button>
              </CollapsibleTrigger>
            </CardHeader>
            <CollapsibleContent>
              <CardContent className="space-y-5 pt-5">
                <AmountInputField
                  id="mortgage-senior-debt"
                  label="선순위 채권 (임대보증금·선순위 근저당)"
                  value={formatNumberWithCommas(seniorDebt)}
                  onChange={raw =>
                    handleSeniorDebtChange(parseFormattedNumber(raw))
                  }
                  placeholder="0"
                  unitText="원"
                  summaryText={
                    seniorDebt > 0
                      ? formatCurrencyToKoreanUnits(seniorDebt)
                      : undefined
                  }
                  tooltipContent="집에 선순위 세입자 보증금이나 기존 선순위 채권이 있으면 LTV 한도에서 차감됩니다. 기존 임차인이 있는 집을 매수한다면 토지거래허가 대상 여부와 임대차 만료일, 실거주 유예 조건도 확인하세요."
                  quickActions={[
                    {
                      label: '+5천만',
                      amount: 50_000_000,
                      onSelect: () =>
                        handleSeniorDebtChange(seniorDebt + 50_000_000),
                    },
                    {
                      label: '+1억',
                      amount: 100_000_000,
                      onSelect: () =>
                        handleSeniorDebtChange(seniorDebt + 100_000_000),
                    },
                    {
                      label: '지우기',
                      amount: 0,
                      onSelect: () => handleSeniorDebtChange(0),
                    },
                  ]}
                />

                <div className="flex items-start gap-2.5">
                  <Checkbox
                    id="mortgage-defense-insurance"
                    checked={hasDefenseFundInsurance}
                    onCheckedChange={editUnsavedField(checked =>
                      setHasDefenseFundInsurance(Boolean(checked))
                    )}
                  />
                  <div className="space-y-1">
                    <Label
                      htmlFor="mortgage-defense-insurance"
                      className="cursor-pointer font-medium"
                    >
                      방공제 보증보험(MCI·MCG) 가입
                    </Label>
                    <p className="text-xs text-muted-foreground">
                      가입하면 소액임차인 최우선변제금(방공제)을 빼지 않고
                      약정액 전액을 수령할 수 있습니다.
                    </p>
                  </div>
                </div>

                <div className="flex items-start gap-2.5">
                  <Checkbox
                    id="mortgage-apply-price-cap"
                    checked={applyPriceCap}
                    onCheckedChange={editUnsavedField(checked =>
                      setApplyPriceCap(Boolean(checked))
                    )}
                  />
                  <div className="space-y-1">
                    <Label
                      htmlFor="mortgage-apply-price-cap"
                      className="cursor-pointer font-medium"
                    >
                      수도권·규제지역 총액 상한(6억·4억·2억) 적용
                    </Label>
                    <p className="text-xs text-muted-foreground">
                      은행권 일반 주담대는 기본 적용되며, DTI(정책대출) 기준
                      선택 시에는 기본 해제됩니다.
                    </p>
                  </div>
                </div>

                {incomeCriterion === 'dsr' ? (
                  <div className="flex items-start gap-2.5">
                    <Checkbox
                      id="mortgage-use-dti"
                      checked={useDti}
                      onCheckedChange={editUnsavedField(checked =>
                        setUseDti(Boolean(checked))
                      )}
                    />
                    <div className="space-y-1">
                      <Label
                        htmlFor="mortgage-use-dti"
                        className="cursor-pointer font-medium"
                      >
                        DTI {dtiLimitPercent}% 함께 보기
                      </Label>
                      <p className="text-xs text-muted-foreground">
                        연소득 {dtiLimitPercent}%에서 기존 주담대 연원리금과
                        기존 신용대출 연이자를 뺀 뒤 약정 금리 기준으로 원금을
                        역산해 DSR과 함께 비교합니다.
                      </p>
                    </div>
                  </div>
                ) : null}
              </CardContent>
            </CollapsibleContent>
          </Card>
        </Collapsible>

        <div className="flex flex-wrap items-center justify-end gap-2">
          <Button type="button" variant="outline" onClick={handleResetCurrent}>
            <RotateCcw className="h-4 w-4" />
            입력 초기화
          </Button>
        </div>

        <MortgageLimitResultCard
          result={result}
          held={held}
          annualIncome={annualIncome}
          existingLoans={existingLoans}
          ownedHouseCount={ownedHouseCount}
          isFirstTime={ownedHouseCount === 0 && isFirstTime}
          hasDefenseFundInsurance={hasDefenseFundInsurance}
          newLoanRate={newLoanRate}
          termMonths={termMonths}
          repaymentMethodLabel={repaymentMethodLabel}
          homeBuyingFundsHref={homeBuyingFundsHref}
          dsrCalculatorHref={dsrCalculatorHref}
          loanCalculatorHref={loanCalculatorHref}
        />
      </div>
    </TooltipProvider>
  );
}
