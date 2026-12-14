'use client';

import { useId } from 'react';
import * as ToggleGroupPrimitive from '@radix-ui/react-toggle-group';
import { motion, useReducedMotion } from 'framer-motion';

import { cn } from '@/shared/ui/class-names';

export interface SegmentedControlOption<T extends string> {
  value: T;
  label: string;
  disabled?: boolean;
}

export interface SegmentedControlProps<T extends string> {
  /** 스크린리더에 읽히는 묶음 이름 */
  label: string;
  value: T;
  options: readonly SegmentedControlOption<T>[];
  onChange: (value: T) => void;
  /** `inverse`는 잉크색 패널 위에 놓는 작은 보조 선택에 쓴다. */
  variant?: 'primary' | 'inverse';
  className?: string;
}

const STYLES = {
  primary: {
    track:
      'flex w-full border border-hairline-strong/60 bg-surface p-1 dark:border-hairline dark:bg-ink/10',
    item: 'min-h-12 min-w-0 flex-1 px-1.5 py-2 whitespace-normal break-keep wrap-anywhere text-[15px] text-muted-foreground hover:text-foreground data-[state=on]:text-primary-deep dark:data-[state=on]:text-primary',
    thumb:
      'bg-cream ring-1 ring-inset ring-primary shadow-[0_1px_2px_rgb(201_75_0/0.12)] dark:bg-primary/15 dark:shadow-none',
  },
  inverse: {
    track: 'inline-flex bg-surface/12 p-0.5',
    // 보이는 높이는 작게 두고 누르는 영역만 위아래로 넓힌다(44px).
    item: 'h-8 px-2.5 text-[13px] text-surface/75 before:absolute before:inset-x-0 before:-inset-y-1.5 hover:text-surface data-[state=on]:text-ink',
    thumb: 'bg-surface',
  },
} as const;

/** 두세 개 중 하나를 고르는 선택. 방향키로 옮기고 Enter·Space로 고른다. */
export function SegmentedControl<T extends string>({
  label,
  value,
  options,
  onChange,
  variant = 'primary',
  className,
}: SegmentedControlProps<T>) {
  const thumbId = useId();
  const reduceMotion = useReducedMotion();
  const styles = STYLES[variant];

  return (
    <ToggleGroupPrimitive.Root
      type="single"
      aria-label={label}
      value={value}
      onValueChange={next => {
        // 이미 고른 항목을 다시 누르면 빈 값이 온다.
        if (next) onChange(next as T);
      }}
      className={cn('rounded-full', styles.track, className)}
    >
      {options.map(option => (
        <ToggleGroupPrimitive.Item
          key={option.value}
          value={option.value}
          disabled={option.disabled}
          className={cn(
            'relative flex cursor-pointer items-center justify-center rounded-full font-semibold whitespace-nowrap transition-colors duration-200 focus-visible:ring-[3px] focus-visible:ring-ring/60 focus-visible:outline-none disabled:cursor-not-allowed disabled:opacity-40',
            styles.item
          )}
        >
          {option.value === value ? (
            <motion.span
              aria-hidden="true"
              layoutId={thumbId}
              transition={
                reduceMotion
                  ? { duration: 0 }
                  : { type: 'spring', bounce: 0.15, duration: 0.45 }
              }
              style={{ borderRadius: 9999 }}
              className={cn('absolute inset-0', styles.thumb)}
            />
          ) : null}
          <span className="relative min-w-0">{option.label}</span>
        </ToggleGroupPrimitive.Item>
      ))}
    </ToggleGroupPrimitive.Root>
  );
}
