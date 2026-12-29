import { useRef, useState, type PointerEvent } from 'react';

import type { StickDirection } from '../../domain/aim-direction.ts';

const TRAVEL = 34;
/** 가운데 근처의 떨림은 움직임으로 보지 않는다. */
const DEAD_ZONE = 0.12;

export function Joystick({
  disabled,
  onChange,
}: {
  disabled: boolean;
  onChange: (direction: StickDirection) => void;
}) {
  const pointer = useRef<number | null>(null);
  const [offset, setOffset] = useState({ x: 0, y: 0 });

  const move = (event: PointerEvent<HTMLDivElement>) => {
    const box = event.currentTarget.getBoundingClientRect();
    const x = (event.clientX - box.left - box.width / 2) / TRAVEL;
    const y = (event.clientY - box.top - box.height / 2) / TRAVEL;
    const length = Math.hypot(x, y);
    const limit = Math.max(1, length);
    setOffset({ x: (x / limit) * TRAVEL, y: (y / limit) * TRAVEL });
    onChange(
      length < DEAD_ZONE ? { x: 0, y: 0 } : { x: x / limit, y: -y / limit }
    );
  };
  const release = (event: PointerEvent<HTMLDivElement>) => {
    if (pointer.current !== event.pointerId) return;
    pointer.current = null;
    setOffset({ x: 0, y: 0 });
    onChange({ x: 0, y: 0 });
  };

  return (
    <div
      role="group"
      aria-label="이동 막대. 키보드에서는 방향키를 쓰세요"
      data-testid="joystick"
      className={`grid size-28 shrink-0 touch-none place-items-center rounded-full bg-[#c94b00] ${disabled ? 'opacity-50' : 'cursor-grab active:cursor-grabbing'}`}
      onPointerDown={event => {
        if (disabled || pointer.current !== null) return;
        pointer.current = event.pointerId;
        event.currentTarget.setPointerCapture(event.pointerId);
        move(event);
      }}
      onPointerMove={event => {
        if (pointer.current === event.pointerId && !disabled) move(event);
      }}
      onPointerUp={release}
      onPointerCancel={release}
    >
      <div
        className="size-16 rounded-full bg-[#211712] shadow-[inset_0_6px_0_rgba(255,255,255,.18)]"
        style={{ transform: `translate(${offset.x}px, ${offset.y}px)` }}
      />
    </div>
  );
}
