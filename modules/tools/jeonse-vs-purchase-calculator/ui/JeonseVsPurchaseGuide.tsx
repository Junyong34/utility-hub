import { JEONSE_VS_PURCHASE_CALCULATOR_MANIFEST } from '../public.ts';

export function JeonseVsPurchaseGuide() {
  return (
    <section
      aria-labelledby="jeonse-vs-purchase-faq"
      className="flex flex-col gap-3"
    >
      <h2 id="jeonse-vs-purchase-faq" className="text-xl font-semibold">
        자주 묻는 질문
      </h2>
      {JEONSE_VS_PURCHASE_CALCULATOR_MANIFEST.faq.map(item => (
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
    </section>
  );
}
