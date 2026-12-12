import Link from 'next/link';
import { Card, CardContent, CardHeader, CardTitle } from '@/shared/ui/card';
import { formatCurrencyToKoreanUnits } from '@/shared/domain/money-formatting';
import type { PurchaseEligibilityReport } from '../domain/calculation';
import { EligibilityConditionsTable } from '@/shared/ui/eligibility-conditions-table';

export interface PurchaseRelatedTool {
  href: string;
  label: string;
}

interface PurchasePolicyLoanResultsProps {
  report: PurchaseEligibilityReport | null;
  relatedTools: readonly PurchaseRelatedTool[];
}

export function PurchasePolicyLoanResults({
  report,
  relatedTools,
}: PurchasePolicyLoanResultsProps) {
  return (
    <div className="flex flex-col gap-6">
      {report === null ? (
        <p className="text-muted-foreground">
          아는 조건만 입력해도 상품별 판정을 볼 수 있어요.
        </p>
      ) : report.kind === 'unsupported' ? (
        <p role="status" className="rounded-lg bg-surface p-4">
          {report.reason}
        </p>
      ) : (
        <>
          <p className="text-sm text-muted-foreground">
            조건을 모두 충족해도 실제 승인은 은행과 보증기관의 심사로 정해져요.
          </p>
          <div className="flex flex-col gap-5">
            {report.products.map(product => (
              <Card key={product.id}>
                <CardHeader>
                  <CardTitle>
                    <h3 className="break-words text-lg">{product.name}</h3>
                  </CardTitle>
                </CardHeader>
                <CardContent className="flex flex-col gap-5">
                  {product.kind === 'unsupported' ? (
                    <p className="text-sm text-muted-foreground">
                      {product.reason}
                    </p>
                  ) : (
                    <>
                      {product.checks
                        .filter(check => check.id !== 'documents')
                        .every(check => check.status === 'met') ? (
                        <p className="text-sm">
                          입력한 조건은 모두 맞아요. 실제 승인은 은행과 보증기관
                          심사로 정해져요.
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
                          기관이 안내한 최대 금액이며 실제 승인 금액은 심사에서
                          정해져요.
                        </p>
                      </details>
                    </>
                  )}
                  <a
                    href={product.href}
                    className="self-start text-sm font-medium text-primary-deep underline underline-offset-4 dark:text-primary"
                  >
                    {product.name} 공식 신청 안내
                  </a>
                </CardContent>
              </Card>
            ))}
          </div>
          {relatedTools.length > 0 ? (
            <nav
              aria-label="다음 도구"
              className="flex flex-wrap gap-x-4 gap-y-2"
            >
              {relatedTools.map(tool => (
                <Link
                  key={tool.href}
                  href={tool.href}
                  className="text-sm font-medium text-primary-deep underline underline-offset-4 dark:text-primary"
                >
                  {tool.label}
                </Link>
              ))}
            </nav>
          ) : null}
        </>
      )}
    </div>
  );
}
