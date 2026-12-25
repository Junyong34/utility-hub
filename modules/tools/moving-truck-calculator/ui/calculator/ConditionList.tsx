import { Button } from '@/shared/ui/button';
import type { InventoryRow } from '../../domain/types.ts';
import { Disclosure } from './Disclosure.tsx';
import { groupConditionRows, type ConditionView } from './result-view.ts';
import { getRowLabel } from './spaces.ts';

interface ConditionActions {
  rows: InventoryRow[];
  onEditRow: (rowId: string) => void;
  onEnterBoxes: () => void;
}

interface ConditionListProps extends ConditionActions {
  conditions: ConditionView[];
  /** 짐을 고치면 결과를 다시 그린다. 펼친 목록은 그대로 둔다. */
  rowsOpen: boolean;
  onRowsOpenChange: (open: boolean) => void;
}

/** 짐마다 한 줄. 그 짐에서 확인할 값을 모두 모아 보여준다. */
function ConditionRows({
  conditions,
  rows,
  onEditRow,
}: Omit<ConditionActions, 'onEnterBoxes'> & { conditions: ConditionView[] }) {
  return (
    <ul className="divide-y divide-hairline-soft">
      {groupConditionRows(conditions).flatMap(({ rowId, labels }) => {
        const row = rows.find(({ id }) => id === rowId);
        if (!row) return [];
        return (
          <li key={rowId} className="flex items-center gap-2 py-1">
            <p className="min-w-0 flex-1 text-sm wrap-anywhere">
              <span className="font-medium">{getRowLabel(row)}</span>{' '}
              <span className="text-caption text-muted-foreground">
                {labels.join(' · ')}
              </span>
            </p>
            <Button
              type="button"
              variant="onCream"
              className="h-11 shrink-0 px-3"
              aria-label={`${getRowLabel(row)} 확인`}
              onClick={() => onEditRow(rowId)}
            >
              확인
            </Button>
          </li>
        );
      })}
    </ul>
  );
}

/** 차량이 달라질 수 있는 미확인 값. 짐마다 고칠 버튼은 펼쳐서 본다. */
export function ConditionList({
  conditions,
  rowsOpen,
  onRowsOpenChange,
  onEnterBoxes,
  ...rowProps
}: ConditionListProps) {
  const important = conditions.filter(condition => condition.important);
  const missingBoxes = important.find(({ key }) => key === 'boxes-unknown');
  const byRow = important.filter(({ rowIds }) => rowIds.length > 0);
  if (important.length === 0) return null;

  return (
    <section
      aria-label="확인할 것"
      className="flex flex-col divide-y divide-hairline-soft rounded-lg border border-hairline-strong bg-surface px-4"
    >
      {missingBoxes ? (
        <div className="flex flex-wrap items-center gap-x-3 gap-y-2 py-3">
          <p className="min-w-0 flex-1 basis-40 text-sm leading-relaxed break-keep">
            {missingBoxes.text}
          </p>
          <Button
            type="button"
            variant="onCream"
            className="h-11"
            onClick={onEnterBoxes}
          >
            잔짐 박스 입력
          </Button>
        </div>
      ) : null}
      {byRow.length > 0 ? (
        <Disclosure
          title={`짐 ${groupConditionRows(byRow).length}가지의 ${byRow.map(({ label }) => label).join('·')} 확인`}
          open={rowsOpen}
          onOpenChange={onRowsOpenChange}
          className="border-t-0"
        >
          <ConditionTexts conditions={byRow} />
          <ConditionRows conditions={byRow} {...rowProps} />
        </Disclosure>
      ) : null}
    </section>
  );
}

/** 확인되지 않은 값 대신 쓴 추정. 차량을 바꿀 가능성이 낮아 계산 과정에 둔다. */
export function AssumptionList({
  conditions,
  ...rowProps
}: Omit<ConditionActions, 'onEnterBoxes'> & { conditions: ConditionView[] }) {
  const assumptions = conditions.filter(({ important }) => !important);
  if (assumptions.length === 0) return null;
  return (
    <section aria-labelledby="moving-truck-assumptions">
      <h3 id="moving-truck-assumptions" className="mb-2 text-sm font-semibold">
        계산에 쓴 가정 {assumptions.length}가지
      </h3>
      <ConditionTexts conditions={assumptions} />
      <ConditionRows conditions={assumptions} {...rowProps} />
    </section>
  );
}

function ConditionTexts({ conditions }: { conditions: ConditionView[] }) {
  return (
    <ul className="mb-2 flex list-disc flex-col gap-1 pl-4 text-caption leading-relaxed text-muted-foreground break-keep">
      {conditions.map(({ key, text }) => (
        <li key={key}>{text}</li>
      ))}
    </ul>
  );
}
