import {
  RENT_TAX_CREDIT_CALCULATOR_MANIFEST,
  RENT_TAX_CREDIT_SOURCES,
} from '../public.ts';

export function RentTaxCreditGuide() {
  return (
    <section aria-labelledby="rent-tax-faq" className="flex flex-col gap-3">
      <h2 id="rent-tax-faq" className="text-xl font-semibold">
        자주 묻는 질문
      </h2>
      {RENT_TAX_CREDIT_CALCULATOR_MANIFEST.faq.map(item => (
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
        <a
          href={RENT_TAX_CREDIT_SOURCES.agency}
          className="underline underline-offset-4"
        >
          국세청 안내
        </a>
        <a
          href={RENT_TAX_CREDIT_SOURCES.act}
          className="underline underline-offset-4"
        >
          조세특례제한법 제95조의2
        </a>
        <a
          href={RENT_TAX_CREDIT_SOURCES.decree}
          className="underline underline-offset-4"
        >
          조세특례제한법 시행령 제95조
        </a>
      </p>
    </section>
  );
}
