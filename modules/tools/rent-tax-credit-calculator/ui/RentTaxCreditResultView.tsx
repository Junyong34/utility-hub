import Link from 'next/link';
import { formatCurrencyToKoreanUnits } from '@/shared/domain/money-formatting';
import type { EligibilityStatus } from '@/shared/contracts/eligibility';
import {
  RENT_TAX_CREDIT_SOURCES,
  type RentTaxCreditResult,
} from '../public.ts';

const STATUS_TEXT: Record<EligibilityStatus, string> = {
  met: '충족',
  unmet: '미충족',
  'needs-review': '확인 필요',
};

interface RentTaxCreditResultViewProps {
  result: RentTaxCreditResult | null;
  relatedTools: readonly { href: string; label: string }[];
}

export function RentTaxCreditResultView({
  result,
  relatedTools,
}: RentTaxCreditResultViewProps) {
  return (
    <section
      aria-labelledby="rent-tax-result"
      aria-live="polite"
      className="flex min-w-0 flex-col gap-4 rounded-xl border border-hairline-soft bg-surface p-4 sm:p-5"
    >
      <h2 id="rent-tax-result" className="text-xl font-semibold">
        월세 세액공제 결과
      </h2>
      {result ? (
        <ResultDetails result={result} />
      ) : (
        <p className="text-sm text-muted-foreground">
          월세와 공제 요건을 입력한 뒤 예상 공제액을 확인하세요.
        </p>
      )}
      {result && relatedTools.length > 0 ? (
        <ul
          aria-label="관련 도구"
          className="flex flex-wrap gap-x-5 gap-y-2 text-sm"
        >
          {relatedTools.map(tool => (
            <li key={tool.href}>
              <Link
                href={tool.href}
                className="font-medium text-primary-deep underline underline-offset-4 dark:text-primary"
              >
                {tool.label}
              </Link>
            </li>
          ))}
        </ul>
      ) : null}
    </section>
  );
}

function ResultDetails({ result }: { result: RentTaxCreditResult }) {
  if ('message' in result) return <p>{result.message}</p>;

  return (
    <>
      {result.kind === 'calculated' ? (
        <div className="flex flex-col gap-4">
          <p className="text-sm text-muted-foreground">
            예상 공제액{' '}
            <strong className="mt-1 block text-3xl font-bold wrap-anywhere tabular-nums text-foreground">
              {formatCurrencyToKoreanUnits(result.credit)}
            </strong>
          </p>
          <dl className="grid gap-3 text-sm sm:grid-cols-2">
            <div>
              <dt className="text-muted-foreground">공제율</dt>
              <dd className="font-medium">{result.ratePercent}%</dd>
            </div>
            <div>
              <dt className="text-muted-foreground">
                내게 적용되는 연간 월세 한도
              </dt>
              <dd className="font-medium">
                {formatCurrencyToKoreanUnits(result.rentLimit)}
              </dd>
            </div>
            <div>
              <dt className="text-muted-foreground">한도 때문에 빠진 월세</dt>
              <dd className="font-medium">
                {formatCurrencyToKoreanUnits(result.excludedRent)}
              </dd>
            </div>
            {result.taxReduction === null ? null : (
              <div>
                <dt className="text-muted-foreground">
                  실제로 줄어드는 소득세 추정액
                </dt>
                <dd className="font-medium">
                  {formatCurrencyToKoreanUnits(result.taxReduction)}
                </dd>
              </div>
            )}
          </dl>
          {result.youthCredit === null ? null : (
            <div className="flex flex-col gap-1 rounded-lg bg-cream-soft p-4 text-sm leading-relaxed break-keep dark:bg-primary/10">
              <p className="font-semibold">
                청년이면 {formatCurrencyToKoreanUnits(result.youthCredit)}까지
                늘 수 있어요
              </p>
              <p>
                2027년부터 청년은 총급여가 5,500만 원을 넘어도 17%를 적용받아요.
                나이 기준을 정하는 시행령이 아직 나오지 않아 15%로 계산했어요.
              </p>
            </div>
          )}
          <p className="text-sm text-muted-foreground">
            월세와 낸 개월 수로 추정했습니다. 실제 공제는 임차 일수로 산정하며,
            부속 토지 기준과 다른 감면·공제는 별도로 확인해야 합니다.
          </p>
        </div>
      ) : (
        <div className="flex flex-col gap-2">
          <p>
            {result.kind === 'unmet'
              ? '공제 요건에 맞지 않아 예상 공제액을 계산할 수 없어요.'
              : '확인이 필요한 공제 요건이 있어요.'}
          </p>
          {result.kind === 'unmet' ? (
            <a
              className="text-sm font-medium text-primary-deep underline underline-offset-4 dark:text-primary"
              href={RENT_TAX_CREDIT_SOURCES.cashReceipt}
            >
              국세청 월세 현금영수증 소득공제 안내
            </a>
          ) : null}
        </div>
      )}
      <ul
        aria-label="공제 요건별 판정"
        className="flex flex-col gap-3 border-t border-hairline-soft pt-4 text-sm"
      >
        {result.checks.map(item => (
          <li key={item.label} className="flex flex-col gap-1">
            <strong>
              {item.label} · {STATUS_TEXT[item.status]}
            </strong>
            <span className="text-muted-foreground">{item.reason}</span>
          </li>
        ))}
      </ul>
    </>
  );
}
