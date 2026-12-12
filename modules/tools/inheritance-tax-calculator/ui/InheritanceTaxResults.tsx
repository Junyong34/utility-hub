import type { InheritanceReport } from '../domain/calculation';
import { INHERITANCE_TAX_POLICY as policy } from '../domain/policies';
import { formatCurrencyToKoreanUnits as korean } from '@/shared/domain/money-formatting';

function won(value: number) {
  return value.toLocaleString('ko-KR') + '원';
}

export function InheritanceTaxResults({
  report: r,
}: {
  report: InheritanceReport;
}) {
  if (r.kind === 'unsupported') return <p role="alert">{r.reason}</p>;
  const rows = [
    ['인정 장례비·봉안 등', r.funeralDeduction],
    ['사전증여 합산 후 과세가액', r.assessed],
    [r.personal > policy.lumpSum ? '기초·자녀공제' : '일괄공제', r.personal],
    ...(r.joint
      ? ([
          ['배우자 법정지분 한도', r.shareLimit],
          ['배우자공제', r.spouseDeduction],
        ] as const)
      : []),
    ['금융재산공제', r.financialDeduction],
    ['동거주택공제', r.homeDeduction],
    ['공제 종합한도', r.limit],
    ['실제 적용한 상속공제', r.deductions],
    ['과세표준', r.taxable],
    ['산출세액', r.tax],
    ['사전증여 세액공제', r.giftCredit],
    ['기한 내 신고세액공제 (3%)', r.filingCredit],
  ] as const;
  return (
    <>
      <div className="space-y-2 rounded-xl border bg-card p-5">
        <h2 className="text-lg font-semibold">
          예상 상속세 · {r.tax ? '과세 대상' : '과세 대상 아님'}
        </h2>
        <p className="text-2xl font-bold tabular-nums [overflow-wrap:anywhere]">
          {won(r.due)}
        </p>
        <p>
          신고·납부 기한 <strong>{r.deadline}</strong>
        </p>
        <p className="text-sm leading-relaxed text-muted-foreground">
          기한 내 신고하는 상속인 전체의 예상 납부액이에요. 과세표준이 50만원
          미만이면 세금을 부과하지 않아요. 미성년·65세 이상·장애인 추가 공제,
          감정평가 수수료, 재해손실, 단기 재상속 공제와 가산세는 반영하지
          않았어요.
        </p>
      </div>
      {r.joint && (
        <div className="space-y-3 rounded-xl border bg-card p-5">
          <h3 className="font-semibold">배우자 상속액별 예상 납부액</h3>
          <dl className="space-y-2">
            {[{ amount: r.spouseAmount, due: r.due }, ...r.comparison].map(
              ({ amount, due }) => (
                <div
                  key={amount}
                  className="flex flex-wrap justify-between gap-x-3 gap-y-1"
                >
                  <dt>
                    {amount === r.spouseAmount ? '입력값 · ' : ''}
                    {korean(amount)}
                  </dt>
                  <dd className="font-semibold tabular-nums">{won(due)}</dd>
                </div>
              )
            )}
          </dl>
          <p className="text-sm leading-relaxed text-muted-foreground">
            배우자 몫이 5억원 미만이면 5억원을 공제해요. 5억원 이상이면 실제
            받은 금액에서 법정지분 한도와 30억원 중 작은 금액까지만 공제해요.
            자녀 한 명의 지분을 1로 보면 배우자는 1.5예요. 다른 조건은 같다고
            보고 비교했어요.
          </p>
        </div>
      )}
      <div className="rounded-xl border bg-card p-5">
        <h3 className="font-semibold">공제와 세액 계산 내역</h3>
        <dl className="my-3 divide-y text-sm">
          {rows.map(([label, value]) => (
            <div
              className="flex flex-wrap justify-between gap-x-3 gap-y-1 py-2"
              key={label}
            >
              <dt>{label}</dt>
              <dd className="font-medium tabular-nums">{won(value)}</dd>
            </div>
          ))}
        </dl>
        <p className="text-sm leading-relaxed text-muted-foreground">
          일괄공제 5억원과 기초공제 2억원에 자녀당 5천만원을 더한 금액 중 큰
          쪽을 적용해요. 공제 합계는 과세가액이 한도예요. 과세가액이 5억원을
          넘으면 합산한 증여액 중 증여재산공제를 뺀 잔액만큼 한도가 줄어요.
        </p>
      </div>
    </>
  );
}
