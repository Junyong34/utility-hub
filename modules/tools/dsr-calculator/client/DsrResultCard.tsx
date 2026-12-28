'use client';

import Link from 'next/link';
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  Info,
  MinusCircle,
} from 'lucide-react';
import { trackGaEvent } from '@/shared/client/analytics';
import { writeHandoff } from '@/shared/client/session-handoff';
import { Badge } from '@/shared/ui/badge';
import { Button } from '@/shared/ui/button';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/shared/ui/card';
import { Separator } from '@/shared/ui/separator';
import { formatCurrencyToKoreanUnits } from '@/shared/domain/money-formatting';
import type {
  DsrCalculationResult,
  DsrLoanInput,
  DsrPolicySelection,
} from '../public.ts';
import { currencyFormatter } from '../ui.ts';
import { ShareButton } from './ShareButton.tsx';

interface DsrResultCardProps {
  result: DsrCalculationResult;
  annualIncome?: number;
  existingLoans?: DsrLoanInput[];
  mortgageLimitHref?: string | null;
  loanCalculatorHref?: string | null;
  policySelection?: DsrPolicySelection;
  shareUrl?: string;
}

function getStatusBadge(result: DsrCalculationResult) {
  if (result.stressedDsr < result.regulatoryLimit) {
    return {
      label: '규제 한도 이내',
      icon: CheckCircle2,
      variant: 'default' as const,
    };
  }

  if (result.stressedDsr === result.regulatoryLimit) {
    return {
      label: '규제 한도 근접',
      icon: MinusCircle,
      variant: 'secondary' as const,
    };
  }

  return {
    label: '규제 한도 초과',
    icon: AlertTriangle,
    variant: 'destructive' as const,
  };
}

export function DsrResultCard({
  result,
  annualIncome = 0,
  existingLoans = [],
  mortgageLimitHref = null,
  loanCalculatorHref = '/tools/loan-calculator',
  policySelection,
  shareUrl,
}: DsrResultCardProps) {
  const status = getStatusBadge(result);
  const StatusIcon = status.icon;

  const handleGoToMortgageLimit = () => {
    writeHandoff('zento:loan-handoff:v1', {
      annualIncome,
      existingLoans,
    });
    trackGaEvent('tool_handoff_click', {
      from_tool: 'dsr-calculator',
      to_tool: 'mortgage-limit-calculator',
    });
  };

  return (
    <Card className="border-primary/30 bg-gradient-to-br from-primary/12 via-primary/8 to-transparent shadow-lg shadow-primary/10">
      <CardHeader className="border-b">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <CardTitle>DSR 계산 결과</CardTitle>
            <CardDescription>
              현재 금리 기준 DSR과 스트레스 DSR, 가능한 신규 대출 한도를 함께
              보여줍니다.
            </CardDescription>
          </div>
          <div className="flex items-center gap-2">
            <ShareButton
              variant="outline"
              size="sm"
              showLabel={false}
              url={shareUrl}
            />
            <Badge variant={status.variant} className="gap-1">
              <StatusIcon className="h-3.5 w-3.5" />
              {status.label}
            </Badge>
          </div>
        </div>
      </CardHeader>
      <CardContent className="space-y-6 pt-4">
        {policySelection?.isOutdated ? (
          <div
            role="status"
            className="flex items-start gap-2.5 rounded-lg border border-amber-300 bg-amber-50 px-4 py-3 text-sm text-amber-950"
          >
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-700" />
            <div>
              <p className="font-semibold">최신 정책 미반영 안내</p>
              <p className="mt-0.5 text-xs leading-relaxed">
                현재 날짜에 해당하는 DSR 정책 프리셋이 등록되기 전이므로 가장
                최근 기준인 <strong>{policySelection.preset.label}</strong>(
                {policySelection.effectiveFrom} ~ {policySelection.effectiveTo}
                )으로 계산했습니다.
              </p>
            </div>
          </div>
        ) : null}

        <div className="grid gap-3 grid-cols-[repeat(auto-fit,minmax(min(100%,12rem),1fr))]">
          <div className="rounded-xl border bg-card px-4 py-3">
            <p className="text-xs font-semibold text-muted-foreground">
              현재 DSR
            </p>
            <p className="mt-2 text-3xl font-bold text-foreground">
              {result.currentDsr}%
            </p>
          </div>
          <div className="rounded-xl border bg-card px-4 py-3">
            <p className="text-xs font-semibold text-muted-foreground">
              스트레스 DSR
            </p>
            <p className="mt-2 text-3xl font-bold text-primary">
              {result.stressedDsr}%
            </p>
          </div>
          <div className="rounded-xl border bg-card px-4 py-3">
            <p className="text-xs font-semibold text-muted-foreground">
              은행권 규제 한도
            </p>
            <p className="mt-2 text-3xl font-bold text-foreground">
              {result.regulatoryLimit}%
            </p>
          </div>
          <div className="rounded-xl border bg-card px-4 py-3">
            <p className="text-xs font-semibold text-muted-foreground">
              가능한 신규 대출 한도
            </p>
            <p className="mt-2 text-xl font-bold text-foreground">
              {currencyFormatter.format(result.maxLoanEstimate.maxLoanAmount)}
            </p>
            <p className="mt-1 text-xs text-muted-foreground">
              {formatCurrencyToKoreanUnits(
                result.maxLoanEstimate.maxLoanAmount
              )}
            </p>
          </div>
        </div>

        <div className="grid gap-4 grid-cols-[repeat(auto-fit,minmax(min(100%,24rem),1fr))]">
          <div className="space-y-3 rounded-xl border bg-card p-4">
            <div>
              <p className="text-sm font-semibold">보유 대출 연간 상환액</p>
              <p className="text-xs text-muted-foreground">
                보유 대출의 연원금 상환액과 연이자 상환액을 자동 계산했습니다.
              </p>
            </div>
            <div className="space-y-2 text-sm">
              {result.existingLoanDebtServices.length === 0 ? (
                <p className="text-muted-foreground">
                  보유 대출이 없으면 0원으로 계산됩니다.
                </p>
              ) : (
                result.existingLoanDebtServices.map(loan => (
                  <div
                    key={loan.loanId}
                    className="rounded-lg border border-dashed px-3 py-3"
                  >
                    <p className="font-medium text-foreground">{loan.name}</p>
                    <div className="mt-2 grid gap-2 sm:grid-cols-3">
                      <div>
                        <p className="text-xs text-muted-foreground">
                          연원금 상환액
                        </p>
                        <p className="font-semibold">
                          {currencyFormatter.format(loan.annualPrincipal)}
                        </p>
                      </div>
                      <div>
                        <p className="text-xs text-muted-foreground">
                          연이자 상환액
                        </p>
                        <p className="font-semibold">
                          {currencyFormatter.format(loan.annualInterest)}
                        </p>
                      </div>
                      <div>
                        <p className="text-xs text-muted-foreground">
                          연간 원리금 합계
                        </p>
                        <p className="font-semibold">
                          {currencyFormatter.format(
                            loan.totalAnnualDebtService
                          )}
                        </p>
                      </div>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>

          <div className="space-y-3 rounded-xl border bg-card p-4">
            <div>
              <p className="text-sm font-semibold">신규 대출 시나리오</p>
              <p className="text-xs text-muted-foreground">
                실제 금리 기준과 스트레스 금리 기준의 연간 원리금 차이를
                비교합니다.
              </p>
            </div>
            <div className="grid gap-3 grid-cols-[repeat(auto-fit,minmax(min(100%,10rem),1fr))]">
              <div className="rounded-lg border border-dashed px-3 py-3">
                <p className="text-xs text-muted-foreground">
                  현재 금리 기준 연원금 상환액
                </p>
                <p className="mt-1 font-semibold">
                  {currencyFormatter.format(
                    result.currentNewLoanDebtService.annualPrincipal
                  )}
                </p>
                <p className="mt-2 text-xs text-muted-foreground">
                  현재 금리 기준 연이자 상환액
                </p>
                <p className="mt-1 font-semibold">
                  {currencyFormatter.format(
                    result.currentNewLoanDebtService.annualInterest
                  )}
                </p>
              </div>
              <div className="rounded-lg border border-dashed px-3 py-3">
                <p className="text-xs text-muted-foreground">
                  스트레스 금리 기준 연원금 상환액
                </p>
                <p className="mt-1 font-semibold">
                  {currencyFormatter.format(
                    result.stressedNewLoanDebtService.annualPrincipal
                  )}
                </p>
                <p className="mt-2 text-xs text-muted-foreground">
                  스트레스 금리 기준 연이자 상환액
                </p>
                <p className="mt-1 font-semibold">
                  {currencyFormatter.format(
                    result.stressedNewLoanDebtService.annualInterest
                  )}
                </p>
              </div>
            </div>
            <Separator />
            <div className="grid gap-2 text-sm">
              <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1">
                <span className="text-muted-foreground">
                  적용 스트레스 금리
                </span>
                <span className="font-semibold">
                  +{result.policy.appliedStressRate}%p
                </span>
              </div>
              <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1">
                <span className="text-muted-foreground">적용 사유</span>
                <span className="font-semibold text-end">
                  {result.policy.stressRateReason}
                </span>
              </div>
              <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1">
                <span className="text-muted-foreground">연간 원리금 여유</span>
                <span
                  className={`font-semibold ${result.remainingCapacity >= 0 ? 'text-primary' : 'text-destructive'}`}
                >
                  {currencyFormatter.format(result.remainingCapacity)}
                </span>
              </div>
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border bg-card px-4 py-3 text-sm">
          <p className="flex items-center gap-2 text-muted-foreground">
            <Info className="h-4 w-4 shrink-0 text-primary" />
            <span>기간을 늘리면 한도는 늘고 총 이자도 는다.</span>
          </p>
          {loanCalculatorHref ? (
            <Link
              href={loanCalculatorHref}
              onClick={() =>
                trackGaEvent('tool_handoff_click', {
                  from_tool: 'dsr-calculator',
                  to_tool: 'loan-calculator',
                })
              }
              className="inline-flex min-w-0 items-center gap-1 font-medium text-primary-deep underline-offset-4 dark:text-primary hover:underline"
            >
              대출 계산기에서 총 이자 확인하기
              <ArrowRight className="h-4 w-4" />
            </Link>
          ) : null}
        </div>

        {mortgageLimitHref ? (
          <Button
            asChild
            size="lg"
            className="h-auto w-full justify-between gap-3 py-3 text-start whitespace-normal"
          >
            <Link href={mortgageLimitHref} onClick={handleGoToMortgageLimit}>
              <span>
                이 한도는 소득 기준만 본 값입니다. 집값·지역 기준까지 본 실제
                한도 보기
              </span>
              <ArrowRight className="h-4 w-4 shrink-0" />
            </Link>
          </Button>
        ) : null}

        <div className="rounded-xl border bg-card p-4">
          <p className="text-sm font-semibold">적용 정책 요약</p>
          <div className="mt-3 grid gap-2 text-sm">
            <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1">
              <span className="text-muted-foreground">정책 버전</span>
              <span className="font-semibold">{result.policy.label}</span>
            </div>
            <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1">
              <span className="text-muted-foreground">기준 스트레스 금리</span>
              <span className="font-semibold">
                {result.policy.baseStressRate}%
              </span>
            </div>
            <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1">
              <span className="text-muted-foreground">단계 반영 비율</span>
              <span className="font-semibold">
                {Math.round(result.policy.stageFactor * 100)}%
              </span>
            </div>
            <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1">
              <span className="text-muted-foreground">금리유형 반영 비율</span>
              <span className="font-semibold">
                {Math.round(result.policy.rateTypeFactor * 100)}%
              </span>
            </div>
          </div>
          <ul className="mt-3 space-y-1 text-xs text-muted-foreground">
            {result.policy.notes.map(note => (
              <li key={note}>- {note}</li>
            ))}
            <li>
              - 실제 금융회사 심사에서는 상품 약관, 정책모기지 예외, 자행대환
              조건 등에 따라 결과가 달라질 수 있습니다.
            </li>
          </ul>
        </div>
      </CardContent>
    </Card>
  );
}
