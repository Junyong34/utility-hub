import { BRAND_MARK } from '@/config/brand';
import { cn } from '@/shared/ui/class-names';

interface LogoProps {
  /** 글자 크기를 지정하면 심볼도 같은 비율로 따라간다. */
  className?: string;
}

/** Zento 기본 로고: 지붕 Z 심볼 + 글자. 도형 원본은 `config/brand.ts`다. */
export function Logo({ className }: LogoProps) {
  return (
    <span
      className={cn(
        'inline-flex items-center gap-[0.35em] text-xl leading-none font-extrabold tracking-normal whitespace-nowrap text-foreground',
        className
      )}
    >
      <svg
        viewBox={BRAND_MARK.viewBox}
        aria-hidden="true"
        className="size-[1.4em] shrink-0"
      >
        <rect
          width={BRAND_MARK.size}
          height={BRAND_MARK.size}
          rx={BRAND_MARK.cornerRadius}
          fill={BRAND_MARK.background}
        />
        <path
          d={BRAND_MARK.path}
          fill={BRAND_MARK.foreground}
          stroke={BRAND_MARK.foreground}
          strokeWidth={BRAND_MARK.strokeWidth}
          strokeLinejoin="round"
        />
      </svg>
      Zento
    </span>
  );
}
