'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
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
  listRegionOptions,
  resolveHousingRegion,
} from '@/modules/housing-region/public';
import {
  LoanEditorCard,
  type DsrLoanInput,
  type DsrRateType,
} from '@/modules/tools/dsr-calculator/client';
import {
  stripSensitiveParamsFromCurrentUrl,
  trackGaEvent,
} from '@/shared/client/analytics';
import { consumeHandoff, readHandoff } from '@/shared/client/session-handoff';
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
  getKstIsoDate,
  resolveLtvRatio,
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
  const entrySourceRef = useRef<'home-hero' | 'handoff' | 'direct'>('direct');
  const hasTrackedCalculationRef = useRef<boolean>(false);
  const [regionCode, setRegionCode] = useState<string>(initialRegionCode);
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

  // 같은 탭에서 홈 히어로·DSR 계산기가 넘긴 금액·소재지를 복원하고, URL의 개인 금액 쿼리를 제거합니다.
  useEffect(() => {
    let active = true;
    queueMicrotask(() => {
      if (!active) return;

      let restoredFromFunds = false;
      const fundsHandoff = consumeHandoff('zento:funds-handoff:v1');
      if (fundsHandoff) {
        if (
          fundsHandoff.salePrice !== undefined &&
          fundsHandoff.salePrice > 0
        ) {
          setSalePrice(fundsHandoff.salePrice);
          if (!isCollateralManualRef.current) {
            setCollateralValue(fundsHandoff.salePrice);
          }
          restoredFromFunds = true;
        }
        if (
          fundsHandoff.regionCode &&
          resolveHousingRegion(fundsHandoff.regionCode)
        ) {
          setRegionCode(fundsHandoff.regionCode);
          restoredFromFunds = true;
        }
      }

      let restoredFromLoan = false;
      const loanHandoff = readHandoff('zento:loan-handoff:v1');
      if (loanHandoff) {
        if (loanHandoff.annualIncome > 0) {
          setAnnualIncome(loanHandoff.annualIncome);
          restoredFromLoan = true;
        }
        if (loanHandoff.existingLoans.length > 0) {
          setExistingLoans(loanHandoff.existingLoans);
          restoredFromLoan = true;
        }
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
  }, []);

  const sidoCode = findSidoCodeForDistrict(regionCode);
  const selectedSido =
    REGION_OPTIONS.find(option => option.code === sidoCode) ??
    REGION_OPTIONS[0];
  const selectedDistrict = selectedSido?.districts.find(
    district => district.code === regionCode
  );
  const resolvedRegion = resolveHousingRegion(regionCode);
  const autoLtv = useMemo(() => {
    if (!resolvedRegion) {
      return { ratio: 0.7, label: '기본 70%' };
    }
    return resolveLtvRatio({
      region: resolvedRegion,
      ownedHouseCount,
      isFirstTime: ownedHouseCount === 0 && isFirstTime,
    });
  }, [isFirstTime, ownedHouseCount, resolvedRegion]);

  const handleLoanPresetChange = (nextPreset: MortgageLoanPreset) => {
    setLoanPreset(nextPreset);
    if (nextPreset === 'policy') {
      setCustomLtvPercent(MORTGAGE_LIMIT_POLICY.policyLoanDefaultLtvPercent);
      setIncomeCriterion('dti');
      setDtiLimitPercent(MORTGAGE_LIMIT_POLICY.policyLoanDefaultDtiPercent);
      setApplyPriceCap(false);
      return;
    }

    setCustomLtvPercent(null);
    setIncomeCriterion('dsr');
    setDtiLimitPercent(MORTGAGE_LIMIT_POLICY.dtiLimitPercent);
    setApplyPriceCap(true);
  };

  const handleIncomeCriterionChange = (
    nextCriterion: MortgageIncomeCriterion
  ) => {
    setIncomeCriterion(nextCriterion);
    if (nextCriterion === 'dti') {
      setDtiLimitPercent(prev =>
        prev === MORTGAGE_LIMIT_POLICY.dtiLimitPercent
          ? MORTGAGE_LIMIT_POLICY.policyLoanDefaultDtiPercent
          : prev
      );
      setApplyPriceCap(false);
    } else {
      setDtiLimitPercent(MORTGAGE_LIMIT_POLICY.dtiLimitPercent);
      setApplyPriceCap(true);
    }
  };

  const handleSalePriceChange = (nextSalePrice: number) => {
    setSalePrice(nextSalePrice);
    if (!isCollateralManualRef.current) {
      setCollateralValue(nextSalePrice);
    }
  };

  const handleCollateralChange = (nextCollateral: number) => {
    isCollateralManualRef.current = true;
    setIsCollateralManual(true);
    setCollateralValue(nextCollateral);
  };

  const handleSidoChange = (nextSidoCode: string) => {
    const nextSido = REGION_OPTIONS.find(
      option => option.code === nextSidoCode
    );
    const firstDistrictCode = nextSido?.districts[0]?.code;
    if (firstDistrictCode) {
      setRegionCode(firstDistrictCode);
    }
  };

  const handleAddExistingLoan = () => {
    const nextIndex = existingLoans.length + 1;
    setExistingLoans(prev => [
      ...prev,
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
    ]);
  };

  const handleUpdateExistingLoan = (loanId: string, nextLoan: DsrLoanInput) => {
    setExistingLoans(prev =>
      prev.map(loan => (loan.id === loanId ? nextLoan : loan))
    );
  };

  const handleRemoveExistingLoan = (loanId: string) => {
    setExistingLoans(prev =>
      prev
        .filter(loan => loan.id !== loanId)
        .map((loan, index) => ({
          ...loan,
          id: `existing-${index + 1}`,
          name: `보유 대출 ${index + 1}`,
        }))
    );
  };

  const handleReset = () => {
    setSalePrice(0);
    setCollateralValue(0);
    isCollateralManualRef.current = false;
    setIsCollateralManual(false);
    setRegionCode(DEFAULT_REGION_CODE);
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
  };

  const asOfDate = useMemo(() => getKstIsoDate(), []);

  const canCalculate = collateralValue > 0 && annualIncome > 0;

  const result = useMemo(() => {
    if (!canCalculate) return null;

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

  useEffect(() => {
    if (!result || hasTrackedCalculationRef.current) return;
    hasTrackedCalculationRef.current = true;
    trackGaEvent('tool_calculation_complete', {
      tool_id: 'mortgage-limit-calculator',
      entry_source: entrySourceRef.current,
    });
  }, [result]);

  const repaymentMethodLabel =
    REPAYMENT_METHOD_OPTIONS.find(option => option.value === repaymentMethod)
      ?.label ?? '원리금균등';

  return (
    <TooltipProvider delayDuration={0} skipDelayDuration={0}>
      <div className="space-y-6">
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
            <Info className="mt-0.5 h-4 w-4 shrink-0 text-primary-deep" />
            <p className="leading-relaxed text-muted-foreground">
              {loanPreset === 'policy' ? (
                <>
                  <strong className="text-foreground">
                    정부 정책대출(디딤돌·보금자리론·신생아 특례 등) 참고 기준
                  </strong>
                  으로 LTV 80%·DTI 60%(DSR·총액 상한 미적용)를 적용합니다.
                  상품별 주택가격·소득·최대 대출한도 요건은 별도로 확인하세요.
                </>
              ) : (
                <>
                  <strong className="text-foreground">
                    주택구입 목적 은행권 주담대 기준
                  </strong>
                  으로 계산합니다. 정부 정책대출처럼 LTV 80%나 DTI 기준으로
                  보려면 위에서 <strong>정책대출</strong>을 선택하거나 아래에서
                  LTV·소득 심사 기준을 직접 바꾸세요.
                </>
              )}
            </p>
          </div>
        </div>

        {/* 1. 집 정보 */}
        <Card>
          <CardHeader className="border-b border-hairline-soft">
            <CardTitle>1. 집 정보와 소재지</CardTitle>
            <CardDescription>
              매매가·담보 시가와 소재지에 따라 LTV, 수도권·규제지역 총액 상한,
              방공제 금액이 자동으로 정해집니다.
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

            <div className="space-y-2 rounded-xl border border-hairline-soft bg-surface/65 p-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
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
                <Select value={regionCode} onValueChange={setRegionCode}>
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
                onChange={next => {
                  const nextCount = Number(next);
                  setOwnedHouseCount(nextCount);
                  if (nextCount > 0) {
                    setIsFirstTime(false);
                  }
                }}
              />
            </div>

            <div className="flex items-start gap-2.5">
              <Checkbox
                id="mortgage-first-time"
                checked={ownedHouseCount === 0 && isFirstTime}
                disabled={ownedHouseCount > 0}
                onCheckedChange={checked => setIsFirstTime(Boolean(checked))}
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
                    ? '생애최초 특례 LTV 70%는 무주택(0채)일 때만 적용됩니다.'
                    : '무주택 생애최초는 규제지역에서도 은행권 LTV 70%를 적용합니다(정책대출 LTV 80%는 아래에서 선택 가능).'}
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
                  onClick={() => setCustomLtvPercent(null)}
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
                    onClick={() => setCustomLtvPercent(preset)}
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
                      setCustomLtvPercent(
                        Math.min(100, Math.max(0, Math.round(parsed)))
                      );
                    }
                  }}
                  className="h-9"
                />
                <span className="shrink-0 text-sm font-semibold">%</span>
              </div>
              <p className="text-xs leading-relaxed text-muted-foreground">
                기본값은 소재지·주택 수·생애최초 규정에 따라 자동 계산됩니다.
                생애최초 디딤돌·보금자리론·신생아 특례 등 정책대출(최대 LTV
                80%)을 확인하려면 <strong>LTV 80%</strong>를 선택하거나 원하는
                비율을 입력하세요.
              </p>
            </div>
          </CardContent>
        </Card>

        {/* 2. 소득과 기존 대출 */}
        <Card>
          <CardHeader className="border-b border-hairline-soft">
            <CardTitle>2. 연소득과 기존 대출</CardTitle>
            <CardDescription>
              연소득·보유 대출·마이너스통장 한도는 브라우저 주소(URL)에 넣지
              않고 이 화면에서만 계산합니다.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-6 pt-5">
            <AmountInputField
              id="mortgage-annual-income"
              label="연소득 (세전 · 부부 합산 시 합산액)"
              value={formatNumberWithCommas(annualIncome)}
              onChange={raw => setAnnualIncome(parseFormattedNumber(raw))}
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
                  onSelect: () => setAnnualIncome(annualIncome + 5_000_000),
                },
                {
                  label: '+1천만',
                  amount: 10_000_000,
                  onSelect: () => setAnnualIncome(annualIncome + 10_000_000),
                },
                {
                  label: '+5천만',
                  amount: 50_000_000,
                  onSelect: () => setAnnualIncome(annualIncome + 50_000_000),
                },
                {
                  label: '지우기',
                  amount: 0,
                  onSelect: () => setAnnualIncome(0),
                },
              ]}
            />

            <AmountInputField
              id="mortgage-overdraft-limit"
              label="마이너스통장 한도"
              value={formatNumberWithCommas(overdraftLimit)}
              onChange={raw => setOverdraftLimit(parseFormattedNumber(raw))}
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
                  onSelect: () =>
                    setOverdraftLimit(overdraftLimit + 10_000_000),
                },
                {
                  label: '+3천만',
                  amount: 30_000_000,
                  onSelect: () =>
                    setOverdraftLimit(overdraftLimit + 30_000_000),
                },
                {
                  label: '+5천만',
                  amount: 50_000_000,
                  onSelect: () =>
                    setOverdraftLimit(overdraftLimit + 50_000_000),
                },
                {
                  label: '지우기',
                  amount: 0,
                  onSelect: () => setOverdraftLimit(0),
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

        {/* 3. 새 대출 조건 */}
        <Card>
          <CardHeader className="border-b border-hairline-soft">
            <CardTitle>3. 새 대출 조건</CardTitle>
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
                          onClick={() => setDtiLimitPercent(preset)}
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
                          setDtiLimitPercent(
                            Math.min(100, Math.max(1, Math.round(parsed)))
                          );
                        }
                      }}
                      className="h-9"
                    />
                    <span className="shrink-0 text-sm font-semibold">%</span>
                  </div>
                  <p className="text-xs leading-relaxed text-muted-foreground">
                    정부 정책대출(보금자리론·디딤돌·신생아 특례 등)은 스트레스
                    DSR 대신 DTI(보통 60%)를 적용합니다. 기존 신용대출·마이너스
                    통장은 원금이 아닌 연간 이자만 반영됩니다.
                  </p>
                </div>
              ) : (
                <p className="text-xs leading-relaxed text-muted-foreground">
                  은행권 주담대는 스트레스 DSR 40%를 적용합니다. 정책대출처럼
                  DTI 기준으로 계산하려면 <strong>DTI 기준 (정책대출)</strong>을
                  선택하세요.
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
                      setNewLoanRate(event.currentTarget.valueAsNumber)
                    }
                    className="h-10"
                  />
                  <span className="shrink-0 text-sm font-semibold">%</span>
                  <Link
                    href={mortgageRatesHref}
                    className="inline-flex shrink-0 items-center gap-1 text-xs font-medium text-primary underline underline-offset-4"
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
                  onValueChange={value => setRateType(value as DsrRateType)}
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
                    onChange={event =>
                      setIntroductoryPeriodMonths(
                        Math.max(1, event.currentTarget.valueAsNumber)
                      )
                    }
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
                        setTermMonths(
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
                        onClick={() => setTermMonths(preset.months)}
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
                  onChange={setRepaymentMethod}
                />
              </div>
            </div>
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
                      세입자 보증금, MCI·MCG 보증보험 가입 여부, DTI 40% 함께
                      보기를 설정합니다.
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
                  onChange={raw => setSeniorDebt(parseFormattedNumber(raw))}
                  placeholder="0"
                  unitText="원"
                  summaryText={
                    seniorDebt > 0
                      ? formatCurrencyToKoreanUnits(seniorDebt)
                      : undefined
                  }
                  tooltipContent="집에 선순위 세입자 보증금이나 기존 선순위 채권이 있으면 LTV 한도에서 차감됩니다."
                  quickActions={[
                    {
                      label: '+5천만',
                      amount: 50_000_000,
                      onSelect: () => setSeniorDebt(seniorDebt + 50_000_000),
                    },
                    {
                      label: '+1억',
                      amount: 100_000_000,
                      onSelect: () => setSeniorDebt(seniorDebt + 100_000_000),
                    },
                    {
                      label: '지우기',
                      amount: 0,
                      onSelect: () => setSeniorDebt(0),
                    },
                  ]}
                />

                <div className="flex items-start gap-2.5">
                  <Checkbox
                    id="mortgage-defense-insurance"
                    checked={hasDefenseFundInsurance}
                    onCheckedChange={checked =>
                      setHasDefenseFundInsurance(Boolean(checked))
                    }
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
                    onCheckedChange={checked =>
                      setApplyPriceCap(Boolean(checked))
                    }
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
                      onCheckedChange={checked => setUseDti(Boolean(checked))}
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
          <Button type="button" variant="outline" onClick={handleReset}>
            <RotateCcw className="h-4 w-4" />
            입력 초기화
          </Button>
        </div>

        <MortgageLimitResultCard
          result={result}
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
