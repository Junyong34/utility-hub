import { cn } from '@/shared/ui/class-names';

/** 인쇄용 체크 칸 (펜으로 표시할 수 있게 빈 네모, 완료면 체크 표시) */
export function PrintCheckBox({
  checked = false,
  label,
}: {
  checked?: boolean;
  label: string;
}) {
  return (
    <span
      role="img"
      aria-label={`${label} ${checked ? '완료' : '미완료'}`}
      className={cn(
        'inline-flex size-4 items-center justify-center rounded-[3px] border border-ink/70 align-middle text-[0.7rem] leading-none'
      )}
    >
      {checked ? '✓' : ''}
    </span>
  );
}
