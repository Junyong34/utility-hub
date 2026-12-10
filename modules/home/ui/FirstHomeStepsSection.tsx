import Link from 'next/link';

import { StepList } from '@/shared/ui/step-list';

import { FIRST_HOME_STEPS } from '../domain/home-content.ts';

/** "처음 집을 사는 순서": 계약 전 → 대출·잔금 → 이사 전후 */
export function FirstHomeStepsSection() {
  return (
    <section aria-labelledby="first-home-steps-title" className="space-y-4">
      <h2 id="first-home-steps-title" className="text-lg font-bold">
        처음 집을 사는 순서
      </h2>
      <StepList
        className="rounded-lg border border-hairline-soft bg-card px-4 py-4"
        steps={FIRST_HOME_STEPS.map(step => ({
          id: step.id,
          title: step.title,
          description: (
            <ul className="flex flex-wrap gap-x-1 gap-y-1">
              {step.links.map((link, index) => (
                <li key={link.href} className="flex items-center gap-1">
                  {index > 0 ? <span aria-hidden="true">·</span> : null}
                  <Link
                    href={link.href}
                    className="underline-offset-2 hover:text-foreground hover:underline"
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
