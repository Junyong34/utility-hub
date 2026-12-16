'use client';

import { CalculatorIcon } from 'lucide-react';
import { Button } from '@/shared/ui/button';

export interface PriceInputJumpButtonProps {
  targetSectionId?: string;
  inputId?: string;
  className?: string;
}

export function PriceInputJumpButton({
  targetSectionId = 'price',
  inputId = 'home-hero-sale-price',
  className,
}: PriceInputJumpButtonProps) {
  const handleJump = () => {
    const inputEl = document.getElementById(inputId);
    const targetEl = inputEl ?? document.getElementById(targetSectionId);
    targetEl?.scrollIntoView({ behavior: 'auto', block: 'center' });
    inputEl?.focus();
  };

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
