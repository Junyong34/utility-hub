import type { MouseEventHandler } from 'react';
import { Volume2, VolumeX } from 'lucide-react';

/** 가게와 기계 화면에서 노래를 켜고 끈다. */
export function MusicButton({
  isMuted,
  onToggle,
  className = '',
}: {
  isMuted: boolean;
  onToggle: MouseEventHandler<HTMLButtonElement>;
  className?: string;
}) {
  const Icon = isMuted ? VolumeX : Volume2;
  return (
    <button
      type="button"
      aria-label={isMuted ? '노래 켜기' : '노래 끄기'}
      onClick={onToggle}
      className={`grid size-9 shrink-0 touch-manipulation place-items-center rounded-full bg-[#fff8e7] text-[#211712] focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-current sm:size-11 ${className}`}
    >
      <Icon aria-hidden className="size-4 sm:size-5" />
    </button>
  );
}
