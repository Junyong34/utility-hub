import { formatDday, formatShortDate } from '../../public';

export interface PlannerStatusStripProps {
  balanceDday: number | null;
  moveInDday: number | null;
  next: { title: string; startDate: string } | null;
}

/** 탭 상단의 잔금·이사 D-day와 다음 일정 */
export function PlannerStatusStrip({
  balanceDday,
  moveInDday,
  next,
}: PlannerStatusStripProps) {
  return (
    <p className="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-muted-foreground print:hidden">
      <span>
        잔금{' '}
        <strong className="font-semibold text-foreground tabular-nums">
          {formatDday(balanceDday)}
        </strong>
      </span>
      <span aria-hidden="true">·</span>
      <span>
        이사{' '}
        <strong className="font-semibold text-foreground tabular-nums">
          {formatDday(moveInDday)}
        </strong>
      </span>
      {next ? (
        <>
          <span aria-hidden="true">·</span>
          <span className="min-w-0 truncate">
            다음: {next.title} {formatShortDate(next.startDate, false)}
          </span>
        </>
      ) : null}
    </p>
  );
}
