import {
  HUG_SOURCES,
  JEONSE_GUARANTEE_CALCULATOR_MANIFEST,
} from '../public.ts';

export function HugGuaranteeGuide() {
  return (
    <section aria-labelledby="jeonse-faq" className="flex flex-col gap-3">
      <h2 id="jeonse-faq" className="text-xl font-semibold">
        자주 묻는 질문
      </h2>
      {JEONSE_GUARANTEE_CALCULATOR_MANIFEST.faq.map(item => (
        <details
          key={item.question}
          className="rounded-lg border border-hairline-soft bg-card p-4"
        >
          <summary className="cursor-pointer font-medium">
            {item.question}
          </summary>
          <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
            {item.answer}
          </p>
        </details>
      ))}
      <p className="flex flex-wrap gap-x-4 gap-y-2 text-sm text-muted-foreground">
        <a href={HUG_SOURCES.product} className="underline underline-offset-4">
          HUG 상품 안내
        </a>
        <a href={HUG_SOURCES.fee} className="underline underline-offset-4">
          보증료율·할인 안내
        </a>
        <a
          href={HUG_SOURCES.conversion}
          className="underline underline-offset-4"
        >
          전월세전환율 공지
        </a>
      </p>
    </section>
  );
}
