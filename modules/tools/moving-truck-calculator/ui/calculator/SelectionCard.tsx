import { Button } from '@/shared/ui/button';
import { cn } from '@/shared/ui/class-names';
import type { SelectedUnitView } from './result-view.ts';

interface SelectionCardProps {
  selection: SelectedUnitView;
  onEdit: () => void;
  className?: string;
}

/** 3D·목록에서 고른 짐의 크기와 위치를 보여 주고 수정 창을 연다. */
export function SelectionCard({
  selection,
  onEdit,
  className,
}: SelectionCardProps) {
  return (
    <div
      data-testid="selected-unit-card"
      className={cn(
        'flex max-w-full min-w-0 items-center justify-between gap-3 rounded-lg border border-hairline-strong bg-canvas px-4 py-2.5',
        className
      )}
    >
      <div className="min-w-0 flex-1 text-sm break-keep wrap-anywhere">
        <p className="font-semibold">{selection.label}</p>
        {selection.locationText ? (
          <p className="text-muted-foreground">{selection.locationText}</p>
        ) : null}
        <p className="text-xs text-muted-foreground tabular-nums">
          {selection.sizeText}
        </p>
      </div>
      <Button
        type="button"
        variant="cream"
        className="h-11 shrink-0"
        data-selection-edit="true"
        onClick={onEdit}
      >
        수정
      </Button>
    </div>
  );
}
