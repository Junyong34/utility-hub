const HURRY_SECONDS = 5;

/** 조준할 수 있는 남은 시간. 숫자는 초마다 읽지 않고 5초 남았을 때만 알린다. */
export function AimCountdown({ secondsLeft }: { secondsLeft: number | null }) {
  const isHurrying = secondsLeft !== null && secondsLeft <= HURRY_SECONDS;

  return (
    <div className="pointer-events-none absolute inset-x-0 -top-7 z-10 flex justify-center">
      {secondsLeft === null ? null : (
        <p
          role="timer"
          aria-label={`조준할 시간 ${secondsLeft}초`}
          className={`min-w-16 rounded-2xl px-4 py-1 text-center text-3xl font-bold tabular-nums text-[#fffaf0] ${isHurrying ? 'bg-[#b3261e]' : 'bg-[#211712]'}`}
        >
          {secondsLeft}
        </p>
      )}
      <span className="sr-only" aria-live="assertive">
        {isHurrying ? '5초 남았어요' : ''}
      </span>
    </div>
  );
}
