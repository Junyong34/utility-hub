import {
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
} from 'lucide-react';
import { useRef, useState, type PointerEvent } from 'react';

import type { StickDirection } from '../../domain/aim-direction.ts';

/** 가운데 근처의 떨림은 움직임으로 보지 않는다. */
const DEAD_ZONE = 0.12;
/** 이만큼 기울이면 그쪽 화살표를 켠다. 대각선에서는 두 개가 켜진다. */
const LIT = 0.38;
/** 받침 너비에 견준, 손잡이가 움직이는 거리 */
const TRAVEL = 0.25;

const ARROWS = [
  { x: 0, y: 1, Icon: ChevronUp, place: 'left-1/2 top-0.5 -translate-x-1/2' },
  {
    x: 0,
    y: -1,
    Icon: ChevronDown,
    place: 'bottom-0.5 left-1/2 -translate-x-1/2',
  },
  {
    x: -1,
    y: 0,
    Icon: ChevronLeft,
    place: 'left-0.5 top-1/2 -translate-y-1/2',
  },
  {
    x: 1,
    y: 0,
    Icon: ChevronRight,
    place: 'right-0.5 top-1/2 -translate-y-1/2',
  },
] as const;

const CENTER: StickDirection = { x: 0, y: 0 };

export function Joystick({
  disabled,
  onChange,
}: {
  disabled: boolean;
  onChange: (direction: StickDirection) => void;
}) {
  const pointer = useRef<number | null>(null);
  const [isHeld, setIsHeld] = useState(false);
  const [lean, setLean] = useState(CENTER);

  const move = (event: PointerEvent<HTMLDivElement>) => {
    const box = event.currentTarget.getBoundingClientRect();
    const travel = box.width * TRAVEL;
    const x = (event.clientX - box.left - box.width / 2) / travel;
    const y = (box.top + box.height / 2 - event.clientY) / travel;
    const length = Math.hypot(x, y);
    const limit = Math.max(1, length);
    const next = { x: x / limit, y: y / limit };
    setLean(next);
    onChange(length < DEAD_ZONE ? CENTER : next);
  };
  const release = (event: PointerEvent<HTMLDivElement>) => {
    if (pointer.current !== event.pointerId) return;
    pointer.current = null;
    setIsHeld(false);
    setLean(CENTER);
    onChange(CENTER);
  };

  return (
    <div
      role="group"
      aria-label="이동 막대. 키보드에서는 방향키를 쓰세요"
      data-testid="joystick"
      className={`relative grid size-[88px] shrink-0 touch-none place-items-center rounded-full bg-[radial-gradient(circle_at_50%_30%,#54424f,#2b1f2e_72%)] ring-3 ring-inset transition-shadow min-[360px]:size-24 sm:size-28 [@media(orientation:landscape)_and_(max-height:520px)]:size-[88px] ${isHeld ? 'shadow-[0_0_0_4px_#ffe14d66] ring-[#ffe14d]' : 'shadow-[0_5px_0_#c94b00] ring-[#fff8e7]'} ${disabled ? 'opacity-50' : 'cursor-grab active:cursor-grabbing'}`}
      onPointerDown={event => {
        if (disabled || pointer.current !== null) return;
        pointer.current = event.pointerId;
        event.currentTarget.setPointerCapture(event.pointerId);
        setIsHeld(true);
        move(event);
      }}
      onPointerMove={event => {
        if (pointer.current === event.pointerId && !disabled) move(event);
      }}
      onPointerUp={release}
      onPointerCancel={release}
    >
      {ARROWS.map(({ x, y, Icon, place }) => (
        <Icon
          key={place}
          aria-hidden
          strokeWidth={3}
          className={`absolute size-4 sm:size-5 ${place} ${lean.x * x + lean.y * y > LIT ? 'text-[#ffe14d]' : 'text-[#fff8e7]/55'}`}
        />
      ))}
      {/* 가운데가 오목한 손잡이. 기울이면 오목한 면이 조금 더 밀려 입체로 보인다. */}
      <div
        className={`relative size-[54%] rounded-full bg-[linear-gradient(#ffa877,#e2540f)] shadow-[0_5px_8px_rgba(0,0,0,.5)] ${isHeld ? '' : 'motion-safe:transition-transform motion-safe:duration-150'}`}
        style={{
          transform: `translate(${(lean.x * TRAVEL * 100) / 0.54}%, ${(-lean.y * TRAVEL * 100) / 0.54}%)`,
        }}
      >
        <div
          className="absolute inset-[15%] rounded-full bg-[linear-gradient(#d14a0a,#ff8a4f)] shadow-[inset_0_2px_3px_rgba(80,20,0,.45)]"
          style={{
            transform: `translate(${lean.x * 8}%, ${-lean.y * 8}%)`,
          }}
        />
      </div>
    </div>
  );
}
