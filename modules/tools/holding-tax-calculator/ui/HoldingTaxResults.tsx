import type { HoldingTaxResult } from '../public';

const won = (value: number) => value.toLocaleString('ko-KR') + '원';
export function HoldingTaxResults({ report: r }: { report: HoldingTaxResult }) {
  if (r.kind !== 'calculated' && r.kind !== 'schedule')
    return <p role="alert">{r.reason}</p>;
  const payer =
    r.payer === 'buyer' ? '매수인' : r.payer === 'seller' ? '매도인' : null;
  return (
    <>
      <div className="space-y-4 rounded-xl border border-hairline-soft bg-surface p-4 sm:p-6">
        <div>
          <h2 className="text-lg font-semibold">
            {r.kind === 'calculated'
              ? '2026년 예상 보유세'
              : '2027년 납부 일정'}
          </h2>
          {r.kind === 'calculated' && (
            <p className="mt-1 text-3xl font-bold tabular-nums wrap-anywhere">
              {won(r.total)}
            </p>
          )}
        </div>
        {payer && (
          <p>
            입력한 주택 매매 일정상 재산세 납세자는 <strong>{payer}</strong>로
            예상돼요.
          </p>
        )}
        {r.kind === 'schedule' && !payer && (
          <p>납세자를 확인하려면 잔금일 또는 선등기일을 입력하세요.</p>
        )}
        <dl className="divide-y divide-hairline-soft">
          {['주택분 재산세 1차', '주택분 재산세 2차', '종합부동산세'].map(
            (label, i) => (
              <div
                key={label}
                className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 py-3"
              >
                <dt>
                  {label}
                  <time
                    className="block text-sm text-muted-foreground"
                    dateTime={r.deadlines[i]}
                  >
                    {r.deadlines[i]}까지
                  </time>
                </dt>
                {r.kind === 'calculated' && (
                  <dd className="font-semibold tabular-nums">
                    {won(r.payments[i])}
                  </dd>
                )}
              </div>
            )
          )}
        </dl>
        <p className="text-sm text-muted-foreground">
          재산세는 지방교육세와 도시지역분, 종부세는 농어촌특별세를 포함해요.
          7월에 한 번에 부과되면 9월 납부액은 없어요.
        </p>
        <ul className="list-disc space-y-2 ps-5 text-sm text-muted-foreground">
          {(r.kind === 'calculated' ? r.warnings : r.reasons).map(note => (
            <li key={note}>{note}</li>
          ))}
        </ul>
      </div>
      {r.kind === 'calculated' && (
        <div className="grid gap-4 calculator-fields">
          {(
            [
              [
                '재산세 계산 내역',
                [
                  ['재산세 과세표준', r.propertyBase],
                  ['재산세 본세', r.propertyTax],
                  ['지방교육세', r.educationTax],
                  ['도시지역분', r.urbanTax],
                ],
              ],
              [
                '종부세 계산 내역',
                [
                  ['종부세 과세표준', r.comprehensiveBase],
                  ['재산세 중복분 공제', r.doubleTaxCredit],
                  ['고령자 공제', r.seniorCredit],
                  ['장기보유 공제', r.holdingCredit],
                  ['세부담 상한 초과액', r.capCredit],
                  ['종합부동산세', r.comprehensiveTax],
                  ['농어촌특별세', r.ruralTax],
                ],
              ],
            ] as const
          ).map(([title, rows]) => (
            <section
              key={title}
              className="min-w-0 rounded-xl border bg-card p-4"
            >
              <h3 className="font-semibold">{title}</h3>
              <dl className="mt-3 space-y-3 text-sm">
                {rows.map(([name, amount]) => (
                  <div
                    key={name}
                    className="flex flex-wrap justify-between gap-x-3 gap-y-1"
                  >
                    <dt className="text-muted-foreground">{name}</dt>
                    <dd className="font-medium tabular-nums">{won(amount)}</dd>
                  </div>
                ))}
              </dl>
            </section>
          ))}
        </div>
      )}
    </>
  );
}
