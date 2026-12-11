import type { ReactNode } from 'react';

import { cn } from '@/shared/ui/class-names';
import { formatWon } from './format';

/** `이름 … 금액(원)` 한 줄. `<dl>` 안에서 쓴다. 금액은 줄바꿈하지 않는다. */
export function AmountRow({
  label,
  amount,
  operator,
  emphasis = false,
  testId,
}: {
  label: ReactNode;
  amount: number;
  /** 계산식에서 앞줄과 잇는 기호 */
  operator?: '−' | '=';
  emphasis?: boolean;
  testId?: string;
}) {
  return (
    <div
      className={cn(
        'flex items-baseline justify-between gap-3 py-1.5 text-sm',
        emphasis && 'border-t border-hairline font-semibold'
      )}
    >
      <dt
        className={cn(
          'flex min-w-0 items-baseline gap-1.5',
          !emphasis && 'text-muted-foreground'
        )}
      >
        {operator ? <span className="w-3 shrink-0">{operator}</span> : null}
        <span>{label}</span>
      </dt>
      <dd
        className={cn(
          'shrink-0 whitespace-nowrap tabular-nums',
          emphasis && 'text-base'
        )}
        data-testid={testId}
      >
        {formatWon(amount)}
      </dd>
    </div>
  );
}
