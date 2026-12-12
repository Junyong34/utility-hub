import { EligibilityConditionsTable } from '@/shared/ui/eligibility-conditions-table';
import type { PriorityReport } from '../domain/calculation';

const statuses = { met: '충족', unmet: '미충족', 'needs-review': '확인 필요' };
export function PriorityResults({ report: r }: { report: PriorityReport }) {
  if (r.kind === 'unsupported') return <p role="alert">{r.reason}</p>;
  const types = [
    ['국민주택', r.national],
    ['민영주택', r.privateHousing],
  ] as const;
  return (
    <>
      <h2 className="text-xl font-semibold">
        1순위 기본 조건 · {r.zone}
        {r.estimatedZone ? ' (추정)' : ''}
      </h2>
      <p className="rounded-lg bg-accent p-4 text-sm leading-relaxed text-accent-foreground">
        <strong>모집공고문 확인</strong> · 시·도지사가 가입 기간과 납입 횟수를
        늘릴 수 있어요. 지역 구분, 거주 요건, 재당첨 제한을 확인하세요.
        토지임대·공공건설임대는 제외해요. 지역 자료 기준일은 {r.asOf}입니다.
      </p>
      <dl className="grid grid-cols-2 gap-3">
        {types.map(([name, result]) => (
          <div key={name} className="rounded-lg bg-muted p-3">
            <dt className="text-sm text-muted-foreground">{name}</dt>
            <dd className="font-semibold">{statuses[result.status]}</dd>
          </div>
        ))}
      </dl>
      {types.map(([name, result]) => (
        <article key={name} className="space-y-3 rounded-xl border bg-card p-5">
          <h3 className="text-lg font-semibold">{name} 조건별 결과</h3>
          {name === '민영주택' && r.shortage !== null && (
            <p className="font-medium tabular-nums">
              추가 예치금 {r.shortage.toLocaleString('ko-KR')}원
            </p>
          )}
          {name === '국민주택' && r.recognized !== null && (
            <p>
              해당 회차 인정액 상한 적용 시{' '}
              {r.recognized.toLocaleString('ko-KR')}원 · 횟수와 별개예요.
            </p>
          )}
          <p className="text-sm text-muted-foreground">
            {result.expected === null
              ? '부족하거나 확인할 조건이 있어 예상일을 정할 수 없어요.'
              : result.expected === r.notice
                ? '공고일 기준으로 입력한 조건을 충족해요.'
                : '예상 충족일 ' +
                  result.expected +
                  ' · 현행 조건 유지, 매월 1회 정상 납입 가정'}
          </p>
          <EligibilityConditionsTable name={name} checks={result.checks} />
        </article>
      ))}
    </>
  );
}
