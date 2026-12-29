import { RotateCcw, RotateCw } from 'lucide-react';
import type { ReactNode } from 'react';

import { canAim, canPressDrop, type PlayPhase } from '../domain/play-state.ts';

const TURNS = [
  { steps: -1, label: '집게를 왼쪽으로 돌리기', Icon: RotateCcw },
  { steps: 1, label: '집게를 오른쪽으로 돌리기', Icon: RotateCw },
];

export function ControlDeck({
  phase,
  joystick,
  onTurn,
  onDrop,
}: {
  phase: PlayPhase;
  /** 손가락을 따라가는 막대. 상태가 있어 부르는 쪽에서 넣는다. */
  joystick: ReactNode;
  onTurn: (steps: number) => void;
  onDrop: () => void;
}) {
  const isAiming = canAim(phase);

  return (
    <div className="flex items-center justify-between gap-2">
      {joystick}
      <div className="text-center text-sm font-bold">
        <div className="flex gap-1.5 min-[360px]:gap-2">
          {TURNS.map(({ steps, label, Icon }) => (
            <button
              key={steps}
              type="button"
              aria-label={label}
              disabled={!isAiming}
              onClick={() => onTurn(steps)}
              className="grid size-11 touch-manipulation place-items-center rounded-full bg-[#fff8e7] focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-[#211712] disabled:opacity-50 min-[360px]:size-12 [@media(orientation:landscape)_and_(max-height:520px)]:size-11"
            >
              <Icon aria-hidden className="size-5" />
            </button>
          ))}
        </div>
        <p className="mt-1.5 whitespace-nowrap text-xs min-[360px]:text-sm">
          집게 돌리기
        </p>
      </div>
      <button
        type="button"
        disabled={!canPressDrop(phase)}
        onClick={onDrop}
        className="size-[88px] shrink-0 touch-manipulation rounded-full bg-[#ffe14d] text-base font-bold shadow-[0_5px_0_#c94b00,0_0_0_4px_#ffe14d66] active:translate-y-1 active:shadow-[0_2px_0_#c94b00] focus-visible:outline-3 focus-visible:outline-offset-4 focus-visible:outline-[#211712] disabled:bg-[#fff8e7] disabled:opacity-50 disabled:shadow-[0_6px_0_#c94b00] motion-safe:transition motion-safe:duration-300 min-[360px]:size-24 min-[360px]:text-lg sm:size-28 sm:shadow-[0_6px_0_#c94b00,0_0_0_6px_#ffe14d66] [@media(orientation:landscape)_and_(max-height:520px)]:size-[88px]"
      >
        {phase === 'DESCENDING' ? '멈추기' : '내리기'}
      </button>
    </div>
  );
}
