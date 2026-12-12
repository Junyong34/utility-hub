import type { ScoreReport } from '../domain/calculation';

export function ScoreResults({ report: r }: { report: ScoreReport }) {
  if (r.kind === 'unsupported') return <p role="alert">{r.reason}</p>;
  const rows = [
    [
      '무주택기간',
      r.housing,
      32,
      r.housing
        ? r.start + '부터 계산'
        : '만 30세 전 미혼 · ' + r.start + '부터 계산',
    ],
    [
      '부양가족',
      r.family,
      35,
      r.dependents + (r.dependents >= 6 ? '명 이상 · 최고점' : '명 인정'),
    ],
    [
      '청약통장',
      r.account,
      17,
      '인정 시작일 ' +
        r.accountStart +
        ' · 본인 ' +
        r.ownPoints +
        '점 + 배우자 ' +
        r.spousePoints +
        '점 (최대 17점)',
    ],
  ] as const;
  return (
    <>
      <p className="rounded-lg bg-accent p-4 text-sm font-medium text-accent-foreground">
        잘못 입력하면 당첨이 취소될 수 있으니{' '}
        <a className="underline" href="https://www.applyhome.co.kr/">
          청약홈
        </a>
        에서 다시 확인하세요.
      </p>
      <div className="rounded-xl border bg-card p-5">
        <h2 className="text-lg font-semibold">예상 청약가점</h2>
        <p className="my-2 text-muted-foreground">
          <strong className="text-4xl tabular-nums text-foreground">
            {r.total}점
          </strong>{' '}
          / 84점
        </p>
        <p className="mb-4 text-sm">
          {r.next
            ? '다음 가점 상승일 ' +
              r.next +
              ' · 가족 구성과 현행 기준이 유지될 때'
            : '기간으로 받을 수 있는 점수를 모두 채웠어요.'}
        </p>
        <dl className="divide-y">
          {rows.map(([label, points, max, why]) => (
            <div className="grid grid-cols-[1fr_auto] gap-1 py-3" key={label}>
              <dt>{label}</dt>
              <dd className="font-semibold tabular-nums">
                {points} / {max}점
              </dd>
              <dd className="col-span-2 text-sm text-muted-foreground">
                {why}
              </dd>
            </div>
          ))}
        </dl>
        <p className="text-sm text-muted-foreground">
          최근 2년 내 가점제 당첨 이력과 배우자 통장 순위확인서, 부양가족 증빙을
          모집공고문과 대조하세요.
        </p>
      </div>
    </>
  );
}
