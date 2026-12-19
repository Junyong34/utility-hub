import type { ReactNode } from 'react';
import Link from 'next/link';
import { ArrowRight } from 'lucide-react';
import { LAND_PERMIT_TAX_DEADLINE_NOTICE } from '@/modules/tools/home-buying-funds-calculator/public';
import { formatCurrencyToKoreanUnits } from '@/shared/domain/money-formatting';
import { Badge } from '@/shared/ui/badge';
import { Button } from '@/shared/ui/button';
import {
  ACQUISITION_TAX_POLICY,
  type AcquisitionTaxResult,
} from '../public.ts';

interface AcquisitionTaxResultViewProps {
  result: AcquisitionTaxResult;
  paidBeforeLandPermit?: boolean;
  /** 조건이 담긴 주택 구입 비용 계산기 링크. 미등록 시 null */
  homeBuyingFundsHref?: string | null;
  /** 클라이언트에서 sessionStorage handoff + router.push 등을 주입할 때 사용 */
  actionSlot?: ReactNode;
}

export function AcquisitionTaxResultView({
  result,
  paidBeforeLandPermit = false,
  homeBuyingFundsHref = null,
  actionSlot,
}: AcquisitionTaxResultViewProps) {
  const won = formatCurrencyToKoreanUnits;

  if (result.salePrice <= 0) {
    return (
      <div
        data-testid="acquisition-tax-result"
        aria-live="polite"
        className="space-y-4 rounded-lg border border-hairline-soft bg-surface px-5 py-5"
      >
        <p className="text-base text-muted-foreground">
          매매가를 입력하면 취득세·지방교육세·농어촌특별세와 실효세율을 바로
          계산합니다.
        </p>
        <p className="text-xs leading-relaxed text-muted-foreground">
          {ACQUISITION_TAX_POLICY.outOfScopeNotice}
        </p>
      </div>
    );
  }

  return (
    <div
      data-testid="acquisition-tax-result"
      aria-live="polite"
      className="space-y-4 rounded-lg border border-hairline-soft bg-surface px-5 py-5"
    >
      <div className="flex flex-wrap items-center gap-2">
        <Badge data-testid="acquisition-tax-regime-badge" variant="default">
          {result.taxRegimeLabel}
        </Badge>
        <Badge
          data-testid="acquisition-tax-region-badge"
          variant={result.region.isTaxAdjusted ? 'dark' : 'secondary'}
        >
          {result.region.isTaxAdjusted ? '조정대상지역' : '비조정대상지역'}
        </Badge>
      </div>

      <div className="space-y-1">
        <p className="text-sm font-medium text-muted-foreground">
          총 납부 예상 세금 (취득세 + 지방교육세 + 농어촌특별세)
        </p>
        <p
          data-testid="acquisition-tax-total"
          className="text-3xl font-bold break-keep tabular-nums text-foreground"
        >
          {won(result.totalTax)}
          <span className="ml-2 text-base font-medium text-muted-foreground">
            ({result.totalTax.toLocaleString('ko-KR')}원)
          </span>
        </p>
        <p
          data-testid="acquisition-tax-rates"
          className="text-sm font-medium tabular-nums text-muted-foreground"
        >
          적용 취득세율 {result.appliedAcquisitionRatePercent.toFixed(2)}% ·
          실질 취득세율 {result.effectiveAcquisitionRatePercent.toFixed(2)}% ·
          매매가 대비 총 세금 비율 {result.effectiveTotalRatePercent.toFixed(2)}
          %
        </p>
      </div>

      <dl className="grid gap-3 rounded-lg border border-hairline-soft bg-canvas p-4 grid-cols-[repeat(auto-fit,minmax(min(100%,10rem),1fr))]">
        <div>
          <dt className="text-xs text-muted-foreground">취득세</dt>
          <dd
            data-testid="acquisition-tax-amount"
            className="mt-1 text-base font-bold tabular-nums text-foreground"
          >
            {won(result.acquisitionTax)}
          </dd>
          <dd className="mt-0.5 text-xs tabular-nums text-muted-foreground">
            {result.acquisitionTax.toLocaleString('ko-KR')}원 · 적용세율{' '}
            {result.appliedAcquisitionRatePercent.toFixed(2)}%
          </dd>
        </div>

        <div>
          <dt className="text-xs text-muted-foreground">지방교육세</dt>
          <dd
            data-testid="local-education-tax-amount"
            className="mt-1 text-base font-bold tabular-nums text-foreground"
          >
            {won(result.localEducationTax)}
          </dd>
          <dd className="mt-0.5 text-xs tabular-nums text-muted-foreground">
            {result.localEducationTax.toLocaleString('ko-KR')}원 ·{' '}
            {result.localEducationFormulaLabel}
          </dd>
        </div>

        <div>
          <dt className="text-xs text-muted-foreground">농어촌특별세</dt>
          <dd
            data-testid="rural-special-tax-amount"
            className="mt-1 text-base font-bold tabular-nums text-foreground"
          >
            {won(result.ruralSpecialTax)}
          </dd>
          <dd className="mt-0.5 text-xs tabular-nums text-muted-foreground">
            {result.ruralSpecialTax.toLocaleString('ko-KR')}원 ·{' '}
            {result.ruralSpecialFormulaLabel}
          </dd>
        </div>
      </dl>

      {result.relief.appliedDeduction > 0 ? (
        <div
          data-testid="first-time-relief-note"
          className="rounded-md border border-beige-deep/70 bg-cream-soft/75 px-3.5 py-2.5 text-xs leading-relaxed text-foreground"
        >
          <p className="font-semibold">
            생애최초 감면 {won(result.relief.appliedDeduction)} 공제 적용
          </p>
          <p className="mt-0.5 text-muted-foreground">
            산출 취득세 {won(result.baseAcquisitionTax)}에서{' '}
            {won(result.relief.appliedDeduction)}을 뺐습니다. 지방교육세는 감면
            전 표준세율 산출세액의 10%로 계산됩니다.
          </p>
        </div>
      ) : null}

      {result.isFirstTime &&
      result.relief.appliedDeduction === 0 &&
      result.relief.ineligibleReason ? (
        <div
          data-testid="first-time-ineligible-note"
          className="rounded-md border border-hairline-soft bg-canvas px-3.5 py-2.5 text-xs leading-relaxed text-muted-foreground"
        >
          <p className="font-semibold text-foreground">생애최초 감면 미적용</p>
          <p className="mt-0.5">{result.relief.ineligibleReason}</p>
        </div>
      ) : null}

      {result.ruralSpecialTaxNeedsReview ? (
        <div
          data-testid="rural-special-tax-review-notice"
          className="rounded-md border border-primary/35 bg-primary/8 px-3.5 py-2.5 text-xs leading-relaxed text-foreground"
        >
          <p className="font-semibold">
            농어촌특별세 과세 여부 추가 확인이 필요합니다
          </p>
          <p className="mt-0.5 text-muted-foreground">
            전용 85㎡ 초과 주택에 생애최초 감면을 받는 경우 감면세액에 대한
            농어촌특별세 추가·차감 여부가 달라질 수 있으므로 관할 시·군·구청
            세무과 또는 세무사를 통해 정확한 세액을 확인하세요.
          </p>
        </div>
      ) : null}

      <div
        data-testid="acquisition-tax-deadline"
        className="space-y-1 rounded-md border border-hairline-soft bg-canvas px-3.5 py-3 text-xs leading-relaxed"
      >
        {paidBeforeLandPermit ? (
          <p className="text-muted-foreground">
            {LAND_PERMIT_TAX_DEADLINE_NOTICE}
          </p>
        ) : result.deadlineError ? (
          <p role="alert" className="font-medium text-destructive">
            {result.deadlineError}
          </p>
        ) : result.deadline ? (
          <>
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <span className="font-semibold text-foreground">
                취득세 신고·납부 기한
              </span>
              <span
                data-testid="acquisition-tax-due-date"
                className="text-sm font-bold tabular-nums text-primary-deep dark:text-primary"
              >
                {result.deadline.dueDate}
              </span>
            </div>
            <p className="text-muted-foreground">
              {result.deadline.notice} (대출을 받으면 보통 잔금일에 등기를 함께
              진행합니다.)
            </p>
          </>
        ) : (
          <>
            <p className="font-semibold text-foreground">
              일반 매매는 취득일부터 60일 이내 신고·납부
            </p>
            <p className="text-muted-foreground">
              등기를 먼저 신청하면 접수일까지 납부해야 합니다. 잔금일과 등기
              예정일을 입력하면 예상 기한을 보여 드립니다.
            </p>
          </>
        )}
      </div>

      {actionSlot ? (
        <div className="pt-1">{actionSlot}</div>
      ) : homeBuyingFundsHref ? (
        <div className="pt-1">
          <Button
            asChild
            size="lg"
            className="h-auto min-h-11 w-full max-w-full px-3 py-2 whitespace-normal break-keep wrap-anywhere sm:w-auto"
          >
            <Link href={homeBuyingFundsHref}>
              중개보수·법무사까지 전체 비용 보기
              <ArrowRight aria-hidden="true" className="size-4" />
            </Link>
          </Button>
        </div>
      ) : null}

      <p
        data-testid="acquisition-tax-out-of-scope"
        className="border-t border-hairline-soft pt-3 text-xs leading-relaxed text-muted-foreground"
      >
        {ACQUISITION_TAX_POLICY.outOfScopeNotice}
      </p>
    </div>
  );
}
