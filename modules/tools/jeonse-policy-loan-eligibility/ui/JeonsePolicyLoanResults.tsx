import Link from 'next/link';
import { formatCurrencyToKoreanUnits } from '@/shared/domain/money-formatting';
import { Card, CardContent, CardHeader } from '@/shared/ui/card';
import { EligibilityConditionsTable } from '@/shared/ui/eligibility-conditions-table';
import type { JeonseEligibilityReport } from '../domain/calculation';

export interface JeonseRelatedTool {
  href: string;
  label: string;
}

const linkClass =
  'self-start text-sm font-medium text-primary-deep underline underline-offset-4 dark:text-primary';

export function JeonsePolicyLoanResults({
  report,
  relatedTools,
}: {
  report: JeonseEligibilityReport | null;
  relatedTools: readonly JeonseRelatedTool[];
}) {
  if (!report) {
    return (
      <p className="text-muted-foreground">
        아는 조건을 입력하면 상품별 판정을 볼 수 있어요.
      </p>
    );
  }
  if (report.kind === 'unsupported') {
    return (
      <p role="status" className="rounded-lg bg-surface p-4">
        {report.reason}
      </p>
    );
  }

  const { deadline } = report;
  return (
    <div className="flex flex-col gap-6">
      {deadline.kind !== 'unknown' ? (
        <div className="grid gap-2 rounded-lg bg-surface p-4 text-sm">
          <p>
            <span className="font-semibold">
              {deadline.kind === 'confirmed'
                ? '신청 마감일'
                : '잠정 신청 기한 상한'}
            </span>{' '}
            <time
              className="whitespace-nowrap tabular-nums"
              dateTime={deadline.date}
            >
              {deadline.date}
            </time>
          </p>
          {deadline.kind === 'provisional' ? (
            <p className="text-muted-foreground">
              일부 날짜만 입력했어요. 나머지 날짜가 더 빠르면 마감일도
              앞당겨져요.
            </p>
          ) : null}
          <p className="text-muted-foreground">
            달력 기준이에요. 보증 신청 기한과 실제 은행 접수 일정도 확인하세요.
          </p>
        </div>
      ) : null}
      <div className="flex flex-col gap-5">
        {report.products.map(product => (
          <Card key={product.id}>
            <CardHeader>
              <h3 className="break-words text-lg font-semibold">
                {product.name}
              </h3>
            </CardHeader>
            <CardContent className="flex min-w-0 flex-col gap-5">
              {product.checks
                .filter(check => check.id !== 'documents')
                .every(check => check.status === 'met') ? (
                <p className="text-sm">
                  입력한 조건은 모두 맞아요. 실제 승인은 은행과 보증기관 심사로
                  정해져요.
                </p>
              ) : null}
              <EligibilityConditionsTable
                name={product.name}
                checks={product.checks}
              />
              <details className="rounded-md bg-surface p-3 text-sm">
                <summary className="cursor-pointer font-medium">
                  공시 상품 한도
                </summary>
                <dl className="mt-3 grid gap-3">
                  {product.limits.map(({ label, amount }) => (
                    <div
                      key={label}
                      className="flex flex-wrap justify-between gap-x-4 gap-y-1"
                    >
                      <dt>{label}</dt>
                      <dd className="font-medium">
                        {formatCurrencyToKoreanUnits(amount)}
                      </dd>
                    </div>
                  ))}
                </dl>
                <p className="mt-3 text-muted-foreground">
                  기관이 안내한 호당 최대 금액이에요. 실제 승인 금액은 심사에서
                  정해져요.
                </p>
              </details>
              <a href={product.href} className={linkClass}>
                {product.name} 공식 신청 안내
              </a>
            </CardContent>
          </Card>
        ))}
      </div>
      {relatedTools.length ? (
        <nav aria-label="다음 도구" className="flex flex-wrap gap-x-4 gap-y-2">
          {relatedTools.map(({ href, label }) => (
            <Link key={href} href={href} className={linkClass}>
              {label}
            </Link>
          ))}
        </nav>
      ) : null}
    </div>
  );
}
