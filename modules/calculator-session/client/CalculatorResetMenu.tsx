'use client';

import { useRef, useState } from 'react';
import { ChevronDown, RotateCcw } from 'lucide-react';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/shared/ui/alert-dialog';
import { Button } from '@/shared/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/shared/ui/dropdown-menu';
import { cn } from '@/shared/ui/class-names';
import { resetAllCalculatorSessions } from './session-store.ts';

export interface CalculatorResetMenuProps {
  onResetCurrent: () => void;
  onResetAll?: () => void;
  scopeLabel?: string;
  disabled?: boolean;
  triggerClassName?: string;
}

export function CalculatorResetMenu({
  onResetCurrent,
  onResetAll,
  scopeLabel,
  disabled = false,
  triggerClassName,
}: CalculatorResetMenuProps) {
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [resetError, setResetError] = useState<string | null>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const cancelButtonRef = useRef<HTMLButtonElement>(null);

  const singleLabel = scopeLabel
    ? `${scopeLabel}만 초기화`
    : '이 계산기만 초기화';

  const handleConfirmResetAll = () => {
    const result = resetAllCalculatorSessions();
    if (!result.ok) {
      setResetError(
        '브라우저 저장소에 접근할 수 없어 전체 초기화를 완료하지 못했습니다.'
      );
      return;
    }

    setResetError(null);
    setConfirmOpen(false);
    onResetAll?.();
  };

  return (
    <div className="flex flex-col items-end gap-1">
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button
            ref={triggerRef}
            type="button"
            variant="outline"
            size="sm"
            disabled={disabled}
            aria-label="초기화 메뉴"
            className={cn('gap-1.5', triggerClassName)}
          >
            <RotateCcw aria-hidden="true" className="size-3.5" />
            <span>초기화</span>
            <ChevronDown aria-hidden="true" className="size-3.5 opacity-70" />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="w-52">
          <DropdownMenuItem onSelect={onResetCurrent}>
            {singleLabel}
          </DropdownMenuItem>
          <DropdownMenuSeparator />
          <DropdownMenuItem
            variant="destructive"
            onSelect={() => {
              setResetError(null);
              setConfirmOpen(true);
            }}
          >
            모든 계산기 초기화
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>

      {resetError && !confirmOpen ? (
        <p role="alert" className="text-xs text-destructive">
          {resetError}
        </p>
      ) : null}

      <AlertDialog open={confirmOpen} onOpenChange={setConfirmOpen}>
        <AlertDialogContent
          onOpenAutoFocus={event => {
            event.preventDefault();
            cancelButtonRef.current?.focus();
          }}
          onCloseAutoFocus={event => {
            event.preventDefault();
            triggerRef.current?.focus();
          }}
        >
          <AlertDialogHeader>
            <AlertDialogTitle>
              모든 계산기 입력값을 초기화할까요?
            </AlertDialogTitle>
            <AlertDialogDescription>
              이 탭의 모든 계산기 입력값을 지울까요? 입주·이사 플래너에 저장한
              일정과 비용은 그대로 남아요.
            </AlertDialogDescription>
          </AlertDialogHeader>

          {resetError ? (
            <p role="alert" className="text-xs font-medium text-destructive">
              {resetError}
            </p>
          ) : null}

          <AlertDialogFooter>
            <AlertDialogCancel ref={cancelButtonRef}>취소</AlertDialogCancel>
            <AlertDialogAction
              variant="destructive"
              onClick={event => {
                event.preventDefault();
                handleConfirmResetAll();
              }}
            >
              모두 지우기
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
