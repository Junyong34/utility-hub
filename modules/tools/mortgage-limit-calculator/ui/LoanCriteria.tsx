import { formatCurrencyToKoreanUnits as won } from '@/shared/domain/money-formatting';
import { getDsrPolicyFor } from '../../dsr-calculator/public.ts';

export function LoanCriteria({ asOfDate }: { asOfDate: string }) {
  const policy = asOfDate ? getDsrPolicyFor(asOfDate) : null;
  const rate =
    policy && !policy.isOutdated ? policy.preset.regulatoryLimit : null;
  const annual = rate === null ? null : (60000000 * rate) / 100;
  return (
    <details className="text-xs leading-relaxed break-keep">
      <summary className="cursor-pointer py-1 font-semibold text-foreground">
        대출 종류별 한도 기준
      </summary>
      <div className="space-y-2 rounded-lg border border-hairline-soft bg-canvas p-3 text-muted-foreground">
        <p>
          <strong className="text-foreground">은행 주택담보대출 · DSR</strong>
          <br />
          연소득 중 한 해 동안 대출 원금과 이자를 갚는 데 쓰는 비율이에요. 기존
          대출이 있으면 새로 빌릴 수 있는 금액이 줄 수 있어요.
        </p>
        {annual !== null && annual >= 6000000 ? (
          <p>
            예를 들어 연소득 6,000만원에 DSR {rate}%를 적용하면 1년 동안 갚을 수
            있는 원금과 이자는 {won(annual)}이에요. 기존 대출 상환액이 연
            600만원이면 새 대출에 쓸 수 있는 돈은 연 {won(annual - 6000000)}
            이에요. 이 돈으로 빌릴 수 있는 원금은 심사 금리와 기간에 따라
            달라져요.
          </p>
        ) : null}
        <p>
          <strong className="text-foreground">정책대출 · DTI</strong>
          <br />
          보금자리론은 주택담보대출의 원금과 이자, 다른 빚의 이자를 소득과
          비교해요. 디딤돌과 보금자리론은 소득·집값 요건과 최대 금액이 달라요.
        </p>
        <a
          className="inline-block font-semibold text-primary-deep underline underline-offset-4"
          href="/tools/purchase-policy-loan-eligibility"
        >
          주택구입 정책대출 조건 확인
        </a>
        <p>
          <strong className="text-foreground">집값에 따른 한도 · LTV</strong>
          <br />
          은행이 평가한 집값 중 빌릴 수 있는 비율이에요. 지역과 집값에 따라 총액
          상한도 있어요. 적용되는 한도 중 가장 낮은 금액을 사용해요.
        </p>
        <p>
          스트레스 금리는 심사에만 쓰며 실제 월 상환액에는 더하지 않아요. 은행
          심사 결과는 다를 수 있어요.
        </p>
      </div>
    </details>
  );
}
