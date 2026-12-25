import { useId, useState } from 'react';
import { Minus, Plus } from 'lucide-react';
import { Button } from '@/shared/ui/button';
import { cn } from '@/shared/ui/class-names';
import { Input } from '@/shared/ui/input';
import { parseQuantity } from './units.ts';

/** 고치는 중인 글자는 확정하지 않는다. 칸을 떠나거나 Enter를 누를 때 확정한다. */
export function QuantityInput({
  label,
  value,
  min,
  max,
  compact = false,
  onCommit,
}: {
  label: string;
  value: number;
  min: number;
  max: number;
  /** 좁은 목록에서 이름 자리를 넓힌다. */
  compact?: boolean;
  onCommit: (value: number) => void;
}) {
  const errorId = useId();
  const [text, setText] = useState<string | null>(null);
  const [invalid, setInvalid] = useState(false);

  const change = (next: number) => {
    setText(null);
    setInvalid(false);
    if (next !== value) onCommit(next);
  };
  const confirm = () => {
    if (text === null) return;
    const parsed = parseQuantity(text, { min, max });
    if (parsed.ok) change(parsed.value);
    else setInvalid(true);
  };

  return (
    <div className="flex flex-col items-end gap-1">
      <div role="group" aria-label={label} className="flex items-center">
        <Button
          type="button"
          variant="ghost"
          size="icon-lg"
          aria-label={`${label} 줄이기`}
          aria-disabled={value <= min}
          className="aria-disabled:cursor-default aria-disabled:opacity-40"
          onClick={() => change(Math.max(min, value - 1))}
        >
          <Minus aria-hidden="true" />
        </Button>
        <Input
          inputMode="numeric"
          autoComplete="off"
          aria-label={label}
          aria-invalid={invalid}
          aria-describedby={invalid ? errorId : undefined}
          value={text ?? String(value)}
          onChange={event => {
            setText(event.target.value);
            setInvalid(false);
          }}
          onBlur={confirm}
          onKeyDown={event => {
            if (event.key === 'Enter') {
              event.preventDefault();
              confirm();
            }
            if (event.key === 'Escape') change(value);
          }}
          className={cn(
            'h-11 px-1 text-center tabular-nums',
            compact ? 'w-10' : 'w-14'
          )}
        />
        <Button
          type="button"
          variant="ghost"
          size="icon-lg"
          aria-label={`${label} 늘리기`}
          aria-disabled={value >= max}
          className="aria-disabled:cursor-default aria-disabled:opacity-40"
          onClick={() => change(Math.min(max, value + 1))}
        >
          <Plus aria-hidden="true" />
        </Button>
      </div>
      {invalid ? (
        <p id={errorId} role="alert" className="text-xs text-destructive">
          {min}~{max} 사이 정수를 입력해 주세요.
        </p>
      ) : null}
    </div>
  );
}
