import { MORTGAGE_LIMIT_POLICY } from '../public.ts';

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
            생애최초 무주택 70%, 비규제 무주택 70%, 비규제 유주택 60%, 규제지역
            무주택 40%, 규제지역 유주택 0%를 담보 시가에 곱한 뒤 선순위 채권을
            뺍니다.
          </p>
        </div>

        <div className="rounded-lg border border-hairline-soft bg-canvas p-4">
          <h3 className="text-sm font-bold text-foreground">
            2. 수도권·규제지역 총액 상한
          </h3>
          <p className="mt-1.5 text-xs leading-relaxed text-muted-foreground">
            비규제 인천·경기를 포함한 수도권 또는 규제지역은 담보 시가 15억 이하
            6억 원, 15억 초과~25억 이하 4억 원, 25억 초과 2억 원 상한이
            적용됩니다.
          </p>
        </div>

        <div className="rounded-lg border border-hairline-soft bg-canvas p-4">
          <h3 className="text-sm font-bold text-foreground">
            3. 스트레스 DSR 40%
          </h3>
          <p className="mt-1.5 text-xs leading-relaxed text-muted-foreground">
            수도권·규제지역 주담대는 하한 3.0% 기준을, 지방은 2단계(0.75%
            기준)를 금리유형별 비율로 더해 연소득의 40% 안에서 갚을 수 있는
            원금을 역산합니다.
          </p>
        </div>
      </div>

      <div className="rounded-lg border border-hairline-soft bg-canvas px-4 py-3 text-xs leading-relaxed text-muted-foreground">
        <p className="font-semibold text-foreground">적용 범위 및 유의사항</p>
        <ul className="mt-1.5 list-disc space-y-1 pl-4">
          <li>
            주택구입 목적 주담대(은행권) 기준이며, 전세대출·신용대출·비은행권·
            정책모기지(디딤돌·보금자리론·신생아 특례) 예외 한도는 범위 밖입니다.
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
                className="text-primary underline underline-offset-4"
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
