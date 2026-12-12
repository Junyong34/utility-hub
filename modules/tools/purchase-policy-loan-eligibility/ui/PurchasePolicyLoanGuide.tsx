import { PURCHASE_POLICY_LOAN_ELIGIBILITY_MANIFEST } from '../domain/manifest';

export function PurchasePolicyLoanGuide() {
  return (
    <section
      aria-labelledby="purchase-policy-faq"
      className="flex flex-col gap-3"
    >
      <h2 id="purchase-policy-faq" className="text-xl font-semibold">
        자주 묻는 질문
      </h2>
      {PURCHASE_POLICY_LOAN_ELIGIBILITY_MANIFEST.faq.map(
        ({ question, answer }) => (
          <details
            key={question}
            className="rounded-lg border border-hairline-soft p-4"
          >
            <summary className="cursor-pointer font-medium">{question}</summary>
            <p className="mt-3 text-sm leading-relaxed text-muted-foreground">
              {answer}
            </p>
          </details>
        )
      )}
    </section>
  );
}
