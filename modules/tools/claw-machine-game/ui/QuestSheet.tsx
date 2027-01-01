import { Check } from 'lucide-react';
import Image from 'next/image';
import { useState } from 'react';

import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogTitle,
  DialogTrigger,
} from '@/shared/ui/dialog';

import { MACHINES, type MachineId } from '../domain/machines.ts';
import {
  QUEST_ROWS,
  isCellDone,
  isRowDone,
  type QuestBoard,
  type QuestCell,
} from '../domain/quest.ts';

/** 세 칸짜리 빙고판 모양. 윗줄이 채워져 있다. */
function BoardIcon() {
  return (
    <svg aria-hidden viewBox="0 0 24 24" className="size-6 sm:size-7">
      <rect x="1" y="1" width="22" height="22" rx="5" fill="#211712" />
      {[0, 1, 2].flatMap(row =>
        [0, 1, 2].map(column => (
          <rect
            key={`${row}-${column}`}
            x={3.4 + column * 6}
            y={3.4 + row * 6}
            width="5.2"
            height="5.2"
            rx="1.4"
            fill={row === 0 ? '#ff6b3d' : '#ffe14d'}
          />
        ))
      )}
    </svg>
  );
}

function Cell({
  cell,
  isPicked,
  onPick,
}: {
  cell: QuestCell;
  isPicked: boolean;
  onPick: () => void;
}) {
  const isDone = isCellDone(cell);
  const { name } = MACHINES[cell.machine];
  return (
    <button
      type="button"
      aria-pressed={isPicked}
      aria-label={`${name} ${cell.goal}개 중 ${cell.caught}개${isDone ? ', 완료' : ''}`}
      onClick={onPick}
      className={`relative flex min-w-0 flex-col items-center rounded-2xl border-2 px-0.5 py-1.5 text-center leading-tight aria-pressed:border-[#211712] focus-visible:outline-3 focus-visible:outline-offset-1 focus-visible:outline-[#c94b00] ${
        isDone ? 'border-[#e5b100] bg-[#ffefa3]' : 'border-[#eadbbf] bg-white'
      }`}
    >
      <Image
        src={`/images/claw-machine-game/machines/${cell.machine}.webp`}
        alt=""
        width={300}
        height={400}
        unoptimized
        className="h-14 w-auto sm:h-20 [@media(orientation:landscape)_and_(max-height:520px)]:h-10"
      />
      <span className="text-xs font-bold sm:text-sm">{name}</span>
      <span className="text-xs tabular-nums sm:text-sm">
        {cell.caught}/{cell.goal}개
      </span>
      {isDone ? (
        <span
          aria-hidden
          className="absolute -right-1 -top-1 grid size-6 place-items-center rounded-full bg-[#c94b00] text-white"
        >
          <Check className="size-4" strokeWidth={3} />
        </span>
      ) : null}
    </button>
  );
}

/** 퀘스트 버튼과 빙고판. 안 봐도 게임에는 지장이 없다. */
export function QuestSheet({
  board,
  machine,
  disabled = false,
  onOpen,
  onGo,
}: {
  board: QuestBoard;
  /** 지금 앞에 선 기계. 기계 앞이 아니면 null */
  machine: MachineId | null;
  disabled?: boolean;
  onOpen: () => void;
  onGo: (machine: MachineId) => void;
}) {
  const [picked, setPicked] = useState<MachineId | null>(null);
  const cells = board.rows.flat();
  const target =
    cells.find(cell => cell.machine === picked) ??
    cells.find(cell => !isCellDone(cell)) ??
    cells[0];
  const isHere = target.machine === machine;
  return (
    <Dialog
      onOpenChange={isOpen => {
        if (!isOpen) return;
        setPicked(null);
        onOpen();
      }}
    >
      <div className="relative flex items-center">
        {board.isSeen || disabled ? null : (
          <span
            aria-hidden
            className="pointer-events-none absolute right-full mr-2.5 whitespace-nowrap rounded-full bg-[#ffe14d] px-3 py-1.5 text-sm font-bold text-[#211712] shadow-[0_3px_0_#c94b00] after:absolute after:-right-2 after:top-1/2 after:-translate-y-1/2 after:border-y-8 after:border-l-10 after:border-y-transparent after:border-l-[#ffe14d] motion-safe:animate-pulse sm:text-base"
          >
            퀘스트 있어요
          </span>
        )}
        <DialogTrigger
          disabled={disabled}
          aria-label={board.isSeen ? '퀘스트 보기' : '새 퀘스트 보기'}
          className="relative grid size-11 shrink-0 touch-manipulation place-items-center rounded-full bg-[#fff8e7] ring-3 ring-[#ffe14d] focus-visible:outline-3 focus-visible:outline-offset-4 focus-visible:outline-current disabled:opacity-50 sm:size-12"
        >
          <BoardIcon />
          {board.isSeen ? null : (
            <span
              aria-hidden
              className="absolute -right-0.5 -top-0.5 size-3.5 rounded-full border-2 border-white bg-[#e5484d]"
            />
          )}
        </DialogTrigger>
      </div>
      <DialogContent className="bottom-0 left-0 top-auto flex max-h-[92dvh] w-full max-w-none translate-x-0 translate-y-0 flex-col gap-3 overflow-hidden break-keep rounded-b-none rounded-t-3xl border-0 bg-[#fff8e7] pb-[max(1rem,env(safe-area-inset-bottom))] text-[#211712] sm:bottom-auto sm:left-1/2 sm:top-1/2 sm:max-w-lg sm:-translate-x-1/2 sm:-translate-y-1/2 sm:rounded-3xl">
        <div>
          <DialogTitle className="text-2xl font-bold">퀘스트 빙고</DialogTitle>
          <DialogDescription className="mt-1 text-[#5c4a40]">
            가로 한 줄을 채우면 동전을 받아요. 안 해도 괜찮아요.
          </DialogDescription>
        </div>
        <ul className="-mx-1 flex min-h-0 flex-col gap-2 overflow-y-auto p-1">
          {board.rows.map((row, index) => {
            const isDone = isRowDone(row);
            return (
              <li
                key={index}
                className="grid grid-cols-[repeat(3,minmax(0,1fr))_3.25rem] items-stretch gap-1.5 sm:gap-2"
              >
                {row.map(cell => (
                  <Cell
                    key={cell.machine}
                    cell={cell}
                    isPicked={cell === target}
                    onPick={() => setPicked(cell.machine)}
                  />
                ))}
                <span className="flex flex-col items-center justify-center text-sm font-bold">
                  <Image
                    src="/images/claw-machine-game/coin.webp"
                    alt="동전"
                    width={320}
                    height={320}
                    unoptimized
                    className={`size-8 ${isDone ? 'opacity-40' : ''}`}
                  />
                  {isDone ? '받았어요' : `+${QUEST_ROWS[index].coins}`}
                </span>
              </li>
            );
          })}
        </ul>
        <DialogClose
          onClick={() => {
            if (!isHere) onGo(target.machine);
          }}
          className="mb-1.5 h-13 shrink-0 touch-manipulation rounded-2xl bg-[#ffe14d] text-lg font-bold shadow-[0_5px_0_#c94b00] focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-[#211712]"
        >
          {isHere
            ? '이 기계에서 계속하기'
            : `${MACHINES[target.machine].name} 기계로 가기`}
        </DialogClose>
      </DialogContent>
    </Dialog>
  );
}
