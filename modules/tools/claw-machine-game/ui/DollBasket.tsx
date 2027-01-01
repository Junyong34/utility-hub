import { ShoppingBasket } from 'lucide-react';
import type { ReactNode } from 'react';

import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogTitle,
  DialogTrigger,
} from '@/shared/ui/dialog';

import { DOLLS, DOLL_IDS, type DollId } from '../domain/dolls.ts';
import { DollPicture } from './DollPicture.tsx';

const SHOWN_IN_BAR = 4;

/** 지금까지 뽑은 인형. 누르면 종류별로 몇 개인지 펼쳐 본다. */
export function DollBasket({
  dollIds,
  disabled = false,
  footer,
}: {
  /** 뽑은 순서대로 */
  dollIds: readonly DollId[];
  disabled?: boolean;
  footer?: ReactNode;
}) {
  const groups = DOLL_IDS.map(id => ({
    id,
    count: dollIds.filter(caught => caught === id).length,
  })).filter(({ count }) => count > 0);

  return (
    <Dialog>
      <DialogTrigger
        disabled={disabled}
        className="flex h-11 w-full touch-manipulation items-center gap-2 rounded-2xl bg-primary-action px-4 font-bold text-on-primary-action focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-[#211712] sm:h-13 [@media(orientation:landscape)_and_(max-height:520px)]:h-10"
      >
        <ShoppingBasket aria-hidden className="size-5 shrink-0 sm:size-6" />
        바구니 {dollIds.length}개
        <span className="ml-auto flex">
          {dollIds.slice(-SHOWN_IN_BAR).map((id, index) => (
            <DollPicture
              key={`${id}-${index}`}
              id={id}
              className="-ml-2 size-9 shrink-0 rounded-full bg-[#fff8e7] sm:size-11 [@media(orientation:landscape)_and_(max-height:520px)]:size-8"
            />
          ))}
        </span>
      </DialogTrigger>
      <DialogContent className="max-h-[85dvh] max-w-md overflow-y-auto break-keep border-0 bg-[#fff8e7] text-[#211712]">
        <DialogTitle className="text-2xl font-bold">
          내가 뽑은 인형 {dollIds.length}개
        </DialogTitle>
        <DialogDescription className="text-[#5c4a40]">
          이 페이지를 나가거나 새로 고치면 바구니가 비워져요. 뽑은 종류는
          진열장에 남아요.
        </DialogDescription>
        {groups.length > 0 ? (
          <ul className="grid grid-cols-3 gap-x-2 gap-y-4">
            {groups.map(({ id, count }) => (
              <li key={id} className="text-center font-bold">
                <DollPicture id={id} className="h-auto w-full" />
                {DOLLS[id].name}
                <span className="block text-[#a83c00]">{count}개</span>
              </li>
            ))}
          </ul>
        ) : (
          <p className="py-8 text-center font-bold">
            아직 비어 있어요. 인형을 뽑으면 여기에 담겨요.
          </p>
        )}
        {footer}
        <DialogClose className="h-13 rounded-2xl bg-[#211712] font-bold text-[#fffaf0]">
          확인
        </DialogClose>
      </DialogContent>
    </Dialog>
  );
}
