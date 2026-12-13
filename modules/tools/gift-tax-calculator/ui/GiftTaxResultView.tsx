import type { ReactNode } from 'react';
import { GIFT_TAX_POLICY, type GiftTaxResult } from '../public.ts';

const won = (value: number) => value.toLocaleString('ko-KR') + '원';

export function GiftTaxResultView({
  result,
  children,
}: {
  result: GiftTaxResult | null;
  children: ReactNode;
}) {
  return (
    <section
      aria-labelledby="gift-result"
      aria-live="polite"
      tabIndex={-1}
      ref={node => {
        if (result) node?.focus();
      }}
      className="flex min-w-0 scroll-mt-28 flex-col gap-4 rounded-xl border border-hairline-soft bg-surface p-4 sm:p-5"
    >
      <h2 id="gift-result" className="text-xl font-semibold">
        증여세 계산 결과
      </h2>
      {!result ? (
        <p className="text-sm text-muted-foreground">
          증여 내역을 입력하면 예상 세액과 신고 기한을 확인할 수 있어요.
        </p>
      ) : result.kind === 'unsupported' ? (
        <p>{result.message}</p>
      ) : (
        <>
          <p>
            기한 내 신고 시 예상 증여세
            <strong className="mt-1 block text-3xl font-bold wrap-anywhere tabular-nums">
              {won(result.due)}
            </strong>
          </p>
          <dl className="grid gap-3 text-sm sm:grid-cols-2">
            {[
              ['이번 증여에서 채무·세금을 뺀 금액', won(result.net)],
              ['신고·납부 기한', result.deadline],
              ['합산한 이전 증여액', won(result.added)],
              ['인수한 채무', won(result.debt)],
              ['기본공제', won(result.basic)],
              ['혼인·출산 공제', won(result.special)],
              ['과세표준', won(result.taxable)],
              ['산출세액', won(result.tax)],
              ['세대생략 할증', won(result.surcharge)],
              ['이전 납부세액공제', won(result.priorCredit)],
              ['신고세액공제 (3%)', won(result.filingCredit)],
            ].map(([label, value]) => (
              <div key={label}>
                <dt className="text-muted-foreground">{label}</dt>
                <dd className="font-medium wrap-anywhere tabular-nums">
                  {value}
                </dd>
              </div>
            ))}
          </dl>
          <div className="space-y-2 text-sm leading-relaxed text-muted-foreground">
            {result.taxable < GIFT_TAX_POLICY.taxMinimum ? (
              <p>과세표준이 50만 원 미만이면 증여세가 부과되지 않습니다.</p>
            ) : null}
            {result.added > 0 ? (
              <p>
                공제액과 과세표준에는 합산 대상인 이전 증여분도 들어 있어요.
              </p>
            ) : null}
            {result.debt > 0 ? (
              <p>
                인수한 채무는 증여자의 유상 양도로 봅니다. 증여자가 부담할
                양도소득세는 계산하지 않았어요. 아래 양도소득세 계산기는 일반
                매매용이라 부담부증여에는 쓸 수 없어요.
              </p>
            ) : null}
            <p>
              신고 기한 안에 정확히 신고하는 경우의 추정치입니다. 감정평가
              수수료, 재해손실·외국납부세액 공제, 특례와 가산세는 반영하지
              않았어요.
            </p>
          </div>
          {children}
        </>
      )}
    </section>
  );
}
