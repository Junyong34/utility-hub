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
      className="flex h-24 w-full items-center justify-between gap-2 rounded-2xl pr-2 text-left active:translate-y-0.5"
    >
      <span className="flex min-w-0 items-center gap-1 font-bold">
        {dollIds.length === 1 ? (
          <DollPicture id={dollIds[0]} className="size-20 shrink-0" />
        ) : null}
        <span className="min-w-0">
          {dollIds.map(id => DOLLS[id].name).join(', ')}
        </span>
      </span>
      <span className="grid h-14 min-w-36 shrink-0 place-items-center rounded-2xl bg-[#ffe14d] px-4 text-lg font-bold shadow-[0_6px_0_#c94b00]">
        {isTaking ? '꺼내는 중' : '인형 꺼내기'}
      </span>
    </button>
  );
}
