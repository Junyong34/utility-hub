import { Input } from '@/shared/ui/input';
import { cn } from '@/shared/ui/class-names';
import { formatAmountInputValue, parseAmountInput } from '../../public';
import { formatWonShort } from './format';

export interface AmountInputProps {
  id?: string;
  value: number;
  onChange: (value: number) => void;
  ariaLabel: string;
  placeholder?: string;
  showHint?: boolean;
  className?: string;
}

/** 원 단위 금액 입력 (천 단위 쉼표, 아래에 억·만 단위 안내) */
export function AmountInput({
  id,
  value,
  onChange,
  ariaLabel,
  placeholder = '0',
  showHint = false,
  className,
}: AmountInputProps) {
  return (
    <div className={cn('min-w-0', className)}>
      <div className="relative">
        <Input
          id={id}
          type="text"
          inputMode="numeric"
          autoComplete="off"
          aria-label={ariaLabel}
          placeholder={placeholder}
          value={formatAmountInputValue(value)}
          onChange={event => onChange(parseAmountInput(event.target.value))}
          className="pr-8 text-right tabular-nums"
        />
        <span
          aria-hidden="true"
          className="pointer-events-none absolute top-1/2 right-3 -translate-y-1/2 text-sm text-muted-foreground"
        >
          원
        </span>
      </div>
      {showHint && value > 0 ? (
        <p className="mt-1 text-right text-xs text-muted-foreground tabular-nums">
          {formatWonShort(value)}
        </p>
      ) : null}
    </div>
  );
}
