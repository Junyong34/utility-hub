import { DOLLS, type DollId } from '../domain/dolls.ts';
import { DollPicture } from './DollPicture.tsx';

/** 뽑은 인형이 문 안에 있을 때 동전 접시 자리에 나온다. 꺼내야 바구니에 담긴다. */
export function PrizeDeck({
  dollIds,
  isTaking,
  onTake,
}: {
  dollIds: readonly DollId[];
  isTaking: boolean;
  onTake: () => void;
}) {
  return (
    <button
      type="button"
      disabled={isTaking}
      onClick={onTake}
      className="flex min-h-20 w-full touch-manipulation items-center justify-between gap-2 rounded-2xl pr-1 text-left active:translate-y-0.5 focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-[#211712] sm:min-h-24 sm:pr-2"
    >
      <span className="flex min-w-0 items-center gap-1 text-sm font-bold sm:text-base">
        {dollIds.length === 1 ? (
          <DollPicture
            id={dollIds[0]}
            className="size-16 shrink-0 sm:size-20"
          />
        ) : null}
        <span className="min-w-0">
          {dollIds.map(id => DOLLS[id].name).join(', ')}
        </span>
      </span>
      <span className="grid h-12 min-w-28 shrink-0 place-items-center rounded-2xl bg-[#ffe14d] px-3 text-base font-bold shadow-[0_6px_0_#c94b00] sm:h-14 sm:min-w-36 sm:px-4 sm:text-lg">
        {isTaking ? '꺼내는 중' : '인형 꺼내기'}
      </span>
    </button>
  );
}
