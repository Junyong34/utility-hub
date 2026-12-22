import { AFFORDABLE_HOME_PRICE_CALCULATOR_MANIFEST } from '../public.ts';

export function AffordableHomePriceGuide() {
  return (
    <section
      aria-labelledby="affordable-price-faq"
      className="flex flex-col gap-3"
    >
      <h2 id="affordable-price-faq" className="text-xl font-semibold">
        자주 묻는 질문
      </h2>
      {AFFORDABLE_HOME_PRICE_CALCULATOR_MANIFEST.faq.map(item => (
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
