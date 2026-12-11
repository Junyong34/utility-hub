import { RENTAL_YIELD_CALCULATOR_MANIFEST } from '../public.ts';

export function RentalYieldGuide() {
  return (
    <section aria-labelledby="rental-yield-faq" className="flex flex-col gap-3">
      <h2 id="rental-yield-faq" className="text-xl font-semibold">
        자주 묻는 질문
      </h2>
      {RENTAL_YIELD_CALCULATOR_MANIFEST.faq.map(item => (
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
