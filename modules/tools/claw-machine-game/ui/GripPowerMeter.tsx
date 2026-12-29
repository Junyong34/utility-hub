/** 집게 힘은 항상 숫자와 짧은 막대로 보여 준다. */
export function GripPowerMeter({
  power,
  max = 100,
  isDark = false,
}: {
  power: number;
  max?: number;
  isDark?: boolean;
}) {
  const clamped = Math.max(0, Math.min(max, power));
  const percent = (clamped / max) * 100;

  return (
    <div className="flex shrink-0 flex-col items-end gap-1">
      <p className="whitespace-nowrap text-xs font-bold leading-none sm:text-sm">
        집게 힘{' '}
        <span className="tabular-nums">
          {clamped}/{max}
        </span>
      </p>
      <div
        aria-hidden="true"
        className={`h-1.5 w-10 overflow-hidden rounded-full sm:h-2 sm:w-14 ${
          isDark ? 'bg-[#fffaf0]/25' : 'bg-[#211712]/20'
        }`}
      >
        <div
          className={`h-full rounded-full ${
            isDark ? 'bg-[#ffe14d]' : 'bg-[#211712]'
          }`}
          style={{ width: `${percent}%` }}
        />
      </div>
    </div>
  );
}
