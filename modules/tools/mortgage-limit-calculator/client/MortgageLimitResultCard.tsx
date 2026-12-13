'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  AlertTriangle,
  ArrowRight,
  Calculator,
  Lightbulb,
  ShieldCheck,
} from 'lucide-react';
import { trackGaEvent } from '@/shared/client/analytics';
import { writeHandoff } from '@/shared/client/session-handoff';
import { formatCurrencyToKoreanUnits } from '@/shared/domain/money-formatting';
import { Badge } from '@/shared/ui/badge';
import { Button } from '@/shared/ui/button';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/shared/ui/card';
import type { DsrLoanInput } from '../../dsr-calculator/public.ts';
import {
  MORTGAGE_LIMIT_POLICY,
  buildHomeBuyingFundsHandoffPath,
  getBlockingReasonLabel,
  type MortgageLimitResult,
} from '../public.ts';
import { DEFENSE_FUND_ZONE_LABELS, currencyFormatter } from '../ui.ts';
import { LimitComparisonChart } from './LimitComparisonChart.tsx';

interface MortgageLimitResultCardProps {
  result: MortgageLimitResult | null;
  annualIncome: number;
  existingLoans: DsrLoanInput[];
  ownedHouseCount: number;
  isFirstTime: boolean;
  hasDefenseFundInsurance: boolean;
  newLoanRate: number;
  termMonths: number;
  repaymentMethodLabel: string;
  homeBuyingFundsHref: string | null;
  dsrCalculatorHref: string | null;
  loanCalculatorHref: string | null;
}

export function MortgageLimitResultCard({
  result,
  annualIncome,
  existingLoans,
  ownedHouseCount,
  isFirstTime,
  hasDefenseFundInsurance,
  newLoanRate,
  termMonths,
  repaymentMethodLabel,
  homeBuyingFundsHref,
  dsrCalculatorHref,
  loanCalculatorHref,
}: MortgageLimitResultCardProps) {
  const router = useRouter();

  if (!result) {
    return (
      <Card
        data-testid="mortgage-limit-empty"
        className="border-hairline-soft bg-surface"
      >
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-lg">
            <Calculator className="h-5 w-5 text-primary" />
            대출 가능 한도 계산 결과
          </CardTitle>
          <CardDescription>
            매매가(또는 담보 시가)와 세전 연소득을 입력하면 LTV·총액 상한·DSR·
            DTI 한도와 방공제 후 실수령액을 바로 비교합니다.
          </CardDescription>
        </CardHeader>
      </Card>
    );
  }

  const blockingLabel = getBlockingReasonLabel(result.blockingReason, {
    dtiLimitPercent: result.dtiLimitPercent,
  });

  const handleGoToHomeBuyingFunds = () => {
    writeHandoff('zento:loan-handoff:v1', {
      annualIncome,
      existingLoans,
      loanCommitment: result.commitmentAmount,
      defenseFund: result.defenseFundAmount,
    });
    writeHandoff('zento:funds-handoff:v1', {
      salePrice: result.salePrice,
      regionCode: result.regionCode,
      loanCommitment: result.commitmentAmount,
      defenseFund: result.defenseFundAmount,
      hasDefenseFund: !hasDefenseFundInsurance && result.defenseFundAmount > 0,
      ownedHouseCount,
      isFirstTime,
    });

    const targetHref = buildHomeBuyingFundsHandoffPath({
      regionCode: result.regionCode,
      ownedHouseCount,
      isFirstTime,
      region: result.region,
      defenseFundAmount: result.defenseFundAmount,
      hasDefenseFundInsurance,
    });

    trackGaEvent('tool_handoff_click', {
      from_tool: 'mortgage-limit-calculator',
      to_tool: 'home-buying-funds-calculator',
    });

    router.push(targetHref);
  };

  const handleGoToDsr = () => {
    writeHandoff('zento:loan-handoff:v1', {
      annualIncome,
      existingLoans,
      loanCommitment: result.commitmentAmount,
      defenseFund: result.defenseFundAmount,
    });
    trackGaEvent('tool_handoff_click', {
      from_tool: 'mortgage-limit-calculator',
      to_tool: 'dsr-calculator',
    });
  };

  return (
    <Card
      data-testid="mortgage-limit-result"
      aria-live="polite"
      className="border-primary/30 bg-gradient-to-br from-primary/10 via-cream-soft/40 to-canvas shadow-card"
    >
      <CardHeader className="border-b border-hairline-soft">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <CardTitle>대출 가능 한도 계산 결과</CardTitle>
            <CardDescription>
              LTV({result.ltvLabel}) ·{' '}
              {result.priceCapLimit !== null
                ? '수도권·규제 총액 상한'
                : result.priceCapApplied
                  ? '총액 상한 없음'
                  : '총액 상한 미적용'}{' '}
              ·{' '}
              {result.incomeCriterion === 'dti'
                ? `DTI ${result.dtiLimitPercent}%`
                : `스트레스 DSR(+${result.appliedStressRate}%p)`}{' '}
              비교 결과입니다.
            </CardDescription>
          </div>
          <Badge variant="default" className="gap-1.5">
            막는 기준: {blockingLabel}
          </Badge>
        </div>
      </CardHeader>

      <CardContent className="space-y-6 pt-5">
        {result.incomeCriterion === 'dsr' &&
        result.policySelection.isOutdated ? (
          <div
            role="status"
            className="flex items-start gap-2.5 rounded-lg border border-amber-300 bg-amber-50 px-4 py-3 text-sm text-amber-950"
          >
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-700" />
            <div>
              <p className="font-semibold">최신 정책 미반영 안내</p>
              <p className="mt-0.5 text-xs leading-relaxed">
                현재 날짜에 해당하는 DSR 정책 프리셋이 등록되기 전이므로 가장
                최근 기준인{' '}
                <strong>{result.policySelection.preset.label}</strong>(
                {result.policySelection.effectiveFrom} ~{' '}
                {result.policySelection.effectiveTo})으로 계산했습니다.
              </p>
            </div>
          </div>
        ) : null}

        <div className="grid gap-4 md:grid-cols-3">
          <div className="rounded-xl border border-primary/30 bg-canvas p-4 md:col-span-1">
            <p className="text-xs font-semibold text-muted-foreground">
              대출 가능 금액 (약정액)
            </p>
            <p
              data-testid="commitment-amount"
              className="mt-2 text-2xl font-bold break-keep tabular-nums text-foreground sm:text-3xl"
            >
              {formatCurrencyToKoreanUnits(result.commitmentAmount)}
            </p>
            <p className="mt-1 text-xs tabular-nums text-muted-foreground">
              {currencyFormatter.format(result.commitmentAmount)}
            </p>
          </div>

          <div className="rounded-xl border border-hairline-soft bg-canvas p-4">
            <p className="text-xs font-semibold text-muted-foreground">
              방공제 후 실수령액
            </p>
            <p
              data-testid="net-disbursement-amount"
              className="mt-2 text-2xl font-bold break-keep tabular-nums text-primary-deep dark:text-primary"
            >
              {formatCurrencyToKoreanUnits(result.netDisbursementAmount)}
            </p>
            <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
              {hasDefenseFundInsurance ? (
                <span className="inline-flex items-center gap-1">
                  <ShieldCheck className="h-3.5 w-3.5 text-primary" />
                  MCI·MCG 가입으로 방공제 0원
                </span>
              ) : (
                `방공제 ${formatCurrencyToKoreanUnits(result.defenseFundAmount)} 차감 (${DEFENSE_FUND_ZONE_LABELS[result.region.defenseFundZone]})`
              )}
            </p>
          </div>

          <div className="rounded-xl border border-hairline-soft bg-canvas p-4">
            <p className="text-xs font-semibold text-muted-foreground">
              첫 달 예상 상환액
            </p>
            <p
              data-testid="first-month-payment"
              className="mt-2 text-2xl font-bold break-keep tabular-nums text-foreground"
            >
              {formatCurrencyToKoreanUnits(result.firstMonthPayment)}
            </p>
            <p className="mt-1 text-xs text-muted-foreground">
              연 {newLoanRate}% · {Math.round(termMonths / 12)}년({termMonths}
              개월) · {repaymentMethodLabel}
            </p>
          </div>
        </div>

        <section
          aria-labelledby="limit-comparison-heading"
          className="space-y-3"
        >
          <div>
            <h3
              id="limit-comparison-heading"
              className="text-base font-bold text-foreground"
            >
              기준별 한도 비교
            </h3>
            <p className="text-xs text-muted-foreground">
              주황색 막대가 현재 대출 가능 약정액을 막고 있는 기준입니다.
            </p>
          </div>
          <LimitComparisonChart result={result} />
        </section>

        <div className="flex items-start gap-3 rounded-xl border border-beige-deep/80 bg-cream-soft/80 px-4 py-3.5 text-sm text-foreground">
          <Lightbulb className="mt-0.5 h-4 w-4 shrink-0 text-primary-deep" />
          <div>
            <p className="font-semibold">한도를 늘리려면</p>
            <p
              data-testid="improvement-tip"
              className="mt-0.5 leading-relaxed text-muted-foreground"
            >
              {result.improvementTip}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          {homeBuyingFundsHref ? (
            <Button
              type="button"
              size="lg"
              onClick={handleGoToHomeBuyingFunds}
              className="w-full sm:w-auto"
            >
              이 한도로 필요한 현금 계산하기
              <ArrowRight className="h-4 w-4" />
            </Button>
          ) : null}

          {dsrCalculatorHref ? (
            <Button asChild variant="outline" size="lg" onClick={handleGoToDsr}>
              <Link href={dsrCalculatorHref}>DSR 상세 보기</Link>
            </Button>
          ) : null}

          {loanCalculatorHref ? (
            <Button asChild variant="outline" size="lg">
              <Link
                href={loanCalculatorHref}
                onClick={() =>
                  trackGaEvent('tool_handoff_click', {
                    from_tool: 'mortgage-limit-calculator',
                    to_tool: 'loan-calculator',
                  })
                }
              >
                월 상환액·총이자 보기
              </Link>
            </Button>
          ) : null}
        </div>

        <div className="border-t border-hairline-soft pt-3 text-xs leading-relaxed text-muted-foreground">
          <p>
            {result.incomeCriterion === 'dsr'
              ? `적용 DSR 정책: ${result.policySelection.preset.label} (시행 ${result.policySelection.effectiveFrom} ~ ${result.policySelection.effectiveTo})`
              : `적용 소득 심사: DTI ${result.dtiLimitPercent}% (DSR 미적용)`}{' '}
            · 소재지 판정 기준일 {result.region.asOf} · 규제 확인일{' '}
            {MORTGAGE_LIMIT_POLICY.checkedAt}
          </p>
          <p className="mt-1">
            실제 대출 한도와 금리는 금융기관 심사로 정해집니다.
          </p>
        </div>
      </CardContent>
    </Card>
  );
}
