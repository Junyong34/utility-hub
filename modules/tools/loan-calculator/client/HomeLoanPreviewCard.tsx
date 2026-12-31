'use client';

import { useEffect, useMemo, useState, type ComponentType } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  ArrowRightIcon,
  PercentIcon,
  RotateCcwIcon,
  TrendingUpIcon,
} from 'lucide-react';
import {
  MORTGAGE_RATES_PATH,
  formatDisclosureMonth,
  formatRatePercent,
  type MortgageRateSummary,
} from '@/modules/mortgage-rates/public';
import { writeHandoff } from '@/shared/client/session-handoff';
import { formatCurrencyToKoreanUnits } from '@/shared/domain/money-formatting';
import { Badge } from '@/shared/ui/badge';
import { Button } from '@/shared/ui/button';
import { Input } from '@/shared/ui/input';
import { Label } from '@/shared/ui/label';
import {
  LOAN_LIMITS,
  buildRepaymentSeries,
  calculateLoan,
  clampLoanPrincipal,
  getRepaymentUnit,
  type RepaymentSeries,
} from '../public.ts';

export interface HomeLoanPreviewCardProps {
  rateSummary: MortgageRateSummary;
}

const TERM_PRESETS = [20, 30, 40] as const;
const QUICK_ADD_PRINCIPAL = [
  { label: '+5천만', amount: 50_000_000 },
  { label: '+1억', amount: 100_000_000 },
  { label: '+3억', amount: 300_000_000 },
] as const;

type RepaymentChartComponent = ComponentType<{
  series: RepaymentSeries;
  showPrincipal: boolean;
}>;

export function HomeLoanPreviewCard({ rateSummary }: HomeLoanPreviewCardProps) {
  const router = useRouter();
  const [principalText, setPrincipalText] = useState('');
  const [annualRateText, setAnnualRateText] = useState('');
  const [termYears, setTermYears] = useState<number>(30);
  const [customTermText, setCustomTermText] = useState('30');
  const [Chart, setChart] = useState<RepaymentChartComponent | null>(null);

  const mortgageDisclosure = useMemo(
    () => rateSummary.disclosures.items.find(item => item.id === 'mortgage'),
    [rateSummary.disclosures.items]
  );
  const mortgageRange = mortgageDisclosure?.range ?? null;
  const disclosureMonth = mortgageDisclosure?.latestDisclosureMonth ?? null;
  const canUseDisclosureMid =
    !rateSummary.isSampleData && mortgageRange !== null;
  const disclosureMidRate = canUseDisclosureMid
    ? Math.round(((mortgageRange.minRate + mortgageRange.maxRate) / 2) * 100) /
      100
    : null;

  const principalDigits = principalText.replace(/[^\d]/g, '');
  const principalValue = principalDigits
    ? clampLoanPrincipal(Number.parseInt(principalDigits, 10))
    : 0;

  const trimmedRate = annualRateText.trim();
  const parsedRate = trimmedRate === '' ? null : Number.parseFloat(trimmedRate);
  const isRateValid =
    parsedRate !== null &&
    Number.isFinite(parsedRate) &&
    parsedRate >= 0 &&
    parsedRate <= LOAN_LIMITS.annualRate;

  const safeTermYears = Math.min(Math.max(Math.round(termYears), 1), 50);
  const termMonths = safeTermYears * 12;

  const canCalculate = principalValue > 0 && isRateValid && termMonths > 0;

  const calculation = useMemo(() => {
    if (!canCalculate || parsedRate === null) return null;
    const result = calculateLoan(
      principalValue,
      parsedRate,
      termMonths,
      'equal-payment',
      true
    );
    const series = buildRepaymentSeries(
      principalValue,
      result,
      getRepaymentUnit(termMonths)
    );
    return { result, series };
  }, [canCalculate, parsedRate, principalValue, termMonths]);

  // 차트 번들(Recharts)은 실제 계산 결과가 나왔을 때만 지연 로드한다.
  useEffect(() => {
    if (!calculation || Chart) return;
    let active = true;
    import('./LoanRepaymentCharts.tsx')
      .then(mod => {
        if (active) setChart(() => mod.RepaymentCompositionChart);
      })
      .catch(() => {
        // 차트 로드 실패 시에도 월 상환액과 총이자 숫자는 그대로 보여준다.
      });
    return () => {
      active = false;
    };
  }, [calculation, Chart]);

  const handlePrincipalChange = (raw: string) => {
    const digits = raw.replace(/[^\d]/g, '');
    if (!digits) {
      setPrincipalText('');
      return;
    }
    const clamped = clampLoanPrincipal(Number.parseInt(digits, 10));
    setPrincipalText(clamped > 0 ? clamped.toLocaleString('ko-KR') : '');
  };

  const handleQuickAddPrincipal = (amount: number) => {
    const next = clampLoanPrincipal(principalValue + amount);
    setPrincipalText(next.toLocaleString('ko-KR'));
  };

  const handleTermPreset = (years: number) => {
    setTermYears(years);
    setCustomTermText(String(years));
  };

  const handleCustomTermChange = (raw: string) => {
    const digits = raw.replace(/[^\d]/g, '');
    setCustomTermText(digits);
    const num = Number.parseInt(digits, 10);
    if (Number.isFinite(num) && num >= 1) {
      setTermYears(Math.min(num, 50));
    }
  };

  const handleOpenSchedule = () => {
    if (!canCalculate || parsedRate === null) return;
    writeHandoff('zento:loan-schedule-handoff:v1', {
      principal: principalValue,
      annualRate: parsedRate,
      termMonths,
      repaymentMethod: 'equal-payment',
    });
    router.push('/tools/loan-calculator');
  };

  const disclosureStatusText =
    rateSummary.disclosures.freshness === 'delayed'
      ? '갱신 지연'
      : rateSummary.disclosures.freshness === 'missing'
        ? '자료 확인 필요'
        : null;

  return (
    <div
      data-testid="home-loan-preview"
      className="grid gap-6 lg:grid-cols-[minmax(0,1.08fr)_minmax(0,0.92fr)] lg:items-center lg:gap-12"
    >
      {/* 오른쪽(PC) / 상단(모바일): 설명 + 공시 금리 요약 + 이동 링크 */}
      <div className="space-y-4 lg:order-2">
        <p className="inline-flex items-center gap-1.5 text-xs font-semibold text-primary-text">
          <TrendingUpIcon aria-hidden="true" className="size-3.5" />
          대출과 금리
        </p>
        <h2
          id="home-loan-title"
          className="text-2xl leading-tight font-bold tracking-tight break-keep text-foreground sm:text-3xl lg:text-4xl"
        >
          매달 갚을 돈은 얼마가 될까요?
        </h2>
        <p className="text-sm leading-relaxed text-muted-foreground break-keep sm:text-base">
          같은 금액을 빌려도 기간과 금리에 따라 매달 갚는 돈과 총이자가
          달라져요. 조건을 넣어 바로 비교해 보세요.
        </p>

        {/* 공시 금리 요약 (출처·기준월 포함) */}
        <div
          role="region"
          aria-label="은행 공시 금리"
          className="space-y-2 rounded-2xl border border-hairline bg-surface p-4"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1.5 text-xs font-bold text-foreground">
              <PercentIcon
                aria-hidden="true"
                className="size-3.5 text-primary-text"
              />
              주담대 은행 공시 금리
            </span>
            <div className="flex items-center gap-1.5">
              {rateSummary.isSampleData ? (
                <Badge variant="cream">예시 데이터</Badge>
              ) : null}
              {disclosureStatusText ? (
                <Badge variant="outline">{disclosureStatusText}</Badge>
              ) : null}
            </div>
          </div>

          {mortgageRange ? (
            <p className="text-lg font-bold text-foreground tabular-nums">
              {formatRatePercent(mortgageRange.minRate, 2)} ~{' '}
              {formatRatePercent(mortgageRange.maxRate, 2)}
            </p>
          ) : (
            <p className="text-sm text-muted-foreground">
              공시 금리 범위를 불러오는 중이거나 확인이 필요합니다.
            </p>
          )}

          <p className="text-xs text-muted-foreground">
            출처: {rateSummary.disclosures.sourceName}
            {disclosureMonth
              ? ` · ${formatDisclosureMonth(disclosureMonth)} 공시`
              : ''}
            {mortgageDisclosure
              ? ` · 은행 ${mortgageDisclosure.bankCount}곳`
              : ''}
          </p>

          {rateSummary.market ? (
            <div className="flex flex-wrap gap-x-4 gap-y-1 border-t border-hairline-soft pt-2 text-xs text-muted-foreground tabular-nums">
              {rateSummary.market.items.slice(0, 2).map(item => (
                <span key={item.id}>
                  {item.label}:{' '}
                  <strong className="font-semibold text-foreground">
                    {formatRatePercent(item.value, 3)}
                  </strong>
                </span>
              ))}
            </div>
          ) : null}
        </div>

        <div className="hidden flex-wrap items-center gap-3 pt-1 lg:flex">
          <Button asChild variant="dark" size="lg" className="rounded-full">
            <Link href="/tools/loan-calculator">
              월 상환액 계산하기
              <ArrowRightIcon aria-hidden="true" className="size-4" />
            </Link>
          </Button>
          <Link
            href={MORTGAGE_RATES_PATH}
            className="inline-flex min-h-10 items-center gap-1 text-sm font-semibold text-primary-text underline-offset-4 hover:underline focus-visible:ring-2 focus-visible:ring-ring/60 focus-visible:outline-none"
          >
            은행별 공시 금리 보기
            <ArrowRightIcon aria-hidden="true" className="size-3.5" />
          </Link>
        </div>
      </div>

      {/* 왼쪽(PC) / 중단(모바일): 조건 입력 + 지연 로드 차트 + 상환표 이동 */}
      <div className="min-w-0 space-y-4 lg:order-1">
        <div className="space-y-4 rounded-2xl border border-hairline bg-canvas p-4 shadow-card sm:p-6">
          <div className="grid gap-3 sm:grid-cols-2">
            <div className="space-y-1.5">
              <div className="flex items-center justify-between gap-2">
                <Label
                  htmlFor="home-loan-principal"
                  className="text-xs font-bold text-foreground"
                >
                  대출 원금
                </Label>
                {principalValue > 0 ? (
                  <span className="text-[11px] font-semibold text-primary-text tabular-nums">
                    {formatCurrencyToKoreanUnits(principalValue)}
                  </span>
                ) : null}
              </div>
              <div className="flex items-center gap-1.5">
                <Input
                  id="home-loan-principal"
                  type="text"
                  inputMode="numeric"
                  value={principalText}
                  onChange={event => handlePrincipalChange(event.target.value)}
                  placeholder="예: 300,000,000"
                  className="h-10 bg-surface/50 text-base tabular-nums sm:text-sm"
                />
                <span className="shrink-0 text-xs font-semibold text-foreground">
                  원
                </span>
              </div>
              <div className="flex flex-wrap items-center gap-1">
                {QUICK_ADD_PRINCIPAL.map(item => (
                  <Button
                    key={item.label}
                    type="button"
                    size="xs"
                    variant="outline"
                    onClick={() => handleQuickAddPrincipal(item.amount)}
                  >
                    {item.label}
                  </Button>
                ))}
                {principalValue > 0 ? (
                  <Button
                    type="button"
                    size="xs"
                    variant="ghost"
                    onClick={() => setPrincipalText('')}
                    className="ml-auto gap-1 px-1.5 text-muted-foreground"
                  >
                    <RotateCcwIcon aria-hidden="true" className="size-3" />
                    지우기
                  </Button>
                ) : null}
              </div>
            </div>

            <div className="space-y-1.5">
              <Label
                htmlFor="home-loan-rate"
                className="block text-xs font-bold text-foreground"
              >
                연 금리 (%)
              </Label>
              <div className="flex items-center gap-1.5">
                <Input
                  id="home-loan-rate"
                  type="text"
                  inputMode="decimal"
                  value={annualRateText}
                  onChange={event => {
                    const sanitized = event.target.value.replace(/[^\d.]/g, '');
                    setAnnualRateText(sanitized);
                  }}
                  placeholder="예: 4.0 (0% 입력 가능)"
                  className="h-10 bg-surface/50 text-base tabular-nums sm:text-sm"
                />
                <span className="shrink-0 text-xs font-semibold text-foreground">
                  %
                </span>
              </div>
              {disclosureMidRate !== null ? (
                <Button
                  type="button"
                  size="xs"
                  variant="outline"
                  onClick={() => setAnnualRateText(String(disclosureMidRate))}
                  className="h-auto min-h-7 py-1 text-[11px]"
                >
                  공시 중간값 {disclosureMidRate}% 사용
                </Button>
              ) : null}
            </div>
          </div>

          <div className="space-y-1.5">
            <span className="block text-xs font-bold text-foreground">
              상환 기간 (원리금균등)
            </span>
            <div className="flex flex-wrap items-center gap-1.5">
              {TERM_PRESETS.map(years => (
                <Button
                  key={years}
                  type="button"
                  size="sm"
                  variant={termYears === years ? 'secondary' : 'outline'}
                  aria-pressed={termYears === years}
                  onClick={() => handleTermPreset(years)}
                >
                  {years}년
                </Button>
              ))}
              <div className="flex items-center gap-1">
                <Input
                  id="home-loan-term-years"
                  type="text"
                  inputMode="numeric"
                  aria-label="상환 기간 직접 입력(년)"
                  value={customTermText}
                  onChange={event => handleCustomTermChange(event.target.value)}
                  className="h-9 w-16 bg-surface/50 text-center text-sm tabular-nums"
                />
                <span className="text-xs text-muted-foreground">년</span>
              </div>
            </div>
          </div>

          {calculation ? (
            <div
              data-testid="home-loan-result"
              className="space-y-3 rounded-xl border border-beige-deep/80 bg-cream-soft/65 p-4 dark:border-hairline dark:bg-cream/20"
            >
              <div className="flex flex-wrap items-end justify-between gap-3">
                <div className="space-y-0.5">
                  <p className="text-xs font-semibold text-primary-text">
                    매달 갚는 금액
                  </p>
                  <p
                    data-testid="home-loan-monthly"
                    className="text-2xl font-bold tracking-tight text-foreground tabular-nums sm:text-3xl"
                  >
                    {Math.round(
                      calculation.result.monthlyPayment
                    ).toLocaleString('ko-KR')}
                    원
                  </p>
                </div>
                <div className="space-y-0.5 text-left sm:text-right">
                  <p className="text-xs text-muted-foreground">총이자</p>
                  <p
                    data-testid="home-loan-total-interest"
                    className="text-sm font-bold text-foreground tabular-nums sm:text-base"
                  >
                    {Math.round(
                      calculation.result.totalInterest
                    ).toLocaleString('ko-KR')}
                    원
                  </p>
                </div>
              </div>

              {Chart ? (
                <Chart series={calculation.series} showPrincipal />
              ) : (
                <div
                  aria-hidden="true"
                  className="grid h-56 place-items-center rounded-lg bg-canvas/60 text-xs text-muted-foreground"
                >
                  상환 비중 차트를 준비하고 있어요
                </div>
              )}

              <div className="flex flex-wrap items-center justify-between gap-2 border-t border-hairline pt-2.5">
                <span className="text-[11px] text-muted-foreground">
                  연 {parsedRate}% 고정금리 · {safeTermYears}년 · 원리금균등
                  가정
                </span>
                <Button
                  type="button"
                  size="sm"
                  onClick={handleOpenSchedule}
                  className="w-full sm:w-auto"
                >
                  이 조건으로 상환표 보기
                  <ArrowRightIcon aria-hidden="true" className="size-4" />
                </Button>
              </div>
            </div>
          ) : (
            <div
              data-testid="home-loan-empty"
              className="rounded-xl border border-dashed border-hairline-strong bg-surface/60 px-4 py-5 text-xs leading-relaxed text-muted-foreground"
            >
              대출 원금과 연 금리를 입력하면 매달 갚는 금액과 총이자, 기간별
              상환 비중 차트를 보여드립니다. 0% 무이자 입력도 가능합니다.
            </div>
          )}
        </div>

        <div className="flex flex-col gap-2 lg:hidden">
          <Button
            asChild
            variant="dark"
            size="lg"
            className="w-full rounded-full"
          >
            <Link href="/tools/loan-calculator">
              월 상환액 계산하기
              <ArrowRightIcon aria-hidden="true" className="size-4" />
            </Link>
          </Button>
          <Link
            href={MORTGAGE_RATES_PATH}
            className="inline-flex min-h-9 items-center justify-center gap-1 text-sm font-semibold text-primary-text underline-offset-4 hover:underline"
          >
            은행별 공시 금리 보기
            <ArrowRightIcon aria-hidden="true" className="size-3.5" />
          </Link>
        </div>
      </div>
    </div>
  );
}
