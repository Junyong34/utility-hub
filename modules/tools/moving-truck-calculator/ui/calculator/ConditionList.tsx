import { Button } from '@/shared/ui/button';
import type { InventoryRow } from '../../domain/types.ts';
import { Disclosure } from './Disclosure.tsx';
import type { ConditionView } from './result-view.ts';
import { getRowLabel } from './spaces.ts';

const VISIBLE_ROW_LIMIT = 4;

interface ConditionListProps {
  conditions: ConditionView[];
  rows: InventoryRow[];
  onEditRow: (rowId: string) => void;
  onEnterBoxes: () => void;
}

function ConditionItem({
  condition,
  rows,
  onEditRow,
  onEnterBoxes,
}: Omit<ConditionListProps, 'conditions'> & { condition: ConditionView }) {
  const targets = rows.filter(row => condition.rowIds.includes(row.id));
  return (
    <li className="flex flex-col gap-2">
      <p className="text-sm leading-relaxed">{condition.text}</p>
      {targets.length > 0 || condition.key === 'boxes-unknown' ? (
        <div className="flex flex-wrap items-center gap-2">
          {condition.key === 'boxes-unknown' ? (
            <Button
              type="button"
              variant="onCream"
              className="h-11"
              onClick={onEnterBoxes}
            >
              잔짐 박스 입력
            </Button>
          ) : null}
          {targets.slice(0, VISIBLE_ROW_LIMIT).map(row => (
            <Button
              key={row.id}
              type="button"
              variant="onCream"
              className="h-auto min-h-11 max-w-full py-2 text-left whitespace-normal wrap-anywhere"
              onClick={() => onEditRow(row.id)}
            >
              {getRowLabel(row)} 확인
            </Button>
          ))}
          {targets.length > VISIBLE_ROW_LIMIT ? (
            <span className="text-sm text-muted-foreground">
              외 {targets.length - VISIBLE_ROW_LIMIT}가지
            </span>
          ) : null}
        </div>
      ) : null}
    </li>
  );
}

export function ConditionList({ conditions, ...actions }: ConditionListProps) {
  const important = conditions.filter(condition => condition.important);
  const others = conditions.filter(condition => !condition.important);
  if (conditions.length === 0) return null;

  return (
    <section aria-label="확인할 조건" className="flex flex-col gap-2">
      {important.length > 0 ? (
        <div className="rounded-lg border border-hairline-strong bg-surface p-4">
          <h3 className="mb-3 text-sm font-semibold">
            차량이 달라질 수 있는 조건
          </h3>
          <ul className="flex flex-col gap-4">
            {important.map(condition => (
              <ConditionItem
                key={condition.key}
                condition={condition}
                {...actions}
              />
            ))}
          </ul>
        </div>
      ) : null}
      {others.length > 0 ? (
        <Disclosure title={`계산에 쓴 가정 ${others.length}가지`}>
          <ul className="flex flex-col gap-4">
            {others.map(condition => (
              <ConditionItem
                key={condition.key}
                condition={condition}
                {...actions}
              />
            ))}
          </ul>
        </Disclosure>
      ) : null}
    </section>
  );
}
