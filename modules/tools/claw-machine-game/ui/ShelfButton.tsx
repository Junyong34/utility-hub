/** 어디에서든 내 진열장 앞으로 바로 간다. */
export function ShelfButton({
  disabled = false,
  onClick,
}: {
  disabled?: boolean;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      aria-label="내 진열장으로 가기"
      disabled={disabled}
      onClick={onClick}
      className="flex h-9 shrink-0 touch-manipulation items-center gap-1 rounded-full bg-[#fff8e7] pl-2 pr-2.5 text-xs font-bold text-[#211712] focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-current disabled:opacity-50 sm:h-11 sm:gap-1.5 sm:pl-3 sm:pr-4 sm:text-base"
    >
      <svg aria-hidden viewBox="0 0 24 24" className="size-5 sm:size-6">
        <rect x="3" y="2" width="18" height="20" rx="2.5" fill="#fb6a26" />
        <rect x="5" y="6" width="14" height="6" rx="1" fill="#fff1e2" />
        <rect x="5" y="14" width="14" height="6" rx="1" fill="#fff1e2" />
        <circle cx="9" cy="9.8" r="2.2" fill="#2fa59a" />
        <circle cx="15" cy="9.8" r="2.2" fill="#f0b400" />
        <circle cx="9" cy="17.8" r="2.2" fill="#9a7fd1" />
      </svg>
      진열장
    </button>
  );
}
