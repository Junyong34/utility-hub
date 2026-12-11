import { LEGAL_CAP_PERCENT, RENT_CONVERSION_POLICY } from '../public.ts';

const { baseRate, checkedAt, fixedCeilingPercent, sources, spreadPercent } =
  RENT_CONVERSION_POLICY;

/** 법정 전환율 상한이 언제 적용되는지와 기준일·출처 */
export function LegalCapGuide() {
  return (
    <section aria-labelledby="legal-cap-title" className="space-y-4">
      <h2 id="legal-cap-title" className="text-xl font-bold">
        법정 상한은 언제 적용되나요?
      </h2>
      <ul className="list-disc space-y-2 pl-5 text-sm leading-relaxed text-muted-foreground">
        <li>
          <strong className="text-foreground">적용돼요:</strong> 계약 기간 중
          보증금의 전부나 일부를 월세로 바꿀 때. 보증금을 내리고 월세를 올리는
          경우도 같아요.
        </li>
        <li>
          <strong className="text-foreground">정해진 상한이 없어요:</strong>{' '}
          월세를 보증금으로 바꿀 때. 보증금을 올리고 월세를 내리는 경우도 합의한
          비율로 계산해요.
        </li>
        <li>
          <strong className="text-foreground">새로 맺는 계약:</strong> 바꿀 기존
          보증금이 없어서 보증금과 월세를 당사자가 합의해 정해요.
        </li>
      </ul>
      <div className="rounded-lg border border-hairline-soft bg-surface px-4 py-4 text-sm leading-relaxed">
        <p>
          상한 연 {LEGAL_CAP_PERCENT}% = 연 {fixedCeilingPercent}%와 기준금리{' '}
          {baseRate.percent}% + {spreadPercent}% 중 낮은 비율
        </p>
        <p className="mt-2 text-xs text-muted-foreground">
          기준금리 결정일 {baseRate.decidedAt} · 확인일 {checkedAt}. 기준금리가
          바뀌면 상한도 달라지니 계약을 바꾸기 전에 다시 확인하세요.
        </p>
        <ul className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-xs">
          {sources.map(source => (
            <li key={source.url}>
              <a
                href={source.url}
                target="_blank"
                rel="noopener noreferrer"
                className="underline underline-offset-4"
              >
                {source.label}
              </a>
            </li>
          ))}
        </ul>
      </div>
      <p className="text-xs text-muted-foreground">
        계산 결과는 참고용이며 법률 자문이 아닙니다.
      </p>
    </section>
  );
}
