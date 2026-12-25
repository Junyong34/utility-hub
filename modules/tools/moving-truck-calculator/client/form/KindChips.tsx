import { useEffect } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { cn } from '@/shared/ui/class-names';
import { ALL, ASSET_KINDS, type AssetFilter } from './asset-catalog.ts';
import { useRailScroll } from './use-rail-scroll.ts';

const OPTIONS = [{ id: ALL, label: '전체' }, ...ASSET_KINDS] as const;

/** 양끝에 겹쳐 두는 화살표의 폭. */
const ARROW_PX = 44;

/** 짐의 종류를 고르는 한 줄. 넘치면 좌우로 밀거나 끌어서 본다. */
export function KindChips({
  value,
  isEmpty,
  onChange,
}: {
  value: AssetFilter['kind'];
  /** 지금 검색어로는 나올 짐이 없는 종류. */
  isEmpty: (kind: AssetFilter['kind']) => boolean;
  onChange: (kind: AssetFilter['kind']) => void;
}) {
  const { railRef, atStart, atEnd, move } =
    useRailScroll<HTMLDivElement>(ARROW_PX);

  // 다른 버튼으로 종류를 골라도 고른 칩이 가려지지 않게 한다.
  useEffect(() => {
    const rail = railRef.current;
    const chip = rail?.querySelector<HTMLElement>('[aria-pressed="true"]');
    if (!rail || !chip) return;
    const view = rail.getBoundingClientRect();
    const box = chip.getBoundingClientRect();
    if (box.left < view.left + ARROW_PX || box.right > view.right - ARROW_PX)
      rail.scrollBy({
        left: box.left - view.left - (view.width - box.width) / 2,
        behavior: 'instant',
      });
  }, [railRef, value]);

  return (
    <div className="relative min-w-0">
      <div
        ref={railRef}
        role="group"
        aria-label="종류"
        className="-m-1 flex gap-1.5 overflow-x-auto overscroll-x-contain p-1 select-none [scrollbar-width:none] data-dragging:cursor-grabbing"
      >
        {OPTIONS.map(({ id, label }) => {
          const active = id === value;
          return (
            <button
              key={id}
              type="button"
              aria-pressed={active}
              disabled={!active && isEmpty(id)}
              onClick={() => onChange(id)}
              className={cn(
                'min-h-11 shrink-0 cursor-pointer rounded-full border px-3.5 text-sm whitespace-nowrap transition-colors outline-none focus-visible:ring-3 focus-visible:ring-ring/50 disabled:cursor-default disabled:opacity-40',
                active
                  ? 'border-primary bg-cream font-semibold text-primary-deep dark:bg-primary/15 dark:text-primary'
                  : 'border-hairline bg-canvas font-medium hover:border-hairline-strong'
              )}
            >
              {label}
            </button>
          );
        })}
      </div>
      {/* 칩은 Tab으로 모두 닿으므로 마우스에만 화살표를 준다. */}
      {(
        [
          { direction: -1, hidden: atStart, Icon: ChevronLeft },
          { direction: 1, hidden: atEnd, Icon: ChevronRight },
        ] as const
      ).map(({ direction, hidden, Icon }) => (
        <button
          key={direction}
          type="button"
          tabIndex={-1}
          aria-hidden="true"
          onClick={() => move(direction)}
          className={cn(
            'absolute inset-y-0 hidden w-11 cursor-pointer items-center from-canvas from-60% to-transparent text-muted-foreground hover:text-foreground lg:from-card',
            direction === 1
              ? '-end-1 justify-end bg-linear-to-l'
              : '-start-1 justify-start bg-linear-to-r',
            !hidden && 'pointer-fine:flex'
          )}
        >
          <Icon className="size-5" />
        </button>
      ))}
    </div>
  );
}
