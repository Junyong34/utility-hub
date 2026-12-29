const HURRY_SECONDS = 5;

/** 조준할 수 있는 남은 시간. 숫자는 초마다 읽지 않고 5초 남았을 때만 알린다. */
export function AimCountdown({ secondsLeft }: { secondsLeft: number | null }) {
  const isHurrying = secondsLeft !== null && secondsLeft <= HURRY_SECONDS;

  return (
    <div className="pointer-events-none absolute inset-x-0 top-1 z-10 flex justify-center">
      {secondsLeft === null ? null : (
        <p
          role="timer"
          aria-label={`조준할 시간 ${secondsLeft}초`}
          className={`min-w-28 rounded-3xl px-4 pb-1 text-center text-6xl font-extrabold leading-none tabular-nums ring-4 ring-[#c4160c] ${isHurrying ? 'bg-[#c4160c] text-white motion-safe:animate-pulse' : 'bg-white text-[#c4160c]'}`}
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
