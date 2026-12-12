import type { ReactNode } from 'react';
import type { EligibilityStatus } from '@/shared/contracts/eligibility';
import { formatCurrencyToKoreanUnits } from '@/shared/domain/money-formatting';
import { HUG_SOURCES, type HugGuaranteeResult } from '../public.ts';

const STATUS_TEXT: Record<EligibilityStatus, string> = {
  met: '충족',
  unmet: '미충족',
  'needs-review': '확인 필요',
};

interface HugGuaranteeResultViewProps {
  result: HugGuaranteeResult | null;
  deadlineAction: ReactNode;
}

export function HugGuaranteeResultView({
  result,
  deadlineAction,
}: HugGuaranteeResultViewProps) {
  return (
    <section
      aria-labelledby="jeonse-result"
      aria-live="polite"
      className="flex min-w-0 flex-col gap-5 rounded-xl border border-hairline-soft bg-surface p-4 sm:p-5"
    >
      <h2 id="jeonse-result" className="text-xl font-semibold">
        HUG 전세보증 결과
      </h2>
      {result === null ? (
        <p className="text-sm text-muted-foreground">
          주택과 계약 정보를 입력하면 예상 한도와 신청 기한을 볼 수 있어요.
        </p>
      ) : result.kind === 'evaluated' ? (
        <>
          <dl className="grid gap-4 text-sm sm:grid-cols-2">
            <div className="min-w-0">
              <dt className="text-muted-foreground">금액 기준 최대 보증금</dt>
              <dd className="mt-1 text-2xl font-semibold wrap-anywhere tabular-nums">
                {result.maxDeposit === null
                  ? '확인 필요'
                  : formatCurrencyToKoreanUnits(result.maxDeposit)}
              </dd>
            </div>
            <div className="min-w-0">
              <dt className="text-muted-foreground">예상 보증료</dt>
              <dd className="mt-1 text-2xl font-semibold wrap-anywhere tabular-nums">
                {result.fee?.kind === 'estimated'
                  ? formatCurrencyToKoreanUnits(result.fee.amount)
                  : '계산 불가'}
              </dd>
              {result.fee?.kind === 'estimated' ? (
                <p className="mt-1 text-muted-foreground">
                  연 {result.fee.ratePercent}%
                  {result.fee.discountPercent
                    ? ` · 사회배려 할인 ${result.fee.discountPercent}%`
                    : ''}
                  {result.fee.surchargePercent
                    ? ` · 선순위채권 할증 ${result.fee.surchargePercent}%`
                    : ''}
                </p>
              ) : (
                <p className="mt-1 text-muted-foreground">
                  {result.fee?.kind === 'adjustments-need-review'
                    ? '할인과 할증이 함께 적용되는 경우는 HUG에서 확인해 주세요.'
                    : '보증료 계산에 필요한 가입 조건과 계약 정보를 확인해 주세요.'}
                </p>
              )}
            </div>
            <div className="min-w-0">
              <dt className="text-muted-foreground">신청 기한 추정일</dt>
              <dd className="mt-1 text-xl font-semibold tabular-nums">
                {result.applicationDeadline ?? '확인 필요'}
              </dd>
            </div>
            {result.preScreenDeadline ? (
              <div className="min-w-0">
                <dt className="text-muted-foreground">
                  안심전세앱 사전심사 신청 기한
                </dt>
                <dd className="mt-1 text-xl font-semibold tabular-nums">
                  {result.preScreenDeadline}
                </dd>
              </div>
            ) : null}
          </dl>
          {result.depositReduction !== null ? (
            <p className="rounded-md border border-hairline-strong bg-card p-3 text-sm">
              금액 한도를 맞추려면 보증금을{' '}
              {formatCurrencyToKoreanUnits(result.depositReduction)} 낮춰야
              해요.
            </p>
          ) : null}
          {result.maxDeposit === 0 ? (
            <p className="text-sm">
              현재 월세와 선순위 부담을 유지하면 보증 가능한 보증금이 없어요.
            </p>
          ) : null}
          <p className="text-sm text-muted-foreground">
            월세 환산을 포함한 지역 상한 판정액은{' '}
            {formatCurrencyToKoreanUnits(result.convertedDeposit)}입니다. 신청
            기한과 보증료는 추정치입니다. 접수일·서류·기타 할인은 HUG에서
            확인하세요.
          </p>
          {deadlineAction}
          <ul
            aria-label="가입 조건별 판정"
            className="grid gap-4 border-t border-hairline-soft pt-4 text-sm sm:grid-cols-2"
          >
            {result.checks.map(check => (
              <li key={check.id} className="flex min-w-0 flex-col gap-1">
                <strong>
                  {check.label} · {STATUS_TEXT[check.status]}
                </strong>
                <span className="text-muted-foreground">{check.reason}</span>
              </li>
            ))}
          </ul>
          <div className="flex flex-col gap-2 text-sm">
            <h3 className="font-semibold">서류로 확인 필요</h3>
            <ul className="list-disc space-y-1 ps-5 text-muted-foreground">
              <li>등기부에 압류·가압류 등 권리침해가 있는지 확인하세요.</li>
              <li>
                아파트 외 주택은 건축물대장의 위반건축물 여부도 확인하세요.
              </li>
              <li>
                전입세대확인서와 확정일자 또는 임대차 신고 증빙을 확인하세요.
              </li>
            </ul>
            <a
              href={HUG_SOURCES.product}
              className="font-medium text-primary-deep underline underline-offset-4 dark:text-primary"
            >
              HUG의 가입 조건과 신청 방법 보기
            </a>
          </div>
        </>
      ) : (
        <p>{result.message}</p>
      )}
    </section>
  );
}
