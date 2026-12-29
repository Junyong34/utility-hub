import Image from 'next/image';

import type { DollId } from '../domain/dolls.ts';

/** 이름은 옆에 글로 적으므로 그림은 장식으로 둔다. */
export function DollPicture({
  id,
  className,
}: {
  id: DollId;
  className: string;
}) {
  return (
    <Image
      src={`/images/claw-machine-game/dolls/${id}.webp`}
      alt=""
      width={320}
      height={320}
      unoptimized
      className={className}
    />
  );
}
