import { Button } from '@/shared/ui/button';
import { StatusBadge } from '@/shared/ui/status-badge';
import type { PlanResult, VehicleCombination } from '../../domain/types.ts';
import { describeStatus, getCombinationLabel } from './result-view.ts';

export function CombinationTable({
  plan,
  combinations,
  shownCombinationId,
  onSelect,
}: {
  plan: PlanResult;
  combinations: VehicleCombination[];
  shownCombinationId: string | null;
  onSelect: (combinationId: string) => void;
}) {
  return (
    <ul className="divide-y divide-hairline-soft">
      {plan.combinations.map(result => {
        const label = getCombinationLabel(result.combinationId, combinations);
        const status = describeStatus(result);
        const shown = result.combinationId === shownCombinationId;
        return (
          <li
            key={result.combinationId}
            className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1 py-1.5"
          >
            <span className="font-medium">{label}</span>
            <span className="flex items-center gap-2">
              <StatusBadge tone={status.tone}>{status.label}</StatusBadge>
              <Button
                type="button"
                variant="ghost"
                className="h-11 px-3"
                aria-label={`${label} 결과 보기`}
                aria-current={shown ? 'true' : undefined}
                onClick={() => onSelect(result.combinationId)}
              >
                {shown ? '보는 중' : '보기'}
              </Button>
            </span>
          </li>
        );
      })}
    </ul>
  );
}
