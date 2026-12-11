'use client';

import Link from 'next/link';
import { useRef, useState } from 'react';
import {
  ChevronDownIcon,
  DownloadIcon,
  MoreVerticalIcon,
  PrinterIcon,
  RotateCcwIcon,
  SaveIcon,
  UploadIcon,
} from 'lucide-react';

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
import { cn } from '@/shared/ui/class-names';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/shared/ui/dropdown-menu';
import {
  createEmptyPlannerState,
  isPlannerStateEmpty,
  type PlannerState,
} from '../../public';
import { PLANNER_PRINT_ITEM } from '../../ui/planner/navigation';
import {
  describeParseFailure,
  downloadPlannerBackup,
  readPlannerBackup,
} from './backup';
import { usePlanner } from './PlannerProvider';

const ITEM_CLASS = 'min-h-11 gap-2.5 px-3';

/** 헤더 데이터 관리 메뉴: 모바일은 ⋯(인쇄 포함), PC는 자동 저장 시각 + 데이터 관리 버튼 */
export function PlannerMenu() {
  const { state, replace, setNotice, lastSavedAt, saveNow } = usePlanner();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [resetOpen, setResetOpen] = useState(false);
  const [pendingImport, setPendingImport] = useState<PlannerState | null>(null);

  const applyImport = (next: PlannerState) => {
    replace(next);
    setNotice({ tone: 'ok', message: '백업 파일을 불러왔어요.' });
  };

  const handleFile = async (file: File | undefined) => {
    if (!file) return;

    const result = await readPlannerBackup(file);

    // 같은 파일을 다시 골라도 change 이벤트가 나도록 비운다.
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }

    if (!result.ok) {
      setNotice({
        tone: 'warning',
        message: describeParseFailure(result.reason),
      });
    } else if (isPlannerStateEmpty(state)) {
      applyImport(result.state);
    } else {
      setPendingImport(result.state);
    }
  };

  const reset = () => {
    replace(createEmptyPlannerState());
    setNotice({ tone: 'ok', message: '모든 입력을 지웠어요.' });
  };

  return (
    <div className="flex shrink-0 items-center gap-2.5">
      {lastSavedAt ? (
        <span className="hidden text-xs text-muted-foreground tabular-nums md:inline">
          자동 저장 · {lastSavedAt}
        </span>
      ) : null}
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button
            type="button"
            variant="ghost"
            size="icon-lg"
            className="md:h-9 md:w-auto md:gap-1.5 md:border-hairline-strong md:bg-card md:px-3 md:text-[0.8rem] md:hover:bg-cream-soft dark:md:hover:bg-surface"
          >
            <MoreVerticalIcon aria-hidden="true" className="size-5 md:hidden" />
            <span className="sr-only md:hidden">플래너 메뉴 열기</span>
            <span className="hidden md:inline">데이터 관리</span>
            <ChevronDownIcon
              aria-hidden="true"
              className="hidden size-3.5 text-muted-foreground md:inline"
            />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="w-56">
          <DropdownMenuItem asChild className={cn(ITEM_CLASS, 'md:hidden')}>
            <Link href={PLANNER_PRINT_ITEM.href}>
              <PrinterIcon aria-hidden="true" />
              인쇄
            </Link>
          </DropdownMenuItem>
          <DropdownMenuSeparator className="md:hidden" />
          <DropdownMenuItem
            className={ITEM_CLASS}
            onSelect={() => downloadPlannerBackup(state)}
          >
            <DownloadIcon aria-hidden="true" />
            백업 내보내기
          </DropdownMenuItem>
          <DropdownMenuItem
            className={ITEM_CLASS}
            onSelect={() => fileInputRef.current?.click()}
          >
            <UploadIcon aria-hidden="true" />
            백업 불러오기
          </DropdownMenuItem>
          <DropdownMenuItem className={ITEM_CLASS} onSelect={saveNow}>
            <SaveIcon aria-hidden="true" />
            지금 저장
          </DropdownMenuItem>
          <DropdownMenuSeparator />
          <DropdownMenuItem
            className={ITEM_CLASS}
            variant="destructive"
            onSelect={() => setResetOpen(true)}
          >
            <RotateCcwIcon aria-hidden="true" />
            초기화
          </DropdownMenuItem>
          {lastSavedAt ? (
            <DropdownMenuLabel className="px-3 text-xs font-normal text-muted-foreground tabular-nums">
              자동 저장 중 · 마지막 {lastSavedAt}
            </DropdownMenuLabel>
          ) : null}
        </DropdownMenuContent>
      </DropdownMenu>

      <input
        ref={fileInputRef}
        type="file"
        accept="application/json,.json"
        className="hidden"
        aria-label="백업 파일 선택"
        onChange={event => void handleFile(event.target.files?.[0])}
      />

      <AlertDialog open={resetOpen} onOpenChange={setResetOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>플래너를 초기화할까요?</AlertDialogTitle>
            <AlertDialogDescription>
              모든 입력이 지워집니다. 먼저 백업하시겠어요?
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter className="flex-col sm:flex-col">
            <AlertDialogAction
              onClick={() => {
                downloadPlannerBackup(state);
                reset();
              }}
            >
              백업 후 초기화
            </AlertDialogAction>
            <AlertDialogAction variant="destructive" onClick={reset}>
              초기화
            </AlertDialogAction>
            <AlertDialogCancel>취소</AlertDialogCancel>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <AlertDialog
        open={pendingImport !== null}
        onOpenChange={open => {
          if (!open) setPendingImport(null);
        }}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>백업을 불러올까요?</AlertDialogTitle>
            <AlertDialogDescription>
              지금 입력한 내용이 백업 파일 내용으로 바뀝니다.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>취소</AlertDialogCancel>
            <AlertDialogAction
              onClick={() => {
                if (pendingImport) applyImport(pendingImport);
              }}
            >
              불러오기
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
