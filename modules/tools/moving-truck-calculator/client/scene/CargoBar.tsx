'use client';

import { useRef, useState } from 'react';
import { PackageOpen, Truck } from 'lucide-react';

import { Button } from '@/shared/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/shared/ui/dropdown-menu';

export interface CargoTruckOption {
  slot: number;
  vehicleLabel: string;
  count: number;
}

/** 차를 누르는 것과 같은 일을 하는 버튼. 여러 대면 꺼내 볼 차를 먼저 고른다. */
export function CargoBar({
  options,
  opened,
  title,
  unplacedCount,
  omittedCount,
  disabled,
  onToggle,
  onShowList,
}: {
  options: CargoTruckOption[];
  /** 짐을 꺼낸 차. 다시 싣는 중이면 open이 false다. */
  opened: { slot: number; open: boolean } | null;
  title: string;
  unplacedCount: number;
  omittedCount: number;
  disabled: boolean;
  onToggle: (slot: number) => void;
  onShowList: (slot: number) => void;
}) {
  const buttonRef = useRef<HTMLButtonElement>(null);
  const [menuOpen, setMenuOpen] = useState(false);
  const isOpen = opened?.open ?? false;
  const directSlot =
    opened?.slot ?? (options.length === 1 ? options[0].slot : null);
  const needsMenu = directSlot === null;

  return (
    <>
      <div className="min-w-0 flex-1 text-xs break-keep">
        {isOpen && opened ? (
          <div className="bg-canvas/90 inline-flex max-w-full flex-wrap items-center gap-x-2 rounded-lg px-2 py-1">
            <span className="font-semibold tabular-nums">{title}</span>
            {unplacedCount > 0 ? (
              <span className="text-muted-foreground tabular-nums">
                못 실은 짐 {unplacedCount}개
              </span>
            ) : null}
            {omittedCount > 0 ? (
              <button
                type="button"
                className="focus-visible:ring-ring/50 pointer-events-auto -my-1 min-h-11 cursor-pointer rounded-md underline underline-offset-2 outline-none focus-visible:ring-3"
                onClick={() => onShowList(opened.slot)}
              >
                외 {omittedCount}종 · 목록 보기
              </button>
            ) : null}
          </div>
        ) : (
          <span className="bg-canvas/80 text-muted-foreground inline-block rounded-lg px-2 py-1">
            트럭을 누르면 실은 짐을 꺼내 보여드려요
          </span>
        )}
      </div>
      <div className="pointer-events-auto relative shrink-0">
        <Button
          ref={buttonRef}
          type="button"
          variant="outline"
          className="bg-canvas h-11 gap-1.5"
          disabled={disabled}
          aria-haspopup={needsMenu ? 'menu' : undefined}
          aria-expanded={needsMenu ? menuOpen : undefined}
          onClick={() => {
            if (directSlot === null) setMenuOpen(true);
            else onToggle(directSlot);
          }}
        >
          {isOpen ? (
            <Truck aria-hidden="true" className="size-4" />
          ) : (
            <PackageOpen aria-hidden="true" className="size-4" />
          )}
          {isOpen ? '다시 싣기' : '실은 짐 보기'}
        </Button>
        {/* 상태가 바뀌어도 버튼과 초점이 유지되도록 메뉴는 버튼 자리에 따로 띄운다. */}
        <DropdownMenu open={menuOpen} onOpenChange={setMenuOpen}>
          <DropdownMenuTrigger asChild>
            <span
              aria-hidden="true"
              tabIndex={-1}
              className="pointer-events-none absolute inset-0"
            />
          </DropdownMenuTrigger>
          <DropdownMenuContent
            align="end"
            aria-label="짐을 꺼내 볼 차량"
            aria-labelledby={undefined}
            className="w-auto"
            onCloseAutoFocus={event => {
              event.preventDefault();
              buttonRef.current?.focus();
            }}
          >
            {options.map(({ slot, vehicleLabel, count }) => (
              <DropdownMenuItem
                key={slot}
                className="min-h-11 px-3 tabular-nums"
                onSelect={() => onToggle(slot)}
              >
                {slot + 1}번 차 · {vehicleLabel} · 실은 짐 {count}개
              </DropdownMenuItem>
            ))}
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
    </>
  );
}
