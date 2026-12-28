import {
  formatAreaInputEcho,
  formatAreaResult,
  type AreaConversion,
} from '../public.ts';

interface PyeongResultHeroProps {
  conversion: AreaConversion | null;
}

/** 입력 즉시 보이는 환산 결과 한 줄 */
export function PyeongResultHero({ conversion }: PyeongResultHeroProps) {
  return (
    <div
      data-testid="pyeong-result"
      aria-live="polite"
      className="rounded-lg border border-hairline-soft bg-surface px-5 py-5"
    >
      {conversion ? (
        conversion.unit === 'sqm' ? (
          <p className="text-lg text-muted-foreground">
            전용 {formatAreaInputEcho(conversion.input)}㎡는
            <span className="mt-1 block text-4xl font-bold tabular-nums text-primary-text">
              약 {formatAreaResult(conversion.pyeong)}평
            </span>
          </p>
        ) : (
          <p className="text-lg text-muted-foreground">
            {formatAreaInputEcho(conversion.input)}평은
            <span className="mt-1 block text-4xl font-bold tabular-nums text-primary-text">
              약 {formatAreaResult(conversion.squareMeters)}㎡
            </span>
          </p>
        )
      ) : (
        <p className="text-lg text-muted-foreground">
          면적을 입력하면 바로 환산 결과가 보여요.
        </p>
      )}
      <p className="mt-2 text-xs text-muted-foreground">
        1평 = 3.3058㎡ 기준 · 소수 첫째 자리 반올림
      </p>
    </div>
  );
}
