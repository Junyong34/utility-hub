import Link from 'next/link';

import { StepList } from '@/shared/ui/step-list';

import { FIRST_HOME_STEPS } from '../domain/home-content.ts';

/** "처음 집을 사는 순서": 계약 전 → 대출·잔금 → 이사 전후 */
export function FirstHomeStepsSection() {
  return (
    <section
      aria-labelledby="first-home-steps-title"
      className="flex h-full flex-col space-y-4"
    >
      <div className="space-y-1">
        <h2
          id="first-home-steps-title"
          className="text-xl font-bold tracking-tight text-foreground"
        >
          처음 집을 사는 순서
        </h2>
        <p className="text-sm text-muted-foreground">
          계약 전 검토부터 대출·잔금, 이사 마무리까지 흐름대로 확인하세요.
        </p>
      </div>

      <StepList
        className="flex-1 rounded-2xl border border-hairline-soft bg-card p-5 shadow-subtle sm:p-6"
        steps={FIRST_HOME_STEPS.map(step => ({
          id: step.id,
          title: step.title,
          description: (
            <ul className="mt-1.5 flex flex-wrap gap-2">
              {step.links.map(link => (
                <li key={link.href}>
                  <Link
                    href={link.href}
                    className="inline-flex items-center rounded-md border border-hairline-soft bg-surface/80 px-2.5 py-1 text-xs font-medium text-foreground transition-colors hover:border-primary/45 hover:bg-cream-soft focus-visible:ring-[3px] focus-visible:ring-ring/50 focus-visible:outline-none"
                  >
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          ),
        }))}
      />
    </section>
  );
}
