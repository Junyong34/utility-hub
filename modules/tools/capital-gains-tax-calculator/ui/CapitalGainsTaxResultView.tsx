import type { ReactNode } from 'react';
import {
  CAPITAL_GAINS_TAX_POLICY,
  type CapitalGainsTaxResult,
} from '../public.ts';

const won = (amount: number) => amount.toLocaleString('ko-KR') + '원';

export function CapitalGainsTaxResultView({
  result,
  children,
}: {
  result: CapitalGainsTaxResult | null;
  children: ReactNode;
}) {
  return (
    <section
      aria-labelledby="gains-result"
      aria-live="polite"
      tabIndex={-1}
      ref={node => {
        if (result) node?.focus();
      }}
      className="flex min-w-0 scroll-mt-28 flex-col gap-4 rounded-xl border border-hairline-soft bg-surface p-4 sm:p-5"
    >
      <h2 id="gains-result" className="text-xl font-semibold">
        양도세 계산 결과
      </h2>
      {!result ? (
        <p className="text-sm text-muted-foreground">
          매매 내역을 입력하면 예상 세금과 예정신고 기한을 확인할 수 있어요.
        </p>
      ) : result.kind === 'unsupported' ? (
        <p>{result.message}</p>
      ) : (
        <>
          {result.lowerSurcharge && (
            <section
              aria-labelledby="gains-2027-filing"
              className="flex flex-col gap-2 rounded-lg bg-cream-soft p-4 text-sm leading-relaxed break-keep dark:bg-primary/10"
            >
              <h3 id="gains-2027-filing" className="text-base font-semibold">
                2027년에 신고하면 세금이 줄 수 있어요
              </h3>
              <p>
                2026년 5월 10일부터 12월 31일 사이에 판 집도 2027년 1월 1일 이후
                신고하면 다주택 중과가 {result.surcharge}%p에서{' '}
                {result.lowerSurcharge.rate}%p로 낮아질 수 있어요. 어떤 집이
                대상인지 정하는 시행령이 아직 나오지 않아 아래 금액에는 반영하지
                않았어요.
              </p>
              <p>
                {result.lowerSurcharge.dueIn2027
                  ? `예정신고 기한은 ${result.deadline}이에요. 신고하기 전에 세무서나 세무사에게 적용 여부를 확인하세요.`
                  : `예정신고 기한은 ${result.deadline}이에요. 신고를 미루면 가산세가 붙을 수 있으니 낮은 세율을 기다리지 마세요. 이미 신고했다면 2027년 확정신고 때 적용받을 수 있는지 세무서에 확인하세요.`}
              </p>
              <a
                href={CAPITAL_GAINS_TAX_POLICY.lowerSurcharge.source}
                target="_blank"
                rel="noopener noreferrer"
                className="self-start font-medium text-primary-deep underline underline-offset-4 dark:text-primary"
              >
                개정 소득세법 부칙 제14조 보기
              </a>
            </section>
          )}
          <p>
            지방소득세 포함 예상 납부액
            <strong className="mt-1 block text-3xl font-bold wrap-anywhere tabular-nums">
              {won(result.total)}
            </strong>
          </p>
          <p className="text-sm">
            {result.exempt
              ? '1세대 1주택 비과세 요건을 충족하고 양도가액이 12억 원 이하입니다.'
              : result.qualifies
                ? '1세대 1주택 고가주택으로 12억 원을 초과한 비율만큼 차익을 나눴습니다.'
                : '1세대 1주택 비과세를 적용하지 않았습니다.'}{' '}
            보유 기간은 {result.years}년입니다.
          </p>
          {result.transitionApplied && (
            <p className="text-sm font-medium">
              경과조치 적용 · 입력한 계약과 증빙을 기준으로 다주택 중과를
              제외했습니다.
            </p>
          )}
          <dl className="grid gap-3 text-sm sm:grid-cols-2">
            {[
              ['양도차익', won(result.gain)],
              ['과세 대상 차익', won(result.assessable)],
              [
                '장기보유특별공제 (' + result.deductionRate + '%)',
                won(result.deduction),
              ],
              ['양도소득금액', won(result.income)],
              ['적용한 기본공제', won(result.basic)],
              ['과세표준', won(result.taxable)],
              ['양도소득세', won(result.tax)],
              ['개인지방소득세', won(result.local)],
              ['국세 예정신고·납부 기한', result.deadline ?? '비과세'],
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
            {!result.exempt && (
              <p>
                {result.shortRate
                  ? '단기 보유 세율 ' + result.shortRate + '%'
                  : '기본 누진세율 6~45%'}
                {result.surcharge
                  ? result.shortRate
                    ? '와 기본세율에 ' +
                      result.surcharge +
                      '%p를 더해 계산한 세액 중 큰 금액을 적용했습니다.'
                    : '에 다주택 중과 ' + result.surcharge + '%p를 더했습니다.'
                  : '을 적용했습니다.'}
              </p>
            )}
            {result.deadline && (
              <p>
                지방소득세는 국세 신고 기한에 2개월을 더한 날까지 별도로
                신고합니다. 토지거래허가 전에 잔금을 치렀다면 허가일 기준으로
                기한을 다시 확인하세요.
              </p>
            )}
            <p>
              다른 양도 내역과의 합산, 거주 예외, 임대주택 감면 등 특례는
              반영하지 않은 추정치입니다.
            </p>
          </div>
          <h3 className="font-semibold">양도 연도별 예상 납부액</h3>
          <dl className="grid grid-cols-2 gap-3 text-sm sm:grid-cols-4">
            {[2026, 2027, 2028, 2029].map(year => (
              <div key={year}>
                <dt>{year}년</dt>
                <dd className="font-medium wrap-anywhere">
                  {year === 2026 ? won(result.total) : '미지원'}
                </dd>
              </div>
            ))}
          </dl>
          <p className="text-sm text-muted-foreground">
            2027~2029년은 개정 세법의 적용 대상을 확인하기 전까지 계산하지
            않습니다.
          </p>
          {children}
        </>
      )}
    </section>
  );
}
