'use client';

import { ArrowDownIcon, CalculatorIcon } from 'lucide-react';
import { Button } from '@/shared/ui/button';
import { cn } from '@/shared/ui/class-names';

export interface PriceInputJumpButtonProps {
  targetSectionId?: string;
  inputId?: string;
  variant?: 'default' | 'hero-pill';
  className?: string;
}

export function PriceInputJumpButton({
  targetSectionId = 'price',
  inputId = 'home-hero-sale-price',
  variant = 'default',
  className,
}: PriceInputJumpButtonProps) {
  const handleJump = () => {
    const inputEl = document.getElementById(inputId);
    const targetEl = inputEl ?? document.getElementById(targetSectionId);
    targetEl?.scrollIntoView({ behavior: 'auto', block: 'center' });
    inputEl?.focus();
  };

  if (variant === 'hero-pill') {
    return (
      <button
        type="button"
        onClick={handleJump}
        className={cn(
          'inline-flex min-h-9 cursor-pointer items-center gap-1.5 rounded-full border border-hairline bg-canvas/85 px-3.5 text-xs font-semibold text-foreground shadow-2xs transition-colors outline-none hover:border-primary/45 hover:bg-cream-soft focus-visible:ring-2 focus-visible:ring-ring/60 sm:text-sm',
          className
        )}
      >
        매매가 입력
        <ArrowDownIcon
          aria-hidden="true"
          className="size-3.5 text-primary-text"
        />
      </button>
    );
  }

  return (
    <Button
      type="button"
      variant="outline"
      size="sm"
      onClick={handleJump}
      className={className}
    >
      <CalculatorIcon aria-hidden="true" className="size-3.5 text-primary" />
      매매가 입력
    </Button>
  );
}
