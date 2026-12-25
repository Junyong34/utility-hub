import {
  Children,
  useId,
  useLayoutEffect,
  useRef,
  type ReactNode,
} from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { Button } from '@/shared/ui/button';
import { cn } from '@/shared/ui/class-names';
import { useRailScroll } from './use-rail-scroll.ts';

/** `scroll-px-8`, 왼쪽 흐림 폭과 같다. 넘긴 뒤 맨 앞 카드는 흐려지지 않는다. */
const PEEK_PX = 32;

/** 한 종류의 카드를 끌거나 화살표로 넘겨 보는 줄. */
export function AssetRail({
  label,
  children,
  onShowAll,
}: {
  label: string;
  children: ReactNode;
  onShowAll: () => void;
}) {
  const id = useId();
  const previousRef = useRef<HTMLButtonElement>(null);
  const nextRef = useRef<HTMLButtonElement>(null);
  const { railRef, atStart, atEnd, move } =
    useRailScroll<HTMLUListElement>(PEEK_PX);
  const arrows = [
    {
      ref: previousRef,
      direction: -1,
      name: '이전',
      hidden: atStart,
      side: 'start-1',
      Icon: ChevronLeft,
    },
    {
      ref: nextRef,
      direction: 1,
      name: '다음',
      hidden: atEnd,
      side: 'end-1',
      Icon: ChevronRight,
    },
  ] as const;

  // 끝에 닿아 누르던 화살표가 사라지면 초점을 반대쪽 화살표로 옮긴다.
  useLayoutEffect(() => {
    const focused = document.activeElement;
    if (atEnd && focused === nextRef.current)
      previousRef.current?.focus({ preventScroll: true });
    else if (atStart && focused === previousRef.current)
      nextRef.current?.focus({ preventScroll: true });
  }, [atStart, atEnd]);

  return (
    <section aria-labelledby={id} className="flex min-w-0 flex-col">
      <div className="flex min-h-11 items-center justify-between">
        <h3 id={id} className="text-sm font-semibold break-keep">
          {label}{' '}
          <span className="font-medium text-muted-foreground tabular-nums">
            {Children.count(children)}
          </span>
        </h3>
        <Button
          type="button"
          variant="ghost"
          className="h-11 gap-0.5 ps-2 pe-0 text-caption"
          aria-label={`${label} 전체 보기`}
          onClick={onShowAll}
        >
          전체 보기
          <ChevronRight aria-hidden="true" />
        </Button>
      </div>
      <div className="relative min-w-0">
        <ul
          ref={railRef}
          aria-labelledby={id}
          className={cn(
            '-m-1 grid snap-x snap-proximity auto-cols-[clamp(7.25rem,41%,9.5rem)] grid-flow-col gap-2 overflow-x-auto overscroll-x-contain scroll-px-8 p-1 select-none [scrollbar-width:none] data-dragging:cursor-grabbing',
            // 더 있는 쪽만 흐리게 해 이어지는 카드가 있다는 것을 알린다.
            !atStart && 'mask-l-from-[calc(100%-2rem)]',
            !atEnd && 'mask-r-from-[calc(100%-3rem)]'
          )}
        >
          {children}
        </ul>
        {arrows.map(({ ref, direction, name, hidden, side, Icon }) => (
          <Button
            key={name}
            ref={ref}
            type="button"
            variant="onCream"
            size="icon-lg"
            aria-label={`${label} ${name} 짐 보기`}
            className={cn(
              'absolute top-1/2 -translate-y-1/2 rounded-full shadow-mockup transition-none',
              side,
              // 잠시 자리를 지켜 연달아 누를 때 아래 카드가 눌리지 않게 한다.
              hidden &&
                'invisible opacity-0 transition-[opacity,visibility] duration-300'
            )}
            onClick={() => move(direction)}
          >
            <Icon aria-hidden="true" className="size-5" />
          </Button>
        ))}
      </div>
    </section>
  );
}
