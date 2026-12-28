import {
  MORTGAGE_LIMIT_POLICY,
  describeLtvRatios,
  describePriceCaps,
} from '../public.ts';

/** 주담대 한도 판정 기준·적용 범위·기준일 및 출처 안내 */
export function MortgageLimitGuideSection() {
  return (
    <section
      aria-labelledby="mortgage-limit-guide-title"
      className="space-y-4 rounded-xl border border-hairline-soft bg-surface p-5 sm:p-6"
    >
      <div>
        <h2
          id="mortgage-limit-guide-title"
          className="text-xl font-bold text-foreground"
        >
          한도 계산 기준과 적용 범위
        </h2>
        <p className="mt-1 text-sm text-muted-foreground">
          아래 세 가지 기준(선택 시 DTI 포함 네 가지) 중 가장 낮은 금액이 대출
          가능 약정액이 됩니다.
        </p>
      </div>

      <div className="grid gap-3 md:grid-cols-3">
        <div className="rounded-lg border border-hairline-soft bg-canvas p-4">
          <h3 className="text-sm font-bold text-foreground">
            1. LTV (담보인정비율)
          </h3>
          <p className="mt-1.5 text-xs leading-relaxed text-muted-foreground">
            {describeLtvRatios()} 기준으로 추정합니다. 지역과 보유 주택에 따라
            비율이 달라질 수 있어요.{' '}
          </p>
        </div>

        <div className="rounded-lg border border-hairline-soft bg-canvas p-4">
          <h3 className="text-sm font-bold text-foreground">
            2. 수도권·규제지역 총액 상한
          </h3>
          <p className="mt-1.5 text-xs leading-relaxed text-muted-foreground">
            수도권 또는 규제지역은 담보 시가에 따라 한도를 비교해요.{' '}
            {describePriceCaps()}{' '}
          </p>
        </div>

        <div className="rounded-lg border border-hairline-soft bg-canvas p-4">
          <h3 className="text-sm font-bold text-foreground">
            3. 스트레스 DSR / DTI
          </h3>
          <p className="mt-1.5 text-xs leading-relaxed text-muted-foreground">
            은행 주담대는 심사 금리로 연간 원리금을 계산해요. DTI 가정에서는
            주담대 외 부채는 이자만 반영해요.{' '}
          </p>
        </div>
      </div>

      <div className="rounded-lg border border-hairline-soft bg-canvas px-4 py-3 text-xs leading-relaxed text-muted-foreground">
        <p className="font-semibold text-foreground">적용 범위 및 유의사항</p>
        <ul className="mt-1.5 list-disc space-y-1 pl-4">
          <li>
            정책대출 가정은 상품별 자격이나 한도 심사를 포함하지 않아요.
            주택가격·소득 요건과 최대 대출금을 확인하세요.{' '}
          </li>
          <li>
            규제·금리 기준 확인일: {MORTGAGE_LIMIT_POLICY.checkedAt}. 실제 대출
            한도와 금리는 금융기관 심사(신용점수, 내부 기준, 처분 조건부 예외,
            MCI·MCG 가입 가능 여부)로 정해집니다.
          </li>
        </ul>
        <ul className="mt-2.5 flex flex-wrap gap-x-4 gap-y-1">
          {MORTGAGE_LIMIT_POLICY.sources.map(source => (
            <li key={source.url}>
              <a
                href={source.url}
                target="_blank"
                rel="noopener noreferrer"
                className="text-primary-deep underline underline-offset-4 dark:text-primary"
              >
                {source.label}
              </a>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
