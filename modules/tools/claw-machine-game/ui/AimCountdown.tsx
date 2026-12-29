const HURRY_SECONDS = 5;

/** 조준할 수 있는 남은 시간. 숫자는 초마다 읽지 않고 5초 남았을 때만 알린다. */
export function AimCountdown({ secondsLeft }: { secondsLeft: number | null }) {
  const isHurrying = secondsLeft !== null && secondsLeft <= HURRY_SECONDS;

  return (
    <div className="pointer-events-none absolute inset-x-0 top-[calc(100%+0.25rem)] z-10 flex justify-center [@media(orientation:landscape)_and_(max-height:520px)]:static [@media(orientation:landscape)_and_(max-height:520px)]:inset-auto [@media(orientation:landscape)_and_(max-height:520px)]:z-auto [@media(orientation:landscape)_and_(max-height:520px)]:mx-auto">
      {secondsLeft === null ? null : (
        <p
          role="timer"
          aria-label={`조준할 시간 ${secondsLeft}초`}
          className={`min-w-20 rounded-2xl px-3 pb-0.5 text-center text-4xl font-extrabold leading-none tabular-nums ring-3 ring-[#c4160c] sm:min-w-28 sm:rounded-3xl sm:px-4 sm:pb-1 sm:text-6xl sm:ring-4 [@media(orientation:landscape)_and_(max-height:520px)]:min-w-12 [@media(orientation:landscape)_and_(max-height:520px)]:rounded-xl [@media(orientation:landscape)_and_(max-height:520px)]:px-2.5 [@media(orientation:landscape)_and_(max-height:520px)]:py-0.5 [@media(orientation:landscape)_and_(max-height:520px)]:text-xl [@media(orientation:landscape)_and_(max-height:520px)]:ring-2 ${isHurrying ? 'bg-[#c4160c] text-white motion-safe:animate-pulse' : 'bg-white text-[#c4160c]'}`}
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
