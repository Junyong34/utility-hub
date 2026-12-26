import { JEONSE_POLICY_LOAN_ELIGIBILITY_MANIFEST } from '../domain/manifest';
import { JEONSE_POLICY } from '../domain/policies';

export function JeonsePolicyLoanGuide() {
  return (
    <section
      aria-labelledby="jeonse-policy-loan-guide"
      className="flex flex-col gap-4"
    >
      <h2 id="jeonse-policy-loan-guide" className="text-xl font-semibold">
        자주 묻는 질문
      </h2>
      {JEONSE_POLICY_LOAN_ELIGIBILITY_MANIFEST.faq.map(
        ({ question, answer }) => (
          <details
            key={question}
            className="rounded-lg border border-hairline-soft bg-card p-4"
          >
            <summary className="cursor-pointer font-medium">{question}</summary>
            <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
              {answer}
            </p>
          </details>
        )
      )}
      <nav
        aria-label="주택도시기금 기준 공지"
        className="flex flex-wrap gap-4 text-sm"
      >
        <a
          href={JEONSE_POLICY.notices.assets}
          className="text-primary-deep underline underline-offset-4 dark:text-primary"
        >
          2027년 순자산 기준 공지
        </a>
        <a
          href={JEONSE_POLICY.notices.newlywedIncome}
          className="text-primary-deep underline underline-offset-4 dark:text-primary"
        >
          신혼 소득 특례 공지
        </a>
      </nav>
    </section>
  );
}
