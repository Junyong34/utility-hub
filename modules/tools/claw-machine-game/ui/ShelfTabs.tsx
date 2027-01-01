import { Check } from 'lucide-react';

import type { DollId } from '../domain/dolls.ts';
import {
  SHELF_VIEWS,
  countCollected,
  type Collection,
} from '../domain/shop.ts';

/** 진열장 바로 위에서 볼 묶음을 고른다. 묶음마다 모은 수를 함께 보여 준다. */
export function ShelfTabs({
  collected,
  view,
  onView,
}: {
  collected: ReadonlySet<DollId>;
  /** 진열장에 보이는 묶음 */
  view: Collection;
  onView: (view: Collection) => void;
}) {
  return (
    <div
      role="group"
      aria-label="진열장에서 볼 묶음"
      className="relative flex shrink-0 gap-1.5 overflow-x-auto px-3 pb-2.5 pt-1 [scrollbar-width:none] sm:gap-2 sm:px-4 [@media(orientation:landscape)_and_(max-height:520px)]:pb-1.5 [@media(orientation:landscape)_and_(max-height:520px)]:pt-0.5"
    >
      {SHELF_VIEWS.map(option => {
        const count = countCollected(option, collected);
        const isFull = count === option.dollIds.length;
        return (
          <button
            key={option.id}
            type="button"
            aria-pressed={option.id === view.id}
            onClick={event => {
              onView(option);
              // 옆에 더 있는 묶음이 보이게 고른 것을 가운데로 옮긴다.
              const { offsetLeft, offsetWidth, parentElement } =
                event.currentTarget;
              parentElement?.scrollTo({
                left:
                  offsetLeft - (parentElement.clientWidth - offsetWidth) / 2,
              });
            }}
            className="flex min-w-16 shrink-0 touch-manipulation flex-col items-center justify-center whitespace-nowrap rounded-2xl bg-[#fff8e7] px-3 py-1.5 text-sm font-bold leading-tight text-[#211712] first:ml-auto last:mr-auto aria-pressed:bg-[#ffe14d] aria-pressed:ring-3 aria-pressed:ring-[#fb6a26] focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-[#fff8e7] sm:px-4 sm:text-base [@media(orientation:landscape)_and_(max-height:520px)]:min-h-10 [@media(orientation:landscape)_and_(max-height:520px)]:flex-row [@media(orientation:landscape)_and_(max-height:520px)]:gap-1 [@media(orientation:landscape)_and_(max-height:520px)]:py-1 [@media(orientation:landscape)_and_(max-height:520px)]:text-sm"
          >
            {option.name}
            <span className="flex items-center gap-1 text-base font-extrabold tabular-nums sm:text-lg [@media(orientation:landscape)_and_(max-height:520px)]:text-sm">
              {isFull ? (
                <Check
                  aria-label="완성"
                  className="size-4 rounded-full bg-[#1f7a4d] p-0.5 text-white"
                  strokeWidth={4}
                />
              ) : null}
              {count}/{option.dollIds.length}
            </span>
          </button>
        );
      })}
    </div>
  );
}
